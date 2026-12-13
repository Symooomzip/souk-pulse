"""Ten Moroccan dishes for four people, priced with a shopping basket.

Two sources are put together here:
1. PRICES: what one kilo, litre or piece costs a shopper at the end of 2026. Where the press published
   a price, its source is given. Everything marked "estimate" is our own figure, to be corrected.
2. The HCP annual consumer price index by food sub-group (2017 = 100), which tells how much of
   today's cost is new since 2017. HCP's last full year is 2025.

The quantities are our own home recipes. Gas, water and salt are left out.

build_data.py calls add_dishes() after downloading. Run this file on its own to recompute the
dishes after changing a price or a recipe, without downloading anything:  python pipeline/dishes.py
"""
import json
from pathlib import Path

MEAT, CHICKEN, FISH = "Viandes fraîches", "Volaille et lapin", "Poissons frais"
VEG, PULSES, GRAIN = "Legumes frais", "Légumineuses sèches", "Produits à base de céréale"
HERBS, OIL, EGGS, DRIED = "Autres plantes aromatiques", "Huiles", "Œufs", "Fruits secs"
CITRUS, JARRED, DAIRY, SUGAR = "Agrumes", "Légumes en conserve", "Produits laitiers", "Sucres"

BUTCHER = "Le360, 28 Nov 2026, Casablanca retail"
WHOLESALE = "estimate, from Casa Prestations wholesale prices (Médias24, 9 Dec 2026) plus the shop's margin"
PULSE = "estimate, from Casablanca wholesale prices (Le360, 13 Dec 2025) plus the shop's margin"
GUESS = "estimate"

# what it is: (DH, unit, source)
PRICES = {
    "lamb": (140, "kg", BUTCHER),                       # 130 to 150
    "beef": (120, "kg", BUTCHER),
    "chicken": (22, "kg", "Le360, 22 Nov 2026, retail, live weight"),
    "sardines": (18, "kg", "Le360, 27 Oct 2026, Marrakech"),
    "eggs": (1.2, "piece", "Le360, 25 Aug 2026"),
    "tomatoes": (8.5, "kg", "Minister of Agriculture, 30 Nov 2026 (AgriMaroc), Casablanca"),
    "onions": (9, "kg", WHOLESALE), "carrots": (4, "kg", WHOLESALE), "potatoes": (7, "kg", WHOLESALE),
    "courgettes": (9, "kg", WHOLESALE), "aubergines": (6, "kg", WHOLESALE), "pumpkin": (6, "kg", WHOLESALE),
    "cabbage": (4, "kg", WHOLESALE), "turnips": (5, "kg", GUESS), "peppers": (10, "kg", GUESS),
    "celery": (2, "bunch", GUESS), "garlic": (1.5, "head", GUESS), "lemons": (12, "kg", GUESS),
    "lentils": (15, "kg", PULSE), "chickpeas": (18, "kg", PULSE), "white beans": (20, "kg", PULSE),
    "split fava beans": (18, "kg", PULSE),
    "olive oil": (50, "litre", "AgriMaroc, 10 Nov 2026, 40 to 50 at the mill"),
    "table oil": (18, "litre", GUESS), "smen": (120, "kg", GUESS), "butter": (100, "kg", GUESS),
    "almonds": (100, "kg", "Le360, 15 Feb 2026, 90 to 120"),
    "prunes": (70, "kg", GUESS), "dates": (35, "kg", GUESS), "sesame": (50, "kg", "Le360, 15 Feb 2026, 40 to 70"),
    "couscous": (14, "kg", "Marjane leaflet, 22 Oct to 15 Nov 2026"), "flour": (5.6, "kg", "Marjane leaflet, 22 Oct to 15 Nov 2026"),
    "fine semolina": (10, "kg", GUESS), "vermicelli": (18, "kg", GUESS), "warqa": (30, "kg", GUESS), "bread": (1.5, "piece", GUESS),
    "lben": (10, "litre", GUESS), "olives": (30, "kg", GUESS), "preserved lemons": (2, "piece", GUESS),
    "herbs": (2, "bunch", GUESS), "spices": (1, "DH", GUESS), "icing sugar": (12, "kg", GUESS),
}

