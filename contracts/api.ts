import type { Preferences, Questionnaire, Routine } from "../domain/models.ts";
import type { Direction } from "../domain/reviews.ts";
import type { recommend } from "../domain/recommend.ts";
export type Role = "user" | "dermatologist" | "admin";
export type Submission = Pick<
  Questionnaire,
  "answers" | "confirmedAllergies" | "step"
>;
export type Consent = {
  adult: true;
  processing: true;
  photos: boolean;
  version: "demo-v1";
};
export type CaseStatus =
  | "pending"
  | "assigned"
  | "information_requested"
  | "reviewed";
export type CaseSummary = {
  id: string;
  reviewer: string | null;
  version: number;
  created: number;
  status: CaseStatus;
};
export type Feedback = {
  version: number;
  note: string;
  guidance: string;
  steps: Direction[];
};
export type Preliminary = ReturnType<typeof recommend>;
export type Reviewed = Omit<Preliminary, "stage" | "alternatives"> & {
  stage: "reviewed";
  note: string;
  guidance: string;
  alternatives: (Omit<Preliminary["alternatives"][number], "approved"> & {
    approved: boolean;
  })[];
};
export type ReportVersion = { version: number; created: number } & (
  | { stage: "preliminary"; approved_by: null; data: Preliminary }
  | { stage: "reviewed"; approved_by: string; data: Reviewed }
);
type Offer = ReturnType<typeof import("../domain/opinions.ts").quote>;
export type OpinionRequest = {
  number: number;
  priceINR: number;
  consent: true;
  reason?: string;
  questions?: string;
  simulatePayment: true;
};
export type OpinionHistory = {
  entries: (CaseSummary & {
    number: number;
    fee: number;
    reviewed: number | null;
    profile: Record<string, unknown>;
  })[];
  next: (Offer & { number: number }) | null;
};
export type Case = CaseSummary & {
  opinion: null | {
    number: number;
    consentAt: number;
    reason: string;
    questions: string;
    offer: Offer;
  };
  clarifications: {
    created: number;
    answered: number | null;
    question: string;
    reply: string | null;
  }[];
  answers: Submission;
  reports: ReportVersion[];
  history: {
    actor: string;
    version: number;
    action: string;
    at: number;
    detail: unknown;
  }[];
};
export type ProductRecord = {
  id: number;
  name: string;
  brand: string;
  category: string;
  image: string;
  size: string;
  price_inr: number | null;
  verified_at: string | null;
  provenance: "fixture" | "verified";
  metadata: {
    partialIngredients: string;
    benefits: string[];
    verifiedAttributes: string[];
    sampleAttributes: string[];
  };
  sources: {
    url: string;
    retailer: string;
    price_inr: number | null;
    rating: number | null;
    rating_count: number | null;
    review_count: number | null;
    review_url: string | null;
    verified_at: string | null;
    availability: string;
    size: string | null;
    quantity: number | null;
    shipping: string | null;
    note: string | null;
  }[];
};
export interface IdentityProvider {
  verify(
    accessToken: string,
  ): Promise<{ issuer: string; subject: string; expiresAt: number }>;
}
export interface PhotoVault {
  store(
    owner: string,
    caseId: string,
    bytes: Uint8Array,
    expires: number,
  ): Promise<string>;
  remove(id: string): Promise<void>;
}
export type Transport = <T>(
  method: string,
  path: string,
  data?: unknown,
) => Promise<T>;
export function client(send: Transport) {
  const request = (id: string) => "/requests/" + encodeURIComponent(id);
  return {
    me: () => send<{ id: string; role: Role; name: string }>("GET", "/me"),
    consent: (data: Consent) => send("PUT", "/consent", data),
    draft: (data: Submission) => send("PUT", "/draft", data),
    submit: (questionnaire: Submission) =>
      send<{ id: string; version: number; report: Preliminary }>(
        "POST",
        "/requests",
        { questionnaire },
      ),
    list: () =>
      send<
        (CaseSummary & { clarificationPending: 0 | 1; opinionNumber: number })[]
      >("GET", "/requests"),
    case: (id: string) => send<Case>("GET", request(id)),
    assign: (id: string, version: number, reviewer: string) =>
      send<{ version: number }>("POST", request(id) + "/assign", {
        version,
        reviewer,
      }),
    information: (id: string, version: number, question: string) =>
      send<{ version: number }>("POST", request(id) + "/information", {
        version,
        question,
      }),
    respond: (id: string, version: number, questionnaire: Submission) =>
      send<{ version: number; report: Preliminary }>(
        "POST",
        request(id) + "/respond",
        { version, questionnaire },
      ),
    complete: (id: string, data: Feedback) =>
      send<{ version: number }>("POST", request(id) + "/complete", data),
    opinions: (id: string) =>
      send<OpinionHistory>("GET", request(id) + "/opinions"),
    requestOpinion: (id: string, data: OpinionRequest) =>
      send<
        Offer & {
          id: string;
          version: number;
          number: number;
          reviewer: string;
          status: "assigned";
        }
      >("POST", request(id) + "/opinions", data),
    clarify: (id: string, version: number, message: string) =>
      send<{ version: number }>("POST", request(id) + "/clarify", {
        version,
        message,
      }),
    reply: (id: string, version: number, message: string) =>
      send<{ version: number }>("POST", request(id) + "/reply", {
        version,
        message,
      }),
    catalog: () => send<ProductRecord[]>("GET", "/catalog"),
    preferences: (data: Preferences) => send("PUT", "/preferences", data),
    saved: (id: number, active: boolean) =>
      send(active ? "PUT" : "DELETE", "/saved/" + id),
    routine: (day: string, data: Routine) =>
      send("PUT", "/routines/" + day, data),
    checkIn: (day: string, feeling: string, notes: string) =>
      send("PUT", "/checkins/" + day, { feeling, notes }),
    notifications: () =>
      send<{ id: string; kind: string; request: string; seen: number }[]>(
        "GET",
        "/notifications",
      ),
    withdraw: () => send("DELETE", "/consent"),
    logout: () => send("POST", "/logout"),
    deleteAccount: () => send("DELETE", "/me", { confirm: "DELETE" }),
  };
}
