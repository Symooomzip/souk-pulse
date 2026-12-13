import * as THREE from "three";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { buildHarira } from "./harira-bowl.js";
import { buildSpices } from "./spice.js";
import { zelligeTextures } from "./zellige.js";

/*
  The 3D scroll journey: a map of Morocco set on a tiled table, one spice cone per city,
  and a bowl of harira beside it. Scrolling moves the camera from stop to stop and runs the
  years forward; at the bowl, the ingredients drop in and the soup rises with the years.
*/

const S = 0.02;                       // map units -> world units
const BOARD = 0.32;                   // thickness of the map board
const HEIGHT_PER_POINT = 0.038;      // cone height per index point above 100
const MOUND = 0.46;                   // every city starts 2017 with the same small heap
const DISH = 0.82;                    // size of a city's spice dish
const APART = 0.79;                   // neighbours closer than this are slid apart, so no dish hides another
const BOWL_AT = new THREE.Vector3(4.1, 0, 3.2);

const STOPS = [2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, "now"];
const HEAT_A = new THREE.Color("#f4b41a");
const HEAT_B = new THREE.Color("#d9461f");

const smooth = (t) => t * t * (3 - 2 * t);
const clamp01 = (t) => Math.max(0, Math.min(1, t));
const hold = (t) => (t < 0.22 ? 0 : t > 0.78 ? 1 : smooth((t - 0.22) / 0.56));   // pause at each stop

/* move overlapping labels apart vertically */
function spread(boxes) {
  const placed = [];
  for (const b of [...boxes].sort((p, q) => (p.up ? q.y - p.y : p.y - q.y))) {
    let moved = true;
    while (moved) {
      moved = false;
      for (const o of placed) {
        const overlapX = b.x < o.x + o.w + 4 && o.x < b.x + b.w + 4;
        const overlapY = b.y < o.y + o.h + 3 && o.y < b.y + b.h + 3;
        if (overlapX && overlapY) {
          b.y = b.up ? o.y - b.h - 4 : o.y + o.h + 4;
          moved = true;
        }
      }
    }
    placed.push(b);
  }
}

/* index of a city at a fractional point on the STOPS timeline (2018 and 2019 interpolated) */
function cityValue(city, t) {
  const known = (stop) => {
    if (stop === "now") return city.index;
    if (city.years[stop] !== undefined) return city.years[stop];
    const a = city.years[2017];
    const b = city.years[2020];
    return a + ((b - a) * (stop - 2017)) / 3;
  };
  const i = Math.min(STOPS.length - 2, Math.floor(t));
  const f = t - i;
  return known(STOPS[i]) * (1 - f) + known(STOPS[i + 1]) * f;
}

