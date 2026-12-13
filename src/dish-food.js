import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { ball, blend, flatUV, loft, mould, noise, rand, stain } from "./dish-matter.js";

/*
  Every ingredient as a shape, coloured point by point: dark in the folds, pale where it is torn,
  browned where the pan touched it. About one unit wide, lying along x, y up.
*/
const roundOff = (u, v) => { const m = Math.max(Math.abs(u), Math.abs(v)), l = Math.hypot(u, v) || 1; return 0.3 + (0.7 * m) / l; };   // a square that lost its corners
const squash = (g, x, y, z) => g.scale(x, y, z);
const plain = (g) => stain(g, (c) => c.set("#ffffff"));
const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/* braised lamb or beef: pulled apart along its fibres, dark outside, pale where it tore */
export const meatChunk = () => {
  const tone = blend("#3c1a0c", "#7a4022", "#a8663e", "#cf9a70"), s = rand() * 50;
  const g = squash(ball(18, 0.34), 1.15, 0.78, 0.9);
  return mould(g, [{ amp: 0.16, scale: 1.15 }, { amp: 0.085, scale: [0.8, 4.6, 4.6], ridged: true }, { amp: 0.03, scale: [2.5, 11, 11] }],
    (c, x, y, z, f) => tone(c, f * 0.72 + 0.34 * smooth(0.05, 0.6, noise(x * 1.3 + s, y * 1.3, z * 1.3, 2))));
};
/* chicken pulled into shreds: flat strips of muscle, stained by the saffron */
export const chickenShred = () => {
  const tone = blend("#7a4416", "#bf8236", "#dfae66", "#f0d09a"), s = rand() * 50;
  return mould(squash(ball(16, 0.3), 1.35, 0.6, 0.8), [{ amp: 0.2, scale: 1.1 }, { amp: 0.1, scale: [0.5, 6.5, 6.5], ridged: true }, { amp: 0.03, scale: [2, 14, 14] }],
    (c, x, y, z, f) => tone(c, f * 0.8 + 0.4 * smooth(-0.2, 0.5, noise(x + s, y * 1.5, z * 1.5, 2)) - 0.1));
};
/* a leg, thigh and all: saffron skin, browned here and there, shrunk back from the bone */
export const chickenLeg = () => {
  const s = rand() * 50;
  const width = new THREE.SplineCurve([[0, 0.02], [0.05, 0.2], [0.17, 0.335], [0.32, 0.37], [0.5, 0.3], [0.64, 0.215], [0.75, 0.13], [0.8, 0.075], [0.9, 0.07], [0.95, 0.12], [0.985, 0.1], [1, 0.02]].map(([x, y]) => new THREE.Vector2(x, y))).getPoints(200);
  const at = (t) => width[Math.round(t * 200)].y;
  const g = loft([[-1, 0.02, 0.12], [-0.55, 0.06, 0.02], [0, 0.04, 0], [0.5, -0.03, 0.08], [1.1, -0.1, 0.22]], (t) => [at(t), at(t) * 0.82], { along: 70, around: 40 });
  const skin = blend("#5a2608", "#a85f16", "#d8952e", "#eebb58"), bone = new THREE.Color("#e9dcc0"), flesh = new THREE.Color("#ecd2a2"), burnt = new THREE.Color("#6a2e0c");
  const p = g.attributes.position, n = g.attributes.normal, v = new THREE.Vector3(), m = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {              // wrinkles run round the leg, pores everywhere
    v.fromBufferAttribute(p, i); m.fromBufferAttribute(n, i);
    const soft = 1 - smooth(0.5, 0.66, v.x);
    const k = (0.05 * noise(v.x * 2 + s, v.y * 2, v.z * 2, 2) + 0.022 * (1 - 2 * Math.abs(noise(v.x * 7 + s, v.y * 3, v.z * 3, 2))) + 0.006 * noise(v.x * 26, v.y * 26, v.z * 26, 1)) * soft;
    v.addScaledVector(m, k); p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return stain(g, (c, x, y, z) => {
    const a = noise(x * 1.7 + s, y * 1.7, z * 1.7, 3), b = 1 - 2 * Math.abs(noise(x * 7 + s, y * 3, z * 3, 2));
    skin(c, 0.62 + a * 0.45 + b * 0.12);
    c.lerp(burnt, 0.75 * smooth(0.22, 0.6, noise(x * 2.4 - s, y * 2.4, z * 2.4, 3)) * smooth(-0.1, 0.25, y));
    const edge = 0.6 + noise(y * 6 + s, z * 6, 0, 2) * 0.09;
    c.lerp(flesh, smooth(edge, edge + 0.05, x)); c.lerp(bone, smooth(0.73, 0.79, x));
  });
};

/* prunes swell and wrinkle in the sauce; raisins are the same, smaller and browner */
const wrinkled = (tones) => () => {
  const tone = blend(...tones);
  return mould(squash(ball(16), 1.18, 0.82, 0.94), [{ amp: 0.08, scale: 1.1 }, { amp: 0.085, scale: [1.3, 2.9, 2.9], ridged: true }, { amp: 0.02, scale: 8 }], (c, x, y, z, f) => tone(c, f));
};
export const prune = wrinkled(["#080304", "#1e0c0e", "#3a191a", "#5a2c2a"]);
export const raisin = wrinkled(["#2a1206", "#6b3512", "#a05a24"]);
/* almonds, skinned and fried: split down the side, golden in streaks */
export const almond = () => {
  const tone = blend("#7c3e12", "#bf7c34", "#dfa95e", "#f0cf94"), s = rand() * 50;
  const g = ball(12), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), k = x > 0 ? 1 - 0.62 * x * x : 1 - 0.12 * x * x; p.setXYZ(i, x * 1.35, p.getY(i) * 0.4 * k, p.getZ(i) * 0.76 * k); }
  return mould(g, [{ amp: 0.025, scale: 2 }, { amp: 0.018, scale: [0.6, 9, 9] }], (c, x, y, z, f) => tone(c, 0.5 + 0.55 * noise(x * 0.9 + s, y * 4, z * 5, 3) + (f - 0.5) * 0.4));
};
export const almondChip = () => {
  const tone = blend("#b87a3c", "#e6c48e", "#f8e8c8");
  return mould(squash(ball(6, 0.42), 1.1, 0.6, 0.85), [{ amp: 0.2, scale: 1.4 }], (c, x, y, z, f) => tone(c, f + y * 0.2));
};
export const sesame = () => {
  const g = ball(3), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), k = x > 0 ? 1 - 0.6 * x * x : 1; p.setXYZ(i, x * 1.5, p.getY(i) * 0.45 * k, p.getZ(i) * 0.8 * k); }
  g.computeVertexNormals();
  return plain(flatUV(g));
};
/* olives: the skin is bruised where they were cracked */
export const olive = () => {
  const s = rand() * 50, pale = blend("#7c6c68", "#e8dedb", "#ffffff");
  return mould(squash(ball(12), 1.16, 0.92, 0.92), [{ amp: 0.035, scale: 1.6 }, { amp: 0.012, scale: 7 }], (c, x, y, z) => { pale(c, 0.62 + noise(x * 2 + s, y * 2, z * 2, 3) * 0.7); if (x > 1.08) c.multiplyScalar(0.35); });
};
/* pieces with a rind: the section is a wedge, rind below, flesh on top coming to an edge */
const wedge = (bend, thick, tint) => {
  const section = (a) => { const s = Math.sin(a), c = Math.abs(Math.cos(a)); return s > 0 ? 1 / (s + c * 1.15) * 1.02 : 1; };
  const g = loft([[-1, bend, 0], [-0.55, -bend * 0.1, 0], [0, -bend * 0.5, 0], [0.55, -bend * 0.1, 0], [1, bend, 0]], (t) => { const k = Math.pow(Math.sin(Math.PI * Math.min(0.985, Math.max(0.015, t))), 0.5); return [thick * k, thick * 0.9 * k]; }, { along: 40, around: 36, section });
  const s = rand() * 40;
  return stain(g, (c, x, y, z, up) => tint(c, x, y, z, up, s));
};
export const lemonWedge = () => {                  // kept in salt until the rind turns to glass
  const rind = blend("#b87a06", "#e6ac12", "#f6cf3c"), pulp = blend("#d9a52a", "#f3d878", "#fbeeb8");
  return wedge(0.34, 0.42, (c, x, y, z, up, s) => (up > 0.25 ? pulp(c, 0.5 + noise(x * 9 + s, y * 3, z * 3, 2)) : rind(c, 0.6 + noise(x * 5 + s, y * 5, z * 5, 3) * 0.6)));
};
export const lemonStrip = () => {
  const rind = blend("#c98c08", "#ecb81c", "#fadc62");
  return mould(squash(ball(8, 0.4), 1.7, 0.34, 0.6), [{ amp: 0.12, scale: 1.3 }], (c, x, y, z, f) => rind(c, f));
};
export const lemonSlice = () => {                  // cooked: the peel darkens, the cells stay clear
  const peel = blend("#c98a0a", "#eab61e"), pith = new THREE.Color("#f6e6b0"), cell = blend("#d9a21e", "#f2cc4a", "#f9e28a"), char = new THREE.Color("#7a3f10"), s = rand() * 50;
  const N = 72, M = 26, pos = [], index = [];
  for (let side = 0; side < 2; side++) for (let i = 0; i <= M; i++) for (let j = 0; j < N; j++) {
    const a = (j / N) * Math.PI * 2, r = i / M, edge = Math.sqrt(Math.max(0, 1 - Math.pow(r, 14)));
    const spoke = Math.abs(((a / (Math.PI * 2)) * 9) % 1 - 0.5) * 2, dent = r < 0.8 && r > 0.1 ? 0.028 * smooth(1, 0.8, spoke) : 0;
    pos.push(Math.cos(a) * r, (side ? -1 : 1) * 0.085 * edge - (side ? -dent : dent) + 0.06 * noise(Math.cos(a) * r + s, Math.sin(a) * r, 0, 2), Math.sin(a) * r);
  }
  for (let side = 0; side < 2; side++) for (let i = 0; i < M; i++) for (let j = 0; j < N; j++) {
    const o = side * (M + 1) * N, a = o + i * N + j, b = o + i * N + ((j + 1) % N), d = a + N, e = b + N;
    index.push(...(side ? [a, d, b, b, d, e] : [a, b, d, b, e, d]));
  }
  const slice = new THREE.BufferGeometry();
  slice.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); slice.setIndex(index); slice.computeVertexNormals();
  flatUV(slice);
  return stain(slice, (c, x, y, z) => {
    const r = Math.hypot(x, z), a = Math.atan2(z, x) + Math.PI, spoke = Math.abs(((a / (Math.PI * 2)) * 9) % 1 - 0.5) * 2;
    if (r > 0.93) peel(c, 0.5 + noise(x * 6 + s, z * 6, 0, 2));
    else if (r > 0.81 || r < 0.09 || spoke > 0.92) c.copy(pith);
    else cell(c, 0.5 + noise(a * 9, r * 3 + s, 0, 2) * 0.7);
    c.lerp(char, 0.55 * smooth(0.25, 0.6, noise(x * 2.5 - s, z * 2.5, 3, 3)));
  });
};

