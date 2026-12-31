import type { Questionnaire, Preferences } from "./models.ts";
import { defaults } from "./mock.ts";
export type Question = {
  id: string;
  label: string;
  title: string;
  hint?: string;
  options?: string[];
  multiple?: boolean;
  optional?: boolean;
};
export const tones = [
  "#f6ede4",
  "#f3e7db",
  "#f7ead0",
  "#eadaba",
  "#d7bd96",
  "#a07e56",
  "#825c43",
  "#604134",
  "#3a312a",
  "#292420",
];
export const privateChoice = "Prefer not to say";
export const exclusive = ["None", "Unsure", privateChoice];
export const core: Question[] = [
  {
    id: "age",
    label: "Age group",
    title: "What is your age group?",
    options: [
      "Under 18",
      "18–24",
      "25–34",
      "35–44",
      "45–54",
      "55–64",
      "65+",
      privateChoice,
    ],
  },
  {
    id: "skin",
    label: "After washing",
    title: "How does your skin usually feel after washing your face?",
    options: [
      "Balanced",
      "Dry or tight",
      "Oily",
      "Oily in some areas and dry in others",
      "Irritated",
      "Unsure",
      "Other",
    ],
  },
  {
    id: "concerns",
    label: "Skin concerns",
    title: "What are your main skin concerns?",
    multiple: true,
    options: [
      "Acne",
      "Pigmentation",
      "Dark circles",
      "Dryness",
      "Excess oil",
      "Visible pores",
      "Ageing",
      "Uneven texture",
      "Redness",
      "Shaving or hair removal irritation",
      "Other",
      "None",
    ],
  },
  {
    id: "sensitive",
    label: "Sensitivity",
    title: "How does your skin react to new skincare products?",
    options: [
      "No reaction",
      "Occasional irritation",
      "Frequent irritation",
      "Highly sensitive",
      "Unsure",
      "Other",
    ],
  },
  {
    id: "tone",
    label: "Natural skin tone",
    title: "Which shade is closest to your natural skin tone?",
    hint: "Use the Monk Skin Tone Scale as a guide. It’s fine to be unsure.",
    options: [
      ...tones.map((_, i) => "Monk " + (i + 1)),
      "Unsure",
      privateChoice,
    ],
  },
  {
    id: "allergies",
    label: "Allergies and ingredients to avoid",
    title: "Do you have any known allergies or ingredients that you avoid?",
    hint: "Your dermatologist will take these details into consideration when reviewing your recommendations.",
    multiple: true,
    options: [
      "Fragrance",
      "Retinol",
      "Essential oils",
      "Skincare acids",
      "Preservatives",
      "Other",
      "None",
      "Unsure",
    ],
  },
  {
    id: "health",
    label: "Health and treatments",
    title:
      "Is there anything about your health or current treatments we should consider?",
    multiple: true,
    options: [
      "Skin conditions",
      "Prescription treatments",
      "Hormonal changes",
      "Pregnancy or breastfeeding (if applicable)",
      "Other",
      "None",
      privateChoice,
    ],
    hint: "These details help your dermatologist understand your skin and review your recommendations more carefully.",
  },
  {
    id: "routine",
    label: "Current routine",
    title: "How would you describe your current skincare routine?",
    options: [
      "No routine",
      "Basic routine",
      "Moderate routine",
      "Advanced routine",
      "Inconsistent routine",
    ],
  },
  {
    id: "sun",
    label: "Sun exposure",
    title: "How much sun exposure do you typically get during the day?",
    options: ["Very little", "Occasional", "Moderate", "High", "Varies daily"],
  },
  {
    id: "budget",
    label: "Budget per product",
    title: "What is your preferred budget per skincare product?",
    hint: "You can change this later in product preferences.",
    options: ["Under ₹500", "Under ₹1,000", "Under ₹1,500", "Flexible"],
  },
];
export const questions: Question[] = [
  ...core,
  {
    id: "notes",
    label: "Additional notes",
    title: "Anything else you would like your dermatologist to know?",
    hint: "Share any questions or changes you’ve noticed with the seasons, humidity, air pollution or time outdoors.",
    optional: true,
  },
  {
    id: "photo",
    label: "Photos",
    title: "Give us a closer look",
    hint: "Add photos if you would like to provide more context about your skin.",
    optional: true,
  },
  {
    id: "review",
    label: "Review",
    title: "Ready to meet your SKN ID?",
    hint: "Get your personalised skincare recommendations now, followed by a free dermatologist review.",
  },
];
export const initial: Questionnaire = {
  version: 2,
  step: "intro",
  answers: {},
  completed: [],
  consent: false,
};
export function selections(q: Questionnaire, key: string): string[] {
  const v = q.answers[key];
  return Array.isArray(v) ? v : v ? [v] : [];
}
export function details(q: Questionnaire, id: string) {
  const choices = selections(q, id);
  const fields: [string, string, boolean][] = [];
  if (choices.includes("Other"))
    fields.push([
      id + "Other",
      id === "health"
        ? "Is there anything else your dermatologist should know?"
        : "Please describe",
      id !== "health",
    ]);
  if (id === "concerns" && !choices.includes("None"))
    fields.push(["concernNotes", "Tell us more about your concerns", false]);
  if (id === "sensitive")
    fields.push(["reactions", "Describe previous reactions", false]);
  if (id === "allergies" && !choices.includes("None"))
    fields.push([
      "allergyNotes",
      "Known allergies, ingredients or products that caused a reaction",
      false,
    ]);
  if (id === "health") {
    if (choices.includes("Skin conditions"))
      fields.push([
        "conditions",
        "Tell us more about your skin condition.",
        false,
      ]);
    if (choices.includes("Prescription treatments"))
      fields.push([
        "treatment",
        "Which treatments are you currently using?",
        false,
      ]);
    if (
      choices.some((v) => v.startsWith("Pregnancy") || v === "Hormonal changes")
    )
      fields.push([
        "healthNotes",
        "Additional context for your dermatologist",
        false,
      ]);
  }
  if (id === "routine")
    fields.push(["products", "Products you currently use", false]);
  return fields;
}
export function lines(q: Questionnaire, id: string) {
  const values = selections(q, id).map((v) =>
    v === "Other" ? String(q.answers[id + "Other"] || v) : v,
  );
  const notes = details(q, id)
    .filter(
      ([key]) => !key.endsWith("Other") && String(q.answers[key] || "").trim(),
    )
    .map(([key, label]) => label.replace(/[.?]$/, "") + ": " + q.answers[key]);
  if (id === "allergies" && q.confirmedAllergies?.length)
    notes.unshift("Confirmed allergies: " + q.confirmedAllergies.join(", "));
  return [values.join(", "), ...notes].filter(Boolean);
}
export function valid(q: Questionnaire, item: Question) {
  const selected = selections(q, item.id);
  return (
    !!selected.length &&
    selected.every((v) => item.options?.includes(v)) &&
    details(q, item.id).every(
      ([k, , required]) => !required || String(q.answers[k] || "").trim(),
    )
  );
}
export function progress(q: Questionnaire) {
  const required = core.filter((item) => !item.optional);
  return required.length
    ? Math.round(
        (100 * required.filter((item) => valid(q, item)).length) /
          required.length,
      )
    : 100;
}
export function preferences(q: Questionnaire): Preferences {
  const a = q.answers;
  const chosen = selections(q, "allergies")
    .filter((v) => !exclusive.includes(v) && !q.confirmedAllergies?.includes(v))
    .map((v) => (v === "Other" ? a.allergiesOther : v));
  return {
    ...defaults,
    max:
      [499, 999, 1499, 5000][core[9].options!.indexOf(String(a.budget))] ??
      5000,
    avoid: [...chosen, a.avoid].filter(Boolean).join(", "),
  };
}
// Preserve the former submission in history. Only translate answers with a clear equivalent.
export function migrate(q: Questionnaire): Questionnaire {
  if (q.version === 2) return q;
  const old = q.answers;
  const aliases: Record<string, string> = {
    Dry: "Dry or tight",
    Combination: "Oily in some areas and dry in others",
    "I’m not sure": "Unsure",
    Sometimes: "Occasional irritation",
    Often: "Frequent irritation",
    "Dry patches": "Dryness",
    Breakouts: "Acne",
    "Uneven tone": "Pigmentation",
    Shine: "Excess oil",
    "Fine lines": "Ageing",
    "Nothing specific": "None",
    "Not yet": "No routine",
    "Only sometimes": "Inconsistent routine",
    "Mostly indoors": "Very little",
    "No fixed budget": "Flexible",
  };
  const next = { ...q, version: 2, answers: { ...old }, editing: false };
  for (const item of core) {
    const values = selections(q, item.id)
      .map((v) => aliases[v] || v)
      .filter((v) => item.options?.includes(v));
    if (values.length)
      next.answers[item.id] = item.multiple ? values : values[0];
    else delete next.answers[item.id];
  }
  if (old.reaction === "No") next.answers.allergies = ["None"];
  if (old.care === "No") next.answers.health = ["None"];
  if (old.trigger) next.answers.allergyNotes = old.trigger;
  const retained = [
    "age",
    "sensitive",
    "routine",
    "sun",
    "budget",
    "care",
    "treatment",
    "goals",
    "preferences",
    "reaction",
    "avoid",
  ].filter(
    (k) =>
      (old[k]?.length && !next.answers[k]) ||
      ([
        "goals",
        "preferences",
        "reaction",
        "care",
        "avoid",
        "treatment",
      ].includes(k) &&
        old[k]?.length),
  );
  next.answers.notes = retained.map((k) => k + ": " + old[k]).join("\n");
  const first = core.find((item) => !valid(next, item));
  if (!next.submitted && q.step !== "intro" && first) {
    next.step = first.id;
    next.consent = false;
  }
  return next;
}
