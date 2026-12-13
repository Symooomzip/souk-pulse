/*
  How each of the ten dishes is served and built in 3D (see dish3d.js). Prices and recipe shares
  come from food.json (pipeline/dishes.py); this file only says what things look like.

  looks, bottom layer first: price group -> { kind, tone } for what is in the dish,
  or { beside, tone } for what is served next to it.
*/
const MEAT = "Viandes fraîches", CHICKEN = "Volaille et lapin", FISH = "Poissons frais";
const VEG = "Legumes frais", PULSES = "Légumineuses sèches", GRAIN = "Produits à base de céréale";
const HERBS = "Autres plantes aromatiques", OIL = "Huiles", EGGS = "Œufs", DRIED = "Fruits secs";
const CITRUS = "Agrumes", JARRED = "Légumes en conserve", DAIRY = "Produits laitiers", SUGAR = "Sucres";

const meat = { kind: "meat", tone: "#8a4a30" };
const oil = { kind: "oil", tone: "#e8962a" };
const greenOil = { kind: "oil", tone: "#b3a024" };
const spice = { kind: "spice", tone: "#b5561c" };
const herbs = { kind: "herbs", tone: "#4c7a2c" };
const bread = { beside: "bread", tone: "#e2b873" };
const chicken = { kind: "chicken", tone: "#dca35a" };
const onions = { kind: "onions", tone: "#d08c34" };

export const DISHES = {
  harira: {
    vessel: "bowl", broth: "#b4481c", side: "plate",
    looks: {
      [MEAT]: meat, [VEG]: { kind: "vegetables", tone: "#d8401a" }, [PULSES]: { kind: "pulses", tone: "#d2a052" },
      [GRAIN]: { kind: "vermicelli", tone: "#eccf8c" }, [HERBS]: herbs, [OIL]: oil,
      [EGGS]: { beside: "eggs", tone: "#fdf6e6" }, [DRIED]: { beside: "dates", tone: "#54200f" },
    },
  },
  couscous: {
    vessel: "gsaa", broth: "#c98a35", side: "lben",
    looks: {
      [GRAIN]: { kind: "semolina", tone: "#f0cf80" }, [MEAT]: meat, [PULSES]: { kind: "chickpeas", tone: "#d2a052" },
      [VEG]: { kind: "bigveg", tone: "#e0701c" }, [HERBS]: spice, [OIL]: oil, [DAIRY]: { beside: "lben", tone: "#fffaf0" },
    },
  },
  prunes: {
    vessel: "tagine", broth: "#8a4a1c", side: "bread",
    looks: { [VEG]: onions, [MEAT]: meat, [HERBS]: spice, [OIL]: oil, [DRIED]: { kind: "prunes", tone: "#3a1a1c" }, [GRAIN]: bread },
  },
  lemon: {
    vessel: "tagine", broth: "#c98a1e", side: "bread",
    looks: { [VEG]: onions, [CHICKEN]: chicken, [HERBS]: herbs, [OIL]: greenOil, [JARRED]: { kind: "olives", tone: "#7d4a52" }, [CITRUS]: { kind: "lemon", tone: "#f2c81e" }, [GRAIN]: bread },
  },
  rfissa: {
    vessel: "platter", broth: "#b87a2a",
    looks: { [GRAIN]: { kind: "msemen", tone: "#ecc98a" }, [VEG]: onions, [PULSES]: { kind: "lentils", tone: "#6e5a2e" }, [CHICKEN]: chicken, [HERBS]: spice, [OIL]: oil },
  },
  pastilla: {
    vessel: "pie", broth: "#c98f4a",
    looks: {
      [GRAIN]: { kind: "warqa", tone: "#e0a458" }, [CHICKEN]: chicken, [VEG]: onions, [EGGS]: { kind: "curds", tone: "#f4cb45" },
      [HERBS]: herbs, [OIL]: oil, [DRIED]: { kind: "almonds", tone: "#c99a66" }, [SUGAR]: { kind: "sugar", tone: "#ffffff" },
    },
  },
  bissara: {
    vessel: "tamegroute", broth: "#a39a45", side: "bread",
    looks: { [PULSES]: { kind: "favas", tone: "#b5aa52" }, [HERBS]: spice, [OIL]: greenOil, [GRAIN]: bread },
  },
  loubia: {
    vessel: "ochre", broth: "#bd4a1a", side: "bread",
    looks: { [VEG]: { kind: "tomatoes", tone: "#d8401a" }, [PULSES]: { kind: "beans", tone: "#f2e2c0" }, [HERBS]: herbs, [OIL]: oil, [GRAIN]: bread },
  },
  zaalouk: {
    vessel: "safi", broth: "#96481f", side: "bread",
    looks: { [VEG]: { kind: "aubergine", tone: "#6b3048" }, [HERBS]: herbs, [OIL]: greenOil, [GRAIN]: bread },
  },
  sardines: {
    vessel: "tagine", broth: "#bd5420", side: "bread",
    looks: { [VEG]: { kind: "peppers", tone: "#d8401a" }, [OIL]: greenOil, [FISH]: { kind: "sardines", tone: "#8fa5b3" }, [HERBS]: herbs, [CITRUS]: { kind: "lemon", tone: "#f2c81e" }, [GRAIN]: bread },
  },
};
