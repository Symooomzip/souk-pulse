import * as THREE from "three";
import * as food from "./dish-food.js";
import { matter, rand, sauce, texture, wheel } from "./dish-matter.js";
import { paintGlaze, paintGrain } from "./dish-parts.js";

/* ------------------------------------------------------- what lies on top */
const PALE = ["#ffffff", "#f5ece2", "#e8dccf"], OILS = ["#e08a1e", "#f0a838"];
// places round the dish, 0..1: n in all, keeping one in `every`, starting at `from`
const even = (n, from = 0, every = 1) => Array.from({ length: n }, (_, i) => i).filter((i) => i % every === from).map((i) => (i + 0.5) / n);
const leaves = (n, size = 0.1) => ({ geo: food.herbLeaf, of: 4, n, size, flat: true, rough: 0.55, wet: 0.25, soak: 0.05 });
const chopped = (n, size = 0.035) => ({ geo: food.herbBit, of: 2, n, size, sink: 0, rough: 0.6, wet: 0.2, soak: 0.05 });
const drops = (n, colors = OILS) => ({ geo: food.drop, colors, n, size: 0.032, squash: 0.16, sink: 0, rough: 0.04, wet: 1, soak: 0.05 });
const lamb = (n, at, size, more) => ({ geo: food.meatChunk, of: 4, slots: even(n), at, size, wide: 0.95, sink: 0.1, any: true, rough: 0.46, wet: 0.5, soak: 0.12, bump: "fibres", ...more });
const legs = (slots, at, size, more) => ({ geo: food.chickenLeg, of: 2, slots, at, size, wide: 0.5, sink: -0.22, rough: 0.42, wet: 0.45, soak: 0.04, bump: "grain", ...more });
const onions = (n, more) => ({ geo: food.onionStrip, of: 4, n, size: 0.17, sink: 0.05, rough: 0.2, wet: 0.85, soak: 0.1, ...more });
const tomato = (n, size, sink = 0.3) => ({ geo: food.tomatoBit, of: 4, n, size, sink, rough: 0.2, wet: 0.9, soak: 0.1 });
const spice = (n, colors, more) => ({ geo: food.crumb, colors, n, size: 0.01, sink: 0, rough: 0.95, wet: 0, soak: 0, fine: true, ...more });

