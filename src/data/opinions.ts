import { useSyncExternalStore } from "react";
import { doctor, prelim, type Review } from "./reviews";
import type { Preferences, Questionnaire } from "./models";
import { quote } from "../../domain/opinions";
import { read } from "./storage";

export type Opinion = {
  prefs?: Preferences;
  review: Review;
  number: number;
  clinician: string;
  requested: string;
  fee: number;
  consentAt?: string;
  reason?: string;
  questions?: string;
  messages: { question: string; answer: string }[];
  clarifications: {
    question: string;
    answer?: string;
    date: string;
    answered?: string;
  }[];
};
export type Thread = {
  answers: Questionnaire;
  prefs: Preferences;
  opinions: Opinion[];
};
export function clinician(n: number) {
  const names = [
    "Dr Ananya Rao",
    "Dr Kabir Shah",
    "Dr Nisha Patel",
    "Dr Riya Sen",
    "Dr Aarav Das",
  ];
  return n === 1 ? doctor.name : (names[n - 2] ?? "Preview dermatologist " + n);
}
export const titleOf = (n: number) =>
  n === 1 ? "Initial review" : n === 2 ? "Second opinion" : "Opinion " + n;
export const keyOf = (prefix: string, stamp: string) =>
  prefix + "opinions-" + stamp;
export function original(
  answers: Questionnaire,
  prefs: Preferences,
  review: Review,
): Thread {
  return {
    answers,
    prefs,
    opinions: [
      {
        number: 1,
        review,
        clinician: doctor.name,
        requested: answers.submitted!,
        fee: 0,
        messages: [],
        clarifications: [],
      },
    ],
  };
}
export function request(
  thread: Thread,
  reason: string,
  questions: string,
  consent: boolean,
  prefs: Preferences,
) {
  if (!consent || thread.opinions.some((o) => o.review.status !== "Reviewed"))
    throw Error(
      "Finish the current review and confirm sharing before continuing.",
    );
  const number = thread.opinions.length + 1,
    requested = new Date().toISOString();
  const next: Opinion = {
    prefs,
    number,
    clinician: clinician(number),
    requested,
    fee: quote(number).priceINR,
    reason,
    questions,
    consentAt: requested,
    review: prelim(thread.answers, prefs),
    messages: [],
    clarifications: [],
  };

  thread.opinions.push(next);
}
export function saveThread(key: string, expected: Thread | null, next: Thread) {
  if (JSON.stringify(read(key, null)) !== JSON.stringify(expected))
    throw Error("This report changed. Reopen it before continuing.");
  localStorage.setItem("skn-" + key, JSON.stringify(next));
  window.dispatchEvent(new Event("opinions"));
}
export function useThread(key: string) {
  const value = useSyncExternalStore(subscribe, () => {
    try {
      return localStorage.getItem("skn-" + key);
    } catch {
      return null;
    }
  });
  try {
    return (value ? JSON.parse(value) : null) as Thread | null;
  } catch {
    return null;
  }
}
function subscribe(fn: () => void) {
  window.addEventListener("storage", fn);
  window.addEventListener("opinions", fn);
  return () => {
    window.removeEventListener("storage", fn);
    window.removeEventListener("opinions", fn);
  };
}
