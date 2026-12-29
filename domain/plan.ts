import type { Questionnaire, Product, Period, Routine } from "./models.ts";
import type { Manual } from "./models.ts";
import type { Review } from "./reviews.ts";
import { ingredientMatch, products } from "./mock.ts";
import { selections, exclusive } from "./questions.ts";

const normal = (s: string) =>
  s.toLowerCase().replace(/['’]/g, "").replace(/\s+/g, " ").trim();
const activePatterns: [string, RegExp][] = [
  ["retinoid", /retinol|retinal|retinoid|adapalene|tretinoin|tazarotene/],
  ["benzoyl peroxide", /benzoyl peroxide|\bbpo\b/],
  [
    "exfoliant",
    /glycolic|salicylic|mandelic|lactic acid|\b(aha|bha)s?\b|exfoliat|peel\b|scrub/,
  ],
  ["niacinamide", /niacinamide|nicotinamide/],
  ["vitamin C", /vitamin c|ascorbic acid/],
];
function hasActive(text: string, ...names: string[]) {
  return activePatterns.some(
    ([active, pattern]) => names.includes(active) && pattern.test(text),
  );
}
export function exclusions(q: Questionnaire) {
  const a = q.answers;
  return [
    ...new Set(
      (q.confirmedAllergies || [])
        .flatMap((x) =>
          x === "Other" ? String(a.allergiesOther || "").split(/[,;\n]/) : [x],
        )
        .map(normal)
        .filter(Boolean),
    ),
  ];
}
export function reportedRisks(q: Questionnaire) {
  const notes = normal([q.answers.reactions, q.answers.allergyNotes].join(" "));
  const terms = products
    .flatMap((p) => [p.brand, p.name, ...p.ingredients.split(",")])
    .map(normal);
  return [...new Set(terms.filter((term) => notes.includes(term)))];
}
export function allergyHits(q: Questionnaire, p: Product | Manual) {
  const text = normal([p.brand, p.name, p.ingredients].join(" "));
  return exclusions(q).filter((x) => ingredientMatch(text, x));
}
export const sensitive = (q: Questionnaire) =>
  ["Highly sensitive", "Frequent irritation"].includes(
    String(q.answers.sensitive),
  ) || q.answers.skin === "Irritated";
export function typeName(q: Questionnaire) {
  const a = q.answers;
  switch (a.skin) {
    case "Oily in some areas and dry in others":
      return "Combination";
    case "Dry or tight":
      return "Dry";
    case "Other":
      return String(a.skinOther || "Other");
    default:
      return String(a.skin || "Unsure");
  }
}
export function concerns(q: Questionnaire) {
  return selections(q, "concerns")
    .filter((v) => v !== "None")
    .map((v) =>
      v === "Other" ? String(q.answers.concernsOther || "Other") : v,
    );
}
export function summary(q: Questionnaire, name: string) {
  const type = typeName(q);
  const a = q.answers;
  const pair = concerns(q)
    .slice(0, 2)
    .map((c) => c.toLowerCase())
    .join(" and ");
  const start =
    type === "Unsure"
      ? "you’re still figuring out your skin type"
      : type === "Combination"
        ? "your skin feels oily in some areas and dry in others"
        : a.skin === "Other"
          ? "you described your skin as “" + type + "”"
          : "your skin feels " +
            String(a.skin).toLowerCase() +
            " after washing";
  const target = pair ? " You’d like to focus on " + pair + "." : "";
  const aim = sensitive(q)
    ? "We’re keeping the steps simple to limit irritation."
    : /dry|tight/i.test(type + pair)
      ? "The aim is to hold on to moisture, with gentle cleansing and light layers."
      : /oil|acne|pores/i.test(type + pair)
        ? "We’re pairing a gentle cleanse with lightweight moisture to manage shine without stripping your skin."
        : /pigment|ageing/i.test(pair)
          ? "Daytime sun protection is the priority, with a simple evening routine."
          : "The focus is a consistent cleanse and moisture routine, with sun protection during the day.";
  const caution = exclusions(q).length
    ? " Check full labels for your listed allergies."
    : a.health?.includes("Prescription treatments")
      ? " Check any changes with your prescriber first."
      : sensitive(q)
        ? " Introduce one change at a time."
        : "";
  return name.split(" ")[0] + ", " + start + "." + target + " " + aim + caution;
}
import { benefitMap as benefits } from "./benefits.ts";
export function indicators(p: Product, q: Questionnaire) {
  const focus = concerns(q).map((c) => (c === "Dryness" ? "Hydration" : c));
  const labels = [...benefits[p.id]];
  if (p.id === 1 && focus.includes("Acne")) labels.unshift("Acne");
  if (p.id === 4 && !focus.includes("Excess oil") && typeName(q) !== "Oily")
    labels.reverse();
  const matched = labels.filter((x) => focus.includes(x));
  return [
    ...new Set([
      ...(p.category === "Sunscreen" ? ["Sun protection"] : []),
      ...matched,
      labels[0],
    ]),
  ].slice(0, 2);
}
export function reason(p: Product, q: Questionnaire) {
  const c = concerns(q),
    type = typeName(q);
  const oil = c.includes("Acne") || c.includes("Excess oil") || type === "Oily";
  switch (p.category) {
    case "Cleanser":
      return oil
        ? "You mentioned " +
            (c.includes("Acne") ? "acne" : "oiliness") +
            ". This step lifts surface oil without adding a scrub."
        : type === "Combination"
          ? "A gentle wash for your oilier areas that keeps dry patches in mind."
          : "A gentle cleanse helps keep your skin comfortable after washing.";
    case "Serum":
      return p.id === 5 || p.id === 9
        ? type === "Dry" || c.includes("Dryness")
          ? "A light layer of hydration before your moisturiser for the dryness you described."
          : "A light hydration step before your moisturiser."
        : oil
          ? "A lightweight niacinamide step for the shine or breakouts you mentioned."
          : c.includes("Uneven texture")
            ? "This niacinamide layer supports your goal of smoother-looking skin."
            : "A lightweight serum to support the skin barrier without a heavy layer.";
    case "Moisturiser":
      return type === "Combination"
        ? "Light moisture for your T-zone, with room for an extra layer on dry patches."
        : sensitive(q) || c.includes("Redness")
          ? "This is the moisture step in your pared-back routine for reactive skin."
          : oil
            ? "Light moisture balances your cleanse without adding a heavy layer."
            : "Helps hold moisture in after cleansing, especially where your skin feels tight.";
    default:
      return c.includes("Pigmentation")
        ? "Daily sun protection helps limit UV exposure that can darken existing marks."
        : q.answers.sun === "High"
          ? "With more time outside, this final morning step and regular reapplication are especially important."
          : "Your last morning layer protects exposed skin from UV rays.";
  }
}
export function timing(p: Product, review: Review) {
  const step = review.directions?.find((s) => s.category === p.category);
  if (step) {
    const times: Period[] =
      step.when === "AM/PM"
        ? ["AM", "PM"]
        : step.when === "AM"
          ? ["AM"]
          : ["PM"];
    return {
      times,
      frequency:
        step.when === "AM/PM"
          ? "Morning and evening"
          : step.when === "Alternate PM"
            ? "Every other evening"
            : step.when === "AM"
              ? "Every morning"
              : "Every evening",
      how: p.id === step.id ? step.how : p.usage,
    };
  }
  const isSerum = p.category === "Serum";
  const reviewed =
    review.status === "Reviewed" &&
    review.ids.some((id) => products[id].category === p.category);
  const both = p.category !== "Sunscreen" && !isSerum;
  const times: Period[] = both
    ? ["AM", "PM"]
    : p.category === "Sunscreen"
      ? ["AM"]
      : reviewed
        ? ["PM"]
        : ["AM"];
  const frequency = both
    ? "Morning and evening"
    : p.category === "Sunscreen"
      ? "Every morning"
      : reviewed && review.reduced
        ? "Every other evening"
        : times[0] === "AM"
          ? "Every morning"
          : "Every evening";
  const how =
    [
      "Massage gently over damp skin, then rinse. Use before any leave-on products.",
      "Pat 2–3 drops onto clean skin. Let it absorb before moisturiser.",
      "Smooth a thin layer over your face and neck after cleansing or serum.",
      "Cover exposed skin evenly after moisturiser, before going outside.",
      "Lather a small amount on damp skin, massage gently and rinse before moisturising.",
      "Press a few drops onto damp skin after cleansing and before moisturiser.",
      "Spread a thin layer across the face and neck after cleansing or serum.",
      "Apply evenly as your last morning layer before going outdoors.",
    ][p.id] ?? p.usage;
  return { times, frequency, how };
}
export function ordered(
  picks: Product[],
  extras: Product[],
  review: Review,
  t: Period,
  choices: Record<string, number> = {},
) {
  const order = ["Cleanser", "Serum", "Moisturiser", "Sunscreen"];
  return order.flatMap((c) => {
    const group = [...picks, ...extras].filter((p) => p.category === c);
    const p = group.find((p) => p.id === choices[c]) ?? group[0];
    return p && timing(p, review).times.includes(t) ? [p] : [];
  });
}
export function productCautions(p: Product, q: Questionnaire) {
  const warnings: string[] = [];
  const conflicts = allergyHits(q, p);
  if (conflicts.length)
    warnings.push(
      "Do not use this product with your listed allergy to " +
        conflicts.join(", ") +
        ".",
    );
  if (p.category === "Sunscreen")
    warnings.push(
      "Outdoors, reapply every two hours and after swimming or sweating.",
    );
  if (p.id === 7)
    warnings.push("Contains fragrance. Check this against your sensitivities.");
  if (p.category === "Serum" && q.answers.sensitive !== "No reaction")
    warnings.push(
      "If the serum stings or causes redness, stop and ask for advice before trying it again.",
    );
  if (
    /acid/i.test(p.ingredients) &&
    q.answers.allergies?.includes("Skincare acids")
  )
    warnings.push(
      "This contains hyaluronic acid. Check the exact ingredient you need to avoid before use.",
    );
  return warnings;
}
export const existingRoutineWarning =
  "Have your existing products and their schedules checked before combining them with these steps.";
export function compatibility(
  q: Questionnaire,
  plan: Routine,
  manual: Manual[],
  review: Review,
) {
  const warnings = new Set<string>(),
    a = q.answers;
  const add = (msg: string) => warnings.add(msg);
  const health = selections(q, "health").filter((x) => !exclusive.includes(x));
  const current = normal([a.products, a.treatment].filter(Boolean).join(" "));
  const known = exclusions(q);
  const reported = reportedRisks(q);
  const entries = [...new Set([...plan.AM, ...plan.PM].map((s) => s.id))].map(
    (id) => {
      const p = products[id],
        m = manual.find((x) => x.id === id);
      const text = normal(
        p
          ? [p.name, p.brand, p.ingredients].join(" ")
          : [m?.name, m?.brand, m?.usage, m?.ingredients].join(" "),
      );
      return {
        id,
        text,
        name: p?.name || m?.name || "Your product",
        category: p?.category || m?.category,
        custom: !p,
      };
    },
  );
  if (reported.length)
    add(
      "Your reaction notes mention " +
        reported.join(", ") +
        ". We’ve set matching products aside for further review.",
    );
  if (known.length)
    add(
      "Check the full label for " +
        known.join(", ") +
        ". Our ingredient lists are partial. Wait for review if unsure.",
    );
  if (
    (!reported.length && !known.length && (a.allergyNotes || a.reactions)) ||
    a.allergies?.includes("Unsure") ||
    a.sensitive === "Other"
  )
    add(
      "Ask a clinician to check your reaction history against the full labels.",
    );
  if (health.length || a.treatment)
    add(
      "Review changes with your clinician in light of your health or treatment history.",
    );
  if (a.health?.includes("Pregnancy or breastfeeding (if applicable)"))
    add(
      "Avoid retinoids during pregnancy. Ask your clinician about skincare during pregnancy or breastfeeding.",
    );
  if (current || entries.some((e) => e.custom)) add(existingRoutineWarning);
  if (sensitive(q))
    add(
      "You reported irritation. Introduce changes one at a time and stop any new product that causes a reaction.",
    );
  for (const item of entries) {
    const match = products[item.id] || manual.find((m) => m.id === item.id);
    const hit = match ? allergyHits(q, match) : [];
    if (hit.length)
      add(
        "Hold " +
          item.name +
          " — it may contain " +
          hit.join(", ") +
          ", a listed allergy.",
      );
    if (review.removed?.includes(item.id))
      add(
        item.name +
          " was removed in the simulated review. Reconsider it before use.",
      );
    if (!hit.length && review.excluded.some((x) => item.text.includes(x)))
      add(
        "Check " +
          item.name +
          " against the ingredients excluded from your report.",
      );
    const twice =
      plan.AM.some((s) => s.id === item.id) &&
      plan.PM.some((s) => s.id === item.id);
    if (
      twice &&
      (item.category === "Serum" ||
        hasActive(item.text, "retinoid", "benzoyl peroxide", "exfoliant"))
    )
      add(
        item.name +
          " is in both routines. Check the frequency before using it twice a day.",
      );
  }
  for (const t of ["AM", "PM"] as const) {
    const items = plan[t].map((s) => entries.find((e) => e.id === s.id)!);
    const groups = items
      .filter((x) => x.category !== "Other")
      .map((e) => e.category);
    for (const c of new Set(groups))
      if (groups.filter((x) => x === c).length > 1)
        add(
          t +
            " has two or more " +
            c?.toLowerCase() +
            " steps. Choose one unless your clinician advised layering.",
        );
    const spf = groups.indexOf("Sunscreen");
    if (spf !== -1 && (t === "PM" || spf !== groups.length - 1))
      add("Keep sunscreen as the last morning skincare step.");
    if (
      t === "AM" &&
      review.status === "Reviewed" &&
      !review.directions &&
      items.some(
        (e) =>
          e.category === "Serum" &&
          !e.custom &&
          review.ids.some((id) => products[id].category === "Serum"),
      )
    )
      add(
        "Your reviewed plan places serum in the evening. Check the morning assignment.",
      );
    if (
      review.reduced &&
      items.some(
        (e) =>
          e.category === "Serum" &&
          !e.custom &&
          review.ids.some((id) => products[id].category === "Serum"),
      )
    )
      add("The simulated plan schedules serum on alternate evenings only.");
  }
  for (const d of review.directions ?? []) {
    if (d.precaution && entries.some((e) => e.id === d.id))
      add(products[d.id].name + " · " + d.precaution);
    for (const t of ["AM", "PM"] as const)
      if (
        plan[t].some((s) => s.id === d.id) &&
        !timing(products[d.id], review).times.includes(t)
      )
        add(
          products[d.id].name +
            " is outside its reviewed " +
            d.when +
            " schedule.",
        );
  }
  const activeText = [current, ...entries.map((e) => e.text)].join(" ");
  if (
    hasActive(activeText, "exfoliant") &&
    hasActive(activeText, "retinoid", "benzoyl peroxide")
  )
    add(
      "Pause extra exfoliation with retinoids or benzoyl peroxide to limit irritation. Ask before alternating treatments.",
    );
  for (const [active, pattern] of activePatterns) {
    const names = entries
      .filter((e) => pattern.test(e.text))
      .map((e) => e.name);
    if (pattern.test(current)) names.push("your current products");
    if (names.length > 1)
      add(
        "Repeated " +
          active +
          " in " +
          new Intl.ListFormat("en-IN").format(names) +
          ". " +
          (active === "niacinamide"
            ? "Check whether you need every source."
            : "Check for overlapping doses before combining them."),
      );
  }
  return [...warnings].sort(
    (a, b) =>
      Number(/^(Hold |Pause |Avoid |Repeated )/.test(b)) -
      Number(/^(Hold |Pause |Avoid |Repeated )/.test(a)),
  );
}