/*
  n pieces strewn between `near` and `far` (0 = middle, 1 = rim), or one per slot (0..1 round
  the dish) at distance `at`, pointing outwards (`any`: turned any way). of: how many different
  ones; sink: how deep they sit, in sizes; wide: half width of a piece, in sizes; soak: how much
  of the sauce's colour they take; fine: too small to cast a shadow.
*/
export const TOPPINGS = {
  harira: [
    { geo: food.meatChunk, of: 3, n: 12, size: 0.17, sink: 0.35, squash: 0.8, rough: 0.5, wet: 0.5, far: 0.8, bump: "fibres", soak: 0.35 },
    { geo: food.chickpea, of: 3, n: 58, size: 0.066, sink: 0.25, rough: 0.45, wet: 0.5 },
    { geo: food.lentil, of: 3, n: 110, size: 0.046, sink: 0.12, rough: 0.5, wet: 0.5 },
    tomato(34, 0.085, 0.4),
    { geo: food.celeryBit, of: 2, n: 16, size: 0.075, sink: 0.3, rough: 0.35, wet: 0.6 },
    { geo: food.strand, of: 4, colors: ["#f2dca4", "#e2c07a"], n: 60, size: 0.026, sink: 0, rough: 0.35, wet: 0.7, soak: 0.3 },
    leaves(26, 0.1), chopped(90), drops(50),
  ],
  couscous: [
    spice(15000, ["#eec878", "#e2b45c", "#f4da9c", "#f9e8be"], { geo: food.grainOf, size: 0.02, sink: 0.1, near: 0.02, far: 0.985, soak: 0.02 }),
    lamb(5, 0.16, 0.23, { sink: -0.5 }),
    { geo: food.carrot, of: 3, slots: even(18, 0, 3), at: 0.56, size: 0.47, sink: 0, soak: 0.04, wide: 0.24, rough: 0.35, wet: 0.5 },
    { geo: food.courgette, of: 3, slots: even(18, 1, 3), at: 0.56, size: 0.45, sink: 0, soak: 0.04, wide: 0.27, rough: 0.35, wet: 0.5 },
    { geo: food.pumpkin, of: 2, slots: even(18, 2, 6), at: 0.58, size: 0.42, sink: 0.05, soak: 0.04, wide: 0.3, rough: 0.4, wet: 0.45 },
    { geo: food.cabbage, of: 2, slots: even(18, 5, 6), at: 0.56, size: 0.33, sink: -0.1, soak: 0.04, wide: 0.6, rough: 0.5, wet: 0.4 },
    { geo: food.turnip, of: 2, slots: even(9, 1, 3), at: 0.3, size: 0.17, sink: -0.35, soak: 0.06, wide: 1, rough: 0.4, wet: 0.45 },
    { geo: food.chickpea, of: 3, n: 64, size: 0.056, sink: -0.35, rough: 0.5, wet: 0.35 },
    { geo: food.raisin, of: 3, n: 34, size: 0.056, sink: -0.35, rough: 0.35, wet: 0.6 },
    { geo: food.onionStrip, of: 3, n: 30, size: 0.12, sink: -0.1, near: 0.05, far: 0.5, rough: 0.2, wet: 0.85 },
    leaves(9, 0.09), chopped(40),
  ],
  prunes: [
    onions(70, { near: 0.1 }),
    lamb(9, 0.6, 0.31, { sink: -0.1 }), lamb(6, 0.33, 0.33, { sink: -0.3 }), lamb(2, 0.1, 0.32, { sink: -0.55 }),
    { geo: food.prune, of: 4, slots: even(10), at: 0.8, size: 0.16, sink: -0.35, wide: 1, any: true, wet: 0.75, rough: 0.32, soak: 0.06 },
    { geo: food.prune, of: 4, slots: even(6), at: 0.46, size: 0.16, sink: -2.1, wide: 1, any: true, wet: 0.75, rough: 0.32, soak: 0.06 },
    { geo: food.almond, of: 4, n: 44, size: 0.105, sink: -0.9, soak: 0.03, rough: 0.45, wet: 0.4 },
    { geo: food.sesame, colors: ["#f8ecd0", "#efdcb0", "#fff8e6"], n: 420, size: 0.021, sink: -1.2, soak: 0.03, rough: 0.5, wet: 0.2, fine: true },
    drops(20),
  ],
  lemon: [
    onions(150, { near: 0.05, sink: -0.35 }),
    legs([0.1, 0.36, 0.64, 0.9], 0.42, 0.64),
    { geo: food.lemonWedge, of: 3, slots: [0.02, 0.25, 0.5, 0.75, 0.98], at: 0.72, size: 0.25, sink: -0.5, soak: 0.02, across: 1.3, wet: 0.7, rough: 0.28, wide: 0.6 },
    { geo: food.olive, of: 4, colors: ["#6a3546", "#8a5238", "#85903a", "#4c2734", "#9a9a48"], n: 44, size: 0.095, sink: -0.6, near: 0.08, rough: 0.24, wet: 0.8, soak: 0.04 },
    leaves(24, 0.1), chopped(110), drops(46, ["#d4a81c", "#ecc648"]),
  ],
  rfissa: [
    { geo: food.msemen, of: 6, n: 88, size: 0.33, sink: -0.1, near: 0.02, far: 0.93, flat: true, wide: 0.2, rough: 0.62, wet: 0.18, soak: 0.25 },
    onions(60, { sink: -0.9 }),
    { geo: food.lentil, of: 3, n: 260, size: 0.05, sink: -2.2, near: 0.05, rough: 0.5, wet: 0.45 },
    legs([0.06, 0.35, 0.65, 0.94], 0.36, 0.6, { sink: -0.42 }),
    leaves(12, 0.1), chopped(50), drops(20),
  ],
  pastilla: [
    { geo: food.almond, of: 4, slots: even(12), at: 0.13, size: 0.115, sink: -0.3, soak: 0, wide: 0.2, rough: 0.5, wet: 0.2 },
    { geo: food.almond, of: 4, slots: even(26), at: 0.9, size: 0.09, sink: -0.3, soak: 0, wide: 0.4, rough: 0.5, wet: 0.2 },
    { geo: food.warqaFlake, of: 5, slots: even(20), at: 0.91, size: 0.23, sink: 0.04, soak: 0, flat: true, wide: 0.6, any: true, rough: 0.6, wet: 0.12 },
    { geo: food.warqaFlake, of: 4, n: 5, size: 0.25, sink: 0.04, soak: 0, flat: true, wide: 0.6, near: 0.25, far: 0.6, rough: 0.6, wet: 0.12 },
  ],
  bissara: [
    spice(900, ["#a8380a", "#c9521a"], { size: 0.008, near: 0.05, far: 0.42 }), spice(420, ["#7a4a18", "#9a6a2c"], { size: 0.009, near: 0.05, far: 0.6 }),
    { geo: food.favaBit, of: 3, n: 26, size: 0.04, sink: 0.35, rough: 0.6, wet: 0.3 },
    leaves(5, 0.1), chopped(26),
  ],
  loubia: [
    { geo: food.bean, of: 5, n: 260, size: 0.105, sink: 0.3, rough: 0.3, wet: 0.75, soak: 0.6, far: 0.95 },
    tomato(40, 0.09, 0.35), onions(24, { size: 0.11 }), leaves(22, 0.1), chopped(110), drops(60),
  ],
  zaalouk: [
    { geo: food.aubergineBit, of: 6, n: 330, size: 0.11, sink: 0.35, rough: 0.35, wet: 0.6, soak: 0.35 },
    tomato(120, 0.075, 0.2),
    { geo: food.olive, of: 3, colors: ["#4a1f2e", "#5e2c3c"], slots: even(7), at: 0.8, size: 0.105, sink: -0.75, rough: 0.22, wet: 0.85, soak: 0, wide: 1 },
    leaves(20, 0.1), chopped(130), drops(50, ["#c9981c", "#e8c84a"]), spice(160, ["#8a5a24", "#b0420e"]),
  ],
  sardines: [
    { geo: food.potato, of: 3, slots: even(12), at: 0.8, size: 0.2, sink: -0.1, rough: 0.5, wet: 0.45, soak: 0.15, wide: 1, any: true },
    tomato(90, 0.11, 0.15), onions(30),
    { geo: food.greenPepper, of: 3, n: 26, size: 0.16, sink: -0.1, near: 0.2, rough: 0.28, wet: 0.65 },
    { geo: food.redPepper, of: 3, n: 22, size: 0.16, sink: -0.1, near: 0.2, rough: 0.25, wet: 0.7 },
    { geo: food.sardine, of: 4, slots: even(9), at: 0.52, size: 0.64, sink: -0.2, rough: 0.28, wet: 0.75, soak: 0.02, wide: 0.24 },
    { geo: food.lemonSlice, of: 3, slots: [0.1, 0.36, 0.64, 0.9], at: 0.2, size: 0.22, sink: -0.85, rough: 0.25, wet: 0.7, soak: 0, wide: 1 },
    leaves(22, 0.1), chopped(120), drops(34),
  ],
};
for (const list of Object.values(TOPPINGS)) for (const t of list) t.colors ??= PALE;

