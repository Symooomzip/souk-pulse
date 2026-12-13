import * as THREE from "three";
import { SimplexNoise } from "three/addons/math/SimplexNoise.js";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";

import { phone } from "./device.js";

/* The stuff food is made of: real noise, kneaded shapes that darken in their folds, sauces and clay. */
export const rand = (() => { let s = 23; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
const simplex = new SimplexNoise({ random: rand });
export const noise = (x, y, z, octaves = 3) => {
  let sum = 0, amp = 0.55;
  for (let i = 0; i < octaves; i++) { sum += amp * simplex.noise3d(x, y, z); x *= 2.07; y *= 2.07; z *= 2.07; amp *= 0.5; }
  return sum;                                     // about -1..1
};
const clamp01 = (t) => Math.max(0, Math.min(1, t));

/* a phone shows a dish half as large, so half as many steps along each line look the same */
const steps = (n, least) => (phone ? Math.max(Math.min(n, least), Math.round(n * 0.5)) : n);

/* a ball without seams; `square` pushes it towards a block with soft corners */
export const ball = (detail = 12, square = 0) => {
  let g = new THREE.IcosahedronGeometry(1, steps(detail, 3));
  g.deleteAttribute("uv"); g.deleteAttribute("normal");
  g = mergeVertices(g, 1e-4);
  if (square) {
    const p = g.attributes.position, soft = (v) => Math.sign(v) * Math.pow(Math.abs(v), 1 - square);
    for (let i = 0; i < p.count; i++) p.setXYZ(i, soft(p.getX(i)), soft(p.getY(i)), soft(p.getZ(i)));
  }
  return g;
};

/*
  Pushes a shape in and out with several noises, and colours it: folds dark, ridges light.
  waves: [{ amp, scale: [x, y, z] or n }], tint: (c, x, y, z, push) sets the colour of a point.
*/
export const mould = (g, waves, tint) => {
  const p = g.attributes.position, v = new THREE.Vector3(), c = new THREE.Color(), col = new Float32Array(p.count * 3);
  const seeds = waves.map(() => [rand() * 60, rand() * 60, rand() * 60]);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const { x, y, z } = v;
    let push = 0, fold = 0, total = 0;
    waves.forEach(({ amp, scale, ridged }, k) => {
      const [sx, sy, sz] = Array.isArray(scale) ? scale : [scale, scale, scale], s = seeds[k];
      let n = noise(x * sx + s[0], y * sy + s[1], z * sz + s[2], 2);
      if (ridged) n = 1 - 2.2 * Math.abs(n);
      push += n * amp; fold += n * amp; total += amp;
    });
    v.multiplyScalar(1 + push);
    p.setXYZ(i, v.x, v.y, v.z);
    const f = clamp01(0.5 + (fold / (total || 1)) * 0.8);
    tint ? tint(c, x, y, z, f) : c.setScalar(0.5 + 0.5 * f);
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  flatUV(g);
  g.computeVertexNormals();
  return g;
};
export const flatUV = (g, k = 0.5) => {            // seen from the side, for grain that only needs to be there
  const p = g.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) uv.set([p.getX(i) * k + p.getZ(i) * 0.31 + 0.5, p.getY(i) * k + p.getZ(i) * 0.37 + 0.5], i * 2);
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return g;
};
/* a mix of colours along t, 0..1 */
export const blend = (...stops) => {
  const cs = stops.map((s) => new THREE.Color(s));
  return (c, t) => { const k = clamp01(t) * (cs.length - 1), i = Math.min(cs.length - 2, Math.floor(k)); return c.copy(cs[i]).lerp(cs[i + 1], k - i); };
};

/* a body drawn along a curve: size(t) -> [half width, half height] of its section, squash: (a) -> k */
export const loft = (path, size, { along = 48, around = 28, section = () => 1 } = {}) => {
  along = steps(along, 10); around = steps(around, 8);
  const curve = new THREE.CatmullRomCurve3(path.map((p) => new THREE.Vector3(...p)));
  const pos = [], index = [], up = new THREE.Vector3(0, 1, 0), side = new THREE.Vector3(), top = new THREE.Vector3(), q = new THREE.Vector3();
  for (let i = 0; i <= along; i++) {
    const t = i / along, at = curve.getPoint(t), dir = curve.getTangent(t), [w, h] = size(t);
    side.crossVectors(up, dir).normalize(); top.crossVectors(dir, side);
    for (let j = 0; j < around; j++) {
      const a = (j / around) * Math.PI * 2, k = section(a, t);
      q.copy(at).addScaledVector(side, Math.cos(a) * w * k).addScaledVector(top, Math.sin(a) * h * k);
      pos.push(q.x, q.y, q.z);
    }
  }
  for (let i = 0; i < along; i++) for (let j = 0; j < around; j++) {
    const a = i * around + j, b = i * around + ((j + 1) % around), d = a + around, e = b + around;
    index.push(a, b, d, b, e, d);
  }
  for (const [ring, flip] of [[0, true], [along, false]]) {
    const at = curve.getPoint(ring / along), mid = pos.length / 3;
    pos.push(at.x, at.y, at.z);
    for (let j = 0; j < around; j++) { const a = ring * around + j, b = ring * around + ((j + 1) % around); index.push(...(flip ? [mid, b, a] : [mid, a, b])); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return flatUV(g);
};
/* colours every point by where it is */
export const stain = (g, pick) => {
  const p = g.attributes.position, n = g.attributes.normal, c = new THREE.Color(), col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { pick(c, p.getX(i), p.getY(i), p.getZ(i), n ? n.getY(i) : 0); col.set([c.r, c.g, c.b], i * 3); }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  return g;
};

/* ---------------------------------------------------------------- canvases */
export function canvasOf(w, h, paint) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  paint(c.getContext("2d"), w, h);
  return c;
}
export function texture(w, h, paint, srgb = true) {
  const t = new THREE.CanvasTexture(typeof paint === "function" ? canvasOf(w, h, paint) : paint);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = phone ? 4 : 8;
  return t;
}
/* fills a canvas pixel by pixel from noise that repeats at the edges: pick(n1, n2) -> [r, g, b] */
export const cloud = (g, w, h, scale, pick, stretch = 1) => {
  const most = phone ? 60000 : 130000;
  if (w * h > most * 1.15) {                            // noise is slow: work it out small, then enlarge
    const k = Math.sqrt(most / (w * h));
    g.imageSmoothingQuality = "high";
    g.drawImage(canvasOf(Math.round(w * k), Math.round(h * k), (s, sw, sh) => cloud(s, sw, sh, scale, pick, stretch)), 0, 0, w, h);
    return;
  }
  const img = g.createImageData(w, h), d = img.data, T = Math.PI * 2, R = scale / T;
  const ca = [], sa = [];
  for (let x = 0; x < w; x++) { ca.push(Math.cos((x / w) * T) * R); sa.push(Math.sin((x / w) * T) * R); }
  for (let y = 0, i = 0; y < h; y++) {
    // the last tenth melts back into the first, so the picture tiles upwards too
    const v = (y / h) * scale * stretch, m = clamp01((y / h - 0.88) / 0.12);
    for (let x = 0; x < w; x++, i += 4) {
      let a = noise(ca[x], sa[x], v, 4), b = noise(ca[x] * 4.1 + 9, sa[x] * 4.1, v * 4.1 + 5, 2);
      if (m) { a += (noise(ca[x], sa[x], v - scale * stretch, 4) - a) * m; b += (noise(ca[x] * 4.1 + 9, sa[x] * 4.1, (v - scale * stretch) * 4.1 + 5, 2) - b) * m; }
      const [r, gr, bl] = pick(a, b);
      d[i] = r; d[i + 1] = gr; d[i + 2] = bl; d[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
};

/*
  Every surface is the same material with other numbers: the graphics card then prepares one or
  two programs instead of dozens, which is what makes a dish appear at once.
*/
let blank = null;
export const matter = (look) => {
  blank ??= texture(4, 4, (g) => { g.fillStyle = "#fff"; g.fillRect(0, 0, 4, 4); }, true);
  const given = Object.fromEntries(Object.entries(look).filter(([, v]) => v != null));
  return new THREE.MeshPhysicalMaterial({ map: blank, roughnessMap: blank, bumpMap: grain(), bumpScale: 0.6, side: THREE.DoubleSide, ...given, clearcoat: Math.max(0.001, look.clearcoat ?? 0) });
};

/* fine grain used as a bump on almost everything */
let grainMap = null;
export const grain = () => (grainMap ??= texture(256, 256, (g, w, h) => cloud(g, w, h, 9, (a, b) => { const v = 128 + a * 70 + b * 60; return [v, v, v]; }), false));
/* fibres running along x, for meat */
let fibreMap = null;
export const fibres = () => (fibreMap ??= texture(256, 256, (g, w, h) => {
  g.fillStyle = "#909090"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) {
    const v = rand() < 0.5 ? 40 : 225, x = rand() * w, y = rand() * h, l = 20 + rand() * 90;
    g.strokeStyle = `rgba(${v},${v},${v},.22)`; g.lineWidth = 0.6 + rand() * 1.8;
    for (const ox of [0, -w]) { g.beginPath(); g.moveTo(x + ox, y); g.quadraticCurveTo(x + ox + l / 2, y + (rand() - 0.5) * 9, x + ox + l, y); g.stroke(); }
  }
}, false));

const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
/*
  A cooked sauce seen from above. Returns { map, bump, rough }: thick where it is dark and matt,
  thin and shiny where the oil has come up.  { deep, mid, oil, specks, pools, size }
*/
export function sauce({ deep, mid, oil, herbs = 260, eyes = 260, pools = 0.18, size = 1024, grid = phone ? 210 : 320 }) {
  const D = rgb(deep), M = rgb(mid), O = rgb(oil);
  const bump = document.createElement("canvas"), rough = document.createElement("canvas");
  
  const base = canvasOf(grid, grid, (g, w, h) => {
    const bi = new ImageData(w, h), ri = new ImageData(w, h);
    let k = 0;
    cloud(g, w, h, 5, (a, b) => {
      const wet = clamp01((a - (0.42 - pools)) * 4), t = clamp01(0.5 + a * 0.6 + b * 0.45);
      const v = 120 + b * 80 + a * 50 - wet * 30, r = 150 - wet * 120 + b * 40;
      bi.data.set([v, v, v, 255], k); ri.data.set([r, r, r, 255], k); k += 4;
      return mix(mix(D, M, t), O, wet * 0.55);
    });
    for (const [c, img] of [[bump, bi], [rough, ri]]) { c.width = w; c.height = h; c.getContext("2d").putImageData(img, 0, 0); }
  });
  const big = (c, more) => canvasOf(size, size, (g) => { g.drawImage(c, 0, 0, size, size); more?.(g); });
  const spots = Array.from({ length: eyes }, () => [rand() * size, rand() * size, 2 + rand() * rand() * 17]);
  const bits = Array.from({ length: herbs }, () => [rand() * size, rand() * size, 1 + rand() * 4, rand() * 3, rand()]);
  const round = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); };
  const map = big(base, (g) => {
    for (const [x, y, r] of spots) {               // eyes of oil, each with a bright rim
      g.fillStyle = `rgba(${O},.5)`; round(g, x, y, r); g.fill();
      g.strokeStyle = `rgba(${mix(O, [255, 245, 210], 0.45)},.55)`; g.lineWidth = 1.2; round(g, x, y, r); g.stroke();
    }
    for (const [x, y, r, a, k] of bits) {
      g.fillStyle = k < 0.55 ? `rgba(${k < 0.25 ? "58,84,28" : "84,108,40"},.8)` : `rgba(${mix(D, [30, 10, 4], 0.6)},.6)`;
      g.beginPath(); g.ellipse(x, y, r * 1.5, r * 0.7, a, 0, 7); g.fill();
    }
  });
  return {
    map: texture(0, 0, map),
    bump: texture(0, 0, big(bump, (g) => { for (const [x, y, r] of spots) { g.fillStyle = "rgba(170,170,170,.6)"; round(g, x, y, r); g.fill(); } }), false),
    rough: texture(0, 0, big(rough, (g) => { for (const [x, y, r] of spots) { g.fillStyle = "rgba(20,20,20,.8)"; round(g, x, y, r); g.fill(); } }), false),
  };
}

/* hand-thrown clay under glaze: rings of the wheel and dimples */
let clayBump = null;
export const wheel = () => (clayBump ??= texture(512, 512, (g, w, h) => {
  cloud(g, w, h, 7, (a, b) => { const v = 128 + a * 46 + b * 18; return [v, v, v]; });
  for (let i = 0; i < 60; i++) { g.fillStyle = rand() < 0.5 ? "rgba(255,255,255,.07)" : "rgba(0,0,0,.08)"; g.fillRect(0, rand() * h, w, 1 + rand() * 7); }
}, false));
/* bare, broken terracotta */
let brokenMap = null;
export const broken = () => (brokenMap ??= texture(512, 512, (g, w, h) => {
  cloud(g, w, h, 14, (a, b) => mix([128, 58, 32], [186, 104, 64], clamp01(0.5 + a * 0.5 + b * 0.5)));
  for (let i = 0; i < 900; i++) { g.fillStyle = rand() < 0.4 ? "rgba(240,210,170,.5)" : "rgba(60,22,10,.45)"; g.beginPath(); g.arc(rand() * w, rand() * h, 0.6 + rand() * 2.2, 0, 7); g.fill(); }
}));

/* a round Moroccan loaf, khobz: thick, golden, dusted with semolina, pricked with a fork */
export function buildKhobz(small) {
  const crust = texture(1024, 1024, (g, w, h) => {
    cloud(g, w, h, 6, (a, b) => {
      const t = clamp01(0.42 + a * 0.75 + b * 0.16);
      return t < 0.5 ? mix([238, 205, 148], [214, 154, 84], t * 2) : mix([214, 154, 84], [152, 84, 34], t * 2 - 1);
    });
    const edge = g.createRadialGradient(w / 2, h / 2, w * 0.2, w / 2, h / 2, w * 0.5);      // the oven browns the shoulder
    edge.addColorStop(0, "rgba(130,64,20,0)"); edge.addColorStop(0.72, "rgba(146,76,26,.35)"); edge.addColorStop(1, "rgba(240,214,164,.35)");
    g.fillStyle = edge; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 5200; i++) {                // semolina and flour
      const a = rand() * 6.3, d = Math.sqrt(rand()) * w * 0.49, s = 0.8 + rand() * 2.6;
      g.fillStyle = `rgba(255,${240 + rand() * 12},${205 + rand() * 30},${0.35 + rand() * 0.5})`;
      g.fillRect(w / 2 + Math.cos(a) * d, h / 2 + Math.sin(a) * d, s, s);
    }
    for (let i = 0; i < 13; i++) {                  // fork holes
      const a = i * 2.4, d = w * 0.085 * Math.sqrt(i);
      g.fillStyle = "rgba(90,44,14,.85)"; g.beginPath(); g.arc(w / 2 + Math.cos(a) * d, h / 2 + Math.sin(a) * d, 5, 0, 7); g.fill();
    }
  });
  const crumb = texture(512, 256, (g, w, h) => {
    cloud(g, w, h, 12, (a, b) => mix([232, 208, 160], [252, 240, 212], clamp01(0.55 + a * 0.6 + b * 0.4)));
    for (let i = 0; i < 1500; i++) {
      const s = 0.8 + rand() * rand() * 8;
      g.fillStyle = `rgba(150,104,52,${0.2 + rand() * 0.35})`;
      g.beginPath(); g.ellipse(rand() * w, rand() * h, s * 1.3, s * 0.8, rand() * 0.6, 0, 7); g.fill();
    }
  });
  const H = 0.2, R = 0.5;
  const loaf = (sweep = Math.PI * 2) => {
    const pts = [[0.0001, 0], [0.3, 0], [0.43, 0.008], [0.485, 0.045], [0.5, 0.09], [0.485, 0.135], [0.43, 0.175], [0.3, 0.198], [0.15, 0.204], [0.0001, 0.205]];
    const g = new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(40).map((v) => new THREE.Vector2(Math.max(0.0001, v.x), v.y)), small ? 48 : 80, 0, sweep);
    const p = g.attributes.position, uv = g.attributes.uv, sx = rand() * 40;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = noise(x * 2.6 + sx, y * 2, z * 2.6, 3);
      const k = 1 + n * 0.035;
      p.setXYZ(i, x * k, y * (1 + n * 0.16), z * k);
      uv.setXY(i, 0.5 + x * 0.98, 0.5 + z * 0.98);
    }
    g.computeVertexNormals();
    return g;
  };
  const skin = matter({ map: crust, bumpMap: crust, bumpScale: 1.2, roughness: 0.82 });
  const inside = matter({ map: crumb, bumpMap: crumb, bumpScale: 2.5, roughness: 0.95, side: THREE.DoubleSide });
  const group = new THREE.Group();
  const whole = new THREE.Mesh(loaf(), skin);
  const second = new THREE.Mesh(loaf(), skin);
  second.position.set(0.05, 0.185, -0.04); second.rotation.set(0.03, 1.4, -0.04);
  // a half torn open, leaning on the pile, crumb outwards
  const half = new THREE.Group();
  const crustHalf = loaf(Math.PI), hp = crustHalf.attributes.position, rows = 41, cols = hp.count / rows, rim = [];
  for (let i = 0; i < rows; i++) rim.push(new THREE.Vector3().fromBufferAttribute(hp, i));
  for (let i = rows - 1; i >= 0; i--) rim.push(new THREE.Vector3().fromBufferAttribute(hp, (cols - 1) * rows + i));
  const fp = [], fuv = [], fi = [], STEPS = 8, mid = new THREE.Vector3(0, 0.1, 0), v = new THREE.Vector3();
  rim.forEach((r) => { for (let k = 0; k <= STEPS; k++) {
    const u = k / STEPS; v.copy(r).lerp(mid, u);
    fp.push(v.x + (u ? 0.018 * noise(v.z * 9, v.y * 12, 3, 2) : 0), v.y, v.z); fuv.push(v.z + 0.5, v.y * 2.2);
  } });
  for (let i = 0; i < rim.length - 1; i++) for (let k = 0; k < STEPS; k++) { const p = i * (STEPS + 1) + k, q = p + STEPS + 1; fi.push(p, q, p + 1, p + 1, q, q + 1); }
  const cut = new THREE.BufferGeometry();
  cut.setAttribute("position", new THREE.Float32BufferAttribute(fp, 3)); cut.setAttribute("uv", new THREE.Float32BufferAttribute(fuv, 2)); cut.setIndex(fi); cut.computeVertexNormals();
  half.add(new THREE.Mesh(crustHalf, skin), new THREE.Mesh(cut, inside));
  half.rotation.set(0, Math.PI / 2 + 0.25, 0);
  half.position.set(-0.02, 0.39, 0.02);
  group.scale.y = 1.2;
  group.add(whole, second, half);
  return group;
}

