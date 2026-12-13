import * as food from "./dish-food.js";
import { cloud, rand, texture } from "./dish-matter.js";

/* The painted pottery, and the pieces each layer of the cut is packed with. */
export const starPath = (g, x, y, R, rot = 0) => {
  g.beginPath();
  for (let i = 0; i < 16; i++) {
    const r = i % 2 ? R * 0.765 : R, a = rot + (i * Math.PI) / 8;
    g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  g.closePath();
};

/* outside of the bowl, in the blue, green and ochre of Fez pottery */
export function paintOutside(g, w, h) {
  g.fillStyle = "#f4ead2";
  g.fillRect(0, 0, w, h);
  const blue = "#1f3fb4", green = "#1b7a4b", ochre = "#d9921f", ink = "#16236e";
  const band = (y, t, c) => { g.fillStyle = c; g.fillRect(0, y * h, w, t * h); };
  // rim: blue band with ochre drops
  band(0, 0.07, blue);
  for (let i = 0; i < 64; i++) { g.fillStyle = "#f4ead2"; g.beginPath(); g.ellipse(((i + 0.5) / 64) * w, 0.035 * h, w * 0.0035, h * 0.02, 0, 0, 7); g.fill(); }
  band(0.085, 0.008, ink);
  // zigzag
  g.strokeStyle = green; g.lineWidth = h * 0.014; g.lineJoin = "round";
  g.beginPath();
  for (let i = 0; i <= 96; i++) g.lineTo((i / 96) * w, (i % 2 ? 0.115 : 0.16) * h);
  g.stroke();
  band(0.18, 0.008, ink);
  // the main belt: big stars joined by lozenges
  const n = 10, step = w / n, cy = 0.39 * h, R = step * 0.42;
  for (let i = 0; i <= n; i++) {
    const x = (i + 0.5) * step;
    const gap = x - step / 2;
    g.fillStyle = green;
    for (const s of [-1, 1]) {
      g.beginPath(); g.moveTo(gap, cy + s * R * 0.2); g.lineTo(gap + R * 0.34, cy + s * R * 0.72); g.lineTo(gap, cy + s * R * 1.2); g.lineTo(gap - R * 0.34, cy + s * R * 0.72); g.fill();
    }
    g.fillStyle = ochre;
    g.beginPath(); g.arc(gap, cy, R * 0.13, 0, 7); g.fill();
    g.fillStyle = blue; starPath(g, x, cy, R); g.fill();
    g.fillStyle = "#f4ead2"; starPath(g, x, cy, R * 0.74); g.fill();
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4 + Math.PI / 8;
      g.fillStyle = k % 2 ? green : blue;
      g.beginPath(); g.ellipse(x + Math.cos(a) * R * 0.42, cy + Math.sin(a) * R * 0.42, R * 0.17, R * 0.075, a, 0, 7); g.fill();
    }
    g.fillStyle = ochre; starPath(g, x, cy, R * 0.2); g.fill();
  }
  band(0.63, 0.008, ink);
  // lower belt: overlapping arches, then plain blue towards the foot
  g.lineWidth = h * 0.011;
  for (let i = -1; i <= 42; i++) {
    const x = (i / 42) * w;
    g.strokeStyle = blue; g.beginPath(); g.ellipse(x, 0.745 * h, w / 42, h * 0.09, 0, Math.PI, 0); g.stroke();
    g.fillStyle = ochre; g.beginPath(); g.arc(x, 0.705 * h, h * 0.011, 0, 7); g.fill();
  }
  band(0.75, 0.25, blue);
  // brush marks and kiln specks
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = rand() < 0.5 ? "rgba(255,255,255,.05)" : "rgba(60,30,10,.06)";
    g.fillRect(rand() * w, rand() * h, 2 + rand() * 26, 1 + rand() * 3);
  }
}
export function paintInside(g, w, h) {
  g.fillStyle = "#f3e8cf"; g.fillRect(0, 0, w, h);
  g.fillStyle = "#1f3fb4"; g.fillRect(0, 0, w, h * 0.035);
  g.strokeStyle = "#1b7a4b"; g.lineWidth = h * 0.014; g.beginPath();
  for (let i = 0; i <= 72; i++) g.lineTo((i / 72) * w, (i % 2 ? 0.07 : 0.115) * h);
  g.stroke();
  g.fillStyle = "#1f3fb4"; g.fillRect(0, h * 0.14, w, h * 0.008);
}
/* what fills the gaps between the pieces. Grey, because each layer tints it. */
export const paintBroth = (g, w, h) => {
  cloud(g, w, h, 16, (a, b) => { const v = Math.max(60, Math.min(255, 178 + a * 80 + b * 75)); return [v, v, v]; });
  for (let i = 0; i < 700; i++) {
    g.fillStyle = ["rgba(60,90,30,.7)", "rgba(70,30,14,.55)", "rgba(255,214,140,.5)"][(rand() * 3) | 0];
    g.beginPath(); g.ellipse(rand() * w, rand() * h, 1 + rand() * 3.5, 1 + rand() * 2, rand() * 3, 0, 7); g.fill();
  }
};
/* a glazed dish in plain colours: a band on the rim, a zigzag and a row of lozenges */
export const paintGlaze = ({ base, band, line, dot }) => (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  const step = w / 44, rim = h * 0.07;
  if (band) {
    g.fillStyle = band; g.fillRect(0, 0, w, rim);
    g.strokeStyle = line; g.lineWidth = step * 0.14; g.lineJoin = "round";
    g.beginPath(); for (let i = 0; i <= 88; i++) g.lineTo((i / 2) * step, rim + step * (i % 2 ? 0.3 : 0.85)); g.stroke();
    g.fillStyle = band; g.fillRect(0, rim + step * 1.15, w, step * 0.1);
    for (let i = 0; i < 44; i++) {
      const x = (i + 0.5) * step, y = rim + step * 2;
      g.fillStyle = i % 2 ? line : band;
      g.beginPath(); g.moveTo(x, y - step * 0.6); g.lineTo(x + step * 0.36, y); g.lineTo(x, y + step * 0.6); g.lineTo(x - step * 0.36, y); g.fill();
      g.fillStyle = dot; g.beginPath(); g.arc(i * step, y, step * 0.1, 0, 7); g.fill();
    }
    g.fillStyle = band; g.fillRect(0, rim + step * 2.8, w, step * 0.1);
  }
  // pooled glaze, brush marks and kiln specks
  for (let i = 0; i < 700; i++) {
    const r = 6 + rand() * 46, x = rand() * w, y = rand() * h;
    g.fillStyle = rand() < 0.5 ? "rgba(255,255,255,.035)" : "rgba(30,12,0,.05)";
    g.beginPath(); g.ellipse(x, y, r, r * (0.4 + rand() * 0.8), rand() * 3, 0, 7); g.fill();
  }
  for (let i = 0; i < 1600; i++) { g.fillStyle = rand() < 0.6 ? "rgba(30,12,0,.16)" : "rgba(255,240,210,.12)"; g.fillRect(rand() * w, rand() * h, 1 + rand() * 3, 1 + rand() * 2); }
};
export const paintGrain = (g, w, h) => {           // steamed semolina
  g.fillStyle = "#c9bfa8"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 26000; i++) {
    const v = 175 + rand() * 80, r = 1.6 + rand() * 2.6;
    g.fillStyle = `rgb(${v},${v * 0.97},${v * 0.9})`;
    g.beginPath(); g.arc(rand() * w, rand() * h, r, 0, 7); g.fill();
  }
};
export const paintCrust = (g, w, h) => {           // warqa, brushed with butter and baked
  cloud(g, w, h, 7, (a, b) => {
    const k = Math.max(0, Math.min(1, 0.5 + a * 0.7 + b * 0.22)), [p, q, u] = k < 0.5 ? [[240, 196, 118], [216, 148, 66], k * 2] : [[216, 148, 66], [142, 74, 24], k * 2 - 1];
    return p.map((c, i) => c + (q[i] - c) * u);
  });
  for (let i = 0; i < 130; i++) {                  // edges of the sheets
    const x = rand() * w, y = rand() * h, l = 60 + rand() * 200;
    g.strokeStyle = rand() < 0.5 ? "rgba(110,52,14,.35)" : "rgba(255,226,160,.45)"; g.lineWidth = 1 + rand() * 2;
    g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + l * 0.3, y - 20 * rand(), x + l * 0.6, y + 26 * rand(), x + l, y - 30 + rand() * 60); g.stroke();
  }
};
export const paintSheets = (g, w, h) => {          // thin sheets of pastry
  g.fillStyle = "#e9dcc4"; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 7 + rand() * 8) {
    g.strokeStyle = `rgba(120,66,20,${0.25 + rand() * 0.4})`; g.lineWidth = 1 + rand() * 3;
    g.beginPath(); for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x * 0.02 + y) * 4 + rand() * 2); g.stroke();
  }
};

