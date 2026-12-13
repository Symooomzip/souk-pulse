import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import { mountDearer } from "./dearer.js";
import { mountHarira } from "./harira.js";
import { mountCities } from "./cities.js";
import { spice, spiceDefs } from "./spice-flat.js";
import { mountZelligeAccent } from "./zellige-accent.js";
import { mountZelligeWall } from "./zellige-wall.js";

gsap.registerPlugin(ScrollTrigger);

const SVG = "http://www.w3.org/2000/svg";
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August",
  "September", "October", "November", "December"];

const el = (name, attrs = {}, parent) => {
  const node = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  if (parent) parent.appendChild(node);
  return node;
};
const pct = (index) => `+${(index - 100).toFixed(1)}%`;
const monthName = (key, long = false) => {
  const [year, month] = key.split("-").map(Number);
  return `${(long ? MONTHS_LONG : MONTHS)[month - 1]} ${year}`;
};

/* Colour by rise: saffron for the smallest, paprika for the largest. */
function heat(t) {
  const a = [244, 180, 26];
  const b = [217, 70, 31];
  return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(",")})`;
}

/* ---------------------------------------------------------------- the map */
async function drawMap() {
  const data = await (await fetch(`${import.meta.env.BASE_URL}data/cities.json`)).json();
  const svg = document.getElementById("map");
  const tag = document.getElementById("tag");
  const wrap = svg.parentElement;
  const { width, height, d } = data.map;
  svg.setAttribute("viewBox", `-20 -160 ${width + 40} ${height + 170}`);
  el("path", { class: "land", d }, svg);

  const cities = [...data.cities];
  const rises = cities.map((c) => c.index - 100);
  const lo = Math.min(...rises);
  const hi = Math.max(...rises);
  const HEIGHT_PER_POINT = 2.8;
  const SIZE = 1.16;                              // of a dish and its heap
  const W = 24.5;                                 // half width of a dish
  spiceDefs(svg);

  // neighbours are slid apart a little, so no dish hides another
  const APART = 42;
  const spots = new Map(cities.map((c) => [c, { x: c.x, y: c.y }]));
  for (let round = 0; round < 60; round++) for (const a of spots.values()) for (const b of spots.values()) {
    const dx = a.x - b.x, dy = a.y - b.y, far = Math.hypot(dx, dy);
    if (a === b || far >= APART) continue;
    const k = (APART - far) / far / 2;
    a.x += dx * k; a.y += dy * k; b.x -= dx * k; b.y -= dy * k;
  }

  const labelled = { Dakhla: "left", "Laâyoune": "left", Guelmim: "right", Agadir: "left",
    Marrakech: "left", Casablanca: "left", Oujda: "right", Tanger: "left", Errachidia: "right" };

  const nudged = { Casablanca: -12, Marrakech: 7 };          // clear of the next dish

  const cones = [];
  for (const city of [...cities].sort((a, b) => spots.get(a).y - spots.get(b).y)) {
    const rise = city.index - 100;
    const h = rise * HEIGHT_PER_POINT;
    const t = (rise - lo) / (hi - lo || 1);
    const { x, y } = spots.get(city);
    const g = el("g", {
      class: "cone", tabindex: "0", role: "img",
      "aria-label": `${city.name}: prices ${pct(city.index)} since 2017, ${city.monthChange >= 0 ? "+" : ""}${city.monthChange}% in the last month`,
    }, svg);
    const drawing = el("g", { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${SIZE})` }, g);
    drawing.innerHTML = spice(cones.length, h / SIZE, heat(t));
    const body = drawing.querySelector(".pile");
    el("rect", { class: "hit", x: x - W, y: y - h - 6, width: W * 2, height: h + 20 }, g);
    if (labelled[city.name]) {
      const left = labelled[city.name] === "left";
      el("text", { class: "label", x: left ? x - W - 5 : x + W + 5, y: y + 4 + (nudged[city.name] ?? 0), "text-anchor": left ? "end" : "start" }, svg)
        .textContent = city.name;
    }
    cones.push({ city, g, body, h, y });

    const show = () => {
      cones.forEach((c) => c.g.classList.toggle("on", c.g === g));
      const box = g.querySelector(".body").getBoundingClientRect();
      const frame = wrap.getBoundingClientRect();
      tag.innerHTML = `
        <div class="city"><span>${city.name}</span><span lang="ar" dir="rtl">${city.arabic}</span></div>
        <div class="rise">${pct(city.index)}</div>
        <div class="note">since 2017 · ${city.monthChange >= 0 ? "+" : ""}${city.monthChange.toFixed(1)}% in ${monthName(data.month, true)}</div>`;
      tag.hidden = false;
      const half = tag.offsetWidth / 2 + 10, middle = box.left + box.width / 2;      // keep it on the screen
      tag.style.left = `${Math.max(half, Math.min(document.documentElement.clientWidth - half, middle)) - frame.left}px`;
      tag.style.top = `${box.top - frame.top}px`;
    };
    const hide = () => { g.classList.remove("on"); tag.hidden = true; };
    g.addEventListener("pointerenter", show);
    g.addEventListener("pointerleave", hide);
    g.addEventListener("focus", show);
    g.addEventListener("blur", hide);
    g.addEventListener("click", () => {
      show();
      window.dispatchEvent(new CustomEvent("souk:city", { detail: city.name }));
    });
  }

  // Bring labels above the cones.
  svg.querySelectorAll(".label").forEach((label) => svg.appendChild(label));

  // Biggest and smallest rise, as two cardboard tags.
  const sorted = [...cities].sort((a, b) => b.index - a.index);
  const top = sorted[0];
  const bottom = sorted[sorted.length - 1];
  document.getElementById("extremes").innerHTML = `
    <div><dt>Biggest rise</dt><dd>${pct(top.index)}<small>${top.name}</small></dd></div>
    <div><dt>Smallest rise</dt><dd>${pct(bottom.index)}<small>${bottom.name}</small></dd></div>`;
  document.getElementById("map-source").textContent =
    `All consumer prices, ${monthName(data.month, true)}, against the 2017 average. Source: HCP.`;

  // One orchestrated moment: the cones pour up from south to north.
  const mm = gsap.matchMedia();
  mm.add("(prefers-reduced-motion: no-preference)", () => {
    const order = [...cones].sort((a, b) => b.y - a.y).map((c) => c.body);
    const tl = gsap.timeline({ scrollTrigger: { trigger: svg, start: "top 75%", once: true } });
    tl.from(order, { scaleY: 0, transformOrigin: "50% 100%", duration: 0.9, ease: "back.out(1.6)", stagger: 0.07 }, 0.2);
    tl.from(".extremes div", { y: 16, opacity: 0, duration: 0.6, stagger: 0.12 }, 1.2);
  });
}

