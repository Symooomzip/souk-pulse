# Souk Pulse · نبض السوق

A data story about prices in Morocco since 2017: city by city, month by month, and dish by dish.
It uses official figures from the Haut-Commissariat au Plan (HCP).

![The map of Morocco, with a dish of spice for each of 18 cities](docs/map.jpg)

**Live site: [souk-pulse.vercel.app](https://souk-pulse.vercel.app)**

## What is on the page

- **A 3D journey.** Scroll from 2017 to today over a map of Morocco. Each city is a dish of spice, and the heap grows with prices.
- **Every city, up close.** A flat map of 18 cities. The height of a cone is the rise in consumer prices since the 2017 average.
- **The food bill, month by month.** Food against everything else, with each Ramadan marked.
- **Not everything rose the same.** Food groups, year by year.
- **Ten Moroccan dishes.** What each one costs to cook for four people today, and how much of that is new since 2017.
- **Your city, year by year.** Each city against the national average.

Without WebGL, or when the visitor prefers reduced motion, the page opens on the flat map instead of the 3D journey.

## Where the numbers come from

| What | Source |
| --- | --- |
| National index by month, food groups by year | HCP consumer price index, 2017 = 100 |
| Index for 18 cities | HCP monthly and yearly notes |
| Price of each ingredient | Press reports and shop leaflets where we found one. The rest are our own estimates |
| Quantities in each recipe | Our own home recipes |

HCP does not publish food prices in dirhams for each city, so the cost of a dish is an estimate.
Every ingredient price, with its source or the word "estimate", is in [`pipeline/dishes.py`](pipeline/dishes.py).

## Built with

Three.js, GSAP ScrollTrigger and hand-drawn SVG, in plain JavaScript with Vite. Python prepares the data.
The dishes, spices and zellige patterns are all drawn in code: there are no 3D model files or photos.

## Run it

```bash
npm install
npm run dev
```

The data files are already in `public/data`. After changing a price or a recipe, run `python pipeline/dishes.py`.
To rebuild everything from HCP, see the notes at the top of [`pipeline/build_data.py`](pipeline/build_data.py).

## Author

Mohammed Fakir: [portfolio](https://symo-portfolio.pages.dev) · [GitHub](https://github.com/Symooomzip)
