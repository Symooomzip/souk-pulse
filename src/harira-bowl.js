import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

import { phone } from "./device.js";

/*
  The harira in the 3D journey: a zellige-glazed bowl with a shiny soup, and a small plate
  with dates, boiled eggs and khobz beside it. Ingredients drop into the pot one group at a
  time, then the soup level follows the Harira Index year by year.
*/

const clamp01 = (t) => Math.max(0, Math.min(1, t));
const easeOutBack = (t) => { const c = 1.4; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const rand = (() => { let s = 11; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();

/* the order things go into the pot, then onto the plate */
export const POT = ["Viandes fraîches", "Legumes frais", "Légumineuses sèches", "Produits à base de céréale", "Autres plantes aromatiques", "Huiles"];
export const SIDES = ["Fruits secs", "Œufs"];

/* ----------------------------------------------------------------- textures */
function canvasTexture(w, h, paint, srgb = true) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  paint(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = phone ? 4 : 8;
  return t;
}

/* inside of the bowl, v from the centre (0) to the outer edge of the rim (1) */
const V_WALL = 0.3;
const V_RIM = 0.7;
function glazeTexture() {
  return canvasTexture(2048, 512, (g, w, h) => {
    const y = (v) => (1 - v) * h;
    const band = (v0, v1, color) => { g.fillStyle = color; g.fillRect(0, y(v1), w, y(v0) - y(v1)); };
    g.fillStyle = "#f3e8cf";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 700; i++) {                       // glaze variation
      g.fillStyle = `rgba(140,100,50,${rand() * 0.05})`;
      g.fillRect(rand() * w, rand() * h, 2 + rand() * 30, 1 + rand() * 3);
    }
    // a small star medallion in the centre of the bowl
    const sy = y(0.15);
    for (let i = 0; i < 8; i++) {
      const cx = (i / 8) * w + w / 16;
      g.fillStyle = "#1f3f9e";
      g.beginPath();
      g.moveTo(cx, sy - 26); g.lineTo(cx + 22, sy); g.lineTo(cx, sy + 26); g.lineTo(cx - 22, sy);
      g.closePath(); g.fill();
    }
    band(0.005, 0.03, "#1f3f9e");
    // the wall: a blue zigzag between two thin rings
    band(V_WALL + 0.02, V_WALL + 0.028, "#1f3f9e");
    band(V_RIM - 0.06, V_RIM - 0.052, "#1f3f9e");
    g.strokeStyle = "#2f7d4a";
    g.lineWidth = 6;
    g.beginPath();
    const zy = y((V_WALL + V_RIM) / 2 - 0.01);
    for (let x = 0; x <= w; x += 32) g.lineTo(x, zy + ((x / 32) % 2 ? 12 : -12));
    g.stroke();
    // the rim: terracotta edge, then a painted band of arches, leaves and dots
    band(0.955, 1, "#9a4f25");
    band(0.945, 0.955, "#5b2e16");
    band(V_RIM, V_RIM + 0.012, "#1f3f9e");
    band(0.925, 0.935, "#1f3f9e");
    const repeats = 18;
    const top = y(0.92);
    const bot = y(V_RIM + 0.02);
    const bh = bot - top;
    for (let i = 0; i < repeats; i++) {
      const x0 = (i / repeats) * w;
      const cw = w / repeats;
      const cx = x0 + cw / 2;
      g.strokeStyle = "#1f3f9e";
      g.lineWidth = 6;
      g.beginPath();
      g.moveTo(x0 + 8, bot - 3);
      g.quadraticCurveTo(x0 + 10, top + bh * 0.2, cx, top + 4);
      g.quadraticCurveTo(x0 + cw - 10, top + bh * 0.2, x0 + cw - 8, bot - 3);
      g.stroke();
      g.fillStyle = "#2f7d4a";
      g.beginPath();
      g.ellipse(cx, top + bh * 0.56, cw * 0.1, bh * 0.24, 0, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = "#1c5a33";
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(cx, top + bh * 0.36);
      g.lineTo(cx, top + bh * 0.78);
      g.stroke();
      g.fillStyle = "#b8441f";
      for (const [dx, dy] of [[-0.3, 0.76], [0.3, 0.76], [0, 0.18]]) {
        g.beginPath();
        g.arc(cx + dx * cw, top + dy * bh, 6, 0, Math.PI * 2);
        g.fill();
      }
      g.fillStyle = "#1f3f9e";
      g.beginPath();
      g.arc(x0, top + bh * 0.55, 8, 0, Math.PI * 2);
      g.fill();
    }
  });
}

export function soupTexture() {
  return canvasTexture(1024, 1024, (g, w, h) => {
    g.fillStyle = "#b2421b";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2000; i++) {
      const tone = rand();
      g.fillStyle = tone < 0.45 ? "rgba(214,98,38,0.22)" : tone < 0.8 ? "rgba(130,40,16,0.2)" : "rgba(236,140,60,0.25)";
      g.beginPath();
      g.arc(rand() * w, rand() * h, 4 + rand() * 28, 0, Math.PI * 2);
      g.fill();
    }
    for (let i = 0; i < 800; i++) {                        // herb and pepper flecks
      g.fillStyle = rand() < 0.6 ? "rgba(52,96,36,0.8)" : "rgba(60,30,15,0.7)";
      g.fillRect(rand() * w, rand() * h, 2 + rand() * 4, 2 + rand() * 3);
    }
  });
}

export function bumpTexture() {
  return canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = "#808080";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1200; i++) {
      const c = rand() < 0.5 ? 255 : 0;
      g.fillStyle = `rgba(${c},${c},${c},0.08)`;
      g.beginPath();
      g.arc(rand() * w, rand() * h, 3 + rand() * 16, 0, Math.PI * 2);
      g.fill();
    }
  }, false);
}

