import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { GTAOPass } from "three/addons/postprocessing/GTAOPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { gsap } from "gsap";
import { buildPlate } from "./harira-bowl.js";
import { breathe } from "./device.js";
import { DISHES } from "./dishes.js";
import { broken, buildKhobz, fibres, grain, kitchen, matter, noise, pool, rand, texture, wheel } from "./dish-matter.js";
import { KINDS, paintBroth, paintCrust, paintGlaze, paintGrain, paintInside, paintOutside, paintSheets } from "./dish-parts.js";
import { buildLben, buildLid, SURFACES, TOPPINGS } from "./dish-toppings.js";

/*
  A dish you can turn. It stands still in its place; dragging spins it and tips the view.
  A slice is cut out of it, so you see what each ingredient adds to the cost: the food settles
  in layers, one per ingredient, each as thick as its share of the price. What is served beside
  the dish stands on its own, and turns on its own.

  mountDish(stage) -> { load(id, layers, values), show(values, duration), describe(label), onFrame }
    layers: [{ weight, kind, tone }], bottom layer first; `kind` picks the pieces stuck in the cut.
    values: price index of each layer (2017 = 100).
*/
const CUT = (112 * Math.PI) / 180;        // the missing slice, open towards +z
const START = CUT / 2, SWEEP = Math.PI * 2 - CUT;
const FACES = [CUT / 2, -CUT / 2];        // the two cut faces, right then left
const GROUND = -0.38;

/*
  depth, reach, wall: size of the vessel; round: how quickly the sides rise; fill: height of the
  food at 2017 prices, in the middle; dome: how much lower it is at the rim (0 = flat).
*/
const blueWhite = { base: "#f4ead2", band: "#1f3fb4", line: "#1b7a4b", dot: "#d9921f" };
const VESSELS = {
  bowl: { depth: 2, reach: 1.75, round: 2.4, wall: 0.11, fill: 1.2, dome: 0, foot: 0.38, pedestal: true, trim: "#1f3fb4" },
  gsaa: { depth: 0.8, reach: 2.05, round: 4, wall: 0.1, fill: 1.5, dome: 0.62, foot: 0.24, base: 1, trim: "#1f3fb4", inside: "#f3e8cf", paint: paintGlaze(blueWhite) },
  platter: { depth: 0.66, reach: 2.05, round: 4, wall: 0.1, fill: 1.35, dome: 0.64, foot: 0.22, base: 1, trim: "#1b6b45", inside: "#f3e8cf", paint: paintGlaze({ base: "#f4ead2", band: "#1b6b45", line: "#d9921f", dot: "#1f3fb4" }) },
  tagine: { depth: 0.78, reach: 1.9, round: 5, wall: 0.14, fill: 1.3, dome: 0.52, foot: 0.2, base: 1.35, trim: "#b4562c", inside: "#a34c24", clay: "#a8552f", paint: paintGlaze({ base: "#b85c30", band: "#8f3f1d", line: "#f0d9ae", dot: "#f0d9ae" }), lid: true, matt: true },
  tamegroute: { depth: 1.45, reach: 1.75, round: 2.4, wall: 0.11, fill: 1.05, dome: 0, foot: 0.26, base: 0.8, trim: "#1f6b46", inside: "#2f7d50", paint: paintGlaze({ base: "#23744c" }) },
  ochre: { depth: 1.45, reach: 1.75, round: 2.4, wall: 0.11, fill: 1.05, dome: 0, foot: 0.26, base: 0.8, trim: "#1f3fb4", inside: "#f3e8cf", paint: paintGlaze({ ...blueWhite, base: "#f2dcae", line: "#b8431c" }) },
  safi: { depth: 1.0, reach: 1.9, round: 3, wall: 0.1, fill: 1.0, dome: 0.3, foot: 0.22, base: 0.95, trim: "#16236e", inside: "#f3e8cf", paint: paintGlaze({ base: "#2a4fc0", band: "#16236e", line: "#f4ead2", dot: "#f4b41a" }) },
  pie: { depth: 1, reach: 1.75, wall: 0.03, fill: 1.0, dome: 0.05, foot: 0.12, pastry: true },
};
for (const v of Object.values(VESSELS)) {
  v.radius = v.pastry ? () => v.reach : (y) => v.reach * Math.sqrt(1 - Math.pow(1 - Math.min(1, Math.max(0, y / v.depth)), v.round));
  v.slope = (u) => 1 - v.dome * u * u;
}

const BUMPS = { fibres, grain };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
// a point on a cut face: r from the axis, y up, `out` towards the viewer
const onFace = (phi, r, y, out, target) => {
  const s = phi > 0 ? 1 : -1;
  return target.set(Math.sin(phi) * r - s * Math.cos(phi) * out, y, Math.cos(phi) * r + s * Math.sin(phi) * out);
};

/* ------------------------------------------------------------------ layers */
const ROWS = 12, COLS = 30;
/* borders between layers wander, as they would in a real pot */
const wander = (level, phi, u) => (0.6 * Math.sin(u * 9 + level * 2.1 + phi) + 0.4 * Math.sin(u * 21 + level * 4.7 - phi * 2)) * Math.min(1, u * 6);

