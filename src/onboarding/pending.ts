import type { Handoff } from "./session";
import { core, questions, valid } from "./questions";

// Only a consented handoff may cross a redirect, and only in the originating tab.
const key = "skn-pending-questionnaire-v1";
const lifetime = 30 * 60 * 1000;
type Pending = { transfer: Handoff; expires: number; email: string; owner?: string };
let timer: number | undefined;

function strings(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(item => typeof item === "string");
}

// Never render a malformed transfer or use it to replace a saved questionnaire.
function usable(record: Pending | null): record is Pending {
  const now = Date.now();
  if (!record || !Number.isFinite(record.expires) || record.expires <= now ||
      record.expires > now + lifetime || typeof record.email !== "string" ||
      (record.owner !== undefined && typeof record.owner !== "string")) return false;
  const { draft, action } = record.transfer ?? {};
  if (!draft || draft.version !== 2 || draft.submitted || !strings(draft.completed) ||
      !questions.some(q => q.id === draft.step && q.id !== "photo") ||
      (draft.confirmedAllergies !== undefined && !strings(draft.confirmedAllergies)) ||
      !draft.answers || typeof draft.answers !== "object" || Array.isArray(draft.answers) ||
      !Object.values(draft.answers).every(value => typeof value === "string" || strings(value)))
    return false;
  if (action === "save") return draft.consent === false;
  return action === "report" && draft.consent === true && draft.step === "review" &&
    core.every(item => item.optional || valid(draft,item));
}

export function forgetPending() {
  clearTimeout(timer);
  try {
    sessionStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}
function put(record: Pending) {
  sessionStorage.setItem(key, JSON.stringify(record));
  clearTimeout(timer);
  timer = window.setTimeout(forgetPending, Math.max(0,record.expires-Date.now()));
}
export function remember(transfer: Handoff | null, email: string) {
  if (!transfer) {
    if (!forgetPending()) throw new Error("Tab storage unavailable");
    return;
  }
  put({transfer, email: email.trim().toLowerCase(), expires: Date.now()+lifetime});
}
export function pendingFor(owner?: string, email?: string): Handoff | null {
  try {
    const saved = sessionStorage.getItem(key);
    if (saved === null) return null;
    const record: Pending = JSON.parse(saved);
    if (usable(record) && (record.owner === undefined || record.owner === owner) &&
        (!owner || !record.email || record.email === email?.toLowerCase())) {
      put({...record,owner});
      return record.transfer;
    }
  } catch {
    // Invalid JSON and blocked storage must not trap the sign-in form.
  }
  forgetPending();
  return null;
}