# id, name, Arabic name, one line about it, [(group, label, {what: how much})]
DISHES = [
    ("harira", "Harira", "الحريرة", "Ramadan's soup, with dates and eggs served beside it.", [
        (MEAT, "Beef", {"beef": .2}), (VEG, "Tomatoes, onion, celery", {"tomatoes": .8, "onions": .15, "celery": 1}),
        (DRIED, "Dates on the side", {"dates": .12}), (HERBS, "Coriander, parsley, spices", {"herbs": 2, "spices": 2}),
        (PULSES, "Lentils and chickpeas", {"lentils": .1, "chickpeas": .1}), (EGGS, "Boiled eggs", {"eggs": 4}),
        (GRAIN, "Flour and vermicelli", {"flour": .1, "vermicelli": .06}), (OIL, "Oil and smen", {"table oil": .03, "smen": .015})]),
    ("couscous", "Couscous with seven vegetables", "كسكس بسبع خضار", "Friday's dish, steamed semolina under meat and vegetables, with a bowl of lben.", [
        (MEAT, "Beef", {"beef": .7}),
        (VEG, "Seven vegetables", {"carrots": .5, "turnips": .4, "courgettes": .5, "pumpkin": .5, "cabbage": .5, "tomatoes": .3, "onions": .4}),
        (GRAIN, "Couscous semolina", {"couscous": .8}), (OIL, "Oil and smen", {"table oil": .06, "smen": .03}), (DAIRY, "Lben on the side", {"lben": 1}),
        (PULSES, "Chickpeas", {"chickpeas": .1}), (HERBS, "Saffron, ginger, coriander", {"herbs": 1, "spices": 4})]),
    ("prunes", "Lamb tagine with prunes", "طاجين اللحم بالبرقوق", "The wedding tagine: lamb, sweet prunes, fried almonds and sesame.", [
        (MEAT, "Lamb", {"lamb": 1}), (DRIED, "Prunes, almonds, sesame", {"prunes": .25, "almonds": .1, "sesame": .02}),
        (VEG, "Onions", {"onions": .5}), (HERBS, "Saffron, cinnamon, ginger", {"spices": 6}), (OIL, "Oil and smen", {"table oil": .05, "smen": .02}),
        (GRAIN, "Bread on the side", {"bread": 4})]),
    ("lemon", "Chicken with preserved lemon", "دجاج بالحامض المصير والزيتون", "Chicken in a golden sauce, with olives and lemons kept in salt.", [
        (CHICKEN, "Chicken", {"chicken": 2}), (JARRED, "Olives", {"olives": .2}), (VEG, "Onions and garlic", {"onions": .4, "garlic": 1}),
        (OIL, "Olive oil", {"olive oil": .06}), (CITRUS, "Preserved lemon", {"preserved lemons": 2}),
        (HERBS, "Saffron, ginger, coriander", {"herbs": 1, "spices": 4}), (GRAIN, "Bread on the side", {"bread": 4})]),
    ("rfissa", "Rfissa", "الرفيسة", "Chicken and lentils over torn msemen, cooked for new mothers.", [
        (CHICKEN, "Chicken", {"chicken": 2}), (GRAIN, "Torn msemen", {"flour": .5, "fine semolina": .3}),
        (HERBS, "Fenugreek, ras el hanout", {"spices": 8}), (PULSES, "Lentils", {"lentils": .2}), (VEG, "Onions", {"onions": .7}),
        (OIL, "Oil and smen", {"table oil": .08, "smen": .02})]),
    ("pastilla", "Chicken pastilla", "بسطيلة بالدجاج", "A crisp pie of chicken, eggs and almonds, under sugar and cinnamon.", [
        (CHICKEN, "Chicken", {"chicken": 1.8}), (DRIED, "Almonds", {"almonds": .25}), (EGGS, "Eggs", {"eggs": 6}), (GRAIN, "Warqa pastry", {"warqa": .4}),
        (OIL, "Oil and butter", {"table oil": .05, "butter": .1}), (HERBS, "Cinnamon, saffron, parsley", {"herbs": 1, "spices": 6}),
        (VEG, "Onions", {"onions": .6}), (SUGAR, "Icing sugar", {"icing sugar": .05})]),
    ("bissara", "Bissara", "البيصارة", "Winter breakfast: dried fava beans, olive oil, cumin and bread.", [
        (PULSES, "Split fava beans", {"split fava beans": .4}), (GRAIN, "Bread on the side", {"bread": 4}), (OIL, "Olive oil", {"olive oil": .08}),
        (HERBS, "Cumin, paprika", {"spices": 1.5})]),
    ("loubia", "Loubia", "اللوبيا", "White beans in a tomato sauce, the cheap lunch everyone loves.", [
        (PULSES, "White beans", {"white beans": .4}), (VEG, "Tomatoes, onion, garlic", {"tomatoes": .4, "onions": .15, "garlic": .7}),
        (GRAIN, "Bread on the side", {"bread": 4}), (OIL, "Olive oil", {"olive oil": .06}), (HERBS, "Cumin, paprika, parsley", {"herbs": 1, "spices": 1.5})]),
    ("zaalouk", "Zaalouk", "زعلوك", "Aubergines and tomatoes cooked down to a soft salad.", [
        (VEG, "Aubergines and tomatoes", {"aubergines": 1, "tomatoes": .6, "garlic": .7}), (OIL, "Olive oil", {"olive oil": .06}),
        (GRAIN, "Bread on the side", {"bread": 4}), (HERBS, "Cumin, paprika, coriander", {"herbs": 1, "spices": 1.5})]),
    ("sardines", "Sardine tagine", "طاجين السردين", "Sardines in chermoula, over tomatoes, peppers and potatoes.", [
        (FISH, "Sardines", {"sardines": 1}), (VEG, "Tomatoes, peppers, potatoes", {"tomatoes": .4, "peppers": .2, "potatoes": .4}),
        (HERBS, "Chermoula herbs and spices", {"herbs": 2, "spices": 1.5}), (OIL, "Olive oil", {"olive oil": .06}),
        (GRAIN, "Bread on the side", {"bread": 4}), (CITRUS, "Lemon", {"lemons": .12})]),
]