/* ------------------------------------------------------- pieces in the cut
  size: largest radius of a piece; gap: room between two along the layer (1 = side by side);
  sink: how deep they sit; soak: how much the layer takes the colour of the sauce; slim: how many
  times flatter than long; matrix: what fills the space between them; parts: the shapes mixed in
  the layer, `share` of the pieces each, `of` how many different ones; wet, rough: how they shine.
*/
const PALE = ["#ffffff", "#f3e9de", "#e6d8c8"];
const meat = { geo: food.meatChunk, of: 3, rough: 0.5, wet: 0.35, bump: "fibres" };
const onion = { geo: food.onionStrip, of: 3, rough: 0.22, wet: 0.8 };
const tomato = { geo: food.tomatoBit, of: 3, rough: 0.2, wet: 0.9 };
const shred = { geo: food.chickenShred, of: 4, rough: 0.55, wet: 0.25, bump: "fibres" };
const K = (size, parts, more = {}) => ({ size, gap: 0.86, sink: 0.1, parts, ...more });

export const KINDS = {
  meat: K(0.17, [{ share: 1, ...meat }], { gap: 0.68, sink: 0.25 }),
  vegetables: K(0.095, [{ share: 0.62, ...tomato }, { share: 0.2, geo: food.celeryBit, of: 2, rough: 0.35, wet: 0.5 }, { share: 0.18, geo: food.onionPale, of: 2, rough: 0.25, wet: 0.7 }], { gap: 0.52 }),
  pulses: K(0.06, [{ share: 0.55, geo: food.chickpea, of: 2, rough: 0.5, wet: 0.3 }, { share: 0.45, geo: food.lentil, scale: 0.8, rough: 0.55, wet: 0.25 }], { gap: 0.62 }),
  vermicelli: K(0.026, [{ share: 1, geo: food.strand, of: 4, colors: ["#f0d698", "#e0bc72", "#f7e4b4"], rough: 0.4, wet: 0.4 }], { gap: 2, loose: 0.7 }),
  herbs: K(0.075, [{ share: 0.65, geo: food.herbLeaf, of: 3, rough: 0.55, wet: 0.2, flat: true }, { share: 0.35, geo: food.herbBit, of: 2, scale: 0.5, rough: 0.6, wet: 0.2 }], { gap: 0.5, sink: -0.1, loose: 1.5 }),
  oil: K(0.03, [{ share: 1, geo: food.drop, colors: ["#e08a1e", "#f0a838", "#f7c45c"], rough: 0.04, wet: 1 }], { gap: 1.5 }),
  semolina: K(0.024, [{ share: 1, geo: food.crumb, colors: ["#f0cf84", "#e4b964", "#f8e2a8", "#fbeec6"], rough: 0.85, wet: 0 }], { gap: 0.95, soak: 0.05, dry: true, matrix: "grain" }),
  chickpeas: K(0.068, [{ share: 1, geo: food.chickpea, of: 3, rough: 0.5, wet: 0.3 }], { gap: 0.85 }),
  lentils: K(0.05, [{ share: 1, geo: food.lentil, of: 3, rough: 0.5, wet: 0.35 }], { gap: 0.7 }),
  bigveg: K(0.13, [
    { share: 0.3, geo: food.vegDice("#a83c08", "#e2691a", "#f6a04a"), of: 2, rough: 0.4, wet: 0.4 },
    { share: 0.2, geo: food.vegDice("#2f5216", "#7f9c42", "#cfd48c"), of: 2, rough: 0.4, wet: 0.4 },
    { share: 0.24, geo: food.vegDice("#b8600a", "#ee9620", "#f9c25c"), of: 2, rough: 0.45, wet: 0.35 },
    { share: 0.14, geo: food.vegDice("#b5a878", "#eadfbc", "#fbf5e0"), rough: 0.45, wet: 0.35 },
    { share: 0.12, geo: food.vegDice("#4e6e24", "#a3bf66", "#eef0cf"), rough: 0.5, wet: 0.3 },
  ], { gap: 0.8, soak: 0.25 }),
  chicken: K(0.13, [{ share: 1, ...shred }], { gap: 0.52, sink: 0.3, soak: 0.3 }),
  onions: K(0.085, [{ share: 1, ...onion }], { gap: 0.62, loose: 1.4 }),
  spice: K(0.014, [{ share: 1, geo: food.crumb, colors: ["#b23c0a", "#d98a24", "#7a3410", "#c9641a"], rough: 0.95, wet: 0 }], { gap: 1.2 }),
  prunes: K(0.115, [{ share: 0.66, geo: food.prune, of: 3, rough: 0.34, wet: 0.7 }, { share: 0.34, geo: food.almond, of: 2, scale: 0.8, rough: 0.5, wet: 0.35 }], { gap: 0.84 }),
  almonds: K(0.052, [{ share: 0.8, geo: food.almondChip, of: 4, rough: 0.75, wet: 0.05 }, { share: 0.2, geo: food.almond, of: 2, scale: 1.1, rough: 0.6, wet: 0.1 }], { gap: 0.78, soak: 0.12, dry: true }),
  olives: K(0.09, [{ share: 1, geo: food.olive, of: 3, colors: ["#5d2f3e", "#7d4a34", "#75802e", "#43222e"], rough: 0.25, wet: 0.8 }], { gap: 0.95 }),
  lemon: K(0.06, [{ share: 1, geo: food.lemonStrip, of: 3, rough: 0.28, wet: 0.7 }], { gap: 0.95, sink: 0, soak: 0.1 }),
  msemen: K(0.1, [{ share: 1, geo: food.msemenEdge, long: 2.6, of: 4, rough: 0.65, wet: 0.15 }], { gap: 1.15, slim: 2.6, soak: 0.15, dry: true, loose: 0.2 }),
  warqa: K(0.06, [{ share: 1, geo: food.msemenEdge, long: 2.6, of: 2, scale: [1.6, 0.6, 0.6], colors: ["#e9b060", "#cf8a3a", "#f0c684"], rough: 0.6, wet: 0.1 }], { gap: 1.9, slim: 4, sink: 0.5, soak: 0, dry: true, matrix: "sheets", loose: 0.03 }),
  curds: K(0.075, [{ share: 1, geo: food.curd, of: 4, rough: 0.55, wet: 0.25 }], { gap: 0.8, soak: 0.05, dry: true }),
  sugar: K(0.012, [{ share: 1, geo: food.crumb, colors: ["#ffffff"], rough: 1, wet: 0 }], { gap: 0.9, sink: 0, soak: 0, dry: true }),
  favas: K(0.06, [{ share: 1, geo: food.favaBit, of: 4, rough: 0.65, wet: 0.2 }], { gap: 1.25, sink: 0.5, soak: 0.1 }),
  beans: K(0.1, [{ share: 1, geo: food.bean, of: 4, rough: 0.4, wet: 0.5 }], { gap: 0.62, soak: 0.6 }),
  tomatoes: K(0.1, [{ share: 0.76, ...tomato }, { share: 0.24, ...onion }], { gap: 0.72 }),
  aubergine: K(0.125, [{ share: 0.66, geo: food.aubergineBit, of: 4, rough: 0.4, wet: 0.45 }, { share: 0.34, ...tomato, scale: 0.85 }], { gap: 0.56, soak: 0.5 }),
  peppers: K(0.11, [{ share: 0.42, ...tomato }, { share: 0.24, geo: food.potato, of: 2, scale: 0.9, rough: 0.5, wet: 0.35 }, { share: 0.18, geo: food.greenPepper, of: 2, rough: 0.28, wet: 0.6 }, { share: 0.16, geo: food.redPepper, of: 2, rough: 0.25, wet: 0.7 }], { gap: 0.74, soak: 0.3 }),
  sardines: K(0.34, [{ share: 1, geo: food.sardineUpright, of: 2, rough: 0.3, wet: 0.7 }], { gap: 0.6, slim: 3.6, sink: -0.2, soak: 0.6, loose: 0.1 }),
};
for (const k of Object.values(KINDS)) for (const p of k.parts) p.colors ??= PALE;