/* --------------------------------------------- the surface under all that */
const inRing = (w, r, n, draw) => {
  for (let i = 0; i < n; i++) { const a = rand() * 6.3, d = Math.sqrt(rand()) * r * w; draw(w / 2 + Math.cos(a) * d, w / 2 + Math.sin(a) * d); }
};
const paintPastilla = (g, w, h) => {
  g.fillStyle = "#d9923f"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) {                  // crisp, unevenly browned sheets
    const x = rand() * w, y = rand() * h, r = 20 + rand() * 110, grd = g.createRadialGradient(x, y, 0, x, y, r);
    grd.addColorStop(0, rand() < 0.5 ? "rgba(150,78,22,.4)" : "rgba(245,196,118,.4)"); grd.addColorStop(1, "rgba(200,130,60,0)");
    g.fillStyle = grd; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  inRing(w, 0.43, 16000, (x, y) => { g.fillStyle = `rgba(255,252,245,${0.25 + rand() * 0.6})`; g.beginPath(); g.arc(x, y, 1 + rand() * 4.5, 0, 7); g.fill(); });
  g.save();                                        // cinnamon, pinched on in a lattice
  g.beginPath(); g.arc(w / 2, h / 2, w * 0.41, 0, 7); g.clip();
  for (const turn of [Math.PI / 4, -Math.PI / 4]) {
    for (let k = -5; k <= 5; k++) for (let i = 0; i < 1500; i++) {
      const along = (rand() - 0.5) * w, off = k * w * 0.088 + (rand() + rand() - 1) * 7;
      g.fillStyle = `rgba(${105 + rand() * 40},${48 + rand() * 20},16,.55)`;
      g.fillRect(w / 2 + Math.cos(turn) * along - Math.sin(turn) * off, h / 2 + Math.sin(turn) * along + Math.cos(turn) * off, 2.4, 2.4);
    }
  }
  g.restore();
};
const spiral = (g, w, h, width, color, blur = 0) => {   // olive oil, poured in a spiral
  g.strokeStyle = color; g.lineWidth = width; g.lineCap = "round"; g.shadowColor = "rgba(90,80,10,.5)"; g.shadowBlur = blur;
  g.beginPath();
  for (let a = 0; a < 17; a += 0.08) { const r = w * (0.03 + a * 0.0215) + Math.sin(a * 3.1) * 7; g.lineTo(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r); }
  g.stroke(); g.shadowBlur = 0;
};
const paintOilShine = (g, w, h) => { g.fillStyle = "#a8a8a8"; g.fillRect(0, 0, w, h); spiral(g, w, h, 36, "#101010", 6); };
const paintBissara = (g, w, h) => {
  g.fillStyle = "#b5aa5c"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 1800; i++) {
    const s = 3 + rand() * 26;
    g.fillStyle = rand() < 0.5 ? "rgba(214,204,130,.16)" : "rgba(120,112,44,.12)";
    g.beginPath(); g.ellipse(rand() * w, rand() * h, s, s * 0.6, rand() * 3, 0, 7); g.fill();
  }
  spiral(g, w, h, 38, "rgba(120,104,8,.8)", 14); spiral(g, w, h, 26, "rgba(168,140,14,.75)"); spiral(g, w, h, 10, "rgba(206,176,40,.5)");
  const dust = (cx, cy, r, color, n) => {
    g.fillStyle = color;
    for (let i = 0; i < n; i++) {
      const a = rand() * 6.3, d = ((rand() + rand()) / 2) * r;
      g.globalAlpha = 0.25 + rand() * 0.5;
      g.fillRect(w * cx + Math.cos(a) * d, h * cy + Math.sin(a) * d, 2 + rand() * 2, 2 + rand() * 2);
    }
    g.globalAlpha = 1;
  };
  dust(0.5, 0.34, 120, "#b03a10", 3600); dust(0.34, 0.58, 100, "#7a4f1c", 2600); dust(0.67, 0.56, 100, "#b03a10", 2200);
};