/* couscous vegetables, halved lengthwise: cut side up, skin below */
const halved = (path, size, top, tint) => {
  const section = (a) => { const s = Math.sin(a); return s > top ? top / s : 1; };
  const g = loft(path, size, { along: 46, around: 36, section }), s = rand() * 50;
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 0.03 * noise(x * 2.2 + s, y * 4, z * 4, 2); p.setXYZ(i, x, y + k, z * (1 + k * 2)); }
  g.computeVertexNormals();
  return stain(g, (c, x, y, z, up) => tint(c, x, y, z, up, s));
};
export const carrot = () => {
  const r = (t) => 0.235 * (1 - 0.55 * t) * Math.min(1, Math.sqrt(Math.min(t, 1 - t) * 14));
  const out = blend("#a83c08", "#e2691a", "#f08a34"), core = blend("#e8821e", "#f8b24e");
  return halved([[-1, 0, 0], [-0.3, 0.02, 0.03], [0.4, 0.01, -0.02], [1, -0.03, 0.03]], (t) => [r(t), r(t)], 0.2, (c, x, y, z, up, s) => {
    const n = 0.5 + noise(x * 3 + s, z * 14, y * 5, 3) * 0.7, w = Math.abs(z) / (0.235 * (0.75 - x * 0.28));
    up > 0.5 && w < 0.42 ? core(c, n) : out(c, up > 0.5 ? n + 0.18 : n);
  });
};
export const courgette = () => {
  const r = (t) => 0.27 * Math.min(1, Math.pow(Math.min(t, 1 - t) * 7, 0.45));
  const skin = blend("#1c3a12", "#3d6a20", "#6f943c"), flesh = blend("#a9ad58", "#d3d48e", "#ebe8b6"), seed = blend("#98984a", "#c4c076");
  return halved([[-1, 0, 0], [0, 0.02, 0.03], [1, 0, -0.02]], (t) => [r(t), r(t) * 0.92], 0.16, (c, x, y, z, up, s) => {
    const n = 0.5 + noise(x * 4 + s, z * 9, y * 9, 3) * 0.7;
    if (up < 0.45) return skin(c, n);
    if (Math.abs(z) < 0.12 && Math.abs(x) < 0.82) return seed(c, 0.5 + noise(x * 14 + s, z * 16, 0, 2));
    return flesh(c, n);
  });
};
export const pumpkin = () => {                     // a crescent with its striped rind
  const rind = blend("#4a4a18", "#8a7a2c", "#c08a34"), flesh = blend("#c25a0a", "#ee8c1c", "#f9b347");
  return wedge(0.36, 0.3, (c, x, y, z, up, s) => (up < -0.1 ? rind(c, 0.5 + noise(x * 3 + s, z * 12, 0, 3) * 0.9) : flesh(c, 0.5 + noise(x * 6 + s, y * 6, z * 14, 3) * 0.75)));
};
export const turnip = () => {
  const s = rand() * 50, white = blend("#cdbd92", "#f0e6c8", "#fbf6e4"), purple = new THREE.Color("#9a6484");
  const g = ball(14), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, Math.min(0.22, p.getY(i)));
  return mould(g, [{ amp: 0.05, scale: 1.3 }], (c, x, y, z) => { white(c, 0.55 + noise(x * 3 + s, y * 3, z * 3, 3) * 0.6); if (y < 0.2) c.lerp(purple, 0.75 * smooth(0, 0.6, x)); });
};
export const cabbage = () => {                     // a quarter, its leaves packed like pages
  const tone = blend("#4e6e24", "#8fae52", "#cfd89a", "#f0f0d2"), s = rand() * 50;
  return mould(squash(ball(22, 0.1), 1.05, 0.62, 0.7), [{ amp: 0.1, scale: 1.2 }, { amp: 0.15, scale: [0.9, 4.2, 1.6], ridged: true }, { amp: 0.04, scale: 6 }],
    (c, x, y, z, f) => tone(c, f * 0.85 + 0.22 * x + 0.16 * noise(x * 7 + s, y * 2, z * 7, 2)));
};
export const vegDice = (...tones) => () => {
  const tone = blend(...tones);
  return mould(squash(ball(9, 0.42), 1.15, 0.82, 0.86), [{ amp: 0.13, scale: 1.1 }, { amp: 0.03, scale: 5 }], (c, x, y, z, f) => tone(c, f));
};
export const tomatoBit = () => {                   // cooked down: skin, pulp and a seed or two
  const tone = blend("#4a0c04", "#8a1a08", "#b8300e", "#d85a24"), seed = new THREE.Color("#f0c46a"), s = rand() * 50;
  return mould(squash(ball(12, 0.22), 1.2, 0.62, 0.9), [{ amp: 0.24, scale: 1.25 }, { amp: 0.06, scale: 4, ridged: true }], (c, x, y, z, f) => { tone(c, f); if (y > 0 && noise(x * 7 + s, y * 7, z * 7, 1) > 0.36) c.lerp(seed, 0.7); });
};
/* aubergine, soft and collapsed, with a strip of its skin left on */
export const aubergineBit = () => {
  const flesh = blend("#4c2a12", "#8a5c30", "#b98a52", "#d9b67e"), skin = blend("#12060f", "#2e1230", "#4d2648"), s = rand() * 50;
  return mould(squash(ball(14, 0.3), 1.35, 0.6, 0.8), [{ amp: 0.2, scale: 1.1 }, { amp: 0.09, scale: [1.4, 5, 5], ridged: true }], (c, x, y, z, f) => {
    const edge = -0.12 + noise(x * 3 + s, 0, z * 3, 2) * 0.2;
    z < edge - 0.2 ? skin(c, f) : flesh(c, f);
  });
};
/* a strip cut across an onion or a pepper: a bent ribbon */
const ribbon = (wide, thick, curl, tones) => () => {
  const tone = blend(...tones), s = rand() * 50, c1 = curl * (0.7 + rand() * 0.6);
  const path = Array.from({ length: 6 }, (_, i) => { const t = i / 5 - 0.5; return [t * 2, 0.1 * Math.sin(t * 5 + s), c1 * (0.25 - t * t) * 4]; });
  const g = loft(path, (t) => { const k = Math.pow(Math.sin(Math.PI * Math.min(0.97, Math.max(0.03, t))), 0.2); return [thick * k, wide * k]; }, { along: 24, around: 12 });
  return stain(g, (c, x, y, z) => tone(c, 0.55 + noise(x * 2.4 + s, y * 7, z * 2, 3) * 0.8));
};
export const onionStrip = ribbon(0.12, 0.05, 0.5, ["#a8641a", "#d29a3c", "#e8bf68", "#f4dc9c"]);
export const onionPale = ribbon(0.2, 0.065, 0.45, ["#b88a4c", "#e6cf9c", "#f8efd6"]);
export const redPepper = ribbon(0.2, 0.075, 0.45, ["#5a0a04", "#a81a0a", "#d83a1c", "#ee6a40"]);
export const greenPepper = ribbon(0.2, 0.075, 0.45, ["#1e380c", "#45701e", "#7a9c3a"]);
export const celeryBit = ribbon(0.26, 0.11, 0.22, ["#5f7a2a", "#9db05a", "#cdd592"]);
export const potato = () => {                      // a round of potato, yellow with saffron
  const tone = blend("#a86c14", "#dca638", "#f0cb70"), s = rand() * 50;
  const g = ball(12), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getZ(i)); p.setY(i, Math.sign(p.getY(i)) * 0.17 * Math.sqrt(Math.max(0, 1 - Math.pow(r, 6)))); }
  return mould(g, [{ amp: 0.06, scale: 1.4 }], (c, x, y, z) => tone(c, 0.55 + noise(x * 2.4 + s, y * 2, z * 2.4, 4) * 0.7));
};