function speckle(base, specks, count, size = 256) {
  return canvasTexture(size, size, (g, w, h) => {
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < count; i++) {
      g.fillStyle = specks[Math.floor(rand() * specks.length)];
      g.beginPath();
      g.arc(rand() * w, rand() * h, 1.5 + rand() * 6, 0, Math.PI * 2);
      g.fill();
    }
  });
}

function steamTexture() {
  return canvasTexture(128, 128, (g) => {
    const grd = g.createRadialGradient(64, 64, 4, 64, 64, 62);
    grd.addColorStop(0, "rgba(255,255,255,0.6)");
    grd.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, 128, 128);
  });
}

/* ----------------------------------------------------------------- geometry */
function lumpy(geo, amount, seed) {
  const p = geo.getAttribute("position");
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = Math.sin(v.x * 30 + seed) * Math.cos(v.y * 34 + seed * 2) * Math.sin(v.z * 26 + seed * 3);
    v.multiplyScalar(1 + n * amount);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

function planarUV(geo, size) {
  const p = geo.getAttribute("position");
  const uv = geo.getAttribute("uv");
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / size + 0.5, p.getZ(i) / size + 0.5);
  uv.needsUpdate = true;
}

/* a coriander leaf: three rounded lobes, lying flat */
export function leafGeometry() {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  const lobe = (angle, len, width) => {
    const ax = Math.sin(angle) * len, ay = Math.cos(angle) * len;
    const px = Math.cos(angle) * width, py = -Math.sin(angle) * width;
    s.bezierCurveTo(ax * 0.4 - px, ay * 0.4 - py, ax - px * 1.2, ay - py * 1.2, ax, ay);
    s.bezierCurveTo(ax + px * 1.2, ay + py * 1.2, ax * 0.4 + px, ay * 0.4 + py, 0, 0);
  };
  lobe(-0.9, 0.08, 0.04);
  lobe(0, 0.1, 0.048);
  lobe(0.9, 0.08, 0.04);
  const g = new THREE.ShapeGeometry(s, 6);
  g.rotateX(-Math.PI / 2);
  return g;
}

/* inner shape of the bowl */
export const BOWL = { bottomR: 0.85, rimR: 1.55, depth: 0.62, flangeR: 1.95, base: 0.16 };
const innerR = (y) => BOWL.bottomR + (BOWL.rimR - BOWL.bottomR) * Math.pow(clamp01(y / BOWL.depth), 0.62);

