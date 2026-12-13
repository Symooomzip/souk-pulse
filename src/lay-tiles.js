import { gsap } from "gsap";

/*
  Lays zellige tiles one after another as the page scrolls, and lifts them off on the way back.
  Each tile's position comes straight from the scroll position, so the laying speeds up, slows
  down and stops with the page. Give it the tiles in laying order; call it again after a redraw.
  With reduced motion they are all in place from the start.
*/
export function tileLayer({ trigger, start, end, curve = 1, glide = 0.2, onLay }) {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const state = { p: still ? 1 : 0 };
  let tiles = [], shown = [];
  const lay = () => {
    const several = Math.max(4, tiles.length * 0.08);              // tiles in the air at once
    const front = state.p ** curve * (tiles.length + several);
    tiles.forEach((tile, i) => {
      const t = Math.min(1, Math.max(0, (front - i) / several));
      if (t === shown[i]) return;
      shown[i] = t;
      const up = (1 - t) ** 2;
      tile.style.opacity = Math.min(1, t * 2);
      tile.style.transform = t === 1 ? "none" : `scale(${1 + up * 0.7}) rotate(${up * 14}deg)`;
    });
    onLay?.(Math.min(tiles.length, Math.max(0, front - several / 2)));
  };
  if (!still) {
    gsap.to(state, { p: 1, ease: "none", onUpdate: lay, scrollTrigger: { trigger, start, end, scrub: glide, invalidateOnRefresh: false } });
  }
  return (next) => { tiles = [...next]; shown = []; lay(); };
}
