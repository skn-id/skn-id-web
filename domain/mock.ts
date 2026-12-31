import { indiaDate } from "./india.ts";
import { lowestPrice } from "./sources.ts";
import type {
  User,
  SkinReport,
  Product,
  Preferences,
  Routine,
  Notification,
} from "./models.ts";
export const user: User = { name: "Ananya Rao", email: "ananya@example.com" };
export const today = new Date();
export function dateLabel(day: Date) {
  return indiaDate(day, true);
}
const reportDate = indiaDate(today.getTime() - 2 * 86400000);
export const report: SkinReport = {
  profile: {
    type: "Combination",
    concerns: "Dry patches, uneven texture",
    sensitivity: "Mild · fragrance",
    goals: "Hydration, even tone",
  },
  review: {
    name: "Dr Meera Kapoor",
    status: "Reviewed",
    date: reportDate,
    notes:
      "Use a lightweight moisturiser across your T-zone and a little extra on dry cheeks. Keep your morning routine simple and move your serum to the evening.",
    precaution:
      "Check ingredient labels for fragrance and patch test each new product before adding it to your routine.",
  },
  products: [0, 1, 2, 3],
};
export const attributes = [
  "Fragrance-free",
  "Vegan",
  "Cruelty-free",
  "Naturally derived ingredients",
];
export const defaults: Preferences = {
  attributes: [],
  min: 0,
  max: 5000,
  avoid: "",
};
const categories = ["Cleanser", "Serum", "Moisturiser", "Sunscreen"];
function item(
  id: number,
  brand: string,
  name: string,
  size: string,
  tags: number[],
  ingredients: string,
  reason: string,
  usage: string,
): Product {
  return {
    id,
    brand,
    name,
    size,
    price: lowestPrice({ id, size }),
    attributes: tags.map((i) => attributes[i]),
    category: categories[id % 4],
    ingredients,
    reason,
    usage,
  };
}
export const products = [
  item(
    0,
    "Cetaphil",
    "Gentle Skin Cleanser",
    "250 ml",
    [0],
    "Glycerin, niacinamide, panthenol",
    "A gentle start for combination skin with dry patches.",
    "Massage onto damp skin and rinse.",
  ),
  item(
    1,
    "Minimalist",
    "Niacinamide 5%",
    "30 ml",
    [0, 1, 2],
    "Niacinamide, hyaluronic acid",
    "A lightweight layer for your uneven texture and hydration goals.",
    "Pat a few drops onto clean skin.",
  ),
  item(
    2,
    "Clinique",
    "Moisture Surge 100H",
    "50 ml",
    [0, 3],
    "Aloe, hyaluronic acid, glycerin",
    "A gel texture for dry cheeks and an oily T-zone.",
    "Smooth a thin layer over face and neck.",
  ),
  item(
    3,
    "Beauty of Joseon",
    "Relief Sun SPF 50+",
    "50 ml",
    [0, 1, 2, 3],
    "Rice extract, niacinamide, probiotics",
    "A creamy finish for your daytime hydration routine.",
    "Apply evenly as the last step before sun exposure.",
  ),
  item(
    4,
    "Simple",
    "Refreshing Facial Wash",
    "150 ml",
    [0, 1, 2],
    "Panthenol, vitamin E",
    "A light gel option for your T-zone.",
    "Lather gently and rinse.",
  ),
  item(
    5,
    "The Ordinary",
    "Hyaluronic Acid 2% + B5",
    "30 ml",
    [0, 1, 2],
    "Hyaluronic acid, panthenol",
    "A water-based layer for dry patches.",
    "Pat onto damp skin before moisturiser.",
  ),
  item(
    6,
    "Minimalist",
    "Sepicalm 3% Moisturiser",
    "50 g",
    [0, 1, 2, 3],
    "Oat extract, squalane, glycerin",
    "A lightweight option for combination skin.",
    "Apply after cleansing or serum.",
  ),
  item(
    7,
    "Re’equil",
    "Ultra Matte Dry Touch SPF 50",
    "50 g",
    [2],
    "Zinc oxide, titanium dioxide, fragrance",
    "A matte alternative for your T-zone. Check the fragrance with your reviewer.",
    "Apply evenly at the end of your morning routine.",
  ),
  item(
    8,
    "Minimalist",
    "B12 + Oat Gentle Cleanser",
    "120 ml",
    [0, 2],
    "Oat extract, vitamin B12, glycerin, panthenol, sodium hyaluronate, lactic acid, phenoxyethanol",
    "A mild wash for dry patches.",
    "Massage over wet skin and rinse.",
  ),
  item(
    9,
    "Minimalist",
    "Hyaluronic + PGA 2%",
    "10 ml",
    [0, 2],
    "Hyaluronic acid, polyglutamic acid, glycerin, panthenol",
    "Lightweight hydration.",
    "Pat a few drops onto damp skin before moisturiser.",
  ),
  item(
    10,
    "Minimalist",
    "Vitamin B5 10% Moisturiser",
    "50 g",
    [0, 2],
    "Panthenol, zinc, copper, magnesium, sodium hyaluronate, dimethicone, phenoxyethanol",
    "Light moisture.",
    "Apply a small amount after cleansing or serum.",
  ),
  item(
    11,
    "Minimalist",
    "Multi-Vitamin SPF 50",
    "50 g",
    [0, 2],
    "Niacinamide, panthenol, octocrylene, titanium dioxide, sodium hyaluronate",
    "Sun protection.",
    "Apply evenly as your last morning layer before going outdoors.",
  ),
];
export function ingredientMatch(label: string, term: string) {
  const clean = (s: string) =>
    s.toLowerCase().replace(/['’]/g, "").replace(/\s+/g, " ").trim();
  const x = clean(term),
    text = clean(label);
  if (!x) return false;
  const aliases: Record<string, RegExp> = {
    "skincare acids": /acid|hyaluronate/,
    preservatives: /phenoxyethanol|paraben|benzoate|preservative/,
    fragrance: /parfum|perfume/,
    "hyaluronic acid": /hyaluronate/,
    "sodium hyaluronate": /hyaluronic acid/,
    "vitamin b5": /panthenol/,
    "vitamin b3": /niacinamide/,
    oats: /oat extract/,
  };
  return text.includes(x) || !!aliases[x]?.test(text);
}
export function matches(p: Product, prefs: Preferences) {
  return (
    (p.price === null
      ? prefs.min === defaults.min && prefs.max === defaults.max
      : p.price >= prefs.min && p.price <= prefs.max) &&
    prefs.attributes.every((a) => p.attributes.includes(a)) &&
    !prefs.avoid
      .split(/[,;\n]/)
      .some((term) =>
        ingredientMatch([p.brand, p.name, p.ingredients].join(" "), term),
      )
  );
}
export const routine: Routine = {
  AM: [
    { id: 0, done: true },
    { id: 2, done: false },
    { id: 3, done: false },
  ],
  PM: [
    { id: 0, done: false },
    { id: 1, done: false },
    { id: 2, done: false },
  ],
};
export const notifications: Notification[] = [
  {
    title: "Your skn id is ready",
    body: "Your simulated dermatologist review is ready. Read the notes in your skn id.",
    read: false,
    route: "skin",
  },
  {
    title: "New recommendations",
    body: "Explore four picks for your combination skin.",
    read: false,
    route: "products",
  },
  {
    title: "Evening routine",
    body: "Your three evening steps are ready.",
    read: true,
    route: "routine",
  },
];
