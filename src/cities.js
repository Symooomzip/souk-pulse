const SVG = "http://www.w3.org/2000/svg";
const el = (name, attrs = {}, parent) => {
  const node = document.createElementNS(SVG, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (parent) parent.appendChild(node);
  return node;
};
const pct = (v) => `+${(v - 100).toFixed(1)}%`;

/* Chapter 4: every city's yearly index, one highlighted. */
export function mountCities(data, national) {
  const box = document.getElementById("city-chart");
  const chips = document.getElementById("city-chips");
  const lede = document.getElementById("city-lede");
  const cities = [...data.cities].sort((a, b) => a.name.localeCompare(b.name, "fr"));
  const years = Object.keys(cities[0].years).map(Number);

  // national all-items yearly average, for reference
  const byYear = {};
  for (const m of national.months) (byYear[m.month.slice(0, 4)] ??= []).push(m.all);
  const nationalYears = years.map((y) => [y, byYear[y].reduce((a, b) => a + b, 0) / byYear[y].length]);

  const W = 1000;
  const H = 420;
  const M = { top: 20, right: 170, bottom: 40, left: 48 };
  const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, role: "img" }, box);
  const x = (y) => M.left + ((y - years[0]) / (years.at(-1) - years[0])) * (W - M.left - M.right);
  const all = cities.flatMap((c) => Object.values(c.years));
  const yMax = Math.ceil(Math.max(...all) / 5) * 5;
  const y = (v) => M.top + (1 - (v - 100) / (yMax - 100)) * (H - M.top - M.bottom);

  const grid = el("g", { class: "grid" }, svg);
  const axis = el("g", { class: "axis" }, svg);
  for (let v = 100; v <= yMax; v += 5) {
    el("line", { x1: M.left, x2: W - M.right, y1: y(v), y2: y(v) }, grid);
    el("text", { x: M.left - 10, y: y(v) + 4, "text-anchor": "end" }, axis).textContent = v;
  }
  for (const yr of years) {
    el("text", { x: x(yr), y: H - M.bottom + 24, "text-anchor": "middle" }, axis).textContent = yr === 2026 ? "2026*" : yr;
  }

  // dashed for the unpublished 2018-2019 stretch, solid after
  const path = (points) => points.map(([yr, v], i) => `${i ? "L" : "M"}${x(yr).toFixed(1)},${y(v).toFixed(1)}`).join("");
  const split = (series) => {
    const pts = series;
    return { gap: path(pts.slice(0, 2)), rest: path(pts.slice(1)) };
  };

  const others = el("g", { class: "city-others" }, svg);
  const lines = new Map();
  for (const c of cities) {
    const pts = years.map((yr) => [yr, c.years[yr]]);
    const { gap, rest } = split(pts);
    const g = el("g", { class: "city-line" }, others);
    el("path", { d: gap, class: "gap" }, g);
    el("path", { d: rest, class: "solid" }, g);
    lines.set(c.name, { g, pts });
  }
  const nat = split(nationalYears);
  const natG = el("g", { class: "national-line" }, svg);
  el("path", { d: nat.gap, class: "gap" }, natG);
  el("path", { d: nat.rest }, natG);
  const natEnd = nationalYears.at(-1);
  el("text", { class: "national-label", x: x(natEnd[0]) + 10, y: y(natEnd[1]) + 4 }, svg).textContent = `Morocco ${pct(natEnd[1])}`;

  const focus = el("g", { class: "city-focus" }, svg);

  const select = (name, fromUser = false) => {
    const c = cities.find((d) => d.name === name);
    chips.querySelectorAll("button").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.city === name)));
    focus.replaceChildren();
    const { pts } = lines.get(name);
    const { gap, rest } = split(pts);
    el("path", { d: gap, class: "gap" }, focus);
    el("path", { d: rest, class: "solid" }, focus);
    pts.forEach(([yr, v], i) => {
      el("circle", { cx: x(yr), cy: y(v), r: 5 }, focus);
      if (i > 0 && i < pts.length - 1) el("text", { class: "point-label", x: x(yr), y: y(v) - 12, "text-anchor": "middle" }, focus).textContent = v.toFixed(1).replace(/\.0$/, "");
    });
    const end = pts.at(-1);
    let labelY = y(end[1]) + 5;
    const natY = y(natEnd[1]) + 4;
    if (Math.abs(labelY - natY) < 20) labelY = labelY >= natY ? natY + 20 : natY - 20;
    el("text", { class: "focus-label", x: x(end[0]) + 10, y: labelY }, focus).textContent = `${c.name} ${pct(end[1])}`;
    const rank = [...cities].sort((a, b) => b.years[2026] - a.years[2026]).findIndex((d) => d.name === name) + 1;
    const ord = (n) => `${n}${n % 10 === 1 && n !== 11 ? "st" : n % 10 === 2 && n !== 12 ? "nd" : n % 10 === 3 && n !== 13 ? "rd" : "th"}`;
    const place = rank === 1 ? "the biggest rise of the 18 cities"
      : rank === 18 ? "the smallest rise of the 18 cities"
      : rank <= 9 ? `the ${ord(rank)} biggest rise of the 18 cities`
      : `the ${ord(19 - rank)} smallest rise of the 18 cities`;
    lede.textContent = `${c.name} (${c.arabic}): prices are ${(c.years[2026] - 100).toFixed(1)}% above 2017 so far this year, ${place}.`;
    svg.setAttribute("aria-label", `Yearly price index for ${c.name}, ${years[0]} to ${years.at(-1)}, against the other cities`);
    if (fromUser) chips.querySelector(`[data-city="${CSS.escape(name)}"]`)?.focus();
  };

  for (const c of cities) {
    const b = document.createElement("button");
    b.type = "button";
    b.role = "radio";
    b.dataset.city = c.name;
    b.textContent = c.name;
    b.addEventListener("click", () => select(c.name));
    chips.appendChild(b);
  }
  chips.addEventListener("keydown", (e) => {
    if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
    const buttons = [...chips.querySelectorAll("button")];
    const i = buttons.findIndex((b) => b.getAttribute("aria-checked") === "true");
    const next = buttons[(i + (e.key === "ArrowRight" ? 1 : buttons.length - 1)) % buttons.length];
    select(next.dataset.city, true);
    e.preventDefault();
  });

  select("Casablanca");
  return select;
}
