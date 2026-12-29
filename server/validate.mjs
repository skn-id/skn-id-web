import { core, details, exclusive, valid } from "../domain/questions.ts";
import { products, attributes } from "../domain/mock.ts";
export class ApiError extends Error {
  constructor(status, code) {
    super(code);
    this.status = status;
  }
}
export function ensure(ok, status = 422, code = "invalid_input") {
  if (!ok) throw new ApiError(status, code);
}
export const object = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value);
export function fields(value, names) {
  ensure(object(value) && Object.keys(value).every((k) => names.includes(k)));
}
export const string = (v, max = 2000) =>
  typeof v === "string" && v.length <= max;
export const text = (v, max) => string(v, max) && !!v.trim();
export const product = (id) => Number.isSafeInteger(id) && !!products[id];
export function prefs(v) {
  fields(v, ["min", "max", "attributes", "avoid"]);
  ensure(
    Number.isSafeInteger(v.min) &&
      Number.isSafeInteger(v.max) &&
      v.min >= 0 &&
      v.max >= Math.max(1, v.min) &&
      v.max <= 1000000 &&
      Array.isArray(v.attributes) &&
      v.attributes.length <= attributes.length &&
      v.attributes.every((x) => attributes.includes(x)) &&
      string(v.avoid, 500),
  );
  return v;
}
export function questionnaire(input, partial = false) {
  fields(input, ["answers", "confirmedAllergies", "step"]);
  const { answers: a, confirmedAllergies = [] } = input;
  ensure(
    object(a) &&
      Array.isArray(confirmedAllergies) &&
      confirmedAllergies.length <= 6,
  );
  const q = {
    answers: a,
    confirmedAllergies,
    consent: true,
    completed: [],
    step: input.step ?? "review",
    version: 2,
  };
  ensure(
    [...core.map((x) => x.id), "notes", "photo", "review", "intro"].includes(
      q.step,
    ),
  );
  const keys = ["notes"];
  for (const item of core) {
    const v = a[item.id];
    keys.push(item.id);
    if (partial && v === undefined) continue;
    const list = item.multiple ? v : [v];
    ensure(
      Array.isArray(list) &&
        new Set(list).size === list.length &&
        list.every((x) => item.options.includes(x)) &&
        !(list.length > 1 && list.some((x) => exclusive.includes(x))),
    );
    const custom = details(q, item.id).map(([k]) => k);
    keys.push(...custom);
    ensure(custom.every((k) => a[k] === undefined || string(a[k])));
    if (!partial) ensure(valid(q, item));
  }
  fields(a, keys);
  ensure(a.notes === undefined || string(a.notes));
  ensure(
    confirmedAllergies.every(
      (x) => a.allergies?.includes(x) && !exclusive.includes(x),
    ),
  );
  ensure(
    !a.age || !["Under 18", "Prefer not to say"].includes(a.age),
    403,
    "adult_eligibility_required",
  );
  return q;
}
export function routine(v) {
  fields(v, ["AM", "PM"]);
  for (const t of ["AM", "PM"]) {
    const steps = v[t];
    ensure(Array.isArray(steps) && steps.length <= 10);
    const categories = new Set();
    for (const s of steps) {
      fields(s, ["id", "done", "alternateFrom"]);
      ensure(
        product(s.id) &&
          typeof s.done === "boolean" &&
          (!s.alternateFrom || day(s.alternateFrom)),
      );
      const c = products[s.id].category;
      ensure(!categories.has(c) && !(c === "Sunscreen" && t === "PM"));
      categories.add(c);
    }
  }
}
export function day(s) {
  return (
    string(s, 10) &&
    /^\d{4}-\d\d-\d\d$/.test(s) &&
    Number.isFinite(Date.parse(s)) &&
    new Date(s).toISOString().startsWith(s)
  );
}
export function feedback(v, report) {
  fields(v, ["version", "steps", "note", "guidance"]);
  ensure(
    text(v.note) &&
      string(v.guidance) &&
      Array.isArray(v.steps) &&
      v.steps.length <= 4,
  );
  const categories = new Set();
  for (const s of v.steps) {
    fields(s, ["id", "category", "when", "how", "precaution"]);
    ensure(
      report.alternatives.some(
        (p) => p.id === s.id && p.category === s.category,
      ) && !categories.has(s.category),
    );
    ensure(text(s.how, 800) && string(s.precaution, 800));
    const times =
      s.category === "Sunscreen"
        ? ["AM"]
        : s.category === "Serum"
          ? ["AM", "PM", "Alternate PM"]
          : ["AM", "PM", "AM/PM"];
    ensure(times.includes(s.when));
    categories.add(s.category);
  }
}