export function mountJourney({ cities, food }) {
  const section = document.getElementById("journey");
  const canvas = document.getElementById("journey-canvas");
  const labelLayer = document.getElementById("journey-labels");
  const yearHud = document.getElementById("journey-year");
  const priceHud = document.getElementById("journey-price");
  const small = matchMedia("(max-width: 760px)").matches;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !small, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 1.25 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = !small;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#1a2f9a");
  scene.fog = new THREE.Fog("#1a2f9a", 16, 42);
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 120);

  // light: a warm lantern key, cool fill from the blue room
  scene.add(new THREE.HemisphereLight("#cfd8ff", "#3a2a1a", 0.9));
  const sun = new THREE.DirectionalLight("#ffe1b0", 2.3);
  sun.position.set(-6, 12, 7);
  sun.castShadow = !small;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 40 });
  sun.shadow.bias = -0.0005;
  scene.add(sun);
  const lantern = new THREE.PointLight("#ffb347", 18, 14, 1.6);
  lantern.position.set(2, 4, -3);
  scene.add(lantern);

  // the tiled table
  const table = new THREE.Mesh(
    new THREE.PlaneGeometry(90, 90),
    (() => {
      const { map, bump } = zelligeTextures({ small, repeat: 7 });
      return new THREE.MeshPhysicalMaterial({ map, color: "#cfcac0", bumpMap: bump, bumpScale: 1.4, roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.22 });
    })(),
  );
  table.rotation.x = -Math.PI / 2;
  table.receiveShadow = true;
  scene.add(table);

  // the map board
  const { width, height, d } = cities.map;
  const cx = width / 2;
  const cy = height / 2 + 20;
  const toWorld = (x, y) => new THREE.Vector3((x - cx) * S, 0, (y - cy) * S);
  const shapes = [];
  for (const part of d.split("Z").filter((p) => p.trim())) {
    const pts = part.replace(/^M/, "").split("L").map((p) => p.split(",").map(Number));
    const shape = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2((x - cx) * S, -(y - cy) * S)));
    if (pts.length > 8) shapes.push(shape);
  }
  const boardGeo = new THREE.ExtrudeGeometry(shapes, { depth: BOARD, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2 });
  boardGeo.rotateX(-Math.PI / 2);
  const board = new THREE.Mesh(boardGeo, [
    new THREE.MeshStandardMaterial({ color: "#e6cfa6", roughness: 0.85 }),          // top: kraft
    new THREE.MeshStandardMaterial({ color: "#b98a4c", roughness: 0.9 }),           // edge
  ]);
  board.castShadow = true;
  board.receiveShadow = true;
  scene.add(board);

  // the cones: a dish of spice for each city
  const spices = buildSpices({ small });
  const heat = new THREE.Color();
  const rises = cities.cities.map((c) => c.index - 100);
  const lo = Math.min(...rises);
  const hi = Math.max(...rises);
  const spots = cities.cities.map((c) => toWorld(c.x, c.y));
  for (let round = 0; round < 60; round++) for (let a = 0; a < spots.length; a++) for (let b = 0; b < a; b++) {
    const gap = spots[a].clone().sub(spots[b]), far = gap.length();
    if (far >= APART) continue;
    gap.multiplyScalar((APART - far) / far / 2);
    spots[a].add(gap); spots[b].sub(gap);
  }
  const cones = cities.cities.map((city, i) => {
    const spice = spices.make(i), mesh = spice.heap;
    const at = spots[i];
    spice.root.scale.setScalar(DISH);
    spice.root.position.set(at.x, BOARD + 0.04, at.z);
    scene.add(spice.root);
    const label = document.createElement("div");
    label.className = "j-label";
    label.innerHTML = `<b>${city.name}</b><span></span>`;
    labelLayer.appendChild(label);
    return { city, spice, mesh, at: spice.root.position, label, value: 100 };
  });
  const byName = Object.fromEntries(cones.map((c) => [c.city.name, c]));

  // the harira: zellige bowl, soup, and a plate of dates, eggs and khobz
  const harira = buildHarira({ small, food });
  harira.root.position.copy(BOWL_AT);
  scene.add(harira.root);
  const hTag = document.createElement("div");
  hTag.className = "j-label j-ing";
  labelLayer.appendChild(hTag);
  const hYears = food.harira.years.map((y) => y.year);
  const hIndex = Object.fromEntries(food.harira.years.map((y) => [y.year, y.index]));
  const lastYear = hYears[hYears.length - 1];
  const signed = (v) => { const r = Math.round(v); return r === 0 ? "0%" : `${r > 0 ? "+" : "−"}${Math.abs(r)}%`; };

  // camera stops: [position, target]
  const at = (name, dx, dy, dz) => {
    const c = byName[name].at;
    return [new THREE.Vector3(c.x + dx, c.y + dy, c.z + dz), new THREE.Vector3(c.x, c.y + 0.8, c.z)];
  };
  const north = toWorld(400, 95);
  const KEYS = [
    [new THREE.Vector3(0.5, 15, 12.5), new THREE.Vector3(0, 0, -0.6)],                        // 0 overview, 2017
    [new THREE.Vector3(6.5, 8.5, 6.5), new THREE.Vector3(1.3, 0.6, -2.6)],                     // 1 the years run
    at("Guelmim", 4.6, 3.4, 5.4),                                                               // 2 Guelmim
    [new THREE.Vector3(north.x - 1.2, 5.8, north.z + 6.2), new THREE.Vector3(north.x, 0.8, north.z)], // 3 the calm north
    [new THREE.Vector3(BOWL_AT.x + 1.6, 7.6, BOWL_AT.z + 6.6), new THREE.Vector3(BOWL_AT.x + 1.6, 0.2, BOWL_AT.z - 0.1)], // 4 into the pot
    [new THREE.Vector3(BOWL_AT.x + 0.9, 8.2, BOWL_AT.z + 6.0), new THREE.Vector3(BOWL_AT.x + 1.5, 0.2, BOWL_AT.z - 0.2)], // 5 the years
    [new THREE.Vector3(-1, 18, 15), new THREE.Vector3(0.5, 0, 0)],                             // 6 pull back
  ];
  // portrait screens: step back from the bowl so the whole bowl and the plate fit
  const PHONE_KEYS = KEYS.map(([p, tg], k) => (k === 4 || k === 5
    ? [tg.clone().add(p.clone().sub(tg).multiplyScalar(1.95)).setX(BOWL_AT.x + 1.45), tg.clone().setX(BOWL_AT.x + 1.45)]
    : [p, tg]));
  let keys = KEYS;
  const FOCUS = [[], ["Guelmim", "Laâyoune", "Casablanca", "Marrakech", "Oujda", "Dakhla"], ["Guelmim"],
    ["Casablanca", "Rabat", "Meknès", "Settat", "Kénitra"], [], [], []];

  const camPos = new THREE.Vector3();
  const camTarget = new THREE.Vector3();
  let progress = 0;
  let lastStep = -1;

  /* each card is a stop; tall cards (.j-tall) hold the camera while something plays out */
  let anchors = [];
  const measure = () => {
    const vh = window.innerHeight;
    anchors = [];
    section.querySelectorAll(".j-step").forEach((a, k) => {
      if (a.classList.contains("j-tall")) {
        anchors.push([a.offsetTop, k], [a.offsetTop + a.offsetHeight - vh, k]);
      } else {
        anchors.push([Math.max(0, a.offsetTop + a.offsetHeight / 2 - vh / 2), k]);
      }
    });
  };
  const locate = (s) => {
    for (let i = 0; i < anchors.length - 1; i++) {
      const [sa, ka] = anchors[i];
      const [sb, kb] = anchors[i + 1];
      if (s > sb && i < anchors.length - 2) continue;
      const f = clamp01((s - sa) / Math.max(1, sb - sa));
      if (ka === kb) return { pos: ka, raw: ka, hold: ka, f };
      return { pos: ka + (kb - ka) * hold(f), raw: ka + (kb - ka) * f, hold: -1, f };
    }
    return { pos: 0, raw: 0, hold: -1, f: 0 };
  };

  const resize = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w / h < 0.8 ? 58 : 40;          // portrait screens need a wider lens
    keys = w / h < 0.8 ? PHONE_KEYS : KEYS;
    // keep the subject clear of the text cards: right of them on wide screens, below them on phones
    if (w > 760) camera.setViewOffset(w * 1.36, h, 0, 0, w, h);
    else camera.setViewOffset(w, h * 1.34, 0, 0, w, h);
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(() => { resize(); measure(); }).observe(canvas);
  measure();
  resize();

  const v = new THREE.Vector3();
  const update = () => {
    const n = KEYS.length - 1;
    const where = locate(progress * Math.max(1, section.offsetHeight - window.innerHeight));
    const pos = Math.min(n, where.pos);
    const i = Math.min(n - 1, Math.floor(pos));
    const t = pos - i;
    camPos.lerpVectors(keys[i][0], keys[i + 1][0], t);
    camTarget.lerpVectors(keys[i][1], keys[i + 1][1], t);
    camera.position.copy(camPos);
    camera.lookAt(camTarget);
    const step = Math.round(pos);

    // years: 2017 until stop 0 ends, then run to "now" by the middle of stop 1
    const yearT = clamp01((where.raw - 0.35) / 1.0) * (STOPS.length - 1);
    for (const c of cones) {
      c.value = cityValue(c.city, yearT);
      const rise = Math.max(0, c.value - 100);
      c.mesh.scale.set(1, MOUND + (rise * HEIGHT_PER_POINT) / DISH, 1);
      c.spice.colour(heat.copy(HEAT_A).lerp(HEAT_B, clamp01((rise - lo) / (hi - lo))));
      const focused = FOCUS[step].includes(c.city.name);
      c.spice.glow(focused && step === 2);
    }
    const stop = STOPS[Math.round(yearT)];
    yearHud.textContent = stop === "now" ? `October ${cities.month.slice(0, 4)}` : stop;
    yearHud.classList.toggle("show", where.raw > 0.2 && where.raw < 1.65);

    // the harira: ingredients drop in at stop 4, the years run at stop 5
    // once past stop 4 (including the move between the two harira cards) the pot stays full
    const potT = where.hold === 4 ? clamp01(where.f / 0.7) : where.raw > 4 ? 1 : 0;
    const sideT = where.hold === 4 ? clamp01((where.f - 0.74) / 0.22) : where.raw > 4 ? 1 : 0;
    const yearsF = where.raw > 5 ? 1 : where.hold === 5 ? clamp01(where.f / 0.9) : 0;
    const yPos = yearsF * (hYears.length - 1);
    const yi = Math.min(hYears.length - 2, Math.floor(yPos));
    const yf = yPos - yi;
    const inYears = where.hold === 5 || where.raw > 5;
    const smoothIndex = hIndex[hYears[yi]] * (1 - yf) + hIndex[hYears[yi + 1]] * yf;
    const landing = harira.update({ potT, sideT, index: inYears ? smoothIndex : 0 });
    const shownYear = hYears[Math.round(yPos)];
    if (inYears) {
      priceHud.innerHTML = `<b>${Math.round((hIndex[shownYear] / 100) * food.dishes[0].in2017)} DH</b><span>in ${shownYear}, harira for four, with dates and eggs</span>`;
    } else {
      const sofar = food.harira.ingredients.reduce((s, ing) => {
        const p = ["Viandes fraîches", "Legumes frais", "Légumineuses sèches", "Produits à base de céréale", "Autres plantes aromatiques", "Huiles"].indexOf(ing.group);
        const d = p >= 0 ? clamp01(potT * 6 - p) : clamp01(sideT * 2 - (ing.group === "Fruits secs" ? 0 : 1));
        return s + ing.weight * d;
      }, 0);
      priceHud.innerHTML = `<b>${Math.round(sofar * food.dishes[0].in2017)} DH</b><span>harira for four at 2017 prices, so far</span>`;
    }
    priceHud.classList.toggle("show", where.raw > 3.9 && where.raw < 5.4 && (potT > 0 || inYears));

    // labels follow their cones, then get nudged apart so none overlap
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    const boxes = [];
    for (const c of cones) {
      const show = FOCUS[step].includes(c.city.name);
      c.label.classList.toggle("show", show);
      if (!show) continue;
      c.label.querySelector("span").textContent = `+${(c.value - 100).toFixed(1)}%`;
      v.copy(c.at);
      v.y += c.mesh.scale.y * DISH + 0.3;
      v.project(camera);
      const bw = c.label.offsetWidth;
      const bh = c.label.offsetHeight;
      boxes.push({ el: c.label, x: ((v.x + 1) / 2) * w - bw / 2, y: ((1 - v.y) / 2) * h - bh, w: bw, h: bh, up: true });
    }
    // the tag of whatever is landing in the pot or on the plate
    const showTag = !!landing && where.hold === 4;
    hTag.classList.toggle("show", showTag);
    if (showTag) {
      const ing = landing.ingredient;
      const html = `<b>${ing.label}</b><span>${signed(ing.years[lastYear] - 100)} since 2017</span>`;
      if (hTag.innerHTML !== html) hTag.innerHTML = html;
      const box = new THREE.Box3();
      landing.objects.forEach((o) => { if (o.visible) box.expandByObject(o); });
      if (!box.isEmpty()) {
        box.getCenter(v);
        v.y = box.max.y + 0.25;
        v.project(camera);
        boxes.push({ el: hTag, x: ((v.x + 1) / 2) * w - hTag.offsetWidth / 2, y: ((1 - v.y) / 2) * h - hTag.offsetHeight - 6, w: hTag.offsetWidth, h: hTag.offsetHeight, up: true });
      }
    }
    spread(boxes);
    for (const b of boxes) b.x = Math.max(8, Math.min(w - b.w - 8, b.x));
    for (const b of boxes) b.el.style.transform = `translate(${b.x}px, ${b.y}px)`;
    if (step !== lastStep) {
      lastStep = step;
      section.dataset.step = step;
    }
    renderer.render(scene, camera);
  };

  // render only while the journey is on screen
  let running = false;
  const loop = () => {
    if (!running) return;
    update();
    requestAnimationFrame(loop);
  };
  new IntersectionObserver(([entry]) => {
    const was = running;
    running = entry.isIntersecting;
    if (running && !was) loop();
  }).observe(section);

  ScrollTrigger.create({
    trigger: section, start: "top top", end: "bottom bottom", scrub: true,
    onUpdate: (self) => { progress = self.progress; },
  });

  update();
  return { renderer };
}
