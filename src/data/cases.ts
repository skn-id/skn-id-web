import { indiaDate } from "../../domain/india";
import type { User, Questionnaire, Preferences, Notification } from "./models";
import { defaults, products, user as demo } from "./mock";
import {
  type Review,
  type Direction,
  doctor,
  prelim,
  example,
} from "./reviews";
import { saveThread, type Thread, type Opinion } from "./opinions";
import { read } from "./storage";
import { decodeInbox } from "./inbox";
import { preferences } from "../onboarding/questions";
import { timing } from "./plan";
import { rankOptions } from "./engine";

export type CaseFile = {
  opinion?: Opinion;
  thread?: Thread;
  key?: string;
  clarification?: boolean;
  user: User;
  prefix: string;
  answers: Questionnaire;
  review: Review;
  prefs: Preferences;
};
export function cases(): CaseFile[] {
  return Object.keys(localStorage)
    .filter((k) => k.startsWith("skn-account-"))
    .flatMap<CaseFile>((key) => {
      const account = read<User | null>(key.slice(4), null);
      if (!account?.email) return [];
      const user = { id: account.id, name: account.name, email: account.email };
      const prefix =
        user.email === demo.email ? "" : (user.id || user.email) + "-";
      const answers = read<Questionnaire | null>(prefix + "draft", null),
        review = read<Review | null>(prefix + "review", null);
      const extra: CaseFile[] = [];
      for (const name of Object.keys(localStorage).filter((n) =>
        n.startsWith("skn-" + prefix + "opinions-"),
      )) {
        const key = name.slice(4),
          thread = read<Thread | null>(key, null);
        if (!thread) continue;
        for (const opinion of thread.opinions) {
          const clarification = opinion.clarifications.some((c) => !c.answer);
          if (opinion.number > 1 || clarification)
            extra.push({
              user,
              prefix,
              key,
              thread,
              opinion,
              clarification,
              answers: thread.answers,
              review: opinion.review,
              prefs: opinion.prefs ?? thread.prefs,
            });
        }
      }
      if (!answers?.submitted || !answers.consent || !review) return extra;
      return [
        ...extra,
        {
          user,
          prefix,
          answers,
          review,
          prefs: read(prefix + "prefs", defaults),
        },
      ];
    })
    .sort(
      (a, b) =>
        Date.parse(b.answers.submitted!) - Date.parse(a.answers.submitted!),
    );
}
export const channelName = (file: CaseFile) =>
  "skn-preview-" + file.prefix + file.answers.submitted;
