"""Build the site's data files from official HCP sources.

Sources (Haut-Commissariat au Plan, Morocco):
  * National monthly consumer price index by division, Jan 2017 onward
    (the "Indice des prix à la consommation (IPC 2017) par grandes divisions - Mensuel" sheet).
  * The latest monthly IPC note (PDF), whose "Evolution par ville" table gives the index for 18 cities.
  * The yearly IPC notes (Word files), whose city tables give each city's annual average index.
  * The annual food sub-group sheets ("Produits alimentaires et boissons non alcoolisées", parts 1 to 4).

Index base: 2017 = 100. A value of 128 means prices are 28% higher than their 2017 average.

    python -m pip install pypdf shapely
    python pipeline/build_data.py
"""
from __future__ import annotations

import csv
import io
import json
import math
import re
import urllib.request
from pathlib import Path

from dishes import add_dishes

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "data"
RAW = ROOT / "raw"

NATIONAL_CSV = ("https://docs.google.com/spreadsheets/d/1k44NVnQvbBaMUFQij_FkOa2bk2bA8omrbG81kxD5FCg"
                "/export?gid=0&format=csv")
CITY_NOTE = "https://www.hcp.ma/attachment/2932509/"          # IPC note, October 2026 (French)
CITY_NOTE_MONTH = "2026-10"
NATURAL_EARTH = RAW / "ne_50m_admin_0_countries.geojson"

# Yearly notes; each holds the year's and the previous year's annual city averages (base 2017).
ANNUAL_NOTES = {
    2021: "https://www.hcp.ma/attachment/2276620/",
    2023: "https://www.hcp.ma/attachment/2546334/",
    2024: "https://www.hcp.ma/attachment/2690345/",
    2025: "https://www.hcp.ma/attachment/2836652/",
}

SUBGROUP_SHEET = "https://docs.google.com/spreadsheets/d/13P02qpdqyLeCcUMwO-drLQn6oCfU2MfLq6MliGxl-Zo/export?format=csv&gid="
SUBGROUP_GIDS = ["1926612012", "1650815257", "1779490189", "764020605"]

# HCP sub-group -> (English label, French label). Groups left out overlap others or are services.
SUBGROUPS = {
    "Céréale non transformé": ("Grain and rice", "Céréales"),
    "Produits à base de céréale": ("Bread, flour and pasta", "Produits céréaliers"),
    "Viandes fraîches": ("Fresh meat", "Viandes fraîches"),
    "Viande séché et en conserve": ("Cured and tinned meat", "Viande séchée"),
    "Volaille et lapin": ("Chicken and rabbit", "Volaille"),
    "Poissons frais": ("Fresh fish", "Poissons frais"),
    "Poissons en conserve": ("Tinned fish", "Poissons en conserve"),
    "Poisson surgelé ou congelé": ("Frozen fish", "Poisson surgelé"),
    "Lait": ("Milk", "Lait"),
    "Produits laitiers": ("Dairy", "Produits laitiers"),
    "Œufs": ("Eggs", "Œufs"),
    "Huiles": ("Cooking oil", "Huiles"),
    "Agrumes": ("Oranges and citrus", "Agrumes"),
    "Fruits frais": ("Fresh fruit", "Fruits frais"),
    "Fruits secs": ("Dates, nuts and dried fruit", "Fruits secs"),
    "Fruits en conserve": ("Tinned fruit", "Fruits en conserve"),
    "Legumes frais": ("Fresh vegetables", "Légumes frais"),
    "Légumineuses sèches": ("Lentils, chickpeas and beans", "Légumineuses"),
    "Légumes en conserve": ("Tinned vegetables", "Légumes en conserve"),
    "Sucres": ("Sugar", "Sucre"),
    "Produits sucrés": ("Sweets and jam", "Produits sucrés"),
    "Thé": ("Tea", "Thé"),
    "Café": ("Coffee", "Café"),
    "Autres plantes aromatiques": ("Herbs and spices", "Plantes aromatiques"),
    "Jus de fruits et de légumes": ("Juice", "Jus"),
    "Limonades et eau minérale": ("Soft drinks and water", "Boissons"),
}

