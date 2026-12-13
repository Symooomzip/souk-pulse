/*
  A touch of zellige on the blue map section. The background is a lattice of four-pointed
  stars, 56px apart (see .hero in style.css); each star is laid with small tiles:
  tone-on-tone blue everywhere, full colour where there is no text or map on top.
  A rosette like the ones on the 3D floor is laid tile by tile in the bottom right corner.
*/
import { tileLayer } from "./lay-tiles.js";

const GLAZE = {
  white: [236, 230, 214], black: [26, 24, 30], brown: [124, 56, 26], green: [20, 120, 66],
  navy: [31, 56, 184], mid: [44, 75, 211], pale: [52, 84, 216],
  blue: [22, 44, 124], sky: [64, 150, 216], yellow: [232, 170, 32],
};

export function maker() {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const piece = (pts, glaze, shrink = 0.94) => {
    let cx = 0, cy = 0;
    for (const [x, y] of pts) { cx += x / pts.length; cy += y / pts.length; }
    const shade = 1 + (rnd() - 0.5) * 0.18;         // hand-glazed: no two tiles quite alike
    const fill = GLAZE[glaze].map((c) => Math.min(255, Math.round(c * shade))).join(",");
    const d = pts.map(([x, y]) => `${(cx + (x - cx) * shrink).toFixed(1)},${(cy + (y - cy) * shrink).toFixed(1)}`).join(" ");
    return `<polygon points="${d}" fill="rgb(${fill})"/>`;
  };
  return { rnd, piece };
}

export const polar = (cx, cy, r, a) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
export const star8 = (cx, cy, R, rot = 0) => Array.from({ length: 16 }, (_, i) =>
  polar(cx, cy, i % 2 ? (R * Math.cos(Math.PI / 4)) / Math.cos(Math.PI / 8) : R, rot + (i * Math.PI) / 8));

const CELL = 56;                                     // the lattice step of the .hero background

// petals, small diagonal tiles, star, heart
const PALETTES = {
  quiet: ["navy", "pale", "mid", "navy"],
  green: ["green", "white", "black", "yellow"],
  brown: ["brown", "white", "black", "yellow"],
  sky: ["sky", "white", "blue", "yellow"],
};

/* one background star laid with tiles, centred on 0,0 */
function starTile([petal, diagonal, star, heart], { piece }) {
  let out = "";
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2;
    out += piece([polar(0, 0, 22, a), polar(0, 0, 11.5, a + 0.5), polar(0, 0, 9, a), polar(0, 0, 11.5, a - 0.5)], petal, 0.96);
    const d = a + Math.PI / 4;
    out += piece([polar(0, 0, 14.5, d), polar(0, 0, 11, d + 0.24), polar(0, 0, 8, d), polar(0, 0, 11, d - 0.24)], diagonal, 0.96);
  }
  return out + piece(star8(0, 0, 8.6), star) + piece(star8(0, 0, 3.8), heart, 1);
}

/* `keep` lists what the coloured stars stay clear of; `covered` says where a rosette sits */
export function lattice(section, { id, keep, covered }) {
  const tools = maker();
  const box = section.getBoundingClientRect();
  const w = section.clientWidth, h = section.clientHeight;
  const pad = 30;
  const busy = [...section.querySelectorAll(keep)]
    .map((el) => el.getBoundingClientRect())
    .filter((r) => r.width)
    .map((r) => [r.left - box.left - pad, r.top - box.top - pad, r.right - box.left + pad, r.bottom - box.top + pad]);
  const land = section.querySelector("#map .land");
  const toMap = land?.getScreenCTM()?.inverse();
  const onMap = (x, y) => toMap && [[0, 0], [-32, 0], [32, 0], [0, -32], [0, 32], [0, 64], [0, 96]].some(([dx, dy]) =>
    land.isPointInFill(new DOMPoint(x + box.left + dx, y + box.top + dy).matrixTransform(toMap)));
  const free = (x, y) => !covered(x, y, w, h) && !busy.some(([l, t, r, b]) => x > l && x < r && y > t && y < b) && !onMap(x, y);

  const defs = Object.entries(PALETTES).map(([name, colours]) => `<g id="${id}-${name}">${starTile(colours, tools)}</g>`).join("");
  const bright = ["green", "brown", "sky"];
  let out = "";
  for (let j = 0; j * CELL < h; j++) {
    for (let i = 0; i * CELL < w; i++) {
      const x = (i + 0.5) * CELL, y = (j + 0.5) * CELL;
      const name = (i + j) % 2 === 0 && free(x, y) ? bright[((i + j) / 2 + j) % 3] : "quiet";
      out += `<use href="#${id}-${name}" x="${x}" y="${y}"/>`;
    }
  }
  return `<svg class="za-lattice" width="${w}" height="${h}"><defs>${defs}</defs>${out}</svg>`;
}