function buildLayer(form, { kind }, level, tones, fills, broth, thin) {
  const group = new THREE.Group();
  const spec = KINDS[kind];
  const last = level === tones.length - 1;
  const wave = [level ? 0.022 : 0, last ? 0 : 0.022];
  const faces = new THREE.BufferGeometry();
  const perFace = (ROWS + 1) * (COLS + 1);
  const count = FACES.length * perFace;
  for (const [name, n] of [["position", 3], ["normal", 3], ["color", 3], ["uv", 2]]) faces.setAttribute(name, new THREE.BufferAttribute(new Float32Array(count * n), n));
  const index = [];
  FACES.forEach((_, f) => {
    for (let k = 0; k < ROWS; k++) for (let c = 0; c < COLS; c++) {
      const a = f * perFace + k * (COLS + 1) + c, d = a + COLS + 1;
      index.push(...(f ? [a, d, a + 1, a + 1, d, d + 1] : [a, a + 1, d, a + 1, d + 1, d]));      // both faces turned outwards
    }
  });
  faces.setIndex(index);
  const mesh = new THREE.Mesh(faces, matter({
    vertexColors: true, map: fills[spec.matrix ?? "broth"](), bumpMap: fills[spec.matrix ?? "broth"](), bumpScale: 2,
    roughness: spec.dry ? 0.85 : 0.36, clearcoat: spec.dry ? 0 : 0.4, clearcoatRoughness: 0.3, side: THREE.DoubleSide,
  }));
  mesh.frustumCulled = false;
  mesh.receiveShadow = true;
  group.add(mesh);
  // colour: the layer's own tone in its middle, melting into its neighbours at the borders
  const tint = new THREE.Color();
  const colour = faces.attributes.color;
  for (let i = 0; i < count; i++) {
    const v = Math.floor((i % perFace) / (COLS + 1)) / ROWS;
    const edge = v < 0.5 ? tones[Math.max(0, level - 1)] : tones[Math.min(tones.length - 1, level + 1)];
    const melt = Math.max(0, 1 - Math.min(v, 1 - v) / 0.3) * 0.5;
    tint.copy(tones[level]).lerp(edge, melt);
    tint.multiplyScalar(spec.dry ? 0.9 : 0.8);                 // in the gaps it is darker
    colour.setXYZ(i, tint.r, tint.g, tint.b);
  }

  // pieces keep their place in the layer as it grows: u along the face, v up the layer
  const slim = spec.slim ?? 1;
  const size = Math.min(spec.size, thin * 0.56 * slim);
  const lines = Math.max(1, Math.round((thin * slim) / (size * 1.4)));
  const spots = [];
  for (const phi of FACES) {
    for (let j = 0; j < lines; j++) {
      const n = Math.round((form.reach - 0.1) / (size * 2 * spec.gap));
      for (let i = 0; i < n; i++) {
        const loose = spec.loose ?? 3;
        spots.push({
          phi, u: clamp((i + 0.5 + (rand() - 0.5) * 0.6 + (j % 2) * 0.5 - 0.25) / n, 0.01, 1), v: (j + 0.5 + (rand() - 0.5) * 0.5) / lines,
          spin: (rand() - 0.5) * 2 * loose, tip: (rand() - 0.5) * Math.min(1.4, loose), roll: (rand() - 0.5) * Math.min(1.4, loose),
          k: 0.78 + rand() * 0.42, pick: rand(), deep: rand(),
        });
      }
    }
  }
  const color = new THREE.Color();
  let from = 0;
  const parts = spec.parts.flatMap((part) => {
    const mine = spots.filter((s) => s.pick >= from && s.pick < from + part.share + 1e-6);
    from += part.share;
    const of = part.of ?? 1;
    return Array.from({ length: of }, (_, v) => {
      const some = mine.filter((_, i) => i % of === v), geo = pool(part.geo, v);
      const m = new THREE.InstancedMesh(geo, matter({
        bumpMap: part.bump ? BUMPS[part.bump]() : null, bumpScale: 1.5, vertexColors: true, roughness: part.rough, clearcoat: part.wet, clearcoatRoughness: 0.22,
      }), some.length);
      some.forEach((s, i) => m.setColorAt(i, color.set(part.colors[(rand() * part.colors.length) | 0]).lerp(broth, rand() * (spec.dry ? 0.06 : 0.3))));
      m.castShadow = size > 0.04;
      m.receiveShadow = true;
      m.frustumCulled = false;
      m.userData = { scale: [].concat(part.scale ?? 1), mine: some, long: part.long ?? 1 };
      group.add(m);
      return m;
    });
  });

  const at = new THREE.Vector3(), q = new THREE.Quaternion(), turn = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), mx = new THREE.Matrix4();
  const set = (y0, y1) => {
    const pos = faces.attributes.position, nor = faces.attributes.normal, uv = faces.attributes.uv;
    const border = (v, u, phi) => (y0 + (y1 - y0) * v + wave[0] * wander(level, phi, u) * (1 - v) + wave[1] * wander(level + 1, phi, u) * v) * form.slope(u);
    let i = 0;
    for (const phi of FACES) {
      const s = phi > 0 ? 1 : -1;
      for (let k = 0; k <= ROWS; k++) for (let c = 0; c <= COLS; c++) {
        const u = c / COLS, y = border(k / ROWS, u, phi), rr = u * (form.radius(y) + 0.01);
        onFace(phi, rr, y, 0, at);
        pos.setXYZ(i, at.x, at.y, at.z);
        nor.setXYZ(i, -s * Math.cos(phi), 0, s * Math.sin(phi));
        uv.setXY(i, rr * 0.55 + (s > 0 ? 0 : 0.5), y * 0.55);
        i++;
      }
    }
    pos.needsUpdate = nor.needsUpdate = uv.needsUpdate = true;
    for (const m of parts) {
      const { scale, mine, long } = m.userData, wide = scale[0];
      mine.forEach((s, n) => {
        const reach = size * s.k;
        const k = form.slope(s.u), room = Math.min((reach * 0.7) / slim, ((y1 - y0) * k) / 2);
        const y = clamp(border(s.v, s.u, s.phi), y0 * k + room, y1 * k - room);
        const r = clamp(s.u * form.radius(y), reach, Math.max(reach, form.radius(y - reach * 0.7) - reach * wide * long * 0.8));
        // some pieces stick out, some are nearly drowned in the broth
        onFace(s.phi, r, y, -reach * (spec.sink + s.deep * 0.35), at);
        // piece axes: x along the face, y up, z out of it
        turn.setFromEuler(e.set(0, s.phi > 0 ? s.phi - Math.PI / 2 : s.phi + Math.PI / 2, 0));
        turn.multiply(q.setFromEuler(e.set(s.tip, s.roll, s.spin)));
        sc.set(scale[0], scale[1] ?? wide, scale[2] ?? wide).multiplyScalar(reach);
        m.setMatrixAt(n, mx.compose(at, turn, sc));
      });
      m.instanceMatrix.needsUpdate = true;
    }
  };
  return { group, set };
}

