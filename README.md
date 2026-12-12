# Souk Pulse · نبض السوق

A 3D data story about prices in Morocco since 2017: city by city, month by month, and dish by dish.
It uses official figures from the Haut-Commissariat au Plan (HCP).

**Live site: [souk-pulse.vercel.app](https://souk-pulse.vercel.app)**

[![The opening scene: a map of Morocco on a zellige table, with a dish of spice for each city and a harira bowl beside it](docs/journey.jpg)](https://souk-pulse.vercel.app)

## What the numbers say

From the 2017 average to October 2026:

- Consumer prices rose by 21.8% in the whole country. Food rose by 30.7%.
- Of the 18 cities, Guelmim rose most (+29.1%) and Meknès least (+19.5%).
- A pot of harira for four costs about 56 DH today, by our estimate. The same pot cost about 41 DH in 2017.

## What is on the page

**A 3D journey.** Scroll from 2017 to today over a map of Morocco. Each city is a painted dish of spice, and the heap grows with prices. Then the ingredients of a harira drop into the bowl, one group at a time.

![Ingredients in the harira bowl, with the price so far](docs/harira.jpg)

**Every city, up close.** The 18 cities on a flat map. The height of a cone is the rise in prices. Point at a city, tap it, or move with the Tab key. In the corner, a zellige rosette is laid tile by tile as you scroll.

![The flat map, with a cone of spice for each city](docs/map.jpg)

**The food bill, month by month.** Food against everything else, with the start of each Ramadan marked.

**Not everything rose the same.** Food groups, year by year.

**Ten Moroccan dishes.** What each one costs to cook for four people. A slice is cut out of the dish, so you see each ingredient as a layer: the thicker the layer, the bigger its share of the cost. Drag a dish to turn it.

![Couscous with seven vegetables, cut open, with the cost of each ingredient](docs/couscous.jpg)

**Your city, year by year.** Each city against the national average.

## Where the numbers come from

| What | Source |
| --- | --- |
| National index by month, food groups by year | HCP consumer price index, 2017 = 100 |
| Index for 18 cities | HCP monthly and yearly notes |
| Price of each ingredient | Press reports and shop leaflets where we found one. The rest are our own estimates |
| Quantities in each recipe | Our own home recipes |

Good to know:

- HCP does not publish food prices in dirhams for each city, so the cost of a dish is an estimate. Every ingredient price, with its source or the word "estimate", is in [`pipeline/dishes.py`](pipeline/dishes.py).
- The 2017 cost of a dish is today's cost taken back with the HCP index of each food group. The last full year of that index is 2025.
- The 2018 and 2019 values for each city are filled in between 2017 and 2020.

## How it is made

- **3D:** Three.js. The dishes, spices and tiles are all drawn in code: there are no 3D model files or photos.
- **Scrolling and motion:** GSAP ScrollTrigger.
- **Charts and flat map:** hand-written SVG, without a chart library.
- **Data:** Python downloads the HCP files and writes three small JSON files.
- **Build and hosting:** plain JavaScript with Vite, on Vercel. Each push to `main` updates the site.

Made to work on phones too:

- A picture of the opening scene shows first, and the live 3D fades in over it when it is ready.
- The 3D is drawn only when something moves. If a phone cannot keep up, the picture gets softer during the scroll and sharp again when it stops.
- Phones get lighter shapes and painted shadows.

Without WebGL, or when the visitor prefers reduced motion, the page opens on the flat map instead of the 3D journey.

## Run it

You need Node.js.

```bash
npm install
npm run dev
```

The data files are already in `public/data`. After changing a price or a recipe, run `python pipeline/dishes.py`.
To rebuild everything from HCP, see the notes at the top of [`pipeline/build_data.py`](pipeline/build_data.py).

| Folder | What is in it |
| --- | --- |
| `src/` | The page: the 3D journey (`journey.js`), the dishes (`dish3d.js` and `dish-*.js`), the maps, charts and zellige |
| `pipeline/` | Python scripts that build the data, with recipes and ingredient prices |
| `public/data/` | The data the page reads |

## Author

Mohammed Fakir: [portfolio](https://symo-portfolio.pages.dev) · [GitHub](https://github.com/Symooomzip)
