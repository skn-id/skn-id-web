import { demoProfile, type ProfessionalDetails } from "./clinicians.ts";
import { indiaDate } from "./india.ts";
import { rankOptions, allowed } from "./engine.ts";
import { concerns, sensitive, typeName } from "./plan.ts";
import { report, products, matches } from "./mock.ts";
import type { Preferences, Questionnaire, SkinProfile } from "./models.ts";
export type Clinician = ProfessionalDetails & {
  name: string;
  title: string;
  specialisation: string;
  experience?: number;
  bio: string;
  portrait: string;
  fictional: boolean;
};
export const doctor: Clinician = {
  name: report.review.name,
  title: "Dermatologist",
  specialisation: "General and cosmetic dermatology",
  ...demoProfile(report.review.name),
  bio: "Meera focuses on simple routines that fit everyday life. Her interests include sensitive skin and helping people choose between similar products.",
  portrait: "/meera.webp",
  fictional: true,
};
export const example: Questionnaire = {
  step: "review",
  submitted: new Date(Date.now() - 2 * 86400000).toISOString(),
  consent: true,
  completed: [],
  version: 2,
  answers: {
    age: "25–34",
    skin: "Oily in some areas and dry in others",
    concerns: ["Dryness", "Uneven texture", "Excess oil"],
    sensitive: "Occasional irritation",
    tone: "Unsure",
    allergies: ["Fragrance"],
    health: ["None"],
    routine: "Basic routine",
    products: "Gentle cleanser and moisturiser",
    sun: "Moderate",
    budget: "Flexible",
  },
};
export type Direction = {
  category: string;
  id: number;
  when: string;
  how: string;
  precaution: string;
};
export type Review = {
  reviewer?: string;
  submittedAt?: string;
  caseVersion?: string;
  originalIds?: number[];
  directions?: Direction[];
  request?: string;

  status: "Pending" | "Under review" | "Information requested" | "Reviewed";
  date?: string;
  ids: number[];
  excluded: string[];
  slots?: string[];
  flags?: string[];
  holds?: string[];
  approach?: string;
  removed?: number[];
  reduced?: boolean;
  changes?: string[];
  note?: string;
  guidance?: string;
};
export const sampleReview: Review = {
  status: "Reviewed",
  date: report.review.date,
  ids: report.products,
  excluded: ["fragrance"],
  note: "I kept a light moisturiser for your dry patches and moved niacinamide to the evening so you have fewer layers under sunscreen.",
  changes: [
    "Niacinamide 5% · Morning to evening, still once daily. No products removed.",
  ],
  guidance:
    "Use a little extra moisturiser on dry cheeks and a lighter layer on your T-zone. " +
    report.review.precaution,
};
export function profileOf(q: Questionnaire): SkinProfile {
  return {
    type: typeName(q),
    concerns: concerns(q).join(", ") || "None selected",
    sensitivity: String(q.answers.sensitive || "Unsure"),
    goals: concerns(q).join(", "),
  };
}
export function prelim(q: Questionnaire, prefs: Preferences): Review {
  const { ids, slots, excluded, flags, holds, approach } = rankOptions(
    q,
    prefs,
  );
  return { ids, slots, excluded, flags, holds, approach, status: "Pending" };
}
export function complete(
  q: Questionnaire,
  r: Review,
  prefs: Preferences,
): Review {
  const result: Review = {
    ...r,
    status: "Reviewed",
    date: indiaDate(Date.now()),
    ids: [...r.ids],
    removed: [],
    changes: [],
  };
  const reactive = sensitive(q);
  const serum = r.ids.find((id) => products[id].category === "Serum");
  if (serum !== undefined) {
    const name = products[serum].name;
    if (reactive || q.answers.health?.includes("Prescription treatments")) {
      result.ids = result.ids.filter((id) => id !== serum);
      result.removed!.push(serum);
      result.changes!.push(
        "Removed " +
          name +
          " to simplify the routine while " +
          (reactive
            ? "your irritation is assessed."
            : "your prescription is checked."),
      );
    } else {
      result.reduced = q.answers.sensitive === "Occasional irritation";
      result.changes!.push(
        name +
          " moved from morning to evening for fewer layers under sunscreen." +
          (result.reduced
            ? " Reduced from daily to alternate evenings because you mentioned occasional irritation."
            : " Frequency stays once daily."),
      );
    }
  }
  if (
    result.ids.includes(0) &&
    result.ids.some((id) => id === 1 || id === 3 || id === 11) &&
    allowed(4, r.excluded) &&
    matches(products[4], prefs)
  ) {
    result.ids = result.ids.map((id) => (id === 0 ? 4 : id));
    result.removed!.push(0);
    result.changes!.push(
      "Replaced Gentle Skin Cleanser with Refreshing Facial Wash to simplify overlapping niacinamide steps. The new cleanser stays morning and evening.",
    );
  }
  if (
    (reactive || q.answers.sensitive === "Occasional irritation") &&
    result.ids.includes(7)
  ) {
    const replace = allowed(3, r.excluded) && matches(products[3], prefs);
    result.ids = result.ids.filter((id) => id !== 7);
    if (replace) result.ids.push(3);
    result.removed!.push(7);
    result.changes!.push(
      (replace ? "Replaced Re’equil with Relief Sun" : "Removed Re’equil") +
        " to avoid added fragrance.",
    );
  }
  result.note = reactive
    ? "You mentioned irritation, so I’ve kept the plan short. Check each new formula before adding another step."
    : typeName(q) === "Dry" || concerns(q).includes("Dryness")
      ? "You described dryness, so I’ve prioritised moisture after cleansing. The morning steps are light enough to finish with sunscreen."
      : concerns(q).includes("Excess oil") || typeName(q) === "Oily"
        ? "You described oiliness, so I’ve kept the moisturising step light and left room for sunscreen in the morning."
        : concerns(q).includes("Pigmentation")
          ? "With pigmentation on your list, I’d prioritise consistent morning sun protection. Check any new treatment for marks with a clinician."
          : "I’ve kept the routine short so you can see how your skin responds before adding more steps.";
  result.guidance =
    "This simulated review covers only the products named here. Check allergies, prescriptions and past reactions with a qualified clinician.";
  if (!result.changes!.length)
    result.changes!.push("No changes to products, timing or frequency.");
  if (result.removed?.includes(serum!))
    result.slots = result.slots?.filter((c) => c !== "Serum");
  if (result.holds?.length)
    result.note =
      "We couldn’t verify a match. Your profile needs further assessment.";
  return result;
}
export function recommendations(review: Review, prefs: Preferences) {
  const eligible = products.filter(
    (p) =>
      allowed(p.id, review.excluded) &&
      !review.removed?.includes(p.id) &&
      matches(p, prefs),
  );
  const picks = review.ids.flatMap((id) => eligible.filter((p) => p.id === id));
  const extras = eligible.filter(
    (p) =>
      !review.ids.includes(p.id) &&
      (review.slots ?? review.ids.map((id) => products[id].category)).includes(
        p.category,
      ),
  );
  return { picks, extras };
}