/* ------------------------------------------------------------------ vessel */
function buildVessel(form, small) {
  const { depth: DEPTH, wall: WALL, reach: RADIUS } = form;
  const bowl = new THREE.Group();
  const inner = [], outer = [];
  // even steps along the curve, so the painting is not stretched
  const fine = Array.from({ length: 401 }, (_, i) => { const t = 1 - Math.cos((i / 400) * Math.PI / 2); return new THREE.Vector2(form.radius(t * DEPTH), t * DEPTH); });
  const curve = new THREE.SplineCurve(fine);
  const pts = curve.getSpacedPoints(56);
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const tx = b.x - a.x, ty = b.y - a.y, l = Math.hypot(tx, ty) || 1;
    inner.push(new THREE.Vector2(Math.max(0, p.x), p.y));
    outer.push(new THREE.Vector2(Math.max(0, p.x + (ty / l) * WALL), p.y - (tx / l) * WALL));
  });
  const seg = small ? 72 : 120;
  const glaze = (map, side) => matter({ map, side, bumpMap: wheel(), bumpScale: 1.6, roughness: form.matt ? 0.62 : 0.42, clearcoat: form.matt ? 0.25 : 0.7, clearcoatRoughness: form.matt ? 0.45 : 0.16 });
  const big = small ? 2048 : 4096;
  const out = new THREE.Mesh(new THREE.LatheGeometry(outer, seg, START, SWEEP), glaze(form.paint ? texture(2048, 640, form.paint) : texture(big, big * 0.29, paintOutside), THREE.DoubleSide));
  const ins = new THREE.Mesh(new THREE.LatheGeometry(inner, seg, START, SWEEP), glaze(texture(1024, 384, form.inside ? paintGlaze({ base: form.inside }) : paintInside), THREE.DoubleSide));
  // rounded lip
  const lipR = RADIUS + WALL / 2;
  const lip = new THREE.Mesh(
    new THREE.TorusGeometry(lipR, WALL / 2 + 0.004, 14, seg, SWEEP).rotateX(Math.PI / 2),
    matter({ color: form.trim, bumpMap: wheel(), bumpScale: 1.2, roughness: form.matt ? 0.6 : 0.4, clearcoat: form.matt ? 0.25 : 0.7, clearcoatRoughness: 0.2 }),
  );
  lip.position.y = DEPTH;
  // laid flat, the ring starts on +x (lathe angle 90 degrees) and runs backwards; start it at the far cut
  lip.rotation.y = START + SWEEP - Math.PI / 2;
  // the broken edge: bare terracotta
  const shape = new THREE.Shape([...inner, ...[...outer].reverse()]);
  const clay = matter({ map: broken(), bumpMap: broken(), bumpScale: 2, roughness: 0.95, side: THREE.DoubleSide });
  const edges = FACES.map((phi) => {
    const m = new THREE.Mesh(new THREE.ShapeGeometry(shape), clay);
    m.rotation.y = phi - Math.PI / 2;
    return m;
  });
  const profile = form.pedestal
    ? [[0.5, -WALL], [0.62, -0.02], [0.72, -0.12], [0.84, -0.34], [0.8, -0.38], [0, -0.38]]
    : [[form.base - 0.06, -WALL * 0.6], [form.base, -WALL - 0.02], [form.base + 0.03, -form.foot + 0.03], [form.base, -form.foot], [0, -form.foot]];
  const foot = new THREE.Mesh(
    new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), seg),
    matter({ color: form.clay ?? form.trim, bumpMap: wheel(), bumpScale: 1.6, roughness: form.matt ? 0.65 : 0.42, clearcoat: form.matt ? 0.2 : 0.7, clearcoatRoughness: 0.2, side: THREE.DoubleSide }),
  );
  bowl.add(out, ins, lip, foot, ...edges);
  bowl.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return bowl;
}

