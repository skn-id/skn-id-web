// Direct product pages checked against manufacturer or retailer listings.
// Prices, formulation and stock can vary. Never use a cart or checkout URL here.
export const sources = [
  {
    url: "https://www.cetaphil.in/products/cleansers/gentle-skin-cleanser/8906005274069.html",
    store: "Cetaphil India",
  },
  {
    url: "https://beminimalist.co/products/niacinamide-5-hyaluronic-acid-1",
    store: "Minimalist",
  },
  {
    url: "https://www.nykaa.com/clinique-moisture-surge-100h-auto-replenishing-hydrator/p/1129289",
    store: "Nykaa",
  },
  {
    url: "https://beautybarn.in/product/relief-sun-rice-probiotics-spf50-pa-50ml",
    store: "Beauty Barn",
  },
  {
    url: "https://www.simpleskincare.in/products/simple-kind-to-skin-refreshing-facial-wash-150ml",
    store: "Simple India",
  },
  {
    url: "https://www.nykaa.com/the-ordinary-hyaluronic-acid-2percent-b5/p/13806304",
    store: "Nykaa",
  },
  {
    url: "https://www.tirabeauty.com/product/minimalist-3-sepicalm-moisturizer-with-oats-extract---50g-g2e799cdw0xd",
    store: "Tira",
  },
  {
    url: "https://www.reequil.com/products/ultra-matte-dry-touch-sunscreen-gel-spf-50-pa",
    store: "Re’equil",
  },
];
export const guidance = [
  ["IADVL · Everyday skin care", "https://public.iadvl.org/everyday-skin-care"],
  [
    "IADVL · Sunscreen and outdoor activity",
    "https://public.iadvl.org/all-about-sunscreens",
  ],
  [
    "IJDVL · Air pollution and skin",
    "https://ijdvl.com/effects-of-air-pollution-on-the-skin-a-review/",
  ],
  [
    "IJDVL · Sun exposure and pigmentation",
    "https://ijdvl.com/cutaneous-solar-ultraviolet-exposure-and-clinical-aspects-of-photodamage/",
  ],
  [
    "Research · Skin variation across four Indian cities",
    "https://pubmed.ncbi.nlm.nih.gov/28963735/",
  ],
  [
    "Research · Temperature, humidity and skin barrier function",
    "https://pubmed.ncbi.nlm.nih.gov/26449379/",
  ],
  [
    "American Academy of Dermatology · Application order",
    "https://www.aad.org/public/everyday-care/skin-care-basics/care/apply-skin-care-certain-order",
  ],
  [
    "AAD · Exfoliation and irritation",
    "https://www.aad.org/public/everyday-care/skin-care-secrets/routine/safely-exfoliate-at-home",
  ],
  [
    "AAD · Pregnancy and skincare",
    "https://www.aad.org/public/everyday-care/skin-care-secrets/routine/pregnancy-skin-care",
  ],
  [
    "AAD · Sun protection",
    "https://www.aad.org/public/everyday-care/sun-protection/shade-clothing-sunscreen/how-to-apply-sunscreen",
  ],
];

// Nykaa product-level snapshots. Written reviews and star ratings have separate counts.
export const ratings: Record<
  number,
  { url: string; average: number; count: number; reviews: number; five: number }
> = {
  "0": {
    url: "https://www.nykaa.com/cetaphil-cleansing-lotion/p/22032",
    average: 4.5,
    count: 459544,
    reviews: 17805,
    five: 325084,
  },
  "1": {
    url: "https://www.nykaa.com/minimalist-niacinamide-5-serum/p/1068001",
    average: 4.4,
    count: 35547,
    reviews: 2432,
    five: 23361,
  },
  "2": {
    url: "https://www.nykaa.com/clinique-moisture-surge-100h-auto-replenishing-hydrator/p/1129289",
    average: 4.5,
    count: 83808,
    reviews: 5414,
    five: 59523,
  },
  "3": {
    url: "https://www.nykaa.com/beauty-of-joseon-relief-sunscreen-rice-probiotics-spf-50-pa/p/16900408",
    average: 4.4,
    count: 26097,
    reviews: 2270,
    five: 18021,
  },
  "4": {
    url: "https://www.nykaa.com/simple-kind-to-skin-refreshing-facial-wash-150-ml/p/390982",
    average: 4.5,
    count: 241199,
    reviews: 17705,
    five: 168541,
  },
  "5": {
    url: "https://www.nykaa.com/the-ordinary-hyaluronic-acid-2percent-b5/p/13806304",
    average: 4.5,
    count: 29956,
    reviews: 1172,
    five: 21353,
  },
  "7": {
    url: "https://www.nykaa.com/re-equil-ultra-matte-dry-touch-sunscreen-gel/p/528137",
    average: 4.4,
    count: 65710,
    reviews: 4559,
    five: 45003,
  },
  "8": {
    url: "https://www.nykaa.com/minimalist-6percent-oat-extract-gentle-cleanser-with-hyaluronic-acid-for-sensitive-skin/p/5132345",
    average: 4.3,
    count: 15553,
    reviews: 2333,
    five: 9783,
  },
  "9": {
    url: "https://www.nykaa.com/minimalist-hyaluronic-pga-02percent-face-serum-mini/p/24846624",
    average: 4.4,
    count: 44218,
    reviews: 2119,
    five: 30552,
  },
  "10": {
    url: "https://www.nykaa.com/minimalist-10-vitamin-b5-oil-free-moisturizer-with-zinc-copper-magnesium-ha-for-oily-skin/p/4524075",
    average: 4.3,
    count: 110348,
    reviews: 5960,
    five: 71382,
  },
  "11": {
    url: "https://www.nykaa.com/minimalist-multi-vitamin-spf-50-pa-sunscreen-for-complete-sun-protection/p/2812174",
    average: 4.3,
    count: 175707,
    reviews: 8934,
    five: 111359,
  },
};
for (const id of [8, 9, 10, 11])
  sources.push({ url: ratings[id].url, store: "Nykaa" });
