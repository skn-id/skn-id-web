import assert from "node:assert/strict";
const { example, prelim, complete, recommendations } = await import(
  "../domain/reviews.ts"
);
const { ordered, timing, compatibility, allergyHits } = await import(
  "../domain/plan.ts"
);
const { preferences, core, migrate } = await import("../domain/questions.ts");
const { products } = await import("../domain/mock.ts");
const form = (answers) => ({
  ...example,
  answers: { ...example.answers, ...answers },
});
assert.equal(core.length, 10);
const old = migrate({
  step: "reaction",
  answers: { skin: "Combination", trigger: "Example" },
});
assert.equal(old.step, "age");
assert.equal(old.answers.allergyNotes, "Example");
for (const [budget, max] of [
  ["Under ₹500", 499],
  ["Under ₹1,000", 999],
  ["Under ₹1,500", 1499],
  ["Flexible", 5000],
]) {
  const q = form({ budget }),
    prefs = preferences(q);
  assert.equal(prefs.max, max);
  const { picks, extras } = recommendations(prelim(q, prefs), prefs);
  assert([...picks, ...extras].every((p) => p.price <= max));
}
const prefs = preferences(example);
const initial = prelim(example, prefs);
const review = complete(example, initial, prefs);
assert(review.removed.includes(0) && review.ids.includes(4));
assert(review.reduced);
const { picks, extras } = recommendations(review, prefs);
assert.deepEqual(
  ordered(picks, extras, review, "PM").map((x) => x.category),
  ["Cleanser", "Serum", "Moisturiser"],
);
assert.deepEqual(
  ordered(picks, extras, review, "AM").map((x) => x.category),
  ["Cleanser", "Moisturiser", "Sunscreen"],
);
assert.equal(timing(products[1], review).frequency, "Every other evening");
assert(!review.ids.includes(1));
for (const answers of [
  { sensitive: "Highly sensitive" },
  { health: ["Prescription treatments"] },
]) {
  const q = form(answers),
    result = complete(q, prelim(q, prefs), prefs);
  assert(!result.ids.includes(5));
  const { picks, extras } = recommendations(result, prefs);
  assert(![...picks, ...extras].some((p) => p.category === "Serum"));
}
const q = form({ allergyNotes: "Had a reaction to niacinamide" });
assert(
  !prelim(q, prefs).ids.some((id) =>
    products[id].ingredients.toLowerCase().includes("niacinamide"),
  ),
);
const allergy = { ...example, confirmedAllergies: ["Fragrance"] };
assert.equal(preferences(allergy).avoid, "");
assert(allergyHits(allergy, { name: "Gel", ingredients: "Parfum" }).length);
const messages = compatibility(
  form({
    products: "Adapalene",
    health: ["Pregnancy or breastfeeding (if applicable)"],
  }),
  { AM: [{ id: 12 }], PM: [{ id: 12 }, { id: 13 }] },
  [
    { id: 12, name: "Test scrub", category: "Other" },
    { id: 13, name: "Retinol test", category: "Serum" },
  ],
  review,
).join(" ");
for (const text of [
  "exfoliation",
  "Repeated retinoid",
  "pregnancy",
  "twice a day",
])
  assert(messages.includes(text), text);
console.log(
  "Passed questionnaire migration, budgets, review changes, allergies and compatibility",
);

{
  const { lowestPrice, rankedListings } = await import("../domain/sources.ts");
  const product = products[4];
  const rows = rankedListings(product);
  assert.deepEqual(
    rows.map((x) => x.price),
    [441, 490],
  );
  const sample = rows[0];
  const invalid = [
    { size: "100 ml" },
    { size: "150 g" },
    { quantity: 2 },
    { id: 1 },
    { verified: null },
    { available: false },
    { price: null },
    { price: -10 },
  ].map((p) => ({ ...sample, price: 1, ...p }));
  assert.equal(lowestPrice(product, invalid), null);
  assert.equal(lowestPrice(product, [...invalid, ...rows.reverse()]), 441);
  assert.equal(lowestPrice(products[6]), null);
  assert.equal(lowestPrice(products[7]), 580.5);
  assert.equal(lowestPrice(products[2]), 3550);
  for (const p of products) {
    const amount = lowestPrice(p);
    if (amount !== null) assert.equal(p.price, amount);
  }
  console.log("Verified size, stock, single-pack price sorting and fallback");
}
