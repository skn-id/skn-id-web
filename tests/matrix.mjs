import assert from "node:assert/strict";
const load = (n) => import("../domain/" + n.split("/").pop() + ".ts");
const { example, prelim, complete, recommendations } =
  await load("data/reviews");
const { assess, allowed } = await load("data/engine");
const { products, matches, attributes } = await load("data/mock");
const { reason, timing, ordered, indicators } = await load("data/plan");
const { core, preferences, valid } = await load("onboarding/questions");
const make = (answers = {}) => ({
  ...example,
  answers: { ...example.answers, products: "", ...answers },
});
const signatures = new Set();
function check(q, prefs = preferences(q)) {
  const r = prelim(q, prefs);
  for (const review of [r, complete(q, r, prefs)]) {
    const { picks, extras } = recommendations(review, prefs);
    assert(
      extras.every(
        (p) => !review.ids.includes(p.id) && !review.removed?.includes(p.id),
      ),
    );
    for (const p of [...picks, ...extras]) {
      assert(allowed(p.id, r.excluded) && matches(p, prefs));
      assert(reason(p, q)?.length > 10 && timing(p, review).how);
      assert([1, 2].includes(indicators(p, q).length));
    }
    for (const t of ["AM", "PM"]) {
      const list = ordered(picks, extras, review, t);
      assert.equal(new Set(list.map((p) => p.category)).size, list.length);
      assert(!list.some((p) => t === "PM" && p.category === "Sunscreen"));
    }
    if (review.holds?.length) assert.equal(picks.length + extras.length, 0);
  }
  signatures.add(r.ids.join());
  return r;
}
const option = (item, value) => ({
  [item.id]: item.multiple ? [value] : value,
  ...(value === "Other" ? { [item.id + "Other"]: "Example detail" } : {}),
});
let pairs = 0,
  singles = 0;
for (const [i, a] of core.entries())
  for (const x of a.options) {
    check(make(option(a, x)));
    singles++;
    for (const b of core.slice(i + 1))
      for (const y of b.options) {
        const q = make({ ...option(a, x), ...option(b, y) });
        assert(core.every((c) => valid(q, c)));
        check(q);
        pairs++;
      }
  }
const oily = check(make({ skin: "Oily", concerns: ["Acne", "Excess oil"] }));
assert(oily.ids.includes(1));
const dry = check(
  make({
    skin: "Dry or tight",
    concerns: ["Dryness"],
    sensitive: "Highly sensitive",
  }),
);
assert(!dry.slots.includes("Serum"));
assert.notDeepEqual(oily.ids, dry.ids);
const uneven = make({ concerns: ["Pigmentation", "Dryness", "Excess oil"] });
assert(check(uneven).flags.some((x) => x.includes("oiliness")));
for (const tone of core[4].options)
  assert.deepEqual(check(make({ tone })).ids, check(make()).ids);
for (const answers of [
  { health: ["Prescription treatments"], treatment: "Example prescription" },
  { health: ["Pregnancy or breastfeeding (if applicable)"] },
  { routine: "No routine" },
  { routine: "Advanced routine" },
  { sensitive: "Frequent irritation" },
  { sensitive: "Unsure", skin: "Unsure", age: "Prefer not to say" },
])
  assert(!check(make(answers)).slots.includes("Serum"));
const allergies = {
  ...make({ allergies: ["Fragrance", "Other"], allergiesOther: "Aloe" }),
  confirmedAllergies: ["Fragrance", "Other"],
};
assert(check(allergies).holds.length);
assert(check(make({ age: "Under 18" })).holds.length);
assert(!check(make(), { ...preferences(example), max: 5 }).ids.length);
const limited = check(make({ budget: "Under ₹500" }));
assert(limited.ids.every((id) => products[id].price < 500));
for (let mask = 0; mask < 16; mask++)
  check(make(), {
    ...preferences(example),
    attributes: attributes.filter((_, i) => mask & (1 << i)),
  });
const custom = make({
  notes: "Please check this note",
  health: ["Other"],
  healthOther: "Private fictional context",
});
assert.equal(assess(custom).context.length, 2);
const conflict = check(
  make({ notes: "Avoid niacinamide", concerns: ["Acne"] }),
);
assert(
  !conflict.ids.some((id) =>
    products[id].ingredients.toLowerCase().includes("niacinamide"),
  ),
);
assert(check(make({ notes: "Avoid a mystery ingredient" })).holds.length);
assert(signatures.size >= 5);
console.log({
  singles,
  pairs,
  distinctSelections: signatures.size,
  preferenceSets: 16,
});