function bowlGeometries(segments) {
  const b = BOWL.base;
  const nB = 5, nW = 12, nF = 8;
  const inner = [];
  for (let i = 0; i <= nB; i++) inner.push(new THREE.Vector2(Math.max(0.0001, (i / nB) * BOWL.bottomR), b));
  for (let i = 1; i <= nW; i++) inner.push(new THREE.Vector2(innerR((i / nW) * BOWL.depth), b + (i / nW) * BOWL.depth));
  for (let i = 1; i <= nF; i++) {
    const t = i / nF;
    inner.push(new THREE.Vector2(BOWL.rimR + (BOWL.flangeR - BOWL.rimR) * t, b + BOWL.depth + Math.sin(t * Math.PI) * 0.03 + t * 0.015));
  }
  const inside = new THREE.LatheGeometry(inner, segments);
  const uv = inside.getAttribute("uv");
  const per = inner.length;
  for (let s = 0; s <= segments; s++) {
    for (let i = 0; i < per; i++) {
      let v;
      if (i <= nB) v = (i / nB) * V_WALL;
      else if (i <= nB + nW) v = V_WALL + ((i - nB) / nW) * (V_RIM - V_WALL);
      else v = V_RIM + ((i - nB - nW) / nF) * (1 - V_RIM);
      uv.setY(s * per + i, v);
    }
  }
  const top = b + BOWL.depth + 0.015;
  const outer = [
    new THREE.Vector2(0.0001, 0),
    new THREE.Vector2(0.62, 0), new THREE.Vector2(0.68, 0.02), new THREE.Vector2(0.66, 0.1),
  ];
  for (let i = 0; i <= 10; i++) {
    const y = (i / 10) * BOWL.depth;
    outer.push(new THREE.Vector2(innerR(y) + 0.09, b + y - 0.06));
  }
  outer.push(new THREE.Vector2(BOWL.rimR + 0.14, top - 0.06), new THREE.Vector2(BOWL.flangeR + 0.015, top - 0.04), new THREE.Vector2(BOWL.flangeR + 0.01, top));
  const outside = new THREE.LatheGeometry(outer, segments);
  return { inside, outside };
}

const lathe = (profile, segments) => new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), segments);

/* the plate beside the bowl: seven dates, one whole egg and two halves */
export function buildPlate({ small }) {
  const SEG = small ? 40 : 96;
  const plate = new THREE.Group();
  const plateBody = new THREE.Mesh(lathe([[0.0001, 0], [0.72, 0], [1.02, 0.11], [1.06, 0.14], [1.0, 0.13], [0.72, 0.04], [0.0001, 0.04]], SEG),
    new THREE.MeshPhysicalMaterial({ color: "#f3e8cf", roughness: 0.3, clearcoat: 0.6 }));
  plateBody.castShadow = plateBody.receiveShadow = true;
  plate.add(plateBody);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.018, 8, SEG), new THREE.MeshStandardMaterial({ color: "#1f3f9e" }));
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.135;
  plate.add(ring);

  // dates: long, glossy, wrinkled along their length, each with a pale cap where the stem was
  const dates = new THREE.Group();
  const dateMats = ["#4a170a", "#5c210e", "#6b2c12", "#3f1408"].map((c) =>
    new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.38, clearcoat: 0.75, clearcoatRoughness: 0.35, sheen: 0.4, sheenColor: new THREE.Color("#a0522d") }));
  const capMat = new THREE.MeshStandardMaterial({ color: "#c9a46a", roughness: 0.9 });
  const dateGeometry = (seed) => {
    const g = new THREE.SphereGeometry(1, 40, 24);
    const pos = g.getAttribute("position");
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const along = v.z;                                     // -1..1 along the date
      const around = Math.atan2(v.y, v.x);
      const wrinkle = Math.sin(around * 7 + Math.sin(along * 3 + seed) * 1.6) * 0.07 * (1 - along * along * 0.6)
        + Math.sin(along * 11 + around * 2 + seed) * 0.025;
      const taper = 1 - 0.18 * along * along * along;       // one end a little slimmer
      v.x *= 0.085 * (1 + wrinkle) * taper;
      v.y *= 0.072 * (1 + wrinkle) * taper;
      v.z *= 0.2;
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals();
    return g;
  };
  const datePlaces = [[-0.42, -0.28, 0.3], [-0.22, -0.4, 0.1], [-0.55, -0.02, 0.5], [-0.3, -0.12, 0.25], [-0.12, -0.2, -0.1], [-0.38, 0.12, 0.6], [-0.3, -0.22, 0.2]];
  datePlaces.forEach(([x, z, rot], i) => {
    const d = new THREE.Group();
    const body = new THREE.Mesh(dateGeometry(i * 1.7), dateMats[i % dateMats.length]);
    body.castShadow = !small;
    d.add(body);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.03, 0.02, 10), capMat);
    cap.rotation.x = Math.PI / 2;
    cap.position.z = -0.2;
    d.add(cap);
    const top = i >= 5;
    d.position.set(x, 0.11 + (top ? 0.13 : 0), z);
    d.rotation.set(top ? 0.25 : 0.05, rot, (rand() - 0.5) * 0.4);
    dates.add(d);
  });
  plate.add(dates);

  // boiled eggs: peeled, a little glossy; one whole and two halved lengthwise, yolk up
  const eggs = new THREE.Group();
  const eggProfile = [];
  for (let i = 0; i <= 28; i++) {
    const t = i / 28;                                        // 0 = broad end, 1 = narrow end
    const r = 0.13 * Math.sqrt(Math.sin(Math.PI * t)) * (1 - 0.22 * t);
    eggProfile.push(new THREE.Vector2(Math.max(0.0001, r), t * 0.36 - 0.18));
  }
  const eggWhite = new THREE.MeshPhysicalMaterial({
    color: "#f6f1e4", roughness: 0.32, clearcoat: 0.45, clearcoatRoughness: 0.3, sheen: 0.3, sheenColor: new THREE.Color("#fff6e0"),
  });
  const cutWhite = new THREE.MeshStandardMaterial({ color: "#fbf8f0", roughness: 0.55 });
  const yolkMat = new THREE.MeshStandardMaterial({ color: "#f2b630", roughness: 0.85 });
  const yolkRim = new THREE.MeshStandardMaterial({ color: "#f6d27a", roughness: 0.9 });

  const wholeEgg = new THREE.Mesh(new THREE.LatheGeometry(eggProfile, 36), eggWhite);
  wholeEgg.rotation.set(0, 0.5, Math.PI / 2);                // lying on its side
  wholeEgg.position.set(0.12, 0.15, -0.32);
  wholeEgg.castShadow = !small;
  eggs.add(wholeEgg);

  // the cut face: the egg's outline seen from the side, with the yolk set towards the broad end
  const faceShape = new THREE.Shape();
  eggProfile.forEach((p, i) => (i ? faceShape.lineTo(p.x, p.y) : faceShape.moveTo(p.x, p.y)));
  for (let i = eggProfile.length - 1; i >= 0; i--) faceShape.lineTo(-eggProfile[i].x, eggProfile[i].y);
  const halfEgg = () => {
    const h = new THREE.Group();
    const shell = new THREE.Mesh(new THREE.LatheGeometry(eggProfile, 36, Math.PI / 2, Math.PI), eggWhite);   // the back half
    const face = new THREE.Mesh(new THREE.ShapeGeometry(faceShape, 24), cutWhite);
    face.position.z = 0.0005;
    const yolk = new THREE.Mesh(new THREE.SphereGeometry(0.068, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), yolkMat);
    yolk.rotation.x = Math.PI / 2;
    yolk.scale.set(1, 0.35, 1.08);
    yolk.position.set(0, -0.035, 0.001);
    const rim = new THREE.Mesh(new THREE.RingGeometry(0.066, 0.078, 28), yolkRim);
    rim.position.set(0, -0.035, 0.0015);
    rim.scale.set(1, 1.08, 1);
    h.add(shell, face, yolk, rim);
    h.rotation.x = -Math.PI / 2;                             // cut face up
    h.traverse((o) => { o.castShadow = !small; });
    return h;
  };
  const h1 = halfEgg();
  h1.position.set(0.12, 0.15, 0.14);
  h1.rotation.z = 0.5;
  const h2 = halfEgg();
  h2.position.set(0.4, 0.15, -0.04);
  h2.rotation.z = -0.35;
  eggs.add(h1, h2);
  plate.add(eggs);
  return { plate, dates, eggs };
}

