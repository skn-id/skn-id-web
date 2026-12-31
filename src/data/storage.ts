import { useState, useEffect, useSyncExternalStore } from "react";

// Keep the latest unsaved value for each key until storage becomes writable again.
const queued = new Map<string, string | null>();
const damaged = new Set<string>();
const listeners = new Set<() => void>();
function emit() {
  listeners.forEach((fn) => fn());
}
function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
export function useStorageIssue() {
  return useSyncExternalStore(subscribe, () =>
    damaged.size ? "read" : queued.size ? "write" : "",
  );
}
export function raw(key: string) {
  if (queued.has(key)) return queued.get(key) ?? null;
  try {
    return localStorage.getItem(key);
  } catch {
    damaged.add(key);
    return null;
  }
}
export function write(key: string, value: string | null) {
  if (damaged.has(key)) return false;
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
    if (queued.delete(key)) emit();
    return true;
  } catch {
    queued.set(key, value);
    emit();
    return false;
  }
}
export function retry() {
  for (const [key, value] of queued) write(key, value);
}
export function read<T>(key: string, fallback: T): T {
  const name = "skn-" + key;
  try {
    return JSON.parse(raw(name) ?? "null") ?? fallback;
  } catch {
    damaged.add(name);
    return fallback;
  }
}
// A null key is an unsigned session. Never read or persist account state for it.
export function useStored<T>(key: string | null, initial: T) {
  const [value, set] = useState<T>(() =>
    key === null ? initial : read(key, initial),
  );
  useEffect(() => {
    if (key !== null) write("skn-" + key, JSON.stringify(value));
  }, [value, key]);
  return [value, set] as const;
}
export function removeAccountData(matches: (key: string) => boolean) {
  try {
    for (const key of new Set([...Object.keys(localStorage), ...queued.keys()]))
      if (matches(key)) {
        damaged.delete(key);
        write(key, null);
      }
    emit();
  } catch {
    damaged.add("storage");
    emit();
  }
}