const cooked = (colors, lumps, more = {}) => ({ sauce: () => sauce(colors), lumps, wet: 0.55, rough: 1, ...more });
export const SURFACES = {
  harira: cooked({ deep: "#7a1c08", mid: "#b5370f", oil: "#e0701c", herbs: 900, pools: 0.12 }, 0.012),
  couscous: { paint: paintGrain, color: "#e9c06a", lumps: 0.03, rough: 0.9, wet: 0 },
  prunes: cooked({ deep: "#43200c", mid: "#7c4316", oil: "#b8701c", herbs: 120, pools: 0.28 }, 0.05),
  lemon: cooked({ deep: "#8f5a0c", mid: "#c48a1c", oil: "#e0a81e", herbs: 700, pools: 0.28 }, 0.05),
  rfissa: cooked({ deep: "#83521c", mid: "#b5802e", oil: "#d8a040", herbs: 260, pools: 0.12 }, 0.05),
  pastilla: { paint: paintPastilla, lumps: 0.014, rough: 0.78, wet: 0.04 },
  bissara: { paint: paintBissara, shine: paintOilShine, lumps: 0.012, rough: 1, wet: 0.35 },
  loubia: cooked({ deep: "#7c2408", mid: "#b8450f", oil: "#e2801c", herbs: 500, pools: 0.26 }, 0.014),
  zaalouk: cooked({ deep: "#4e260e", mid: "#8e4a1c", oil: "#b8741c", herbs: 500, pools: 0.14 }, 0.05),
  sardines: cooked({ deep: "#7a200a", mid: "#b8400f", oil: "#dc7a1a", herbs: 500, pools: 0.22 }, 0.04),
};