/* a pie has no vessel: its crust is the wall, and it stands on a flat plate */
function buildPastry(form, small) {
  const group = new THREE.Group(), seg = small ? 72 : 120;
  const turn = (points, from = 0, sweep = Math.PI * 2) => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), seg, from, sweep);
  // the side: sheets of warqa pulled up and tucked under, each lapping over the last
  const baked = texture(2048, 512, paintCrust);
  const R = form.reach + form.wall, COLS = small ? 220 : 420, ROWS = 36;
  const pos = [], uv = [], index = [];
  for (let j = 0; j <= ROWS; j++) for (let i = 0; i <= COLS; i++) {
    const v = j / ROWS, a = START + (i / COLS) * SWEEP, x = Math.sin(a), z = Math.cos(a);
    const pleat = ((a * 2.9 + v * 0.55 + 0.35 * noise(x * 1.5, z * 1.5, v, 2)) % 1 + 1) % 1;         // a lap every so often
    const crease = 1 - 2 * Math.abs(noise(x * 5 + v * 1.4, z * 5, v * 3.2, 2));
    const round = Math.pow(Math.abs(v * 2 - 1), 5), calm = Math.min(1, i / 5, (COLS - i) / 5);
    const r = R - 0.085 * round - (1 - calm) * form.wall * 0.9 + calm * (0.028 * pleat + 0.02 * crease + 0.02 * noise(x * 2.4, z * 2.4, v * 2, 2));
    pos.push(x * r, v * 0.99 + calm * 0.012 * crease * v, z * r); uv.push((i / COLS) * 3, v);
  }
  for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) { const p = j * (COLS + 1) + i, q = p + COLS + 1; index.push(p, p + 1, q, p + 1, q + 1, q); }
  const side = new THREE.BufferGeometry();
  side.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); side.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); side.setIndex(index); side.computeVertexNormals();
  const wall = new THREE.Mesh(side, matter({ map: baked, bumpMap: baked, bumpScale: 1.5, roughness: 0.58, clearcoat: 0.18, clearcoatRoughness: 0.4, side: THREE.DoubleSide }));
  const plate = new THREE.Mesh(turn([[0, -0.12], [1.5, -0.12], [2.16, 0.03], [2.2, 0.07], [2.13, 0.06], [1.5, -0.02], [0, -0.02]]),
    matter({ color: "#f4ead2", roughness: 0.28, clearcoat: 0.9, side: THREE.DoubleSide }));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.14, 0.03, 10, seg).rotateX(Math.PI / 2), matter({ color: "#1f3fb4", roughness: 0.3, clearcoat: 1 }));
  ring.position.y = 0.07;
  group.add(wall, plate, ring);
  group.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  group.userData.rise = (y) => { wall.scale.y = y; };
  return group;
}

const surfaceOf = (id) => { const look = SURFACES[id]; return look.sauce ?? (look.bake ??= () => ({ map: texture(1024, 1024, look.paint) })); };

