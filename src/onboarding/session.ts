import { mobileIN } from "../../domain/india";
import { raw, read, write, removeAccountData } from "../data/storage";
import { useState } from "react";
import type { User } from "../data/models";
import { user as sample } from "../data/mock";
const key = "skn-session";
function account(email: string): User | null {
  return (
    read<User | null>("account-" + email, null) ??
    (email === sample.email ? sample : null)
  );
}
export function useSession() {
  const [user, setUser] = useState(() => account(raw(key) || ""));
  function login(found: User) {
    write(key, found.email);
    write("skn-account-" + found.email, JSON.stringify(found));
    setUser(found);
  }
  function enter(email: string, name?: string) {
    let found = account(email);
    if (name) {
      if (found) return "This account already exists. Sign in to continue.";
      found = { name, email, id: crypto.randomUUID() };
    }
    if (!found)
      return "We couldn’t find that account on this device. Create one to get started.";
    location.hash = name ? "intro" : "home";
    login(found);
    return "";
  }
  function edit(name: string, email: string, phone: string) {
    const mobile = mobileIN(phone);
    if (mobile === null)
      return "Enter a 10-digit Indian mobile number, with or without +91.";
    if (!user || !name || !/^[a-z0-9._+-]+@example\.com$/.test(email))
      return "Use a name and a fictional @example.com address.";
    if (email !== user.email && account(email))
      return "This address is already in use.";
    if (user.email === sample.email && email !== user.email)
      return "This example uses a fixed email.";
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
        ? /^skn-(opinions-.*|saved|choices|prefs|routine-.*|alerts|draft|tracker|history|review|settings|reminder)$/.test(
            k,
          )
        : k.startsWith(prefix),
    );
    write("skn-account-" + user.email, null);
    signOut();
  }
  return { user, enter, edit, signOut, remove };
}