/* pulses */
export const chickpea = () => {                    // a seam down the back and a small beak
  const tone = blend("#a0702c", "#d8ab64", "#eccb92"), g = ball(11), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), beak = 0.26 * Math.pow(Math.max(0, x), 9), seam = 0.09 * Math.exp(-z * z * 60) * smooth(-0.1, 0.7, x);
    const k = 1 + beak - seam; p.setXYZ(i, x * k * 1.06, y * k, z * k);
  }
  return mould(g, [{ amp: 0.028, scale: 1.5 }], (c, x, y, z, f) => tone(c, 0.35 + f * 0.5 - 0.3 * Math.exp(-z * z * 70) * smooth(0, 0.7, x)));
};
export const lentil = () => {
  const tone = blend("#3a2a12", "#6e5428", "#94773e"), g = ball(8), p = g.attributes.position, s = rand() * 50;
  for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getZ(i)); p.setY(i, Math.sign(p.getY(i)) * 0.4 * Math.pow(Math.max(0, 1 - r * r), 0.8)); }
  return mould(g, [{ amp: 0.03, scale: 2 }], (c, x, y, z) => tone(c, 0.5 + noise(x * 3 + s, y * 3, z * 3, 3) * 0.8));
};
export const bean = () => {                        // white beans: creamy, a little split, an eye in the bend
  const tone = blend("#9a6a34", "#e2c084", "#f5e4be"), g = ball(13), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setXYZ(i, x * 1.4, p.getY(i) * 0.62, p.getZ(i) * 0.78 + 0.17 * x * x - 0.06); }
  return mould(g, [{ amp: 0.022, scale: 1.4 }], (c, x, y, z, f) => { tone(c, f * 0.7 + 0.25); if (Math.abs(x) < 0.2 && z < -0.62) c.multiplyScalar(0.45); });
};
export const favaBit = vegDice("#7c7430", "#b8ad58", "#d8cf8c");
export const curd = () => { const tone = blend("#b87c10", "#ecb92e", "#f8da72", "#fdeeb0"); return mould(squash(ball(12), 1.3, 0.8, 1), [{ amp: 0.28, scale: 1.7 }, { amp: 0.1, scale: 5 }], (c, x, y, z, f) => tone(c, f)); };