/* batbout: a stack of three, and one cut in half */
export function buildBread({ small }) {
  // batbout: small, soft, pan-cooked rounds, pale with golden-brown griddle patches
  const batboutTex = canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = "#ecd9b4";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 120; i++) {                         // griddle patches, irregular
      const x = rand() * w, y = rand() * h;
      const r = 10 + rand() * 46;
      const grd = g.createRadialGradient(x, y, 0, x, y, r);
      const dark = rand() < 0.35;
      grd.addColorStop(0, dark ? "rgba(128,70,26,0.9)" : "rgba(190,122,52,0.85)");
      grd.addColorStop(0.6, dark ? "rgba(170,110,50,0.45)" : "rgba(214,160,90,0.35)");
      grd.addColorStop(1, "rgba(230,200,150,0)");
      g.fillStyle = grd;
      g.beginPath();
      g.ellipse(x, y, r, r * (0.6 + rand() * 0.5), rand() * Math.PI, 0, Math.PI * 2);
      g.fill();
    }
    for (let i = 0; i < 900; i++) {                        // semolina and flour specks
      g.fillStyle = rand() < 0.5 ? "rgba(255,250,235,0.6)" : "rgba(120,80,40,0.35)";
      g.fillRect(rand() * w, rand() * h, 1 + rand() * 2.5, 1 + rand() * 2.5);
    }
  });
  const crumbTex = canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = "#f8f0dc";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 500; i++) {                        // the soft, holey inside
      g.fillStyle = `rgba(190,160,110,${0.2 + rand() * 0.3})`;
      g.beginPath();
      g.ellipse(rand() * w, rand() * h, 1 + rand() * 4, 1 + rand() * 3, rand() * Math.PI, 0, Math.PI * 2);
      g.fill();
    }
  });
  const batboutProfile = [];
  for (let i = 0; i <= 16; i++) {                          // puffy disc: flat-ish faces, rounded edge
    const a = (i / 16) * Math.PI;
    batboutProfile.push(new THREE.Vector2(Math.max(0.0001, 0.42 + 0.045 * Math.sin(a)), -Math.cos(a) * 0.045));
  }
  batboutProfile.unshift(new THREE.Vector2(0.0001, -0.05));
  batboutProfile.push(new THREE.Vector2(0.0001, 0.055));
  const batboutGeo = (phiLength = Math.PI * 2) => {
    const g = new THREE.LatheGeometry(batboutProfile, small ? 32 : 56, 0, phiLength);
    const pos = g.getAttribute("position");
    for (let i = 0; i < pos.count; i++) {                  // a gentle dome and a few bumps
      const x = pos.getX(i), z = pos.getZ(i), y = pos.getY(i);
      const r = Math.hypot(x, z);
      const dome = y > 0 ? 0.03 * (1 - (r / 0.47) ** 2) : 0;
      const bump = Math.sin(x * 17) * Math.cos(z * 15) * 0.008;
      pos.setY(i, y + dome + bump);
    }
    g.computeVertexNormals();
    planarUV(g, 1.0);
    return g;
  };
  const crust = new THREE.MeshStandardMaterial({ map: batboutTex, roughness: 0.78 });
  const bread = new THREE.Group();
  const stack = [[0, 0.05, 0, 0], [0.07, 0.15, -0.05, 1.3], [-0.05, 0.25, 0.06, 2.4]];
  stack.forEach(([x, y, z, rot]) => {
    const b = new THREE.Mesh(batboutGeo(), crust);
    b.position.set(x, y, z);
    b.rotation.set((rand() - 0.5) * 0.06, rot, (rand() - 0.5) * 0.06);
    b.castShadow = b.receiveShadow = true;
    bread.add(b);
  });
  // one cut in half, leaning on the stack and showing its soft inside
  const halfBread = new THREE.Group();
  halfBread.add(new THREE.Mesh(batboutGeo(Math.PI), crust));
  const cutFace = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 0.08), new THREE.MeshStandardMaterial({ map: crumbTex, color: "#e6cfa4", roughness: 0.95, side: THREE.DoubleSide }));
  cutFace.rotation.y = Math.PI / 2;            // the half lies at x >= 0, so the cut is the y-z plane
  cutFace.position.y = 0.005;
  halfBread.add(cutFace);
  halfBread.traverse((o) => { o.castShadow = !small; });
  halfBread.rotation.set(0.05, Math.PI / 2 - 0.3, 0.04);   // on top of the stack, cut edge towards the viewer
  halfBread.position.set(0.08, 0.36, 0.05);
  bread.add(halfBread);
  return bread;
}