export function loadFixtures() {
  const fixtures: [string, Questionnaire["answers"]][] = [
    [
      "Isha",
      {
        skin: "Oily",
        concerns: ["Acne", "Excess oil"],
        notes: "I prefer a short routine on workdays.",
      },
    ],
    [
      "Dev",
      {
        skin: "Dry or tight",
        concerns: ["Dryness", "Redness"],
        sensitive: "Frequent irritation",
        health: ["Prescription treatments"],
        treatment: "Sample prescription cream",
        notes: "Please check my existing evening routine.",
      },
    ],
  ];
  for (const [name, overrides] of fixtures) {
    const email = name.toLowerCase() + ".demo@example.com";
    if (localStorage.getItem("skn-account-" + email)) continue;
    const id = crypto.randomUUID(),
      key = "skn-" + id + "-";
    const answers: Questionnaire = {
      ...example,
      submitted: new Date().toISOString(),
      answers: {
        ...example.answers,
        ...overrides,
      },
    };
    const prefs = preferences(answers);
    localStorage.setItem(key + "draft", JSON.stringify(answers));
    localStorage.setItem(
      key + "review",
      JSON.stringify(prelim(answers, prefs)),
    );
    localStorage.setItem(key + "prefs", JSON.stringify(prefs));
    localStorage.setItem(
      "skn-account-" + email,
      JSON.stringify({ id, email, name }),
    );
  }
}
export function initialSteps(file: CaseFile) {
  const { candidates, slots } = rankOptions(file.answers, file.prefs);
  return slots.map((category) => {
    const product = candidates.find(
      (p) => p.category === category && file.review.ids.includes(p.id),
    );
    return {
      category,
      id: product?.id ?? -1,
      when: product
        ? timing(product, file.review).times.join("/")
        : category === "Sunscreen"
          ? "AM"
          : "AM/PM",
      how: product ? timing(product, file.review).how : "",
      precaution: "",
    };
  });
}
export function decision(
  file: CaseFile,
  steps: Direction[],
  note: string,
  guidance: string,
  request: string,
): Review {
  const { review } = file,
    stamp = {
      reviewer: file.opinion?.clinician ?? doctor.name,
      submittedAt: new Date().toISOString(),
      caseVersion: file.answers.submitted,
    };
  if (request)
    return { ...review, ...stamp, status: "Information requested", request };
  const approved = steps.filter((s) => s.id >= 0);
  const ids = approved.map((s) => s.id);
  const removed = review.ids.filter((id) => !ids.includes(id));
  const changes: string[] = [];
  for (const id of removed) {
    const old = products[id],
      next = approved.find((s) => s.category === old.category);
    changes.push(
      next
        ? "Replaced " + old.name + " with " + products[next.id].name + "."
        : "Removed " + old.name + ".",
    );
  }
  for (const s of approved) {
    const product = products[s.id],
      old = timing(product, review);
    if (
      !review.ids.includes(s.id) ||
      old.times.join("/") !== s.when ||
      s.how !== old.how ||
      s.precaution
    )
      changes.push(
        product.name +
          " · " +
          s.when +
          ". " +
          s.how +
          (s.precaution ? " " + s.precaution : ""),
      );
  }
  return {
    ...review,
    ...stamp,
    request: undefined,
    status: "Reviewed",
    date: indiaDate(Date.now()),
    originalIds: review.ids,
    ids,
    removed,
    slots: approved.map((s) => s.category),
    directions: approved,
    note,
    guidance,
    changes: changes.length ? changes : ["No product or schedule changes."],
    reduced: approved.some((s) => s.when === "Alternate PM"),
  };
}
export function publish(file: CaseFile, result: Review, reply?: string) {
  const independent = file.opinion && file.thread && file.key;

  const current = cases().find((c) => !c.opinion && c.prefix === file.prefix);
  if (
    !independent &&
    (!current ||
      JSON.stringify([current.answers, current.review, current.prefs]) !==
        JSON.stringify([file.answers, file.review, file.prefs]))
  )
    throw Error(
      "This case changed. Return to the queue and reopen it before submitting.",
    );
  const valid = rankOptions(file.answers, file.prefs).candidates;
  if (
    !reply &&
    !result.request &&
    result.ids.some((id) => !valid.some((p) => p.id === id))
  )
    throw Error("An option no longer matches the case. Reopen the review.");
  const alert: Notification = {
    title: result.request
      ? "More information requested"
      : "Your reviewed SKN ID is ready",
    body:
      result.request ||
      "Read the simulated review and see your updated routine.",
    route: "skin",
    read: false,
  };
  if (file.opinion) {
    alert.route = "review";
    alert.title = reply
      ? "Your clarification is ready"
      : result.request
        ? "Your reviewer has a question"
        : "Opinion " + file.opinion.number + " is ready";
    alert.body =
      result.request ||
      "Read " +
        file.opinion.clinician +
        "’s response. Your routine is unchanged.";
    if (
      file.answers.submitted !==
      read<Questionnaire[]>(file.prefix + "history", [])[0]?.submitted
    )
      alert.route = "history";
  }
  const key = "skn-" + file.prefix;
  const old = localStorage.getItem(key + "alerts");
  const inbox = decodeInbox(old);
  try {
    if (!inbox.damaged) {
      localStorage.setItem(
        key + "alerts",
        JSON.stringify([alert, ...inbox.alerts].slice(0, 40)),
      );
    }
    if (file.thread && file.opinion && file.key) {
      const next = structuredClone(file.thread),
        entry = next.opinions[file.opinion.number - 1];
      if (reply) {
        const ticket = entry.clarifications.find((c) => !c.answer);
        if (!ticket) throw Error();
        ticket.answer = reply;
        ticket.answered = new Date().toISOString();
      } else entry.review = result;
      saveThread(file.key, file.thread, next);
    } else localStorage.setItem(key + "review", JSON.stringify(result));
  } catch {
    if (!inbox.damaged) {
      if (old !== null) localStorage.setItem(key + "alerts", old);
      else localStorage.removeItem(key + "alerts");
    }
    throw Error(
      "Could not save the review. Free up space and reopen the case.",
    );
  }
  return !inbox.damaged;
}
