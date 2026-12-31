import { connected, useConnectedSession } from "./connected";
import { mobileIN } from "../../domain/india";
import { raw, read, write, removeAccountData } from "../data/storage";
import { useLayoutEffect, useState } from "react";
import { flushSync } from "react-dom";
import type { Questionnaire, User } from "../data/models";
import { user as sample } from "../data/mock";
export type Handoff = { draft: Questionnaire; action: "save" | "report" };
const key = "skn-session";
// A replaced tab must not inherit a different profile on reload.
const lock = "skn-session-ended";
function locked() {
  try {
    return sessionStorage.getItem(lock) === "1";
  } catch {
    return true;
  }
}
function account(email: string): User | null {
  return (
    read<User | null>("account-" + email, null) ??
    (email === sample.email ? sample : null)
  );
}
function useDemoSession() {
  // Only an explicit, consented authentication attempt can cross the account boundary.
  const [handoff, setHandoff] = useState<Handoff | null>(null);
  const [sessionEnded, setEnded] = useState(locked);
  const [user, setUser] = useState(() =>
    sessionEnded ? null : account(raw(key) || ""),
  );
  useLayoutEffect(() => {
    if (!user) return;
    const { email: activeEmail, id: activeId } = user;
    const profileKey = "skn-account-" + activeEmail;
    // Invalidate this view only. A different account may now own the shared
    // session. Never sign that account out or adopt it in this open view.
    function expire() {
      try {
        sessionStorage.setItem(lock, "1");
      } catch {
        /* Still unmount immediately. */
      }
      location.replace("#signin");
      flushSync(() => {
        setHandoff(null);
        setEnded(true);
        setUser(null);
      });
    }
    function recheck() {
      try {
        const email = localStorage.getItem(key);
        if (email === activeEmail) {
          const record = JSON.parse(localStorage.getItem(profileKey) ?? "null");
          if (record?.email === email && record.id === activeId) return;
        }
      } catch {
        // A suspended tab must not restore a profile it can no longer verify.
      }
      expire();
    }
    function sync(event: StorageEvent) {
      if (event.storageArea !== window.localStorage) return;
      if (
        event.key === null ||
        (event.key === key && event.newValue !== activeEmail) ||
        (event.key === profileKey && !event.newValue)
      )
        expire();
      else if (event.key === profileKey) recheck();
    }
    function resume() {
      if (!document.hidden) recheck();
    }
    function hide(event: PageTransitionEvent) {
      if (event.persisted)
        document.documentElement.classList.add("sessionSuspended");
    }
    function restore() {
      recheck();
      document.documentElement.classList.remove("sessionSuspended");
    }
    window.addEventListener("storage", sync);
    window.addEventListener("focus", resume);
    document.addEventListener("visibilitychange", resume);
    window.addEventListener("pagehide", hide);
    window.addEventListener("pageshow", restore);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("focus", resume);
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("pagehide", hide);
      window.removeEventListener("pageshow", restore);
      document.documentElement.classList.remove("sessionSuspended");
    };
  }, [user]);
  function login(found: User) {
    try {
      sessionStorage.removeItem(lock);
    } catch {
      /* This tab stays temporary. */
    }
    setEnded(false);
    write(key, found.email);
    write("skn-account-" + found.email, JSON.stringify(found));
    setUser(found);
  }
  function enter(email: string, name?: string, transfer?: Handoff) {
    let found = account(email);
    if (name) {
      if (found) return "This account already exists. Sign in to continue.";
      found = { name, email, id: crypto.randomUUID() };
    }
    if (!found)
      return "We couldn’t find that account on this device. Create one to get started.";
    setHandoff(transfer ?? null);
    location.hash = transfer ? "home" : name ? "intro" : "home";
    login(found);
    return "";
  }
  function edit(name: string, email: string, phone: string) {
    const mobile = mobileIN(phone);
    if (mobile === null)
      return "Enter a 10-digit Indian mobile number, with or without +91.";
    if (!user || !name || !/^[a-z0-9._+-]+@example\.com$/.test(email))
      return "Enter your name and an @example.com email address.";
    if (email !== user.email && account(email))
      return "This address is already in use.";
    if (user.email === sample.email && email !== user.email)
      return "The email address cannot be changed.";
    const found = {
      name,
      email,
      mobile: mobile || undefined,
      id: user.id || user.email,
    };
    if (email !== user.email) {
      try {
        localStorage.setItem("skn-account-" + email, JSON.stringify(found));
      } catch {
        return "Free up space and try saving your address again.";
      }
      write("skn-account-" + user.email, null);
    }
    login(found);
    return "";
  }
  function signOut() {
    setHandoff(null);
    write(key, null);
    location.hash = "signin";
    setUser(null);
  }
  function remove() {
    if (!user) return;
    const demo = user.email === sample.email;
    const prefix = "skn-" + (user.id || user.email) + "-";
    removeAccountData((k) =>
      demo
        ? /^skn-(opinions-.*|saved|choices|prefs|routine-.*|alerts|draft|tracker|history|review|settings|reminder|reminders-offered)$/.test(
            k,
          )
        : k.startsWith(prefix),
    );
    write("skn-account-" + user.email, null);
    signOut();
  }
  return {
    resume:null,otherTab:false,loading:false,error:"",authenticate:null,cancelLogin:()=>{},
    user,
    enter,
    edit,
    signOut,
    remove,
    sessionEnded,
    handoff,
    finishHandoff: () => setHandoff(null),
  };
}

export const useSession = connected ? useConnectedSession : useDemoSession;