/* bread and pastry */
export const msemen = () => {                      // a torn piece: soft, folded over, blistered by the griddle
  const tone = blend("#8a4812", "#cc8a38", "#eac27a", "#f6dfa8"), N = 26, s = rand() * 50, pos = [], index = [], half = (N + 1) * (N + 1);
  const bendAt = (rand() - 0.5) * 0.5, long = 0.95 + rand() * 0.35;
  for (const under of [0, 1]) for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
    const u = (i / N) * 2 - 1, v = (j / N) * 2 - 1, rim = Math.max(Math.abs(u), Math.abs(v));
    const torn = 1 + 0.16 * noise(u * 1.3 + s, v * 1.3, 3, 2) * rim, q = roundOff(u, v), x = u * long * torn * q, z = v * 0.85 * torn * q;
    const fold = 0.17 * Math.exp(-Math.pow((z - bendAt - 0.2 * x) * 4, 2)) + 0.2 * noise(x * 0.9 + s, z * 0.9, 1, 2);
    const thick = 0.1 * Math.pow(Math.max(0, 1 - Math.pow(rim, 8)), 0.5);
    pos.push(x, fold - 0.12 * (x * x + z * z) + 0.025 * noise(x * 6, z * 6 + s, 2, 2) + (under ? -thick : thick), z);
  }
  for (const under of [0, 1]) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = under * half + j * (N + 1) + i, d = a + N + 1; index.push(...(under ? [a, a + 1, d, a + 1, d + 1, d] : [a, d, a + 1, a + 1, d, d + 1])); }
  const top = new THREE.BufferGeometry();
  top.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); top.setIndex(index); top.computeVertexNormals();
  flatUV(top);
  return stain(top, (c, x, y, z) => tone(c, 0.8 - 0.95 * smooth(0.1, 0.55, noise(x * 2.4 + s, z * 2.4, 5, 3)) + 0.12 * noise(x * 8, z * 8 + s, 0, 2)));
};
/* a corner of warqa left standing on the pie: thin as paper */
export const warqaFlake = () => {
  const tone = blend("#8a4a14", "#d08c3a", "#f0c67c", "#fae2ae"), N = 18, s = rand() * 50, pos = [], index = [];
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
    const u = (i / N) * 2 - 1, v = (j / N) * 2 - 1, k = roundOff(u, v) * (1 + 0.14 * noise(u * 1.2 + s, v * 1.2, 0, 2));
    pos.push(u * k, 0.16 * noise(u * 1.5 + s, v * 1.5, 2, 2) + 0.09 * (1 - 2 * Math.abs(noise(u * 2.6, v * 2.6 + s, 1, 1))), v * 0.7 * k);
  }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, d = a + N + 1; index.push(a, d, a + 1, a + 1, d, d + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(index); g.computeVertexNormals(); flatUV(g);
  return stain(g, (c, x, y, z) => tone(c, 0.6 + 0.9 * noise(x * 1.8 + s, z * 1.8, 4, 3) - 0.3 * smooth(0.7, 1, Math.max(Math.abs(x), Math.abs(z) / 0.7))));
};
export const msemenEdge = () => {                  // the same, seen where the knife went through
  const tone = blend("#9a5a1e", "#dcae62", "#f3dca6");
  return mould(squash(ball(12, 0.4), 2.6, 0.34, 1), [{ amp: 0.1, scale: 0.9 }, { amp: 0.05, scale: [0.8, 14, 2], ridged: true }], (c, x, y, z, f) => tone(c, f));
};
export const strand = () => {                      // vermicelli
  const s = rand() * 9, g = loft([0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => [(t - 0.5) * 7, Math.sin(t * 5 + s) * 0.35, Math.sin(t * 4 + s * 2) * 1.1]), () => [0.3, 0.3], { along: 24, around: 8 });
  return plain(g);
};

