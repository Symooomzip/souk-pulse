import { gsap } from "gsap";
import { webgl } from "./device.js";
import { DISHES } from "./dishes.js";
import { mountTagineSlider } from "./tagine-slider.js";

const SVG = "http://www.w3.org/2000/svg";
const el = (name, attrs = {}, parent) => {
  const node = document.createElementNS(SVG, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (parent) parent.appendChild(node);
  return node;
};
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

const dirhams = (v) => (v < 10 ? (Math.round(v * 2) / 2).toString().replace(".", ",") : String(Math.round(v)));   // to the half dirham under 10
const percent = (v) => (Math.round(v) === 0 ? "0%" : `${v > 0 ? "+" : "−"}${Math.abs(v).toFixed(0)}%`);

// Soup tones; every layer is also labelled by name, so colour is never the only key.
const TONES = ["#8c2f1c", "#e05a2b", "#5b3a22", "#2f8a4e", "#c98a2e", "#f3e1a8", "#e9c77b", "#a8861a"];

/* The flat drawing, for browsers without WebGL: every dish as layers in a bowl. */
function flatDish(figure) {
  let draw = null;
  return {
    load(dish) { draw = flatBowl(figure, dish.ingredients); },
    draw(year, animate) { draw(year, animate); },
    describe(text) { figure.querySelector("svg").setAttribute("aria-label", text); },
  };
}
function flatBowl(figure, ingredients) {
  figure.replaceChildren();
  const W = 720;
  const H = 470;
  const svg = el("svg", { viewBox: `-110 0 ${W + 110} ${H}`, role: "img" }, figure);

  // bowl geometry: rim from x 40 to 400 at y 120, bottom at y 400
  const RIM_Y = 120;
  const BOTTOM = 392;
  const interior = `M44,${RIM_Y} C44,300 120,${BOTTOM} 222,${BOTTOM} C324,${BOTTOM} 400,300 400,${RIM_Y} Z`;
  const defs = el("defs", {}, svg);
  const clip = el("clipPath", { id: "soup-clip" }, defs);
  el("path", { d: interior }, clip);

  // foot and body
  el("path", { class: "bowl-foot", d: `M170,${BOTTOM + 4} L160,${BOTTOM + 30} L284,${BOTTOM + 30} L274,${BOTTOM + 4} Z` }, svg);
  el("path", { class: "bowl-body", d: `M30,${RIM_Y} C30,318 118,${BOTTOM + 12} 222,${BOTTOM + 12} C326,${BOTTOM + 12} 414,318 414,${RIM_Y} Z` }, svg);
  el("path", { class: "bowl-inside", d: interior }, svg);
  const soup = el("g", { "clip-path": "url(#soup-clip)" }, svg);

  const UNIT = 1.6;            // pixels per index point of weighted cost; 2017 = 160 px of soup
  const bands = ingredients.map((ing, i) => ({
    ing, rect: el("rect", { x: 30, width: 400, fill: TONES[i % TONES.length] }, soup),
  }));
  el("ellipse", { class: "bowl-rim", cx: 222, cy: RIM_Y, rx: 186, ry: 16 }, svg);

  const baseLine = el("line", { class: "base-line", x1: -8, x2: 396, y1: BOTTOM - 100 * UNIT, y2: BOTTOM - 100 * UNIT }, svg);
  el("text", { class: "base-label", x: -14, y: BOTTOM - 100 * UNIT + 5, "text-anchor": "end" }, svg).textContent = "2017 level";
  void baseLine;

  const labels = el("g", { class: "layer-labels" }, svg);
  const labelNodes = bands.map(() => ({
    line: el("polyline", { class: "leader" }, labels),
    text: el("text", { class: "layer-label", x: 432 }, labels),
  }));

  const draw = (year, animate) => {
    const duration = animate && !reduced() ? 0.6 : 0;
    let top = BOTTOM;
    const centres = [];
    bands.forEach(({ ing, rect }) => {
      const h = ing.weight * ing.years[year] * UNIT;
      top -= h;
      gsap.to(rect, { attr: { y: top, height: h + 0.5 }, duration, ease: "power2.out" });
      centres.push(top + h / 2);
    });
    // labels: keep 19 px apart, stacked from the soup surface downward
    const placed = [];
    centres.forEach((c, i) => placed.push({ i, want: c }));
    placed.sort((a, b) => a.want - b.want);
    let cursor = -Infinity;
    for (const p of placed) { p.y = Math.max(p.want, cursor + 22); cursor = p.y; }
    const overflow = cursor - (BOTTOM + 20);
    if (overflow > 0) placed.forEach((p) => { p.y -= overflow; });
    placed.forEach(({ i, want, y }) => {
      const { ing } = bands[i];
      const rise = ing.years[year] - 100;
      const node = labelNodes[i];
      node.text.textContent = `${ing.label} ${rise >= 0 ? "+" : "−"}${Math.abs(rise).toFixed(0)}%`;
      gsap.to(node.text, { attr: { y: y + 4 }, duration, ease: "power2.out" });
      gsap.to(node.line, { attr: { points: `378,${want} 410,${want} 426,${y}` }, duration, ease: "power2.out" });
    });
  };
  return draw;
}

/* The 3D dish, with the price of each layer listed beside it and a line from one to the other. */
function turnableDish(figure) {
  figure.classList.add("dish");
  const stage = document.createElement("div");
  stage.className = "dish-stage";
  stage.innerHTML = `<p class="dish-hint">Drag to turn it</p>`;
  const key = document.createElement("ul");
  key.className = "dish-key";
  const lines = el("svg", { class: "dish-lines", "aria-hidden": "true" });
  const mark = document.createElement("span");
  mark.className = "dish-mark";
  mark.textContent = "2017 level";
  figure.append(stage, key, lines, mark);

  let engine = null, dish = null, looks = null, ingredients = [], inside = 0, rows = [], values = null, text = "";
  const link = ({ mids, beside: served, mark: level }) => {
    if (mids.length !== inside) return;
    const box = figure.getBoundingClientRect(), at = stage.getBoundingClientRect();
    const beside = key.getBoundingClientRect().left > at.left + at.width * 0.6;
    lines.style.visibility = beside ? "" : "hidden";              // under the dish, the list needs no lines
    if (beside) rows.forEach((r, i) => {
      const from = mids[i] ?? served[looks[ingredients[i].group].beside];
      const x = from.x + at.left - box.left, y = from.y + at.top - box.top;
      const to = r.li.getBoundingClientRect();
      const tx = to.left - box.left - 8, ty = to.top - box.top + to.height / 2;
      r.line.setAttribute("points", `${x},${y} ${tx - 22},${ty} ${tx},${ty}`);
      r.dot.setAttribute("cx", x);
      r.dot.setAttribute("cy", y);
      r.line.style.opacity = r.dot.style.opacity = from.seen;
    });
    mark.style.opacity = level.seen;
    const right = Math.max(level.x + at.left - box.left, mark.offsetWidth + 16 - box.left);   // never off the left of the screen
    mark.style.transform = `translate(${right}px, ${level.y + at.top - box.top}px) translate(calc(-100% - 8px), -50%)`;
  };
  const serve = () => {
    engine.load(dish.id, ingredients.slice(0, inside).map((ing) => ({ weight: ing.weight, ...looks[ing.group] })), values.slice(0, inside));
    engine.describe(text);
  };
  const near = new IntersectionObserver(async ([entry]) => {     // three.js loads only when the reader gets close
    if (!entry.isIntersecting) return;
    near.disconnect();
    const { mountDish } = await import("./dish3d.js");
    engine = mountDish(stage);
    engine.onFrame = link;
    serve();
  }, { rootMargin: "1600px" });

  return {
    load(next, year) {
      dish = next;
      looks = DISHES[dish.id].looks;
      const order = Object.keys(looks);
      ingredients = [...dish.ingredients].sort((a, b) => !!looks[a.group].beside - !!looks[b.group].beside || order.indexOf(a.group) - order.indexOf(b.group));
      inside = ingredients.filter((ing) => !looks[ing.group].beside).length;
      values = ingredients.map((ing) => ing.years[year]);
      lines.replaceChildren();
      rows = ingredients.map((ing) => {
        const li = document.createElement("li");
        li.innerHTML = `<i style="background:${looks[ing.group].tone}"></i><span>${ing.label}</span><b></b><small></small>`;
        li.querySelector("b").textContent = `${dirhams(ing.cost)}\u00a0DH`;
        return { li, value: li.querySelector("small"), line: el("polyline", {}, lines), dot: el("circle", { r: 3 }, lines) };
      });
      // the list reads top to bottom, like the dish, then what is served beside it
      key.replaceChildren(...rows.slice(0, inside).map((r) => r.li).reverse(), ...rows.slice(inside).map((r) => r.li));
      rows[inside]?.li.classList.add("first-beside");
      if (engine) serve(); else near.observe(figure);
    },
    draw(year, animate) {
      values = ingredients.map((ing) => ing.years[year]);
      rows.forEach((r, i) => { r.value.textContent = percent(values[i] - 100); });
      engine?.show(values.slice(0, inside), animate && !reduced() ? 0.7 : 0);
    },
    describe(t) { text = `${t}. Drag, or use the arrow keys, to turn it.`; engine?.describe(text); },
  };
}

/* Chapter 3: ten dishes for four people. The slider serves them one after the other. */
export function mountHarira({ dishes }) {
  const $ = (id) => document.getElementById(id);
  const view = (webgl() ? turnableDish : flatDish)($("bowl"));
  const last = dishes[0].years.at(-1).year;
  let at = -1;

  const amount = (b) => {
    const small = b.unit === "kg" || b.unit === "litre";
    if (b.what === "spices") return "spices";
    if (b.what === "bread") return `${b.quantity} loaves of bread`;
    if (b.unit === "piece") return `${b.quantity} ${b.what}`;
    if (!small) return `${b.quantity < 1 ? "a few cloves" : b.quantity > 1 ? `${b.quantity} ${b.unit}es` : `1 ${b.unit}`} of ${b.what}`;
    const [big, little] = b.unit === "kg" ? ["kg", "g"] : ["litre", "ml"];
    return `${b.quantity >= 1 ? `${String(b.quantity).replace(".", ",")} ${big}` : `${Math.round(b.quantity * 1000)} ${little}`} of ${b.what}`;
  };
  const serve = (next) => {
    next = (next + dishes.length) % dishes.length;
    if (next === at) return;
    const forward = next > at, firstTime = at < 0;
    at = next;
    const dish = dishes[at];
    slider.moveTo(at, dish);
    $("dish-name").textContent = dish.name;
    $("dish-arabic").textContent = dish.arabic;
    $("dish-about").textContent = dish.about;
    $("harira-price").textContent = `${Math.round(dish.today)} DH`;
    $("harira-for").textContent = "about, for four people, at today's prices";
    const rise = dish.years.at(-1).index - 100;
    $("harira-then").textContent = `In 2017 the same dish cost about ${Math.round(dish.in2017)} DH (${percent(rise)}).`;
    $("dish-basket").replaceChildren(...dish.ingredients.flatMap((ing) => ing.basket).map((b) => {
      const li = document.createElement("li");
      li.innerHTML = `<span>${amount(b)}</span><b>${b.estimate ? "~" : ""}${(b.quantity * b.price).toFixed(2).replace(".", ",")} DH</b>`;
      return li;
    }));
    view.load(dish, last);
    view.draw(last, false);
    view.describe(`${dish.name}, with a slice cut out; its ingredients cost about ${Math.round(dish.today)} dirhams for four people, ${rise.toFixed(0)}% more than in 2017`);
    if (!firstTime && !reduced()) gsap.fromTo("#dish-head > *", { x: forward ? 28 : -28, opacity: 0 }, { x: 0, opacity: 1, duration: 0.35, ease: "power2.out", overwrite: true });
  };
  const slider = mountTagineSlider($("dish-slide"), dishes.length, serve);
  serve(0);
}