/* ---------------------------------------------------------- food line chart */
async function drawChart() {
  const data = await (await fetch(`${import.meta.env.BASE_URL}data/national.json`)).json();
  const months = data.months;
  const box = document.getElementById("chart");
  const W = 1000;
  const H = 440;
  const M = { top: 30, right: 110, bottom: 64, left: 48 };
  const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, role: "img",
    "aria-label": `Food and other prices in Morocco, ${monthName(months[0].month)} to ${monthName(months.at(-1).month)}, index 2017 = 100` }, box);

  const n = months.length;
  const x = (i) => M.left + (i / (n - 1)) * (W - M.left - M.right);
  const values = months.flatMap((m) => [m.food, m.nonFood]);
  const yMin = 95;
  const yMax = Math.ceil(Math.max(...values) / 5) * 5 + 5;
  const y = (v) => M.top + (1 - (v - yMin) / (yMax - yMin)) * (H - M.top - M.bottom);
  const indexOf = (dateKey) => {
    const [yy, mm, dd] = dateKey.split("-").map(Number);
    const first = months[0].month.split("-").map(Number);
    return (yy - first[0]) * 12 + (mm - first[1]) + (dd - 1) / 30;
  };

  // Ramadan bands and crescents
  const bands = el("g", {}, svg);
  for (const start of data.ramadanStart) {
    const i0 = indexOf(start);
    if (i0 < 0 || i0 > n - 1) continue;
    const x0 = x(i0);
    const x1 = x(Math.min(i0 + 1, n - 1));
    const cx = (x0 + x1) / 2;
    el("line", { class: "ramadan-line", x1: cx, x2: cx, y1: M.top + 4, y2: H - M.bottom }, bands);
    const cy = M.top - 6;
    el("path", { class: "crescent", d: `M${cx + 3},${cy - 7} A7,7 0 1,0 ${cx + 3},${cy + 7} A9.5,9.5 0 0,1 ${cx + 3},${cy - 7} Z` }, bands);
  }

  // grid and axes
  const grid = el("g", { class: "grid" }, svg);
  const axis = el("g", { class: "axis" }, svg);
  for (let v = 100; v <= yMax; v += 10) {
    el("line", { x1: M.left, x2: W - M.right, y1: y(v), y2: y(v) }, grid);
    el("text", { x: M.left - 10, y: y(v) + 4, "text-anchor": "end" }, axis).textContent = v;
  }
  months.forEach((m, i) => {
    if (m.month.endsWith("-01")) {
      el("text", { x: x(i), y: H - M.bottom + 20, "text-anchor": "middle" }, axis).textContent = m.month.slice(0, 4);
    }
  });

  const pathFor = (key) => months.map((m, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(m[key]).toFixed(1)}`).join("");
  const other = el("path", { class: "line other", d: pathFor("nonFood") }, svg);
  const food = el("path", { class: "line food", d: pathFor("food") }, svg);

  const last = months.at(-1);
  el("text", { class: "end-label", x: W - M.right + 10, y: y(last.food) + 5, fill: "#b3361a" }, svg).textContent = `Food ${pct(last.food)}`;
  el("text", { class: "end-label", x: W - M.right + 10, y: y(last.nonFood) + 5, fill: "#14206b" }, svg).textContent = `Other ${pct(last.nonFood)}`;

  // the peak, written like a price tag
  let peak = 0;
  months.forEach((m, i) => { if (m.food > months[peak].food) peak = i; });
  const peakGroup = el("g", { class: "peak" }, svg);
  el("circle", { cx: x(peak), cy: y(months[peak].food), r: 5 }, peakGroup);
  el("text", { x: x(peak) - 12, y: y(months[peak].food) - 14, "text-anchor": "end" }, peakGroup)
    .textContent = `Peak ${pct(months[peak].food)}, ${monthName(months[peak].month)}`;

  // hover: crosshair and tooltip
  const hoverLine = el("line", { class: "hover-line", y1: M.top, y2: H - M.bottom, visibility: "hidden" }, svg);
  const dotFood = el("circle", { class: "hover-dot", r: 5, fill: "#d9461f", visibility: "hidden" }, svg);
  const dotOther = el("circle", { class: "hover-dot", r: 5, fill: "#14206b", visibility: "hidden" }, svg);
  const tip = document.createElement("div");
  tip.className = "chart-tip";
  tip.hidden = true;
  box.appendChild(tip);
  const hit = el("rect", { x: M.left, y: M.top, width: W - M.left - M.right, height: H - M.top - M.bottom, fill: "transparent" }, svg);
  const move = (event) => {
    const r = svg.getBoundingClientRect();
    const sx = ((event.clientX - r.left) / r.width) * W;
    const i = Math.max(0, Math.min(n - 1, Math.round(((sx - M.left) / (W - M.left - M.right)) * (n - 1))));
    const m = months[i];
    for (const [node, attrs] of [[hoverLine, { x1: x(i), x2: x(i) }], [dotFood, { cx: x(i), cy: y(m.food) }], [dotOther, { cx: x(i), cy: y(m.nonFood) }]]) {
      for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
      node.setAttribute("visibility", "visible");
    }
    tip.innerHTML = `${monthName(m.month, true)}<br>Food <b>${m.food.toFixed(1)}</b> · Other <b>${m.nonFood.toFixed(1)}</b>`;
    tip.style.left = `${(x(i) / W) * r.width}px`;
    tip.style.top = `${(y(Math.max(m.food, m.nonFood)) / H) * r.height}px`;
    tip.hidden = false;
  };
  hit.addEventListener("pointermove", move);
  hit.addEventListener("pointerleave", () => {
    [hoverLine, dotFood, dotOther].forEach((node) => node.setAttribute("visibility", "hidden"));
    tip.hidden = true;
  });

  document.getElementById("chart-source").textContent =
    `Index, 2017 average = 100. Crescents mark the start of Ramadan. Source: HCP consumer price index, ${monthName(months[0].month)} to ${monthName(last.month)}.`;

  // The lines draw once when the chart scrolls into view, then the peak tag appears.
  const mm = gsap.matchMedia();
  mm.add("(prefers-reduced-motion: no-preference)", () => {
    const tl = gsap.timeline({ scrollTrigger: { trigger: box, start: "top 70%", once: true } });
    for (const line of [other, food]) {
      const length = line.getTotalLength();
      gsap.set(line, { strokeDasharray: length, strokeDashoffset: length });
      tl.to(line, { strokeDashoffset: 0, duration: 2.2, ease: "power1.inOut" }, 0);
    }
    gsap.set(peakGroup, { opacity: 0 });
    tl.to(peakGroup, { opacity: 1, duration: 0.4 }, 1.6);
  });
}

const load = async (name) => (await fetch(`${import.meta.env.BASE_URL}data/${name}.json`)).json();

// The 3D journey needs WebGL and motion; otherwise the flat map opens the page.
const webglAvailable = () => {
  try {
    const c = document.createElement("canvas");
    return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl")));
  } catch {
    return false;
  }
};
const use3d = webglAvailable() && !matchMedia("(prefers-reduced-motion: reduce)").matches;
document.documentElement.classList.toggle("has-3d", use3d);
if (!use3d) document.getElementById("journey").remove();

drawMap();
mountZelligeAccent(document.getElementById("explore"));
drawChart();
Promise.all([load("cities"), load("national"), load("food")]).then(([cities, national, food]) => {
  if (use3d) import("./journey.js").then(({ mountJourney }) => { mountJourney({ cities, food }); ScrollTrigger.refresh(); });
  mountDearer(food, national);
  mountZelligeWall(document.querySelector(".chapter.blue"));
  mountHarira(food);
  const selectCity = mountCities(cities, national);
  window.addEventListener("souk:city", (event) => selectCity(event.detail));
  ScrollTrigger.refresh();
});