export const reviewNotes: Record<number, string> = {
  1: "One buyer described using it at night for three months and seeing gradual changes.",
  2: "One buyer liked the thicker consistency and found a little went a long way.",
  3: "A buyer described a creamy, light texture that spread easily.",
  5: "One buyer noticed some tackiness at first that faded as the serum dried.",
  7: "One buyer preferred this sunscreen to several others they’d tried.",
  8: "A buyer with normal to dry skin liked how comfortable their skin felt after rinsing.",
  11: "One buyer noticed a temporary white cast and a glowy finish.",
};
// Single-pack INR snapshots. A product ID identifies a specific formulation.
// Never infer a price from a rating page for a different pack size.
export type Listing = {
  id: number;
  size: string;
  quantity: number;
  store: string;
  url: string;
  verified: string | null;
  price: number | null;
  available: boolean;
  shipping?: string;
  note?: string;
  logo?: string;
};
const checked = "2026-12-28";
function listing(
  id: number,
  size: string,
  store: string,
  url: string,
  price: number | null,
  extra: Partial<Listing> = {},
): Listing {
  return {
    id,
    size,
    quantity: 1,
    store,
    url,
    price,
    verified: checked,
    available: price !== null,
    ...extra,
  };
}
function nykaa(id: number, size: string, price: number) {
  return listing(id, size, "Nykaa", ratings[id].url, price);
}
const snapshots: Listing[] = [
  listing(
    0,
    "250 ml",
    "PharmEasy",
    "https://pharmeasy.in/health-care/products/cetaphil-gentle-skin-cleanser-dry-to-normal-sensitive-skin-250-ml-4662319",
    769,
    { note: "MRP · ₹661.34 on orders over ₹1,500" },
  ),
  listing(
    0,
    "250 ml",
    "Tata 1mg",
    "https://www.1mg.com/otc/cetaphil-gentle-skin-cleanser-for-dry-to-normal-sensitive-skin-otc543740",
    null,
  ),
  listing(
    0,
    "250 ml",
    "Tira",
    "https://www.tirabeauty.com/product/cetaphil-gentle-skin-cleanser-250ml-l4omkjr-c1",
    null,
  ),
  nykaa(1, "30 ml", 569),
  listing(
    2,
    "50 ml",
    "Tira",
    "https://www.tirabeauty.com/product/clinique-moisture-surge-100h-auto-replenishing-hydrator-50ml-qqcejawi8gk",
    3550,
  ),
  listing(3, "50 ml", "Beauty Barn", sources[3].url, null, {
    available: true,
    shipping: "Free delivery on orders over ₹1,499",
  }),
  nykaa(3, "50 ml", 1570),
  listing(4, "150 ml", "Simple India", sources[4].url, 490),
  nykaa(4, "150 ml", 441),
  nykaa(5, "30 ml", 1000),
  listing(6, "50 g", "Tira", sources[6].url, null),
  listing(
    6,
    "50 g",
    "Blinkit",
    "https://blinkit.com/prn/minimalist-sepicalm-3percent-moisturizer/prid/500358",
    null,
  ),
  nykaa(7, "50 g", 581),
  listing(7, "50 g", "Re’equil", sources[7].url, 580.5),
  nykaa(8, "120 ml", 299),
  nykaa(9, "10 ml", 249),
  nykaa(10, "50 g", 332),
  listing(
    11,
    "50 g",
    "Tira",
    "https://www.tirabeauty.com/product/minimalist-multi-vitamin-spf-50-pa--sunscreen---50g-hc5surz7nn5g",
    399,
  ),
  nykaa(11, "50 g", 379),
  listing(
    11,
    "50 g",
    "Minimalist",
    "https://beminimalist.co/products/multi-vitamin-spf-50",
    359,
    { shipping: "₹70 extra for cash on delivery" },
  ),
];
type Variant = { id: number; size: string };
export function rankedListings(product: Variant, rows: Listing[] = snapshots) {
  return rows
    .filter(
      (s) =>
        s.id === product.id &&
        s.size === product.size &&
        s.quantity === 1 &&
        s.verified &&
        s.url.startsWith("https://") &&
        (s.price === null || (Number.isFinite(s.price) && s.price > 0)),
    )
    .sort(
      (a, b) =>
        Number(b.available) - Number(a.available) ||
        (a.price ?? Infinity) - (b.price ?? Infinity) ||
        a.store.localeCompare(b.store, "en"),
    );
}
export function lowestPrice(p: Variant, rows: Listing[] = snapshots) {
  return (
    rankedListings(p, rows).find((s) => s.available && s.price !== null)
      ?.price ?? null
  );
}
export const inr = (n: number) =>
  "₹" +
  n.toLocaleString("en-IN", {
    minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
    maximumFractionDigits: 2,
  });
export function priceLabel(p: Variant) {
  const amount = lowestPrice(p);
  return amount === null ? "Price unavailable" : "From " + inr(amount);
}
