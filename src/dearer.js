import { gsap } from "gsap";

const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const signed = (v) => (Math.round(v) === 0 ? "0%" : `${v > 0 ? "+" : "−"}${Math.abs(v).toFixed(0)}%`);
const sentenceCase = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const describe = (name, v) => {
  const n = Math.abs(Math.round(v));
  if (n === 0) return `${name} barely moved`;
  return v > 0 ? `${name} cost ${n}% more than in 2017` : `${name} got ${n}% cheaper`;
};

/* Chapter 2: food sub-groups as a market shelf, re-sorted by year. */
export function mountDearer(food, national) {
  const stall = document.getElementById("stall");
  const years = Object.keys(food.items[0].years).map(Number).filter((y) => y > 2017);
  const allFood = {};
  for (const m of national.months) {
    const y = Number(m.month.slice(0, 4));
    (allFood[y] ??= []).push(m.food);
  }
  const foodAvg = (y) => allFood[y].reduce((a, b) => a + b, 0) / allFood[y].length - 100;

  const values = food.items.flatMap((i) => Object.values(i.years).map((v) => v - 100));
  const lo = Math.min(0, ...values);
  const hi = Math.max(...values);
  const pos = (v) => ((v - lo) / (hi - lo)) * 100;   // percent of the track

  const ROW = 30;
  stall.style.height = `${food.items.length * ROW}px`;
  stall.style.setProperty("--zero", `${pos(0)}%`);
  const track = document.createElement("div");
  track.className = "stall-track";
  stall.appendChild(track);
  const avgLine = document.createElement("div");
  avgLine.className = "stall-avg";
  track.appendChild(avgLine);

  const rows = food.items.map((item) => {
    const row = document.createElement("div");
    row.className = "stall-row";
    row.innerHTML = `<span class="stall-name">${item.name}</span>
      <span class="stall-bar-wrap"><span class="stall-bar"></span><span class="stall-value"></span></span>`;
    row.setAttribute("role", "listitem");
    stall.appendChild(row);
    return { item, row, bar: row.querySelector(".stall-bar"), value: row.querySelector(".stall-value") };
  });
  stall.setAttribute("role", "list");

  const lede = document.getElementById("dearer-lede");
  const show = (year, animate) => {
    const sorted = [...rows].sort((a, b) => b.item.years[year] - a.item.years[year]);
    const duration = animate && !reduced() ? 0.7 : 0;
    sorted.forEach((r, rank) => {
      const v = r.item.years[year] - 100;
      const left = v >= 0 ? pos(0) : pos(v);
      const width = Math.abs(pos(v) - pos(0));
      gsap.to(r.row, { y: rank * ROW, duration, ease: "power2.inOut" });
      gsap.to(r.bar, { left: `${left}%`, width: `${width}%`, duration, ease: "power2.out" });
      r.value.textContent = signed(v);
      gsap.to(r.value, { left: v >= 0 ? `calc(${pos(v)}% + 6px)` : `calc(${pos(v)}% - 6px)`, xPercent: v >= 0 ? 0 : -100, duration, ease: "power2.out" });
      r.row.classList.toggle("neg", v < 0);
      r.row.setAttribute("aria-label", `${r.item.name}: ${signed(v)} since 2017`);
    });
    gsap.to(avgLine, { left: `${pos(foodAvg(year))}%`, duration, ease: "power2.out" });
    avgLine.dataset.label = `All food ${signed(foodAvg(year))}`;
    const top = sorted[0].item;
    const bottom = sorted.at(-1).item;
    lede.textContent = `In ${year}, ${describe(top.name.toLowerCase(), top.years[year] - 100)}. ${sentenceCase(describe(bottom.name.toLowerCase(), bottom.years[year] - 100))}.`;
  };

  const group = document.getElementById("dearer-years");
  const latest = years.at(-1);
  for (const y of years) {
    const b = document.createElement("button");
    b.type = "button";
    b.role = "radio";
    b.textContent = y;
    b.setAttribute("aria-checked", String(y === latest));
    b.addEventListener("click", () => {
      group.querySelectorAll("button").forEach((x) => x.setAttribute("aria-checked", String(x === b)));
      show(y, true);
    });
    group.appendChild(b);
  }
  group.addEventListener("keydown", (e) => {
    if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
    const buttons = [...group.querySelectorAll("button")];
    const i = buttons.findIndex((x) => x.getAttribute("aria-checked") === "true");
    const next = buttons[Math.max(0, Math.min(buttons.length - 1, i + (e.key === "ArrowRight" ? 1 : -1)))];
    next.focus();
    next.click();
  });
  show(latest, false);
}
