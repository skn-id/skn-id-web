import { useEffect, useState, type SetStateAction } from "react";
import type { Notification } from "./models";
import { notifications } from "./mock";
import { raw, write } from "./storage";

function isNotification(item: unknown): item is Notification {
  if (!item || typeof item !== "object") return false;
  const n = item as Partial<Notification>;
  return (
    typeof n.title === "string" &&
    typeof n.body === "string" &&
    typeof n.read === "boolean" &&
    typeof n.route === "string" &&
    /^[a-z]+(?:\/\d+)?$/.test(n.route)
  );
}

// Never turn an unreadable record into sample notifications or write a
// fallback over the original. The same decoder guards reviewer delivery.
export function decodeInbox(source: string | null, demo = false) {
  if (source === null)
    return { source, alerts: demo ? notifications : [], damaged: false };
  try {
    const parsed: unknown = JSON.parse(source);
    if (Array.isArray(parsed)) {
      const alerts = parsed.filter(isNotification);
      return { source, alerts, damaged: alerts.length !== parsed.length };
    }
  } catch {
    // Show a recoverable inbox even if the stored JSON was truncated.
  }
  return { source, alerts: [] as Notification[], damaged: true };
}

export function useInbox(prefix: string | null, demo: boolean) {
  const key = prefix === null ? null : "skn-" + prefix + "alerts";
  const [inbox, setInbox] = useState(() =>
    decodeInbox(key === null ? null : raw(key), demo),
  );
  useEffect(() => {
    if (key === null) return;
    const sync = (event: StorageEvent) => {
      if (event.key === key) setInbox(decodeInbox(raw(key)));
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [key]);

  function setAlerts(change: SetStateAction<Notification[]>) {
    setInbox((prev) => ({
      ...prev,
      alerts: typeof change === "function" ? change(prev.alerts) : change,
    }));
  }

  useEffect(() => {
    if (key === null || inbox.damaged) return;
    const next = JSON.stringify(inbox.alerts);
    if (next === inbox.source) return;
    const latest = raw(key);
    if (latest !== inbox.source) {
      setInbox(decodeInbox(latest));
      return;
    }
    write(key, next);
    setInbox({ ...inbox, source: next });
  }, [key, inbox]);

  function repairInbox() {
    if (key === null) return false;
    const latest = raw(key);
    if (latest !== inbox.source) {
      setInbox(decodeInbox(latest));
      return false;
    }
    try {
      const next = JSON.stringify(inbox.alerts);
      localStorage.setItem(key, next);
      setInbox(decodeInbox(next));
      return true;
    } catch {
      return false;
    }
  }

  return {
    alerts: inbox.alerts,
    setAlerts,
    inboxDamaged: inbox.damaged,
    repairInbox,
  };
}
