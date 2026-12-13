/*
  The flat map's version of the spice dishes: the same painted dish and grooved heap as on the
  3D map, drawn in SVG. spiceDefs() once per drawing, then spice() for each city.
*/
const FOOT = 14, FOOT_RY = 5;                      // half width and half depth of the heap
const RIM = 21, RIM_RY = 8;
const rand = (() => { let s = 41; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
const n = (v) => v.toFixed(1);
const GLAZES = [["#1f3fb4", "#d99a1c"], ["#17704a", "#c8431c"], ["#16246e", "#1f8a5b"]];

const dish = ([ink, accent], i) => {
  const petals = Array.from({ length: 14 }, (_, k) => {
    const a = (k / 14) * Math.PI * 2;
    return `<ellipse cx="${n(Math.cos(a) * 17.8)}" cy="${n(Math.sin(a) * 6.6)}" rx="${n(1.5 + Math.abs(Math.sin(a)) * 1.3)}" ry="1" fill="${k % 2 ? ink : accent}"/>`;
  }).join("");
  return `<g id="dish-${i}">
    <path d="M-${RIM} 0C-19 7 -13 12.500 -8 13H8C13 12.500 19 7 ${RIM} 0z" fill="#e9dcc0"/>
    <path d="M-${RIM} 0C-19 7 -13 12.500 -8 13H8C13 12.500 19 7 ${RIM} 0z" fill="url(#spice-light)"/>
    <path d="M-12.600 10.800Q0 14.500 12.600 10.800L8 13H-8z" fill="${ink}"/>
    <ellipse rx="${RIM}" ry="${RIM_RY}" fill="${ink}"/><ellipse cy="-.2" rx="19.900" ry="7.400" fill="#f8f1e1"/>${petals}
    <ellipse rx="15.300" ry="5.600" fill="${ink}"/><ellipse cy=".4" rx="14.400" ry="5.100" fill="#5a2408"/></g>`;
};

export function spiceDefs(svg) {
  const specks = Array.from({ length: 170 }, () => {
    const k = rand();
    return `<circle cx="${n(rand() * 40)}" cy="${n(rand() * 40)}" r="${(0.2 + rand() * 0.45).toFixed(2)}" fill="${k < 0.5 ? "#fff3c8" : "#5a1400"}" opacity="${(0.15 + rand() * 0.3).toFixed(2)}"/>`;
  }).join("");
  svg.insertAdjacentHTML("afterbegin", `<defs>
    <linearGradient id="spice-light"><stop offset="0" stop-color="#fff0c0" stop-opacity=".3"/><stop offset=".32" stop-color="#fff0c0" stop-opacity=".16"/><stop offset=".55" stop-color="#7a1c00" stop-opacity=".02"/><stop offset="1" stop-color="#7a1c00" stop-opacity=".5"/></linearGradient>
    <linearGradient id="spice-foot" x2="0" y2="1"><stop offset=".55" stop-color="#4a1000" stop-opacity="0"/><stop offset="1" stop-color="#7a1c00" stop-opacity=".3"/></linearGradient>
    <radialGradient id="spice-shadow"><stop offset=".45" stop-color="#09103c" stop-opacity=".6"/><stop offset="1" stop-color="#09103c" stop-opacity="0"/></radialGradient>
    <pattern id="spice-grain" width="40" height="40" patternUnits="userSpaceOnUse">${specks}</pattern>
    ${GLAZES.map(dish).join("")}</defs>`);
}

/* a dish at 0,0 with a heap h high; `body` is its outline */
export function spice(i, h, color) {
  const wide = (t) => Math.pow(1 - t, 0.86) * Math.sqrt(Math.max(0, 1 - Math.pow(t, 9)));
  const STEPS = 16, steps = Array.from({ length: STEPS + 1 }, (_, k) => k / STEPS);
  const left = steps.map((t) => `${n(-FOOT * wide(t))} ${n(-h * t)}`), right = steps.map((t) => `${n(FOOT * wide(t))} ${n(-h * t)}`).reverse();
  const outline = `M${left.join("L")}L${right.join("L")}A${FOOT} ${FOOT_RY} 0 0 1 ${-FOOT} 0z`;
  // furrows run up the heap with a slight twist, as if turned by hand
  const furrow = (a0) => {
    const pts = steps.slice(0, -2).map((t) => { const a = a0 + t * 0.7; return Math.abs(a) < 1.5 ? `${n(FOOT * wide(t) * Math.sin(a))} ${n(-h * t + FOOT_RY * wide(t) * Math.cos(a))}` : null; }).filter(Boolean);
    return pts.length > 2 ? `M${pts.join("L")}` : "";
  };
  const turns = Array.from({ length: 6 }, (_, k) => -1.9 + k * 0.58);
  const crumbs = Array.from({ length: 6 }, () => { const a = 0.3 + rand() * 2.5, d = 1.08 + rand() * 0.35; return `<circle cx="${n(Math.cos(a) * RIM * d)}" cy="${n(5 + Math.sin(a) * 9 * d)}" r="${(0.5 + rand() * 0.5).toFixed(2)}" fill="${color}"/>`; }).join("");
  return `<ellipse cx="7" cy="11" rx="29" ry="9" fill="url(#spice-shadow)"/>${crumbs}<use href="#dish-${i % GLAZES.length}"/>
    <g class="pile"><path class="body" d="${outline}" fill="${color}"/>
      <path d="${turns.map((a) => furrow(a + 0.13)).join("")}" fill="none" stroke="#fff0c0" stroke-opacity=".38" stroke-width="1.200"/>
      <path d="${turns.map(furrow).join("")}" fill="none" stroke="#7a1c00" stroke-opacity=".3" stroke-width="1.200"/>
      <path d="${outline}" fill="url(#spice-light)"/><path d="${outline}" fill="url(#spice-foot)"/><path d="${outline}" fill="url(#spice-grain)"/></g>`;
}