/* ----------------------------------------------------------------- the build */
export function buildHarira({ small, food }) {
  const SEG = small ? 40 : 96;
  const root = new THREE.Group();

  // the bowl
  const { inside, outside } = bowlGeometries(SEG);
  const glaze = new THREE.MeshPhysicalMaterial({ map: glazeTexture(), roughness: 0.25, clearcoat: 0.7, clearcoatRoughness: 0.2, side: THREE.DoubleSide });
  const bowlInside = new THREE.Mesh(inside, glaze);
  bowlInside.receiveShadow = true;
  const bowlOutside = new THREE.Mesh(outside, new THREE.MeshPhysicalMaterial({ color: "#9a4f25", roughness: 0.4, clearcoat: 0.4, side: THREE.DoubleSide }));
  bowlOutside.castShadow = true;
  const bowl = new THREE.Group();
  bowl.add(bowlInside, bowlOutside);
  root.add(bowl);

  // the soup surface
  const soupMap = soupTexture();
  const soupMat = new THREE.MeshPhysicalMaterial({
    map: soupMap, bumpMap: bumpTexture(), bumpScale: 0.5, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.15,
    transparent: true, opacity: 0,
  });
  const soup = new THREE.Mesh(new THREE.CircleGeometry(1, SEG), soupMat);
  soup.rotation.x = -Math.PI / 2;
  soup.receiveShadow = true;
  bowl.add(soup);

  // what floats rides the soup level
  const floating = new THREE.Group();
  bowl.add(floating);
  const groups = {};
  const spot = (maxR) => { const a = rand() * Math.PI * 2; const r = Math.sqrt(rand()) * maxR; return [Math.cos(a) * r, Math.sin(a) * r]; };
  const add = (key, objects, sink, maxR) => {
    for (const o of objects) {
      const [x, z] = o.userData.at || spot(maxR);
      o.userData.rest = new THREE.Vector3(x, -sink, z);
      o.userData.delay = rand() * 0.45;
      o.userData.spin = rand() * Math.PI * 2;
      o.visible = false;
      floating.add(o);
    }
    groups[key] = objects;
  };

  // meat: lamb or beef chunks
  const meatMat = new THREE.MeshStandardMaterial({ map: speckle("#7a4a33", ["rgba(160,110,80,.5)", "rgba(70,35,20,.5)", "rgba(190,140,110,.35)"], 700), roughness: 0.6 });
  add("Viandes fraîches", Array.from({ length: 8 }, (_, i) => {
    const m = new THREE.Mesh(lumpy(new THREE.IcosahedronGeometry(0.1, 2), 0.16, i), meatMat);
    m.scale.set(1.4 + rand() * 0.4, 0.8, 1 + rand() * 0.3);
    m.castShadow = !small;
    return m;
  }), 0.04, 1.0);

  // tomatoes, onion and celery: diced tomato, a few celery bits, two tomato quarters on top
  const tomatoMat = new THREE.MeshPhysicalMaterial({ color: "#d1401c", roughness: 0.3, clearcoat: 0.6 });
  const celeryMat = new THREE.MeshStandardMaterial({ color: "#9fb35a", roughness: 0.5 });
  const onionMat = new THREE.MeshStandardMaterial({ color: "#efe3c4", roughness: 0.4, transparent: true, opacity: 0.85 });
  const dice = new THREE.BoxGeometry(0.07, 0.04, 0.07);
  const veg = Array.from({ length: 22 }, (_, i) => new THREE.Mesh(dice, i % 5 === 0 ? celeryMat : i % 4 === 0 ? onionMat : tomatoMat));
  for (let i = 0; i < 2; i++) {
    const q = new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 12, 0, Math.PI / 2), tomatoMat);
    q.rotation.z = Math.PI / 2;
    veg.push(q);
  }
  add("Legumes frais", veg, 0.01, 1.05);

  // chickpeas and lentils
  const chickGeo = lumpy(new THREE.SphereGeometry(0.06, 14, 10), 0.05, 3);
  const chickMat = new THREE.MeshStandardMaterial({ color: "#dcbb80", roughness: 0.5 });
  const lentilGeo = new THREE.SphereGeometry(0.032, 10, 6);
  lentilGeo.scale(1, 0.42, 1);
  const lentilMats = ["#6e6a3e", "#7d5f35", "#5f6b45"].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55 }));
  add("Légumineuses sèches", [
    ...Array.from({ length: small ? 26 : 38 }, () => new THREE.Mesh(chickGeo, chickMat)),
    ...Array.from({ length: small ? 36 : 60 }, (_, i) => new THREE.Mesh(lentilGeo, lentilMats[i % 3])),
  ], 0.025, 1.1);

  // vermicelli strands, dropping in three bundles
  const noodleMat = new THREE.MeshStandardMaterial({ color: "#ecd9a8", roughness: 0.45 });
  add("Produits à base de céréale", Array.from({ length: 3 }, (_, b) => {
    const strands = [];
    for (let i = 0; i < 9; i++) {
      const [x, z] = spot(0.4);
      const a = rand() * Math.PI * 2;
      const len = 0.18 + rand() * 0.22;
      const pts = [0, 0.33, 0.66, 1].map((t) => new THREE.Vector3(x + Math.cos(a) * len * t + Math.sin(t * 4 + i) * 0.02, 0, z + Math.sin(a) * len * t + Math.cos(t * 4 + i) * 0.02));
      strands.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 8, 0.008, 4));
    }
    const m = new THREE.Mesh(mergeGeometries(strands), noodleMat);
    const ang = (b / 3) * Math.PI * 2;
    m.userData.at = [Math.cos(ang) * 0.55, Math.sin(ang) * 0.55];
    return m;
  }), 0.003, 1);

  // coriander and parsley leaves, a sprig in the middle
  const leaf = leafGeometry();
  const leafMats = ["#3d7a2a", "#2f6522"].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, side: THREE.DoubleSide }));
  add("Autres plantes aromatiques", Array.from({ length: 22 }, (_, i) => {
    const m = new THREE.Mesh(leaf, leafMats[i % 2]);
    if (i < 9) m.userData.at = spot(0.25);
    m.scale.setScalar(i < 9 ? 1.4 + rand() * 0.5 : 0.9 + rand() * 0.5);
    m.castShadow = !small;
    return m;
  }), -0.02, 1.05);

  // oil and smen: shiny drops on the surface
  const oilMat = new THREE.MeshPhysicalMaterial({ color: "#e8902e", roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.8 });
  add("Huiles", Array.from({ length: 18 }, () => {
    const m = new THREE.Mesh(new THREE.CircleGeometry(0.02 + rand() * 0.04, 14), oilMat);
    m.rotation.x = -Math.PI / 2;
    return m;
  }), -0.008, 1.1);

  /*
    Over a hundred pieces float in the pot. Each keeps its own place, but pieces of the same shape
    and stuff are drawn together in one go. The single pieces only know their parent: they are not
    its children, so the renderer never sees them.
  */
  const crowds = new Map();
  for (const o of Object.values(groups).flat()) {
    floating.remove(o);
    o.parent = floating;
    const same = `${o.geometry.uuid} ${o.material.uuid}`;
    if (!crowds.has(same)) crowds.set(same, []);
    crowds.get(same).push(o);
  }
  const drawn = [...crowds.values()].map((pieces) => {
    const m = new THREE.InstancedMesh(pieces[0].geometry, pieces[0].material, pieces.length);
    m.castShadow = pieces[0].castShadow;
    m.frustumCulled = false;
    floating.add(m);
    return { m, pieces };
  });

  const { plate, dates, eggs } = buildPlate({ small });
  root.add(plate);

  const bread = buildBread({ small });
  root.add(bread);

  // the mgharfa: a long wooden harira spoon resting across the bowl
  const woodTex = canvasTexture(256, 512, (g, w, h) => {
    g.fillStyle = "#d9b27a";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) {                       // grain runs along the spoon
      g.strokeStyle = `rgba(${rand() < 0.5 ? "150,100,50" : "240,210,160"},${0.15 + rand() * 0.2})`;
      g.lineWidth = 0.6 + rand() * 2;
      const x0 = rand() * w;
      g.beginPath();
      for (let y = 0; y <= h; y += 16) g.lineTo(x0 + Math.sin(y * 0.02 + i) * 3, y);
      g.stroke();
    }
  });
  const wood = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.6, side: THREE.DoubleSide });
  const spoon = new THREE.Group();
  const cupProfile = [];
  for (let i = 0; i <= 14; i++) {                         // a round, deep cup: outside then inside
    const a = (i / 14) * (Math.PI / 2);
    cupProfile.push(new THREE.Vector2(Math.max(0.0001, Math.sin(a) * 0.4), -Math.cos(a) * 0.26));
  }
  cupProfile.push(new THREE.Vector2(0.385, 0.012));
  for (let i = 14; i >= 0; i--) {
    const a = (i / 14) * (Math.PI / 2);
    cupProfile.push(new THREE.Vector2(Math.max(0.0001, Math.sin(a) * 0.36), -Math.cos(a) * 0.22 + 0.01));
  }
  const cup = new THREE.Mesh(new THREE.LatheGeometry(cupProfile, small ? 24 : 40), wood);
  spoon.add(cup);
  const handleProfile = [];                               // thick at the cup, tapering to a point
  const HANDLE = 4.1;
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    const r = t < 0.9 ? 0.062 - 0.03 * t : (0.035 * (1 - t)) / 0.1;
    handleProfile.push(new THREE.Vector2(Math.max(0.0001, r), t * HANDLE));
  }
  handleProfile.unshift(new THREE.Vector2(0.0001, 0));
  const handle = new THREE.Mesh(new THREE.LatheGeometry(handleProfile, 12), wood);
  handle.rotation.z = -Math.PI / 2;                       // lathe runs along y: turn it to run along x
  handle.position.set(0.34, -0.03, 0);
  spoon.add(handle);
  spoon.traverse((o) => { o.castShadow = !small; });
  // cup resting on the right of the rim, handle crossing the back of the bowl and resting on the far rim
  const rimTop = BOWL.base + BOWL.depth + 0.03;
  const SPOON = 1.25;                                     // a cup about 7 cm across
  spoon.scale.setScalar(SPOON);
  spoon.position.set(1.75, rimTop + 0.26 * SPOON, -0.3);
  spoon.rotation.set(0, Math.PI - 0.72, -0.095);           // handle points back-left, dipping onto the far rim
  root.add(spoon);

  // steam
  const steamTex = steamTexture();
  const steam = Array.from({ length: small ? 7 : 14 }, (_, i) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: steamTex, transparent: true, opacity: 0, depthWrite: false }));
    s.userData = { phase: i / (small ? 7 : 14), x: (rand() - 0.5) * 1.6, z: (rand() - 0.5) * 1.4 };
    root.add(s);
    return s;
  });

  // a warm lantern glow over the pot
  const lantern = new THREE.PointLight("#ffa646", 6, 6, 1.6);
  lantern.position.set(-0.8, 2.6, 0.8);
  root.add(lantern);

  // layout: the plate of dates and eggs to the right of the bowl, batbout behind them
  // real proportions: a bowl about 25 cm across, eggs about 6 cm, dates 4 cm, batbout 12 cm
  plate.scale.setScalar(1.35);
  dates.userData.size = 1.3;
  eggs.userData.size = 1.55;
  plate.position.set(3.45, 0, 0.55);
  plate.rotation.y = -0.4;
  bread.scale.setScalar(1.6);
  bread.position.set(1.15, 0, -2.95);
  bread.rotation.y = 0.3;

  /* ------------------------------------------------------------- per frame
     potT: 0..1, the pot ingredients drop in one after another
     sideT: 0..1, dates then eggs appear on the plate
     level: soup depth inside the bowl, from 0 */
  const ings = Object.fromEntries(food.harira.ingredients.map((i) => [i.group, i]));
  const potWeight = POT.reduce((s, k) => s + ings[k].weight, 0);
  const L2017 = 0.34;
  const start = performance.now();
  let settled = null;

  function update({ potT, sideT, index }) {
    const time = (performance.now() - start) / 1000;
    let level = 0;
    let current = null;
    if (potT > 0) {
      const key = POT[Math.min(POT.length - 1, Math.floor(potT * POT.length))];
      current = { key, objects: groups[key] };
    }
    const falling = settled !== potT;                    // nothing falls: the pieces can stay as they are
    settled = potT;
    POT.forEach((key, k) => {
      const d = clamp01(potT * POT.length - k);
      level += (ings[key].weight / potWeight) * d;
      if (falling) for (const o of groups[key]) {
        const local = clamp01((d - o.userData.delay) / (1 - o.userData.delay));
        o.visible = local > 0;
        if (!o.visible) continue;
        const fall = 1 - easeOutBack(local);
        o.position.set(o.userData.rest.x, o.userData.rest.y + fall * 2.2, o.userData.rest.z);
        o.rotation.y = o.userData.spin + fall * 2.5;
      }
    });
    if (falling) for (const { m, pieces } of drawn) {
      let n = 0;
      for (const o of pieces) if (o.visible) { o.updateMatrix(); m.setMatrixAt(n++, o.matrix); }
      m.count = n;
      m.visible = n > 0;
      m.instanceMatrix.needsUpdate = true;
    }
    level = 0.04 + (L2017 - 0.04) * level;
    if (index) level = L2017 * (index / 100);            // years phase: the level follows the index
    const lvl = Math.min(level, BOWL.depth - 0.05);

    // the plate slides in just before the dates land on it
    const plateIn = clamp01(sideT * 5);
    plate.visible = plateIn > 0;
    plate.scale.setScalar(Math.max(0.0001, easeOutBack(plateIn)) * 1.35);
    SIDES.forEach((key, k) => {
      const d = clamp01(sideT * SIDES.length - k);
      const obj = key === "Fruits secs" ? dates : eggs;
      obj.visible = d > 0;
      obj.scale.setScalar(Math.max(0.0001, easeOutBack(d)) * (obj.userData.size || 1));
      if (sideT > 0 && k === Math.min(SIDES.length - 1, Math.floor(sideT * SIDES.length))) current = { key, objects: [obj] };
    });

    const r = innerR(lvl) - 0.01;
    soup.position.y = BOWL.base + lvl;
    soup.scale.set(r, r, 1);
    soupMat.opacity = clamp01(potT * POT.length * 3);
    soupMap.offset.set(Math.sin(time * 0.05) * 0.02, Math.cos(time * 0.04) * 0.02);
    floating.position.y = BOWL.base + lvl;

    steam.forEach((s) => {
      const ph = (time * 0.13 + s.userData.phase) % 1;
      s.position.set(s.userData.x + Math.sin(ph * 6 + s.userData.phase * 9) * 0.2, BOWL.base + lvl + ph * 2.2, s.userData.z);
      s.scale.setScalar(0.5 + ph * 1.5);
      s.material.opacity = soupMat.opacity * Math.sin(ph * Math.PI) * 0.3;
    });

    return current && { ingredient: ings[current.key], objects: current.objects };
  }

  return { root, update };
}
