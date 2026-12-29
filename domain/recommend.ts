import type { Questionnaire, Preferences, Period } from "./models.ts";
import { rankOptions } from "./engine.ts";
import {
  reason,
  summary,
  timing,
  indicators,
  compatibility,
  productCautions,
} from "./plan.ts";
import { prelim, type Direction } from "./reviews.ts";
import { products } from "./mock.ts";

export type RecommendationInput = {
  questionnaire: Questionnaire;
  preferences: Preferences;
  firstName: string;
};
export interface RecommendationEngine {
  generate(input: RecommendationInput): ReturnType<typeof recommend>;
}
export function recommend({
  questionnaire: q,
  preferences,
  firstName,
}: RecommendationInput) {
  const assessment = rankOptions(q, preferences);
  const review = prelim(q, preferences);
  const alternatives = assessment.candidates.map((p) => ({
    id: p.id,
    category: p.category,
    benefits: indicators(p, q),
    why: reason(p, q),
    ...timing(p, review),
    precautions: productCautions(p, q),
    approved: false as const,
  }));
  const routine = review.ids.map((id) => {
    const p = products[id],
      schedule = timing(p, review);
    return {
      id,
      category: p.category,
      when: schedule.times.join("/"),
      how: schedule.how,
      precaution: "",
    } satisfies Direction;
  });
  const steps = (period: Period) =>
    routine
      .filter((d) => d.when.includes(period))
      .map((d) => ({ id: d.id, done: false }));
  return {
    engine: "fictional-rules-v1",
    stage: "preliminary" as const,
    summary: assessment.holds.length
      ? "Review required before recommending products."
      : summary(q, firstName),
    reported: assessment.reported,
    approach: assessment.approach,
    flags: assessment.flags,
    holds: assessment.holds,
    routine,
    alternatives,
    precautions: compatibility(
      q,
      { AM: steps("AM"), PM: steps("PM") },
      [],
      review,
    ),
  };
}

export function reviewedPlan(
  q: Questionnaire,
  initial: ReturnType<typeof recommend>,
  directions: Direction[],
) {
  const review = {
    status: "Reviewed" as const,
    directions,
    ids: directions.map((d) => d.id),
    excluded: [],
  };
  const steps = (period: Period) =>
    directions
      .filter((d) => d.when.includes(period))
      .map(({ id }) => ({ id, done: false }));
  const alternatives = initial.alternatives.flatMap((option) => {
    const step = directions.find((d) => d.category === option.category);
    if (!step) return [];
    const approved = step.id === option.id;
    return [
      {
        ...option,
        ...timing(products[option.id], review),
        approved,
        precautions:
          approved && step.precaution
            ? [...new Set([...option.precautions, step.precaution])]
            : option.precautions,
      },
    ];
  });
  return {
    routine: directions,
    alternatives,
    precautions: compatibility(
      q,
      { AM: steps("AM"), PM: steps("PM") },
      [],
      review,
    ),
  };
}