def add_dishes(food: dict) -> dict:
    prices = {item["id"]: {str(y): v for y, v in item["years"].items()} for item in food["items"]}
    names = {item["id"]: item["name"] for item in food["items"]}
    years = sorted(next(iter(prices.values())))
    last = years[-1]
    food["dishes"] = []
    for key, name, arabic, about, recipe in DISHES:
        today = {g: sum(q * PRICES[what][0] for what, q in basket.items()) for g, _, basket in recipe}
        was = {g: cost * 100 / prices[g][last] for g, cost in today.items()}       # the same basket at 2017 prices
        total = sum(was.values())
        food["dishes"].append({
            "id": key, "name": name, "arabic": arabic, "about": about,
            "today": round(sum(today.values()), 2), "in2017": round(total, 2),
            # weight: share of the cost in 2017, so that weight x index gives the cost since
            "ingredients": [{"group": g, "weight": round(was[g] / total, 5), "cost": round(today[g], 2), "label": label, "name": names[g],
                             "basket": [{"what": w, "quantity": q, "unit": PRICES[w][1], "price": PRICES[w][0],
                                         "estimate": PRICES[w][2].startswith(GUESS)} for w, q in basket.items()],
                             "years": prices[g]} for g, label, basket in recipe],
            "years": [{"year": int(y), "index": round(sum(was[g] / total * prices[g][y] for g in was), 1)} for y in years],
        })
    harira = food["dishes"][0]          # the 3D journey on the first page tells the harira's story
    food["harira"] = {"ingredients": harira["ingredients"], "years": harira["years"]}
    return food


if __name__ == "__main__":
    path = Path(__file__).resolve().parent.parent / "public" / "data" / "food.json"
    food = add_dishes(json.loads(path.read_text(encoding="utf-8")))
    path.write_text(json.dumps(food, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    for d in sorted(food["dishes"], key=lambda d: -d["today"]):
        print(f'{d["name"]:32} {d["today"]:7.2f} DH today, {d["in2017"]:7.2f} in 2017, index {d["years"][-1]["index"]}')
