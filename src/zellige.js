import * as THREE from "three";

/*
  A Fez-style zellige panel, drawn piece by piece as hand-cut glazed tiles set in grout.
  One square panel repeats across the floor:
    - a field of small eight-pointed stars (black and brown) with white crosses between them;
    - in the middle, a large rosette of 24 deep-blue blades around a black and yellow star,
      ringed by black beads and a band of brown;
    - eight green medallions around it, each a black star with a yellow heart;
    - at the corners, smaller rosettes in two blues, green and yellow.
  Every piece gets its own small shift in glaze, and a matching relief map sinks the grout.
*/

const GLAZE = {
  white: [236, 230, 214],
  black: [26, 24, 30],
  brown: [112, 50, 22],
  green: [18, 112, 58],
  blue: [22, 48, 136],
  sky: [44, 132, 204],
  yellow: [224, 162, 28],
};
const GROUT = "#b9b2a2";

export function zelligeTextures({ small = false, repeat = 7 } = {}) {
  const size = small ? 1024 : 2048;
  const color = document.createElement("canvas");
  const relief = document.createElement("canvas");
  color.width = color.height = relief.width = relief.height = size;
  const g = color.getContext("2d");
  const b = relief.getContext("2d");
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const gap = small ? 1.6 : 2.6;                 // grout width in pixels

  g.fillStyle = GROUT;
  g.fillRect(0, 0, size, size);
  b.fillStyle = "#000";
  b.fillRect(0, 0, size, size);

  /* one glazed piece: shrink the outline towards its centre to leave grout, vary the glaze */
  const piece = (pts, glaze, vary = 0.08) => {
    let cx = 0, cy = 0;
    for (const [x, y] of pts) { cx += x; cy += y; }
    cx /= pts.length; cy /= pts.length;
    const path = new Path2D();
    pts.forEach(([x, y], i) => {
      const dx = x - cx, dy = y - cy;
      const d = Math.hypot(dx, dy) || 1;
      const k = Math.max(0, d - gap) / d;
      const px = (cx + dx * k) * 1, py = (cy + dy * k) * 1;
      if (i) path.lineTo(px, py); else path.moveTo(px, py);
    });
    path.closePath();
    const [r, gg, bb] = GLAZE[glaze];
    const s = 1 + (rnd() - 0.5) * 2 * vary;
    const warm = (rnd() - 0.5) * 8;
    g.fillStyle = `rgb(${Math.max(0, Math.min(255, r * s + warm)) | 0},${Math.max(0, Math.min(255, gg * s)) | 0},${Math.max(0, Math.min(255, bb * s - warm)) | 0})`;
    g.fill(path);
    b.fillStyle = "#fff";
    b.fill(path);
  };

  /* draw a shape at (x, y) in panel units, and its copies across the panel edges so it tiles */
  const wrapped = (x, y, reach, draw) => {
    for (const ox of [-1, 0, 1]) {
      for (const oy of [-1, 0, 1]) {
        const px = x + ox, py = y + oy;
        if (px + reach < 0 || px - reach > 1 || py + reach < 0 || py - reach > 1) continue;
        draw(px * size, py * size);
      }
    }
  };
  const polar = (cx, cy, r, a) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
  const star8 = (cx, cy, R, rot = 0) => {          // eight-pointed star: tips at R
    const pts = [];
    for (let i = 0; i < 16; i++) {
      const a = rot + (i / 16) * Math.PI * 2;
      pts.push(polar(cx, cy, i % 2 ? R * Math.cos(Math.PI / 4) / Math.cos(Math.PI / 8) : R, a));
    }
    return pts;
  };
  const ngon = (cx, cy, r, n, rot = 0) => Array.from({ length: n }, (_, i) => polar(cx, cy, r, rot + (i / n) * Math.PI * 2));
  const disc = (cx, cy, r, glaze) => piece(ngon(cx, cy, r, 48), glaze, 0.03);

  /* the field: small star-and-cross. Stars on a centred square lattice, crosses in the diamonds between */
  const F = small ? 12 : 16;                      // field periods across the panel
  const p = size / F;
  for (let j = -1; j <= F; j++) {
    for (let i = -1; i <= F; i++) {
      for (const [ox, oy] of [[0.5, 0], [0, 0.5]]) {
        const cx = (i + ox) * p, cy = (j + oy) * p;
        // the cross: the diamond between four stars, minus the stars' tips (drawn over it next)
        piece([[cx - p / 2, cy], [cx, cy - p / 2], [cx + p / 2, cy], [cx, cy + p / 2]], "white", 0.04);
      }
    }
  }
  for (let j = -1; j <= F; j++) {
    for (let i = -1; i <= F; i++) {
      for (const [ox, oy, glaze] of [[0, 0, "black"], [0.5, 0.5, "brown"]]) {
        const cx = (i + ox) * p, cy = (j + oy) * p;
        // a grout ring, then the star
        g.fillStyle = GROUT;
        const ring = new Path2D();
        star8(cx, cy, p * Math.SQRT2 / 4 + gap).forEach(([x, y], k) => (k ? ring.lineTo(x, y) : ring.moveTo(x, y)));
        ring.closePath();
        g.fill(ring);
        b.fillStyle = "#000";
        b.fill(ring);
        piece(star8(cx, cy, p * Math.SQRT2 / 4 + gap * 0.5), glaze);
      }
    }
  }

  /* the central rosette */
  const C = 0.5;
  wrapped(C, C, 0.3, (cx, cy) => {
    const U = size;
    disc(cx, cy, 0.285 * U, "white");
    // band of brown pieces
    const nB = 40;
    for (let k = 0; k < nB; k++) {
      const a0 = (k / nB) * Math.PI * 2, a1 = ((k + 1) / nB) * Math.PI * 2;
      piece([polar(cx, cy, 0.258 * U, a0), polar(cx, cy, 0.284 * U, a0), polar(cx, cy, 0.284 * U, a1), polar(cx, cy, 0.258 * U, a1)], "brown");
    }
    // ring of black beads
    for (let k = 0; k < 28; k++) {
      const [x, y] = polar(cx, cy, 0.233 * U, (k / 28) * Math.PI * 2);
      piece(ngon(x, y, 0.019 * U, 8, Math.PI / 8), "black");
    }
    // 24 long blue blades
    const nP = 24;
    for (let k = 0; k < nP; k++) {
      const a = (k / nP) * Math.PI * 2;
      const w = (Math.PI * 2) / nP;
      piece([
        polar(cx, cy, 0.062 * U, a),
        polar(cx, cy, 0.12 * U, a - w * 0.34),
        polar(cx, cy, 0.2 * U, a - w * 0.36),
        polar(cx, cy, 0.212 * U, a),
        polar(cx, cy, 0.2 * U, a + w * 0.36),
        polar(cx, cy, 0.12 * U, a + w * 0.34),
      ], "blue", 0.1);
    }
    // the heart: a black star around a yellow one
    piece(star8(cx, cy, 0.07 * U, Math.PI / 8), "black");
    piece(star8(cx, cy, 0.036 * U, Math.PI / 8), "yellow");
  });

  /* eight green medallions around the rosette */
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    const [mx, my] = [C + Math.cos(a) * 0.375, C + Math.sin(a) * 0.375];
    wrapped(mx, my, 0.1, (cx, cy) => {
      const U = size;
      disc(cx, cy, 0.088 * U, "white");
      for (let n = 0; n < 8; n++) {                // green petals
        const t = (n / 8) * Math.PI * 2 + Math.PI / 8;
        piece([polar(cx, cy, 0.044 * U, t), polar(cx, cy, 0.066 * U, t - 0.28), polar(cx, cy, 0.084 * U, t), polar(cx, cy, 0.066 * U, t + 0.28)], "green");
      }
      for (let n = 0; n < 16; n++) {               // a fine green ring between petals
        const t = (n / 16) * Math.PI * 2;
        if (n % 2) continue;
        piece(ngon(...polar(cx, cy, 0.075 * U, t), 0.008 * U, 4, Math.PI / 4 + t), "green");
      }
      piece(star8(cx, cy, 0.046 * U), "black");
      piece(ngon(cx, cy, 0.019 * U, 8, Math.PI / 8), "yellow");
    });
  }

  /* corner rosettes, in two blues, green and yellow */
  wrapped(0, 0, 0.14, (cx, cy) => {
    const U = size;
    disc(cx, cy, 0.125 * U, "white");
    for (let n = 0; n < 8; n++) {
      const t = (n / 8) * Math.PI * 2;
      piece([polar(cx, cy, 0.068 * U, t + Math.PI / 8), polar(cx, cy, 0.096 * U, t + Math.PI / 8 - 0.22), polar(cx, cy, 0.12 * U, t + Math.PI / 8), polar(cx, cy, 0.096 * U, t + Math.PI / 8 + 0.22)], "green");
      piece([polar(cx, cy, 0.034 * U, t), polar(cx, cy, 0.062 * U, t - 0.3), polar(cx, cy, 0.098 * U, t), polar(cx, cy, 0.062 * U, t + 0.3)], n % 2 ? "sky" : "blue");
      piece(ngon(...polar(cx, cy, 0.04 * U, t + Math.PI / 8), 0.013 * U, 4, t + Math.PI / 8), "yellow");
    }
    piece(star8(cx, cy, 0.03 * U), "black");
    piece(ngon(cx, cy, 0.012 * U, 8), "yellow");
  });

  /* the glaze itself: pinholes, tiny chips and a faint crackle */
  for (let i = 0; i < size * 5; i++) {
    g.fillStyle = rnd() < 0.55 ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.1)";
    g.fillRect(rnd() * size, rnd() * size, 1 + rnd() * 2, 1 + rnd() * 2);
  }

  const map = new THREE.CanvasTexture(color);
  map.colorSpace = THREE.SRGBColorSpace;
  const bump = new THREE.CanvasTexture(relief);
  for (const tex of [map, bump]) {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat, repeat);
    tex.anisotropy = 8;
  }
  return { map, bump };
}
