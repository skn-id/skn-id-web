// Illustrative merchandising and escalation policy only. These fixtures are not clinical rules.
import type { Questionnaire, Preferences, Product } from "./models.ts";
import { products, matches, ingredientMatch } from "./mock.ts";
import {
  concerns,
  typeName,
  exclusions,
  reportedRisks,
  sensitive,
} from "./plan.ts";
import { selections, exclusive, core, valid } from "./questions.ts";

export const goalMap: Record<string, string[]> = {
  Acne: ["Excess oil", "Skin barrier"],
  Pigmentation: ["Sun protection"],
  Dryness: ["Hydration"],
  "Excess oil": ["Excess oil"],
  "Visible pores": ["Excess oil"],
  Ageing: ["Sun protection", "Hydration"],
  "Uneven texture": ["Uneven texture"],
  Redness: ["Skin barrier"],
  "Shaving or hair removal irritation": ["Skin barrier"],
};
import { benefitMap } from "./benefits.ts";
export function allowed(id: number, excluded: string[]) {
  const p = products[id];
  return (
    !!p &&
    !excluded.some((x) =>
      ingredientMatch([p.brand, p.name, p.ingredients].join(" "), x),
    )
  );
}
export function assess(q: Questionnaire) {
  const a = q.answers,
    goals = concerns(q),
    health = selections(q, "health").filter((h) => !exclusive.includes(h));
  const flags: string[] = [],
    holds: string[] = [];
  const reported = {
    age: a.age,
    tone: a.tone,
    afterWashing: a.skin,
    goals,
    sensitivity: a.sensitive,
    sun: a.sun,
    routine: a.routine,
  };
  const noteFields = [
    "notes",
    "concernNotes",
    "concernsOther",
    "skinOther",
    "sensitiveOther",
    "reactions",
    "allergyNotes",
    "allergiesOther",
    "conditions",
    "treatment",
    "healthOther",
    "healthNotes",
    "products",
  ];
  const context = noteFields
    .filter((k) => a[k])
    .map((k) => ({ field: k, text: String(a[k]) }));
  const cautionText = context
    .filter((x) => !["products", "treatment"].includes(x.field))
    .map((x) => x.text)
    .join(" ");
  // A mention is a prompt for review, never an inferred exposure or diagnosis.
  if (
    /\b(humid(?:ity)?|monsoons?|pollut(?:ed|ion|ants?)|smog|dust|winter|summer|dry weather|heat|sweat(?:ing)?)\b/i.test(
      cautionText,
    )
  )
    flags.push(
      "Review the weather or exposure mentioned in the notes and when symptoms occur. The cause is uncertain.",
    );
  const sensitivity = sensitive(q),
    allergies = exclusions(q);
  const noteWarnings = context.filter((x) =>
    /allerg|avoid|reaction to|reacted to/i.test(x.text),
  );
  const mentioned = reportedRisks({
    ...q,
    answers: {
      ...a,
      allergyNotes: [a.allergyNotes, ...noteWarnings.map((x) => x.text)]
        .filter(Boolean)
        .join(" "),
    },
  });
  const excluded = [...new Set([...allergies, ...mentioned])];
  if (
    sensitivity ||
    a.sensitive === "Occasional irritation" ||
    a.allergies?.includes("Fragrance")
  )
    excluded.push("fragrance");
  if (a.age === "Under 18")
    holds.push(
      "Recommendations are available for adults only. Guardian consent and professional review are required before providing a routine for a minor.",
    );
  if (core.some((item) => !valid(q, item)))
    holds.push(
      "Complete the unanswered profile questions before choosing products.",
    );
  if (
    allergies.length > 1 ||
    allergies.some((x) => !products.some((p) => !allowed(p.id, [x])))
  )
    holds.push(
      "The sample catalogue cannot verify your allergy requirements. Full labels need professional review.",
    );
  if (
    /allerg|avoid|reaction to|reacted to/i.test(cautionText) &&
    !mentioned.length
  )
    holds.push(
      "Please clarify the possible restriction in your notes before selecting products.",
    );
  if (noteWarnings.length)
    flags.push(
      "Check the restrictions described in free text against the full ingredient lists.",
    );
  if (a.age === "Prefer not to say")
    flags.push("Age eligibility is unconfirmed.");
  if (allergies.length)
    flags.push(
      "Verify full formulas against confirmed allergies: " +
        allergies.join(", ") +
        ".",
    );
  if (sensitivity)
    flags.push("Review repeated irritation before adding extra steps.");
  if (health.length || a.treatment)
    flags.push(
      "Review the disclosed health context and any treatments before changing products.",
    );
  if (
    a.health?.includes("Prefer not to say") ||
    a.allergies?.includes("Unsure") ||
    ["Unsure", "Other"].includes(String(a.sensitive)) ||
    ["Unsure", "Other"].includes(String(a.skin))
  )
    flags.push(
      "Some details are uncertain. Check sensitivity and suitability before adding steps.",
    );
  if (a.routine === "Advanced routine" || a.products)
    flags.push(
      "Compare the existing routine with these products before making changes.",
    );
  if (goals.some((g) => !goalMap[g]))
    flags.push(
      "Discuss concerns outside the catalogue with a qualified professional.",
    );
  if (context.some((x) => !["products", "treatment"].includes(x.field)))
    flags.push("Read the additional context and custom answers before review.");
  const dry = typeName(q) === "Dry" || goals.includes("Dryness"),
    oil =
      typeName(q) === "Oily" ||
      goals.some((g) => ["Excess oil", "Acne", "Visible pores"].includes(g));
  if (dry && oil)
    flags.push(
      "Both dryness and oiliness were reported. Clarify which areas need attention.",
    );
  const simple =
    sensitivity ||
    !!a.treatment ||
    health.some((x) => x !== "Hormonal changes") ||
    ["No routine", "Inconsistent routine", "Advanced routine"].includes(
      String(a.routine),
    ) ||
    a.allergies?.includes("Unsure") ||
    ["Unsure", "Other"].includes(String(a.sensitive)) ||
    a.age === "Prefer not to say" ||
    /pregnan|breastfeed|prescription|tretinoin|adapalene/i.test(
      context.map((x) => x.text).join(" "),
    );
  const focus = [
    ...new Set([
      ...goals.flatMap((g) => goalMap[g] || []),
      ...(dry ? ["Hydration"] : []),
      ...(oil ? ["Excess oil"] : []),
      ...(a.sun === "High" ? ["Sun protection"] : []),
    ]),
  ];
  const slots = holds.length
    ? []
    : [
        "Cleanser",
        ...(!simple && (dry || oil || goals.includes("Uneven texture"))
          ? ["Serum"]
          : []),
        "Moisturiser",
        "Sunscreen",
      ];
  const strategy =
    a.routine === "No routine"
      ? "Since you’re starting from scratch, your routine focuses on three basic steps."
      : a.routine === "Inconsistent routine"
        ? "A shorter routine may be easier to repeat."
        : a.routine === "Advanced routine"
          ? "Compare these basics with what you already use. Extra serum is on hold until your current layers are checked."
          : simple
            ? "We’ve kept optional steps out while your answers are checked."
            : dry && oil
              ? "Your routine balances moisture for dry areas with a light cleanse for oilier areas."
              : dry
                ? "The focus is gentle cleansing followed by hydration."
                : oil
                  ? "The focus is a light cleanse and moisture without a heavy finish."
                  : "Your routine starts with cleansing, moisture and daytime protection.";
  const approach = holds.length
    ? holds.join(" ")
    : strategy +
      (a.sun === "High"
        ? " Your longer time outdoors makes the sun protection step especially relevant."
        : a.sun === "Varies daily"
          ? " Check your sun protection step on days you spend outdoors."
          : "");
  return {
    reported,
    context,
    flags,
    holds,
    excluded,
    slots,
    focus,
    dry,
    oil,
    approach,
  };
}
export function rankOptions(q: Questionnaire, prefs: Preferences) {
  const assessment = assess(q);
  const { slots, excluded, focus, dry, oil } = assessment;
  const score = (p: Product) =>
    benefitMap[p.id].filter((x) => focus.includes(x)).length +
    (dry && [0, 5, 2].includes(p.id) ? 4 : 0) +
    (oil && !dry && [4, 1, 10].includes(p.id) ? 4 : 0) +
    (p.id === 3 ? 1 : 0) +
    (p.id === 6 ? 1 : 0);
  const candidates = products
    .filter(
      (p) =>
        slots.includes(p.category) &&
        allowed(p.id, excluded) &&
        matches(p, prefs),
    )
    .sort((x, y) => score(y) - score(x) || x.id - y.id);
  return {
    ...assessment,
    candidates,
    ids: slots.flatMap((c) =>
      candidates
        .filter((p) => p.category === c)
        .slice(0, 1)
        .map((p) => p.id),
    ),
  };
}
