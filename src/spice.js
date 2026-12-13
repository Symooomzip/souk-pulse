import * as THREE from "three";
import { cloud, noise, rand, texture } from "./dish-matter.js";

/*
  A city on the map: a small painted dish of ground spice. The spice starts level with the rim
  and is piled into a souk cone as prices rise.
  buildSpices({ small }) -> { make(i) -> { root, heap, colour(color), glow(on) } }
  The heap is one unit high, so its scale.y is the height of the cone.
*/
const FILL = 0.1, FOOT = 0.325;

/* straight slopes with a soft tip and a little skirt, grooved by the palm of a hand, in a spiral */
function heapGeometry(small) {
  const AROUND = small ? 72 : 144, UP = small ? 26 : 48, pos = [], col = [], uv = [], index = [];
  const GROOVES = 12;
  for (let j = 0; j <= UP; j++) for (let i = 0; i <= AROUND; i++) {
    const t = j / UP, a = (i / AROUND) * Math.PI * 2, x = Math.sin(a), z = Math.cos(a);
    const slope = Math.pow(1 - t, 0.86), tip = Math.sqrt(Math.max(0, 1 - Math.pow(t, 9)));
    const wave = Math.cos(a * GROOVES + t * 5.2), calm = Math.min(1, t * 6) * Math.min(1, (1 - t) * 4);
    const groove = -Math.pow(Math.max(0, wave), 3);                             // narrow furrows, broad ridges between
    const n = noise(x * 2.2, t * 4, z * 2.2, 3);
    const r = Math.max(0.0001, FOOT * slope * tip * (1 + calm * (0.11 * groove + 0.035 * n)) + (j === 0 ? 0.012 : 0));
    pos.push(x * r, t * (1 - 0.02 * t), z * r);
    const shade = 0.68 + 0.36 * Math.pow(t, 0.6) + calm * 0.34 * groove + 0.07 * n;             // darker in the furrows and at the foot
    col.push(shade, shade * (0.985 + 0.02 * t), shade);
    uv.push((i / AROUND) * 5, t * 3);
  }
  for (let j = 0; j < UP; j++) for (let i = 0; i < AROUND; i++) { const p = j * (AROUND + 1) + i, q = p + AROUND + 1; index.push(p, p + 1, q, p + 1, q + 1, q); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/* ground spice: fine powder with coarser bits, pale and dark. Nearly white, the city gives the colour. */
const powder = () => texture(512, 512, (g, w, h) => {
  cloud(g, w, h, 8, (a, b) => { const v = 226 + a * 26 + b * 24; return [v, v * 0.985, v * 0.95]; });
  for (let i = 0; i < 9000; i++) {
    const k = rand();
    g.fillStyle = k < 0.45 ? "rgba(96,34,4,.3)" : k < 0.9 ? "rgba(255,255,250,.6)" : "rgba(60,16,0,.5)";
    const s = 0.7 + rand() * rand() * 3;
    g.fillRect(rand() * w, rand() * h, s, s);
  }
});
const powderBump = () => texture(512, 512, (g, w, h) => {
  g.fillStyle = "#808080"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 26000; i++) { const v = (rand() * 255) | 0, s = 0.8 + rand() * 2.4; g.fillStyle = `rgba(${v},${v},${v},.5)`; g.fillRect(rand() * w, rand() * h, s, s); }
}, false);

/* Fez dishes: v runs from the foot, up the outside (to .55), then back in over the wide rim (.6 to .9) */
const painted = (ink, accent) => texture(2048, 256, (g, w, h) => {
  const band = (from, to, color) => { g.fillStyle = color; g.fillRect(0, (1 - to) * h, w, (to - from) * h); };
  band(0, 1, "#f8f1e1"); band(0, 0.18, ink); band(0.49, 0.6, ink); band(0.6, 0.625, accent); band(0.845, 0.865, accent); band(0.865, 1, ink);
  const N = 12, c = (1 - 0.735) * h, r = w / N;
  for (let i = 0; i < N; i++) {                    // petals and dots round the rim
    const x = (i + 0.5) * r;
    g.fillStyle = i % 2 ? ink : accent;
    g.beginPath(); g.moveTo(x - r * 0.44, c); g.quadraticCurveTo(x, c - h * 0.2, x + r * 0.44, c); g.quadraticCurveTo(x, c + h * 0.2, x - r * 0.44, c); g.fill();
    g.fillStyle = "#f8f1e1"; g.beginPath(); g.ellipse(x, c, r * 0.14, h * 0.028, 0, 0, 7); g.fill();
    g.fillStyle = ink; g.beginPath(); g.arc(x + r / 2, c - h * 0.06, h * 0.013, 0, 7); g.arc(x + r / 2, c + h * 0.06, h * 0.013, 0, 7); g.fill();
    g.strokeStyle = ink; g.lineWidth = h * 0.016; g.beginPath(); g.moveTo(x - r / 2, (1 - 0.28) * h); g.lineTo(x, (1 - 0.4) * h); g.lineTo(x + r / 2, (1 - 0.28) * h); g.stroke();
  }
});

export function buildSpices({ small }) {
  const heapGeo = heapGeometry(small), map = powder(), bump = powderBump();
  const profile = new THREE.SplineCurve([[0.17, 0], [0.2, 0.015], [0.3, 0.06], [0.39, 0.115], [0.47, 0.15], [0.488, 0.162], [0.47, 0.166], [0.4, 0.14], [0.34, 0.105], [0.29, 0.085]].map(([x, y]) => new THREE.Vector2(x, y)));
  const dishGeo = new THREE.LatheGeometry(profile.getPoints(small ? 18 : 34), small ? 40 : 80);
  const glazes = [["#1f3fb4", "#d99a1c"], ["#17704a", "#c8431c"], ["#16246e", "#1f8a5b"]].map(([ink, accent]) => new THREE.MeshPhysicalMaterial({ map: painted(ink, accent), roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.18, side: THREE.DoubleSide }));
  const crumb = new THREE.IcosahedronGeometry(0.011, 0);
  const put = new THREE.Object3D();

  return {
    make(i) {
      const root = new THREE.Group();
      const dish = new THREE.Mesh(dishGeo, glazes[i % glazes.length]);
      const spice = new THREE.MeshPhysicalMaterial({ map, bumpMap: bump, bumpScale: 2.2, vertexColors: true, roughness: 1, sheen: 0.5, sheenRoughness: 0.7, sheenColor: new THREE.Color("#ffd9a0") });
      const heap = new THREE.Mesh(heapGeo, spice);
      heap.position.y = FILL;
      heap.rotation.y = dish.rotation.y = rand() * 6.3;
      // a pinch that missed the dish
      const loose = new THREE.MeshStandardMaterial({ roughness: 1 });
      const grains = new THREE.InstancedMesh(crumb, loose, small ? 10 : 26);
      const lean = rand() * 6.3;
      for (let k = 0; k < grains.count; k++) {
        const a = lean + (rand() - 0.5) * 2.2, d = 0.36 + Math.pow(rand(), 1.6) * 0.24, s = 0.5 + rand();
        put.position.set(Math.sin(a) * d, 0.006, Math.cos(a) * d);
        put.rotation.set(rand() * 3, rand() * 3, 0);
        put.scale.set(s, s * 0.7, s);
        put.updateMatrix();
        grains.setMatrixAt(k, put.matrix);
      }
      dish.castShadow = heap.castShadow = dish.receiveShadow = heap.receiveShadow = true;
      root.add(dish, heap, grains);
      return {
        root, heap,
        colour(c) { spice.color.copy(c); loose.color.copy(c); },
        glow(on) { spice.emissive.set(on ? "#3a0d00" : "#000000"); },
      };
    },
  };
}