/* ------------------------------------------------------------------- light
  A dark kitchen with one large window, a smaller one and a warm wall: that is what wet food reflects. */
export function kitchen(renderer) {
  const room = new THREE.Scene();
  const panel = (w, h, at, color, power) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
    m.position.set(...at); m.lookAt(0, 0, 0); room.add(m);
  };
  room.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: "varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
    fragmentShader: "varying vec3 p; void main(){ float h = normalize(p).y; gl_FragColor = vec4(mix(mix(vec3(.62,.38,.16), vec3(.42,.33,.25), smoothstep(-.6,.1,h)), vec3(.62,.6,.58), smoothstep(.1,1.,h)), 1.); }",
  })));
  panel(7, 6, [-9, 9, -2], "#fff4e2", 9);
  panel(3, 5, [10, 6, 3], "#ffe9c8", 3.5);
  panel(9, 2.5, [0, 8, 11], "#ffffff", 1.6);
  const pmrem = new THREE.PMREMGenerator(renderer), env = pmrem.fromScene(room, 0.02).texture;
  pmrem.dispose();
  return env;
}

/* Shapes take time to knead, so each is made once and shared by every dish that uses it. */
const shelf = new Map();
export const pool = (make, i = 0) => {
  if (!shelf.has(make)) shelf.set(make, []);
  return (shelf.get(make)[i] ??= make());
};
