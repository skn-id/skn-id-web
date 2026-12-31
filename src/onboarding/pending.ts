import type { Handoff } from "./session";

// A draft may cross an auth redirect only after explicit consent.
// Keep it in this tab, never in a URL, OAuth metadata or shared account storage.
const key = "skn-pending-questionnaire-v1";
const lifetime = 30 * 60 * 1000;
type Pending = { transfer: Handoff; expires: number; email: string; owner?: string };
let timer: number | undefined;
export function forgetPending() {
  clearTimeout(timer);
  sessionStorage.removeItem(key);
}
function put(record: Pending) {
  sessionStorage.setItem(key, JSON.stringify(record));
  clearTimeout(timer);
  timer = window.setTimeout(forgetPending, Math.max(0,record.expires-Date.now()));
}
export function remember(transfer: Handoff | null, email: string) {
  if (!transfer) return forgetPending();
  put({transfer, email: email.trim().toLowerCase(), expires: Date.now()+lifetime});
}
export function pendingFor(owner?: string, email?: string): Handoff | null {
  try {
    const saved = sessionStorage.getItem(key);
    if (!saved) return null;
    const record: Pending = JSON.parse(saved);
    if (record.expires > Date.now() && (!record.owner || record.owner === owner) &&
        (!owner || !record.email || record.email === email?.toLowerCase())) {
      put({...record,owner});
      return record.transfer;
    }
    forgetPending();
  } catch { return null; }
  return null;
}
