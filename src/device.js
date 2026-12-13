/* What this screen can do, asked once. */
export const phone = matchMedia("(max-width: 760px)").matches;

let known = null;
export function webgl() {
  if (known !== null) return known;
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    known = !!gl;
    gl?.getExtension("WEBGL_lose_context")?.loseContext();      // phones only allow a few of these at once
  } catch { known = false; }
  return known;
}

/* lets the page scroll and paint between two pieces of work */
export const breathe = () => new Promise((go) => setTimeout(go, 0));