/* the top of the food, with the slice missing, and what lies on it */
function buildSurface(form, id, broth, small) {
  const group = new THREE.Group();
  const look = SURFACES[id];
  const RINGS = small ? 36 : 56, SPOKES = small ? 130 : 220, points = (RINGS + 1) * (SPOKES + 1);
  const pos = new Float32Array(points * 3), uv = new Float32Array(points * 2), index = [];
  for (let r = 0; r < RINGS; r++) for (let s = 0; s < SPOKES; s++) {
    const a = r * (SPOKES + 1) + s, d = a + SPOKES + 1;
    index.push(a, d, a + 1, a + 1, d, d + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geo.setIndex(index);
  const cooked = pool(surfaceOf(id));
  const map = cooked.map, rough = cooked.rough ?? (look.shine ? texture(512, 512, look.shine, false) : null);
  const top = new THREE.Mesh(geo, matter({
    map, bumpMap: cooked.bump ?? map, bumpScale: 2.2, roughnessMap: rough, color: look.color ?? "#ffffff", roughness: look.rough ?? 0.34,
    clearcoat: look.wet ?? 0.6, clearcoatRoughness: 0.16, side: THREE.DoubleSide,
  }));
  top.castShadow = top.receiveShadow = true;
  top.frustumCulled = false;
  group.add(top);
  // gentle lumps that flatten out at the cut and at the rim
  const lump = (u, a) => {
    const calm = Math.max(0, Math.min(1, (a - START) * u * 4, (START + SWEEP - a) * u * 4, (1 - u) * 8));
    return (look.lumps ?? 0) * calm * 2.6 * noise(Math.sin(a) * u * 3.2 + 7, Math.cos(a) * u * 3.2, 1, 3);
  };
  const height = (u, a, y) => y * form.slope(u) + lump(u, a);

  const few = small ? 0.7 : 1;
  const c = new THREE.Color();
  const shade = map.image.getContext("2d"), W = map.image.width;
  const spread = (f) => f - 0.06 * Math.sin(f * Math.PI * 2);     // a little more beside the cut, where one looks
  const toppings = TOPPINGS[id].flatMap((t) => {
    const all = t.slots?.length ?? Math.round(t.n * (t.n > 12 ? few : 1) * (form.dome > 0.5 && !t.fine ? 1.3 : 1)), start = rand();
    const of = Math.min(t.of ?? 1, all);
    return Array.from({ length: of }, (_, v) => {
    const mine = Array.from({ length: all }, (_, i) => i).filter((i) => i % of === v), n = mine.length, geo = pool(t.geo, v);
    const m = new THREE.InstancedMesh(geo, matter({
      bumpMap: t.bump ? BUMPS[t.bump]() : null, bumpScale: 1.5, vertexColors: true, roughness: t.rough ?? 0.4, clearcoat: t.wet ?? 0.6, clearcoatRoughness: 0.2,
    }), n);
    const places = mine.map((slot, i) => {
      const s = t.size * (t.slots ? 0.92 + rand() * 0.16 : 0.7 + rand() * 0.6);
      const near = t.near ?? 0, far = t.far ?? (form.dome > 0.1 ? 0.96 : 0.9);
      const u = t.slots ? t.at + (rand() - 0.5) * 0.05 : near + Math.pow((slot + rand()) / all, form.dome > 0.1 ? 0.45 : 0.5) * (far - near);
      // keep clear of the cut: the wider a piece, the further back it stands
      const half = t.slots ? (t.wide ?? 0.3) * s : (t.fine ? 0.01 : 0.03) + s * (t.wide ?? (t.flat ? 0.1 : 0.8));
      const back = Math.asin(Math.min(0.95, half / Math.max(0.05, u * form.reach)));
      const a = START + back + (t.slots ? t.slots[slot] : spread((start + slot * 0.618034 + rand() * 0.06) % 1)) * (SWEEP - 2 * back);
      m.setColorAt(i, c.set(t.colors[(rand() * t.colors.length) | 0]).lerp(broth, rand() * (t.soak ?? 0.2)));
      const loose = t.flat ? 0.4 : t.any ? 0.5 : t.slots ? 0.12 : 0.8;
      if (!t.fine && !t.flat && s > 0.05) {          // the sauce darkens where something sits in it
        const x = (0.5 + Math.sin(a) * u * 0.5) * W, y = (0.5 + Math.cos(a) * u * 0.5) * W, R = (s / form.reach) * W * 0.62;
        const g = shade.createRadialGradient(x, y, R * 0.3, x, y, R);
        g.addColorStop(0, "rgba(40,12,0,.3)"); g.addColorStop(1, "rgba(30,8,0,0)");
        shade.fillStyle = g; shade.fillRect(x - R, y - R, R * 2, R * 2);
      }
      return {
        u, a, s, off: t.slots && !t.any ? (t.across ?? 0) + (rand() - 0.5) * 0.2 : rand() * 6.3,      // turned away from pointing straight outwards
        rx: (rand() - 0.5) * loose, rz: (rand() - 0.5) * loose, lift: t.flat ? 0.012 + rand() * 0.03 - s * (t.sink ?? 0) : -s * (t.sink ?? 0.35),
      };
    });
    m.castShadow = !t.fine;
    m.receiveShadow = true;
    m.frustumCulled = false;
    group.add(m);
    return { m, t, places };
    });
  });
  map.needsUpdate = true;

  const o = new THREE.Object3D();
  o.rotation.order = "YXZ";
  return {
    group,
    set(y) {
      let i = 0;
      for (let r = 0; r <= RINGS; r++) for (let s = 0; s <= SPOKES; s++, i++) {
        const u = r / RINGS, a = START + (s / SPOKES) * SWEEP, h = height(u, a, y), R = u * form.radius(h);
        pos.set([Math.sin(a) * R, h, Math.cos(a) * R], i * 3);
        uv.set([0.5 + Math.sin(a) * u * 0.5, 0.5 - Math.cos(a) * u * 0.5], i * 2);
      }
      geo.attributes.position.needsUpdate = geo.attributes.uv.needsUpdate = true;
      geo.computeVertexNormals();
      for (const { m, t, places } of toppings) {
        places.forEach((p, n) => {
          const h = height(p.u, p.a, y), R = p.u * form.radius(h);
          const steep = Math.atan2(-2 * form.dome * p.u * y, form.reach);          // lie along the mound
          o.position.set(Math.sin(p.a) * R, h + p.lift, Math.cos(p.a) * R);
          o.rotation.set(p.rx + steep * Math.sin(p.off), p.a - Math.PI / 2 + p.off, p.rz + steep * Math.cos(p.off));
          o.scale.set(p.s, p.s * (t.squash ?? 1), p.s);
          o.updateMatrix();
          m.setMatrixAt(n, o.matrix);
        });
        m.instanceMatrix.needsUpdate = true;
      }
    },
  };
}

/* dashed line at the 2017 level, across both cut faces */
function buildMark(form) {
  const n = 15, r = form.radius(form.fill * form.slope(1));
  const bed = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: "#ffffff" }), FACES.length * n);
  const o = new THREE.Object3D();
  o.rotation.order = "YXZ";
  FACES.forEach((phi, f) => {
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n;
      onFace(phi, u * r, form.fill * form.slope(u), 0.13, o.position);
      o.rotation.set(0, phi - Math.PI / 2, Math.atan2(-2 * form.dome * u * form.fill, r));
      o.scale.set((r / n) * 0.58, 0.024, 0.01);
      o.updateMatrix();
      bed.setMatrixAt(f * n + i, o.matrix);
    }
  });
  return bed;
}

