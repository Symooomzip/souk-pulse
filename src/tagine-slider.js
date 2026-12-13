import { gsap } from "gsap";
import { DISHES } from "./dishes.js";

/* The dish slider: a clay tagine that glides over a band of zellige, one star tile per dish.
   An invisible range input lies on top, so dragging, tapping, arrow keys and screen readers work as usual. */

// the eight-pointed star (khatam), centred on 0,0: two squares laid over each other
const star = (r) => {
  const pts = Array.from({ length: 16 }, (_, i) => {
    const d = i % 2 ? r * 0.7654 : r, a = (i * Math.PI) / 8;
    return `${(d * Math.cos(a)).toFixed(1)},${(d * Math.sin(a)).toFixed(1)}`;
  });
  return `M${pts.join("L")}Z`;
};
const GLAZES = ["#1f7a4d", "#2440c8", "#d9431f", "#14206b", "#1f7a4d"];

const TAGINE = `
<svg viewBox="0 0 120 124" aria-hidden="true">
  <g class="tg-steam"><path d="M44 62q-7-9 0-18t0-18"/><path d="M60 58q-7-9 0-18t0-18"/><path d="M76 62q-7-9 0-18t0-18"/></g>
  <ellipse class="tg-food" cx="60" cy="90" rx="42" ry="15"/>
  <g class="tg-lid">
    <path d="M14 92C30 84 46 58 51 27h18c5 31 21 57 37 65q-46 13-92 0z" fill="#c9592f"/>
    <path d="M69 27c5 31 21 57 37 65q-14 4-29 5.500C80 74 72 48 64 27z" fill="#a9431f"/>
    <path d="M45.500 49q14.500 5 29 0l2.400 6q-17 6-33.800 0z" fill="#f6e7c6"/>
    <path d="M24 84l8-9 7 12 8-11 7 13 6-12 6 12 7-13 8 11 7-12 8 9" fill="none" stroke="#f6e7c6" stroke-width="3" stroke-linejoin="round"/>
    <ellipse cx="60" cy="19" rx="14" ry="10" fill="#c9592f"/><ellipse cx="60" cy="15" rx="9" ry="5" fill="#e07a4a"/>
  </g>
  <path d="M8 91q52 17 104 0c0 15-13 27-30 29H38C21 118 8 106 8 91z" fill="#c9592f"/>
  <path d="M8 91q52 17 104 0l-.8 6q-51 17-102.400 0z" fill="#e07a4a"/>
  <path d="M19 106l6 6 7-4 7 7 7-5 7 6 7-5 7 5 7-6 7 5 7-7 7 4 6-6" fill="none" stroke="#f6e7c6" stroke-width="3" stroke-linejoin="round"/>
</svg>`;

export function mountTagineSlider(box, count, onPick) {
  const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const range = box.querySelector("input"), rail = box.querySelector(".rail");
  range.max = count;
  rail.style.setProperty("--count", count);

  const tiles = Array.from({ length: count }, (_, i) => `<g transform="translate(${i * 100 + 50} 50)" style="--glaze:${GLAZES[i % GLAZES.length]}">
    <g class="zt"><path class="zt-star" d="${star(47)}"/><path class="zt-ring" d="${star(30)}"/><path class="zt-heart" d="${star(13)}"/></g></g>`).join("");
  const band = document.createElement("div");
  band.className = "rail-art";
  band.innerHTML = `<svg class="rail-band" viewBox="0 0 ${count * 100} 100" aria-hidden="true"><rect width="${count * 100}" height="100" fill="#f6e7c6"/>${
    Array.from({ length: count + 1 }, (_, i) => `<path d="M${i * 100} 8 l14.600 35.400 -14.600 6.600 -14.600 -6.600z M${i * 100} 92 l14.600 -35.400 -14.600 -6.600 -14.600 6.600z M${i * 100} 8 l-16 -8h32z M${i * 100} 92 l-16 8h32z" fill="#14206b"/>`).join("")
  }${tiles}</svg><div class="rail-tagine">${TAGINE}</div>`;
  rail.append(band);

  const pot = band.querySelector(".rail-tagine"), lid = band.querySelector(".tg-lid"), food = band.querySelector(".tg-food");
  const steam = band.querySelectorAll(".tg-steam path"), stars = [...band.querySelectorAll(".zt")];
  for (const b of box.querySelectorAll("button")) b.insertAdjacentHTML("afterbegin", `<svg class="star-back" viewBox="-50 -50 100 100" aria-hidden="true"><path d="${star(49)}"/><path class="star-line" d="${star(40)}"/></svg>`);

  let at = -1, hop = null;
  gsap.set(lid, { svgOrigin: "60 92" });      // set once: repeating it mid-move makes the lid drift
  gsap.set(stars, { transformOrigin: "50% 50%" });
  range.addEventListener("input", () => onPick(Number(range.value) - 1));
  box.querySelector("#dish-prev").addEventListener("click", () => onPick(at - 1));
  box.querySelector("#dish-next").addEventListener("click", () => onPick(at + 1));

  return {
    moveTo(next, dish) {
      const left = `${((next + 0.5) / count) * 100}%`, way = Math.sign(next - at), first = at < 0;
      at = next;
      range.value = next + 1;
      range.setAttribute("aria-valuetext", `${dish.name}, dish ${next + 1} of ${count}`);
      stars.forEach((s, i) => { s.classList.toggle("lit", i <= next); s.classList.toggle("here", i === next); });
      food.style.fill = DISHES[dish.id].broth;
      if (first || still()) { gsap.set(pot, { left }); return; }
      // it leans into the move, the lid comes up, steam escapes, and the lid drops back
      gsap.to(pot, { left, duration: 0.5, ease: "power3.out", overwrite: "auto" });
      hop?.kill();      // a fast drag starts the next hop before this one ends
      hop = gsap.timeline()
        .to(pot, { rotation: way * 9, duration: 0.14 }, 0)
        .to(pot, { rotation: 0, duration: 0.7, ease: "elastic.out(1, .45)" }, 0.2)
        .to(lid, { y: -26, rotation: way * 12, duration: 0.22, ease: "power2.out" }, 0)
        .to(lid, { y: 0, rotation: 0, duration: 0.5, ease: "bounce.out" }, 0.75)
        .fromTo(steam, { opacity: 0, y: 14 }, { opacity: 0.95, y: 0, duration: 0.3, stagger: 0.07 }, 0.1)
        .to(steam, { opacity: 0, y: -16, duration: 0.6, stagger: 0.07 }, 0.65);
      gsap.fromTo(stars[next], { rotation: -90, scale: 0.7 }, { rotation: 0, scale: 1, overwrite: true, duration: 0.6, ease: "back.out(2)" });
    },
  };
}