# name in the HCP table -> (display name, Arabic name, latitude, longitude)
CITIES = {
    "Agadir": ("Agadir", "أكادير", 30.42, -9.60),
    "Casablanca": ("Casablanca", "الدار البيضاء", 33.57, -7.59),
    "Fès": ("Fès", "فاس", 34.03, -5.00),
    "Kénitra": ("Kénitra", "القنيطرة", 34.26, -6.58),
    "Marrakech": ("Marrakech", "مراكش", 31.63, -8.01),
    "Oujda": ("Oujda", "وجدة", 34.68, -1.91),
    "Rabat": ("Rabat", "الرباط", 34.02, -6.84),
    "Tétouan": ("Tétouan", "تطوان", 35.57, -5.37),
    "Meknès": ("Meknès", "مكناس", 33.90, -5.55),
    "Tanger": ("Tanger", "طنجة", 35.76, -5.83),
    "Laâyoune": ("Laâyoune", "العيون", 27.15, -13.20),
    "Dakhla": ("Dakhla", "الداخلة", 23.69, -15.96),
    "Guelmim": ("Guelmim", "كلميم", 28.99, -10.06),
    "Settat": ("Settat", "سطات", 33.00, -7.62),
    "Safi": ("Safi", "آسفي", 32.30, -9.24),
    "Beni-Mellal": ("Béni Mellal", "بني ملال", 32.34, -6.36),
    "Al-hoceima": ("Al Hoceïma", "الحسيمة", 35.25, -3.93),
    "Errachidia": ("Errachidia", "الرشيدية", 31.93, -4.43),
}

# First day of Ramadan, used to mark the months it touches.
RAMADAN_START = ["2017-05-27", "2018-05-16", "2019-05-06", "2020-04-24", "2021-04-13",
                 "2022-04-02", "2023-03-23", "2024-03-11", "2025-03-01", "2026-02-18"]


def fetch(url: str) -> bytes:
    request = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (souk-pulse data build)"})
    with urllib.request.urlopen(request, timeout=90) as response:
        return response.read()


def number(text: str) -> float:
    return float(text.replace(",", ".").strip())


def national() -> list[dict]:
    rows = []
    for row in csv.reader(io.StringIO(fetch(NATIONAL_CSV).decode("utf-8"))):
        if len(row) > 4 and re.fullmatch(r"\d{4}/\d{2}", row[1].strip()):
            year, month = row[1].strip().split("/")
            rows.append({"month": f"{year}-{month}", "food": number(row[2]),
                         "nonFood": number(row[3]), "all": number(row[4])})
    rows.sort(key=lambda r: r["month"])
    return rows


def cities() -> list[dict]:
    from pypdf import PdfReader
    text = "\n".join(page.extract_text() for page in PdfReader(io.BytesIO(fetch(CITY_NOTE))).pages)
    table = text[text.index("Villes"):]
    found = []
    for name, (label, arabic, lat, lon) in CITIES.items():
        match = re.search(rf"^{re.escape(name)}\s+([\d,]+)\s+([\d,]+)\s+(-?[\d,]+)\s+([\d,]+)\s+([\d,]+)", table, re.M)
        if not match:
            raise SystemExit(f"city not found in the HCP note: {name}")
        previous, current, change, _, year_to_date = (number(g) for g in match.groups())
        found.append({"id": re.sub(r"[^a-z]", "", label.lower().replace("è", "e").replace("é", "e")
                                   .replace("â", "a").replace("ï", "i")),
                      "name": label, "arabic": arabic, "lat": lat, "lon": lon,
                      "index": current, "previous": previous, "monthChange": change, "yearToDate": year_to_date})
    return found


def subgroups() -> dict:
    years: dict[int, dict[str, float]] = {}
    for gid in SUBGROUP_GIDS:
        rows = [r for r in csv.reader(io.StringIO(fetch(SUBGROUP_SHEET + gid).decode("utf-8"))) if any(c.strip() for c in r)]
        header = next(r for r in rows if len(r) > 1 and r[1].strip() == "Années")
        for row in rows:
            if len(row) > 1 and re.fullmatch(r"\d{4}", row[1].strip()):
                year = int(row[1])
                for name, value in zip(header[2:], row[2:]):
                    if name.strip() and value.strip():
                        years.setdefault(year, {})[name.strip()] = number(value)
    items = []
    for key, (english, french) in SUBGROUPS.items():
        series = {year: values[key] for year, values in sorted(years.items()) if key in values}
        if len(series) < len(years):
            raise SystemExit(f"sub-group missing years: {key}")
        items.append({"id": key, "name": english, "fr": french, "years": series})
    return add_dishes({"items": items})