/* ------------------------------------------------------------------ stage */
export function mountDish(stage) {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const small = matchMedia("(max-width: 760px)").matches;
  const canvas = document.createElement("canvas");
  canvas.tabIndex = 0;
  canvas.setAttribute("role", "img");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  stage.prepend(canvas);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.debug.checkShaderErrors = import.meta.env.DEV;        // asking makes the page wait for the graphics card
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  scene.environment = kitchen(renderer);
  scene.environmentIntensity = 0.75;
  const sun = new THREE.DirectionalLight("#fff6ea", 2.7);        // the window: high, from the left
  sun.position.set(-3.4, 6.2, 4.2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(small ? 1536 : 4096, small ? 1536 : 4096);
  Object.assign(sun.shadow.camera, { left: -4.4, right: 4.4, top: 4.2, bottom: -4.2, near: 1, far: 16 });
  sun.shadow.normalBias = 0.015;
  sun.shadow.radius = 4;
  const fill = new THREE.DirectionalLight("#ffecd0", 0.9);     // reaches the cut face the sun only grazes
  fill.position.set(5, 2.2, 4.5);
  scene.add(sun, fill);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(14, 14).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ color: "#4a2000", opacity: 0.42 }));
  ground.position.y = GROUND;
  ground.receiveShadow = true;
  scene.add(ground);

  const paints = { broth: () => texture(1024, 1024, paintBroth), grain: () => texture(1024, 1024, paintGrain), sheets: () => texture(1024, 1024, paintSheets) };
  const fills = Object.fromEntries(Object.keys(paints).map((k) => [k, () => pool(paints[k])]));

  /* what stands next to a dish: where, how large, and the points its labels hold on to */
  const loaves = () => buildKhobz(small);
  const SIDES = {
    plate: () => {
      const { plate, dates, eggs } = buildPlate({ small });
      dates.scale.setScalar(1.35);
      eggs.scale.setScalar(1.6);
      return { body: plate, at: [2.0, 2.0], size: 1.12, turn: -0.35, holds: { dates: [dates, -0.36, 0.2, -0.15], eggs: [eggs, 0.3, 0.2, 0] } };
    },
    bread: () => { const b = pool(loaves).clone(); return { body: b, at: [2.25, 2.0], size: 1.5, turn: 0.2, holds: { bread: [b, 0.25, 0.42, 0.2] } }; },
    lben: () => { const b = buildLben(small); return { body: b, at: [2.35, 2.1], size: 1, turn: 0, holds: { lben: [b, 0.2, 0.5, 0.15] } }; },
  };

  /* a dish is built the first time it is asked for, then kept */
  const built = new Map();
  const build = (id, layers) => {
    const { vessel, broth: sauce, side: beside } = DISHES[id];
    const form = VESSELS[vessel], broth = new THREE.Color(sauce);
    const whole = new THREE.Group(), turntable = new THREE.Group();
    const perPoint = form.fill / (100 * layers.reduce((s, l) => s + l.weight, 0));     // height per point of cost
    const tones = layers.map((l) => new THREE.Color(l.tone).lerp(broth, KINDS[l.kind].soak ?? 0.42));
    const strata = layers.map((l, i) => buildLayer(form, l, i, tones, fills, broth, l.weight * 100 * perPoint * (1 - form.dome * 0.4)));
    const surface = buildSurface(form, id, broth, small);
    const body = form.pastry ? buildPastry(form, small) : buildVessel(form, small);
    turntable.add(body, surface.group, buildMark(form), ...strata.map((s) => s.group));
    turntable.position.y = GROUND + form.foot;
    whole.add(turntable);
    const side = beside ? SIDES[beside]() : null;
    if (side) {
      side.body.position.set(side.at[0], GROUND, side.at[1]);
      side.body.scale.setScalar(side.size);
      side.body.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      whole.add(side.body);
    }
    if (form.lid) {
      const lid = buildLid(small);
      lid.position.set(1.75, GROUND, -3.1);
      whole.add(lid);
    }
    whole.visible = false;
    scene.add(whole);
    return { whole, turntable, body, form, layers, perPoint, strata, surface, side };
  };

  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
  const view = { yaw: -0.3, side: 0, pitch: 0.46, spin: 0 };
  const state = { values: [] };
  let pending = null;                                          // the dish being made ready
  let now = null;                                              // the dish on the table
  let dirty = true, visible = false, mids = [], onFrame = null;

  const stack = () => {
    let y = 0;
    mids = now.strata.map((s, i) => {
      const h = now.layers[i].weight * state.values[i] * now.perPoint;
      s.set(y, y + h);
      y += h;
      return y - h / 2;
    });
    now.surface.set(y + 0.004);
    now.body.userData.rise?.(y);
    dirty = true;
  };

  /* where a point at height y on a cut face shows on the canvas, and how well it is seen */
  const p = new THREE.Vector3(), nrm = new THREE.Vector3(), toCam = new THREE.Vector3();
  const spot = (y, face = 0, extra = 0, u = 1) => {
    const phi = FACES[face], s = phi > 0 ? 1 : -1, { form, turntable } = now;
    const h = y * form.slope(u);
    turntable.localToWorld(onFace(phi, u * form.radius(h) + extra, h, 0, p));
    nrm.set(-s * Math.cos(phi), 0, s * Math.sin(phi)).applyQuaternion(turntable.quaternion);
    const seen = clamp((nrm.dot(toCam.copy(camera.position).sub(p).normalize()) - 0.08) * 5, 0, 1);
    p.project(camera);
    return { x: (p.x + 1) / 2 * canvas.clientWidth, y: (1 - p.y) / 2 * canvas.clientHeight, seen };
  };

  /* a point on what stands beside the dish, for its label */
  const hold = ([group, x, y, z]) => {
    p.set(x, y, z);
    group.updateWorldMatrix(true, false);
    group.localToWorld(p).project(camera);
    return { x: (p.x + 1) / 2 * canvas.clientWidth, y: (1 - p.y) / 2 * canvas.clientHeight, seen: 1 };
  };

  /* soft darkness where things touch (ambient occlusion); phones draw without it */
  let composer = null, contact = null;
  if (!small) {
    composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
    contact = new GTAOPass(scene, camera, 4, 4);
    contact.updateGtaoMaterial({ radius: 0.3, distanceExponent: 1.4, thickness: 0.6, scale: 1.25, samples: 16 });
    contact.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 5, rings: 2, samples: 16 });
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(contact);
    composer.addPass(new OutputPass());
  }
  const render = () => {
    const { side, form, turntable } = now;
    turntable.rotation.y = view.yaw;
    if (side) side.body.rotation.y = view.side;
    const centre = side ? 0.66 : 0;
    const eye = form.lid ? 0.5 : side ? 0.3 : 0.35;
    const d = form.lid ? 11.6 : side ? 10.7 : 9.2;
    camera.position.set(centre, eye + Math.sin(view.pitch) * d, Math.cos(view.pitch) * d);
    camera.lookAt(centre, eye, 0);
    camera.updateMatrixWorld();
    turntable.updateMatrixWorld();
    if (composer) composer.render(); else renderer.render(scene, camera);
    if (!pending) onFrame?.({
      beside: side && Object.fromEntries(Object.entries(side.holds).map(([k, h]) => [k, hold(h)])),
      mids: mids.map((y) => spot(y, 0, 0, form.dome > 0.1 ? 0.72 : 1)),
      mark: spot(form.fill, 1, form.wall),
    });
  };
  gsap.ticker.add(() => {
    if (!visible || !now) return;
    if (!dragging && Math.abs(view.spin) > 0.0002) { view[held] += view.spin; view.spin *= 0.94; dirty = true; }
    if (dirty) { dirty = false; render(); }
  });
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; dirty = true; if (visible) greet(); }).observe(canvas);
  new ResizeObserver(() => {
    const w = stage.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(canvas.clientWidth, h, false);
    composer?.setPixelRatio(renderer.getPixelRatio());
    composer?.setSize(canvas.clientWidth, h);
    camera.aspect = canvas.clientWidth / h;
    camera.updateProjectionMatrix();
    dirty = true;
  }).observe(canvas);

  /* turning: sideways spins the dish, up and down tips it. On touch, up and down still scrolls the page. */
  let dragging = false, held = "yaw", last = null, greeting = null;
  const ray = new THREE.Raycaster(), finger = new THREE.Vector2();
  const touched = () => { greeting?.kill(); stage.classList.add("turned"); };
  canvas.addEventListener("pointerdown", (e) => {
    if (e.button || !now) return;
    dragging = true; view.spin = 0; last = [e.clientX, e.clientY];
    const box = canvas.getBoundingClientRect();
    finger.set(((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2);
    ray.setFromCamera(finger, camera);
    const first = ray.intersectObjects(now.side ? [now.body, now.side.body] : [], true)[0]?.object;
    held = "yaw";                                              // take hold of the side dish and it turns instead
    for (let o = first; o; o = o.parent) if (o === now.side?.body) held = "side";
    canvas.setPointerCapture(e.pointerId);
    greeting?.kill();
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const dx = e.clientX - last[0], dy = e.clientY - last[1];
    last = [e.clientX, e.clientY];
    view.spin = (dx / canvas.clientWidth) * Math.PI * 1.5;
    view[held] += view.spin;
    if (e.pointerType === "mouse") view.pitch = clamp(view.pitch + dy * 0.006, 0.02, 1.15);
    if (Math.abs(dx) > 1) touched();
    dirty = true;
  });
  const drop = () => { dragging = false; if (still) view.spin = 0; };
  canvas.addEventListener("pointerup", drop);
  canvas.addEventListener("pointercancel", drop);
  canvas.addEventListener("lostpointercapture", drop);
  canvas.addEventListener("keydown", (e) => {
    const step = { ArrowLeft: [-0.2, 0], ArrowRight: [0.2, 0], ArrowUp: [0, -0.1], ArrowDown: [0, 0.1] }[e.key];
    if (!step) return;
    e.preventDefault();
    touched();
    view.yaw += step[0];
    view.pitch = clamp(view.pitch + step[1], 0.02, 1.15);
    dirty = true;
  });
  /* everything a dish needs that takes time to make, as single small jobs */
  const jobsFor = (id) => {
    const jobs = [[wheel, 0], [broken, 0], [grain, 0], [fibres, 0]];
    const all = (list) => list.forEach((part) => { for (let i = 0; i < (part.of ?? 1); i++) jobs.push([part.geo, i]); });
    all(TOPPINGS[id]);
    for (const look of Object.values(DISHES[id].looks)) if (KINDS[look.kind]) { all(KINDS[look.kind].parts); jobs.push([paints[KINDS[look.kind].matrix ?? "broth"], 0]); }
    jobs.push([surfaceOf(id), 0]);
    if (DISHES[id].side === "bread") jobs.push([loaves, 0]);
    return jobs;
  };
  /* does them a few milliseconds at a time, so the page keeps scrolling */
  const prepare = async (id) => {
    await breathe();
    let since = performance.now();
    for (const job of jobsFor(id)) {
      pool(...job);
      if (performance.now() - since > 8) { await breathe(); since = performance.now(); }
    }
  };
  /* while nothing else happens, get other dishes ready: all of them, or on a phone only the next one */
  const ids = Object.keys(DISHES);
  const later = window.requestIdleCallback ?? ((fn) => setTimeout(() => fn({ timeRemaining: () => 8 }), 60));
  let waiting = [];
  const warm = (id) => {
    const at = ids.indexOf(id), idle = !waiting.length;
    const next = small ? [ids[(at + 1) % ids.length]] : idle && !warmed ? ids : [];
    waiting.push(...next.flatMap(jobsFor));
    warmed = true;
    const step = (free) => {
      do { const job = waiting.shift(); if (job) pool(...job); } while (waiting.length && free.timeRemaining() > 6);
      if (waiting.length) later(step);
    };
    if (idle && waiting.length) later(step);
  };
  let warmed = false;

  /* once per dish, as it comes into view: it swings round to show the cut */
  let greeted = false;
  const greet = () => {
    if (greeted || still || !now || !visible) return;
    greeted = true;
    greeting = gsap.from(view, { yaw: view.yaw - 2.4, duration: 2.2, ease: "power3.out", onUpdate: () => { dirty = true; } });
  };

  return {
    set onFrame(fn) { onFrame = fn; dirty = true; },
    describe(label) { canvas.setAttribute("aria-label", label); },
    /* the dish on the table stays until the next one is ready */
    async load(id, layers, values) {
      state.run?.kill();
      greeting?.kill();
      const mine = (pending = { values });
      if (!built.has(id)) {
        await prepare(id);
        if (pending !== mine) return;
        built.set(id, build(id, layers));
        if (small) {                                           // the graphics card gets ready on its own time
          await breathe();
          await renderer.compileAsync(scene, camera);
          if (pending !== mine) return;
        }
      }
      pending = null;
      now = built.get(id);
      for (const d of built.values()) d.whole.visible = d === now;
      Object.assign(view, { yaw: -0.3, pitch: 0.46, spin: 0, side: now.side?.turn ?? 0 });
      state.values = mine.values;
      stack();
      greeted = false;
      greet();
      setTimeout(warm, still ? 300 : 2600, id);                // after the dish has swung round
    },
    show(values, duration) {
      if (pending) { pending.values = values; return; }
      const from = [...state.values];
      const t = { t: 0 };
      state.run?.kill();
      if (!duration) { state.values = values; stack(); return; }
      state.run = gsap.to(t, { t: 1, duration, ease: "power2.out", onUpdate: () => { state.values = from.map((v, i) => v + (values[i] - v) * t.t); stack(); } });
    },
  };
}