/* coriander and parsley: three cut lobes on a stalk, never quite flat */
export const herbLeaf = () => {
  const tone = blend("#16330c", "#2f5c18", "#4f8426", "#7aa845"), s = rand() * 50, N = 54, M = 5, pos = [0, 0, 0], index = [];
  const edge = (a) => {                            // how far the leaf reaches in each direction; the stalk is at -x
    let r = 0.16;
    for (const [dir, len, w] of [[0, 1, 0.44], [1.05, 0.84, 0.42], [-1.05, 0.84, 0.42], [2.0, 0.42, 0.4], [-2.0, 0.42, 0.4]]) { const d = Math.atan2(Math.sin(a - dir), Math.cos(a - dir)); r = Math.max(r, len * Math.pow(Math.max(0, 1 - Math.pow(d / w, 2)), 0.6)); }
    return r * (1 + 0.13 * Math.sin(a * 17 + s));
  };
  for (let i = 1; i <= M; i++) for (let j = 0; j < N; j++) {
    const a = (j / N) * Math.PI * 2 - Math.PI, r = (i / M) * edge(a), x = Math.cos(a) * r, z = Math.sin(a) * r;
    pos.push(x, 0.22 * noise(x * 1.3 + s, z * 1.3, 0, 2) - 0.14 * r * r + 0.05 * Math.abs(Math.sin(a * 3)), z);
  }
  for (let j = 0; j < N; j++) index.push(0, 1 + ((j + 1) % N), 1 + j);
  for (let i = 0; i < M - 1; i++) for (let j = 0; j < N; j++) { const a = 1 + i * N + j, b = 1 + i * N + ((j + 1) % N), d = a + N, e = b + N; index.push(a, b, d, b, e, d); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(index); g.computeVertexNormals(); flatUV(g);
  stain(g, (c, x, y, z) => tone(c, 0.45 + 0.5 * noise(x * 3 + s, z * 3, 0, 3) + 0.22 * Math.pow(Math.abs(Math.sin(Math.atan2(z, x) * 3)), 8)));
  const stalk = stain(loft([[-0.1, 0, 0], [-0.4, -0.03, 0.03], [-0.75, 0.02, -0.02]], () => [0.03, 0.03], { along: 8, around: 6 }), (c) => c.set("#6f9440"));
  return mergeGeometries([g, stalk]);
};
export const herbBit = () => {                     // what the knife leaves
  const tone = blend("#1d3f0f", "#3c6d1f", "#6d9c3c");
  return mould(squash(ball(5, 0.1), 1, 0.12, 0.6), [{ amp: 0.35, scale: 1.5 }], (c, x, y, z, f) => tone(c, f));
};

/* a fried sardine, lying on its side, head outwards */
export const sardine = () => {
  const N = 72, M = 30, pos = [], index = [], s = rand() * 50;
  const tall = new THREE.SplineCurve([[0, 0.25], [0.05, 0.15], [0.12, 0.05], [0.3, 0.135], [0.6, 0.225], [0.8, 0.2], [0.92, 0.125], [0.985, 0.05], [1, 0.005]].map(([x, y]) => new THREE.Vector2(x, y)));
  const bend = (rand() - 0.5) * 0.16;
  for (let i = 0; i <= N; i++) {
    const { x, y: h } = tall.getPoint(i / N), thick = Math.min(h * 0.6, x < 0.13 ? 0.012 + x * 0.1 : 1);
    for (let j = 0; j < M; j++) {
      const a = (j / M) * Math.PI * 2, fork = x < 0.07 ? (0.4 - Math.abs(Math.sin(a))) * 0.16 * (1 - x / 0.07) : 0, w = 1 + 0.05 * noise(x * 6 + s, Math.cos(a), Math.sin(a), 2);
      pos.push((x - 0.5) * 2 + fork, Math.cos(a) * thick * w, Math.sin(a) * h * w + bend * Math.sin(x * Math.PI));
    }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * M + j, b = i * M + ((j + 1) % M); index.push(a, b, a + M, b, b + M, a + M); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(index); g.computeVertexNormals();
  const n = g.attributes.normal;
  if (n.getY(Math.floor(N / 2) * M) < 0) { index.reverse(); g.setIndex(index); g.computeVertexNormals(); }
  flatUV(g);
  const back = new THREE.Color("#22384a"), flank = new THREE.Color("#a9b4b6"), belly = new THREE.Color("#e6dfcc"), gold = new THREE.Color("#a8682a"), burnt = new THREE.Color("#4a2410"), line = new THREE.Color("#6f7c80");
  stain(g, (c, x, y, z) => {
    const k = (z - bend * Math.sin((x / 2 + 0.5) * Math.PI)) / 0.21;
    c.copy(flank).lerp(k > 0 ? back : belly, smooth(0.1, 0.85, Math.abs(k)));
    const scale = Math.sin(x * 95 + (Math.round(k * 11) % 2) * Math.PI) * Math.cos(k * 35);
    if (x < 0.55) c.multiplyScalar(0.94 + 0.1 * scale);
    if (k > 0.18 && k < 0.5 && Math.sin(x * 22 + s) > 0.45 && x < 0.5) c.lerp(back, 0.65);
    if (Math.abs(k - 0.1) < 0.05 && x < 0.55) c.lerp(line, 0.5);
    c.lerp(gold, 0.6 * smooth(0.02, 0.5, noise(x * 2.6 + s, z * 6, 0, 3)));                        // from the pan
    if (x > -0.6 && x < 0.5) c.lerp(burnt, 0.75 * smooth(0.86, 0.97, Math.sin(x * 8.5 + k * 0.9 + s)));   // the slashes
    if (Math.abs(x - 0.6 + k * k * 0.06) < 0.02) c.lerp(back, 0.75);                                  // gill
    if (x > 0.62) c.lerp(flank, 0.35);
    if (x < -0.84) c.lerp(burnt, 0.45);
  });
  const ink = new THREE.Color("#060708"), ring = new THREE.Color("#d8cfb4");
  const eye = stain(new THREE.SphereGeometry(0.048, 18, 12).scale(1, 0.55, 1).translate(0.79, 0.074, 0.03 + bend * 0.3), (c, x, y, z) => c.copy(Math.hypot(x - 0.79, z - 0.03 - bend * 0.3) < 0.029 ? ink : ring));
  return mergeGeometries([g, eye]);
};
export const sardineUpright = () => sardine().rotateX(Math.PI / 2);
export const drop = () => { const g = flatUV(ball(6).scale(1.4, 0.9, 0.7)); g.computeVertexNormals(); return plain(g); };
export const crumb = () => { const g = flatUV(ball(1).scale(1.1, 0.85, 0.95)); g.computeVertexNormals(); return plain(g); };
export const grainOf = () => { const g = flatUV(ball(0).scale(1.1, 0.85, 0.95)); g.computeVertexNormals(); return plain(g); };