/* ------------------------------------------------- what stands beside it */
const lathe = (points, seg) => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), seg);

/* the cone of the tagine, lifted off and set down behind */
export function buildLid(small) {
  const clay = texture(1024, 1024, (g, w, h) => {
    paintGlaze({ base: "#b85c30" })(g, w, h);
    for (const [y, t, c] of [[0.93, 0.05, "#8f3f1d"], [0.6, 0.02, "#f0d9ae"], [0.2, 0.08, "#8f3f1d"]]) { g.fillStyle = c; g.fillRect(0, y * h, w, t * h); }
    const n = 18, s = w / n, y = 0.77 * h;
    const lozenge = (x, k, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x, y - s * 1.2 * k); g.lineTo(x + s * 0.4 * k, y); g.lineTo(x, y + s * 1.2 * k); g.lineTo(x - s * 0.4 * k, y); g.fill(); };
    for (let i = 0; i < n; i++) { lozenge((i + 0.5) * s, 1, "#f0d9ae"); lozenge((i + 0.5) * s, 0.5, "#8f3f1d"); }
  });
  const lid = new THREE.Mesh(
    lathe([[1.62, 0], [1.68, 0.05], [1.62, 0.14], [1.4, 0.3], [1.0, 0.72], [0.68, 1.2], [0.44, 1.65], [0.3, 1.92], [0.28, 2.02], [0.4, 2.12], [0.42, 2.26], [0.3, 2.34], [0, 2.3]], small ? 48 : 96),
    matter({ map: clay, bumpMap: wheel(), bumpScale: 2, roughness: 0.62, clearcoat: 0.25, clearcoatRoughness: 0.45, side: THREE.DoubleSide }),
  );
  lid.castShadow = lid.receiveShadow = true;
  return lid;
}

/* a bowl of lben, the buttermilk that goes with couscous */
export function buildLben(small) {
  const seg = small ? 40 : 72, g = new THREE.Group();
  const glaze = (color, rough = 0.28, coat = 0.9) => matter({ color, roughness: rough, clearcoat: coat, side: THREE.DoubleSide });
  const blue = glaze("#1f3fb4"), white = glaze("#fffaf0", 0.3, 0.5);
  const bowl = new THREE.Mesh(lathe([[0, 0], [0.4, 0], [0.42, 0.08], [0.68, 0.3], [0.8, 0.6], [0.82, 0.66], [0.76, 0.66], [0.64, 0.34], [0.36, 0.14], [0, 0.12]], seg), glaze("#f4ead2"));
  const lip = new THREE.Mesh(new THREE.TorusGeometry(0.79, 0.035, 12, seg).rotateX(Math.PI / 2), blue);
  lip.position.y = 0.66;
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.725, 0.022, 10, seg).rotateX(Math.PI / 2), blue);
  belt.position.y = 0.4;
  const milk = new THREE.Mesh(new THREE.CircleGeometry(0.73, seg).rotateX(-Math.PI / 2), white);
  milk.position.y = 0.55;
  g.add(bowl, lip, belt, milk);
  for (let i = 0; i < 16; i++) {                   // a little froth at the edge
    const a = rand() * 6.3, r = 0.56 + rand() * 0.13;
    const bubble = new THREE.Mesh(new THREE.SphereGeometry(0.014 + rand() * 0.022, 10, 8), white);
    bubble.position.set(Math.cos(a) * r, 0.55, Math.sin(a) * r);
    g.add(bubble);
  }
  return g;
}
