import { tileLayer } from "./lay-tiles.js";
import { lattice, maker, polar, star8 } from "./zellige-accent.js";

/*
  Zellige in the making: a large rosette beside the food chart, laid tile by tile from its
  heart outwards as you scroll.

  The geometry is the star polygon {16/6}: sixteen points on a circle, each joined to the
  sixth one along. Its chords cut the disc into rings of triangles and kites with no gaps.
*/
const N = 16, M = 6;
const STEP = (Math.PI * 2) / N, HALF = STEP / 2;
const INNER = Math.cos(M * HALF);                       // distance from the centre to each chord
const ringR = (j) => INNER / Math.cos(j * HALF);        // where chords cross, ring by ring; ringR(6) = 1

function rosettePieces(cx, cy, R) {
  const { piece } = maker();
  const pieces = [];                                    // {x, y, r, html}
  // `on` is the r of the tile a detail sits on, so it is laid right after that tile and over it
  const add = (pts, glaze, shrink, on) => {
    const x = pts.reduce((s, p) => s + p[0], 0) / pts.length;
    const y = pts.reduce((s, p) => s + p[1], 0) / pts.length;
    const r = on ?? Math.hypot(x - cx, y - cy);
    pieces.push({ x, y, r, html: piece(pts, glaze, shrink) });
    return r;
  };

  // the star, and a smaller one fitted exactly inside its empty middle
  // a large cell is never one slab: it gets a border, a second colour and a small star
  const inset = (pts, k) => {
    const x = pts.reduce((s, p) => s + p[0], 0) / pts.length, y = pts.reduce((s, p) => s + p[1], 0) / pts.length;
    return pts.map(([px, py]) => [x + (px - x) * k, y + (py - y) * k]);
  };
  const star = (R, glazes, gapGlaze, rich) => {
    const at = (j, a) => polar(cx, cy, R * ringR(j), a);
    for (let k = 0; k < N; k++) {
      for (let j = 1; j < M; j++) {
        const a = k * STEP + (j % 2 ? HALF : 0);
        const sides = [at(j, a + HALF), at(j + 1, a), at(j, a - HALF)];
        const cell = j === 1 ? sides : [at(j - 1, a), ...sides];
        const on = add(cell, glazes[j - 1], j < 4 ? 0.93 : 0.96);
        if (rich && j === M - 1) {
          add(inset(cell, 0.72), "blue", 1, on);
          add(inset(cell, 0.62), "white", 1, on);
          add(star8(...polar(cx, cy, R * 0.71, a), R * 0.062, a), "green", 1, on);
          add(star8(...polar(cx, cy, R * 0.71, a), R * 0.028, a), "yellow", 1, on);
        }
        if (rich && j === M - 2) add(inset(cell, 0.5), "white", 1, on);
      }
      const a = k * STEP + HALF;                        // the points of the star sit half a step round
      const on = add([at(M, a), at(M - 1, a + HALF), at(M, a + STEP), polar(cx, cy, R, a + HALF)], gapGlaze, 0.95);
      if (rich) {
        const [x, y] = polar(cx, cy, R * 0.9, a + HALF);
        add(star8(x, y, R * 0.078, a + HALF), "white", 1, on);
        add(star8(x, y, R * 0.062, a + HALF), "black", 1, on);
        add(star8(x, y, R * 0.026, a + HALF), "yellow", 1, on);
      }
    }
  };
  star(R, ["black", "white", "yellow", "green", "white"], "sky", true);
  const r = R * ringR(1);
  star(r, ["yellow", "black", "white", "sky", "white"], "green");
  add(star8(cx, cy, r * ringR(1) * 0.98), "black", 0.96);
  add(star8(cx, cy, r * ringR(1) * 0.5), "yellow", 1);

  // a border of small bricks, then eight-pointed stars with white diamonds between them
  for (let k = 0; k < 96; k++) {
    const a = (k / 96) * Math.PI * 2, w = (Math.PI * 2) / 96;
    add([polar(cx, cy, R * 1.015, a), polar(cx, cy, R * 1.055, a), polar(cx, cy, R * 1.055, a + w), polar(cx, cy, R * 1.015, a + w)], k % 2 ? "white" : "brown", 0.88);
  }
  for (let k = 0; k < 48; k++) {
    const a = (k / 48) * Math.PI * 2, w = (Math.PI * 2) / 48;
    const [x, y] = polar(cx, cy, R * 1.125, a);
    add(star8(x, y, R * 0.06, a), k % 2 ? "green" : "black");
    add([polar(cx, cy, R * 1.07, a + w / 2), polar(cx, cy, R * 1.098, a + w / 2 + 0.02), polar(cx, cy, R * 1.125, a + w / 2), polar(cx, cy, R * 1.098, a + w / 2 - 0.02)], "white");
    add([polar(cx, cy, R * 1.135, a + w / 2), polar(cx, cy, R * 1.165, a + w / 2 + 0.024), polar(cx, cy, R * 1.2, a + w / 2), polar(cx, cy, R * 1.165, a + w / 2 - 0.024)], "sky");
  }
  return pieces;
}

export function mountZelligeWall(section) {
  const layer = document.createElement("div");
  layer.className = "za zw";
  layer.setAttribute("aria-hidden", "true");
  section.prepend(layer);
  const setTiles = tileLayer({
    trigger: section, curve: 1.3,
    start: () => (innerWidth <= 760 ? "bottom 125%" : "top 35%"),
    end: () => (innerWidth <= 760 ? "bottom 85%" : "bottom 100%"),
  });
  let drawn = "";
  const draw = () => {
    const w = section.clientWidth, h = section.clientHeight;
    const key = `${w}x${h}`;
    if (key === drawn) return;
    drawn = key;
    // wide screens: half a rosette on the right edge, beside the shorter bars.
    // phones: it rises from the bottom edge, under the chart.
    const phone = w <= 760;
    const R = phone ? w * 0.4 : Math.min(w * 0.34, h * 0.36);
    const cx = phone ? w / 2 : w, cy = phone ? h : h * 0.66;
    const seen = rosettePieces(cx, cy, R)
      .filter((p) => p.x > -20 && p.x < w + 20 && p.y > -20 && p.y < h + 20)
      .sort((a, b) => a.r - b.r);
    const stars = lattice(section, {
      id: "zw", keep: ".chapter-head > *, .years, .stall-name, .stall-bar, .stall-value, .stall-avg, .source",
      covered: (x, y) => Math.hypot(cx - x, cy - y) < R * 1.21 + 28,
    });
    layer.innerHTML = `${stars}<svg class="zw-wall" width="${w}" height="${h}">
      <g class="zw-tiles">${seen.map((p) => p.html).join("")}</g></svg>`;
    setTiles(layer.querySelectorAll(".zw-tiles polygon"));
  };
  new ResizeObserver(draw).observe(section);
}