/*
  The corner rosette: its compass drawing, a white bed that spreads under the tiles, the tiles.
  Its outer edge is what scrolls into view first and its heart last, so it is laid inwards.
*/
const C = 300, BED = 246;
function rosette() {
  const { piece } = maker();
  const pieces = [];
  const add = (r, a, pts, glaze, shrink) => {
    const [x, y] = polar(C, C, r, a);
    if (x < 350 && y < 350) pieces.push({ r, html: piece(pts, glaze, shrink) });   // the rest is off the corner
  };
  const ring = (n, draw) => { for (let k = 0; k < n; k++) draw((k / n) * Math.PI * 2, (Math.PI * 2) / n, k); };
  const at = (r, a) => polar(C, C, r, a);
  add(0, 0, star8(C, C, 62, Math.PI / 8), "black");
  add(0, 0, star8(C, C, 32, Math.PI / 8), "yellow");
  ring(24, (a, w) => add(120, a, [at(62, a), at(112, a - w * 0.33), at(172, a - w * 0.37),
    at(186, a), at(172, a + w * 0.37), at(112, a + w * 0.33)], "blue", 0.97));
  ring(24, (a) => add(205, a, Array.from({ length: 8 }, (_, i) => polar(...at(205, a), 16, a + Math.PI / 8 + (i * Math.PI) / 4)), "black"));
  ring(48, (a, w) => add(236, a, [at(226, a), at(246, a), at(246, a + w), at(226, a + w)], "brown", 0.9));
  // petals laid straight on the blue
  ring(24, (a, w, k) => add(270, a, [at(251, a), at(268, a - w * 0.4), at(290, a), at(268, a + w * 0.4)], k % 2 ? "green" : "sky"));

  pieces.sort((a, b) => b.r - a.r);

  let lines = [62, 186, 226, 246, 290].map((r) => `<circle cx="${C}" cy="${C}" r="${r}"/>`).join("");
  ring(24, (a) => { const [x, y] = at(296, a); lines += `<line x1="${C}" y1="${C}" x2="${x}" y2="${y}"/>`; });
  return {
    radii: pieces.map((p) => p.r),
    html: `<svg class="za-rosette" viewBox="0 0 600 600" aria-hidden="true"><g class="zw-lines">${lines}</g>
      <circle class="za-bed" cx="${C}" cy="${C}" r="${BED}"/>
      <g class="zw-tiles">${pieces.map((p) => p.html).join("")}</g></svg>`,
  };
}

export function mountZelligeAccent(section) {
  const layer = document.createElement("div");
  layer.className = "za";
  layer.setAttribute("aria-hidden", "true");
  section.prepend(layer);
  const corner = rosette();
  // the bed is a ring that closes in just ahead of the tiles
  const spread = (laid) => {
    const bed = layer.querySelector(".za-bed");
    if (!bed) return;
    const next = corner.radii[Math.floor(laid)] ?? 0;
    const inner = laid >= corner.radii.length - 2 ? 0 : Math.max(0, Math.min(BED, next - (next < 200 ? 70 : 20)));
    bed.setAttribute("r", (BED + inner) / 2);
    bed.setAttribute("stroke-width", BED - inner);
  };
  // laid while the corner travels up the screen: the first tile when it has come into view, the last near the top
  const setTiles = tileLayer({ trigger: section, start: "bottom 106%", end: "bottom 38%", glide: 0.6, onLay: spread });
  let drawn = "";
  const draw = () => {
    const key = `${section.clientWidth}x${section.clientHeight}`;
    if (key === drawn) return;
    drawn = key;
    layer.innerHTML = lattice(section, {
      id: "za", keep: ".hero-text > *, #map text, figcaption",
      covered: (x, y, w, h) => Math.hypot(w - x, h - y) < Math.min(672, Math.max(288, innerWidth * 0.42)) / 2 + 24,   // --rosette in style.css
    }) + corner.html;
    setTiles(layer.querySelectorAll(".zw-tiles polygon"));
  };
  new ResizeObserver(draw).observe(section);
}