def docx_rows(blob: bytes) -> list[list[str]]:
    import zipfile
    xml = zipfile.ZipFile(io.BytesIO(blob)).read("word/document.xml").decode("utf-8")
    rows = []
    for tr in re.findall(r"<w:tr[ >].*?</w:tr>", xml, re.S):
        rows.append([re.sub(r"\s+", " ", "".join(re.findall(r"<w:t[^>]*>([^<]*)</w:t>", tc))).strip()
                     for tc in re.findall(r"<w:tc>.*?</w:tc>", tr, re.S)])
    return rows


def city_years() -> dict[str, dict[int, float]]:
    """Annual average index per city: 2017 = 100 by definition, then 2020 to 2025."""
    result: dict[str, dict[int, float]] = {name: {2017: 100.0} for name in CITIES}
    lookup = {name.lower().replace("-", " "): name for name in CITIES}
    for year, url in ANNUAL_NOTES.items():
        rows = docx_rows(fetch(url))
        start = next(i for i, r in enumerate(rows) if r and r[0] == "Villes")
        for row in rows[start:]:
            key = row[0].lower().replace("-", " ") if row else ""
            if key in lookup and len(row) >= 7:
                result[lookup[key]][year - 1] = number(row[4])
                result[lookup[key]][year] = number(row[5])
    return result


def project(lon: float, lat: float) -> tuple[float, float]:
    """Equirectangular projection scaled for Morocco's latitude; y grows southward."""
    k = math.cos(math.radians(29))
    return (lon + 17.5) * k * 40, (36.2 - lat) * 40


def outline() -> dict:
    """Morocco's outline, including its southern provinces, as one merged SVG path."""
    from shapely.geometry import shape
    from shapely.ops import unary_union
    features = json.loads(NATURAL_EARTH.read_text(encoding="utf-8"))["features"]
    parts = [shape(f["geometry"]) for f in features if f["properties"].get("ADM0_A3") in ("MAR", "SAH")]
    merged = unary_union([part.buffer(0.01) for part in parts]).buffer(-0.01)
    polygons = list(merged.geoms) if merged.geom_type == "MultiPolygon" else [merged]
    path, xs, ys = [], [], []
    for polygon in polygons:
        points = [project(lon, lat) for lon, lat in polygon.exterior.coords]
        xs += [p[0] for p in points]
        ys += [p[1] for p in points]
        path.append("M" + "L".join(f"{x:.1f},{y:.1f}" for x, y in points) + "Z")
    return {"d": "".join(path), "width": round(max(xs) + 10), "height": round(max(ys) + 10)}


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    series = national()
    city_rows = cities()
    for city in city_rows:
        city["x"], city["y"] = (round(v, 1) for v in project(city["lon"], city["lat"]))
    shape = outline()
    history = city_years()
    for city, name in zip(city_rows, CITIES):
        city["years"] = {**{str(y): v for y, v in sorted(history[name].items())},
                         CITY_NOTE_MONTH[:4]: city.pop("yearToDate")}
    food = subgroups()
    (OUT / "national.json").write_text(json.dumps({
        "source": "HCP, Indice des prix à la consommation (base 100: 2017), mensuel",
        "ramadanStart": RAMADAN_START, "months": series}, ensure_ascii=False), encoding="utf-8")
    (OUT / "cities.json").write_text(json.dumps({
        "source": "HCP, note IPC, évolution par ville", "month": CITY_NOTE_MONTH,
        "map": shape, "cities": city_rows}, ensure_ascii=False), encoding="utf-8")
    (OUT / "food.json").write_text(json.dumps({
        "source": "HCP, IPC annuel, produits alimentaires et boissons non alcoolisées (parties 1 à 4)",
        **food}, ensure_ascii=False), encoding="utf-8")
    print(f"food: {len(food['items'])} groups; harira {food['harira']['years'][-1]}")
    print("city years:", sorted(city_rows[0]["years"]))
    print(f"national: {series[0]['month']} to {series[-1]['month']} ({len(series)} months)")
    print(f"cities: {len(city_rows)} for {CITY_NOTE_MONTH}; map {shape['width']}x{shape['height']}")


if __name__ == "__main__":
    main()
