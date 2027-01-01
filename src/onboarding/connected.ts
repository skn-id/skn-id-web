import { createClient } from "@supabase/supabase-js";
import { useEffect, useRef, useState } from "react";
import type { User } from "../data/models";
import { remember, pendingFor, forgetPending } from "./pending";
import type { Handoff } from "./session";

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
export const connected = Boolean(url && key?.startsWith("sb_publishable_"));
const callback = new URL(location.href);
const returned = callback.searchParams.has("code") || callback.searchParams.has("error") || callback.hash.includes("error=");
const failed = "Sign-in didn’t finish. Try Google again or request a new email in this browser.";
const endpoint = location.origin + "/";
const here = !import.meta.env.VITE_LOGIN_ORIGIN || location.origin === import.meta.env.VITE_LOGIN_ORIGIN;
const db = connected && here ? createClient(url, key, {
  auth: { flowType: "pkce", storageKey: "skn-main-auth-" + new URL(url).hostname },
}) : null;

export function useConnectedSession() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [handoff, setHandoff] = useState<Handoff | null>(null);
  const [resume,setResume] = useState<Handoff | null>(null);
  const pending = useRef(false);
  const [otherTab, setOtherTab] = useState(false);
  const current = useRef("");
  const generation = useRef(0);

  useEffect(() => {
    const auth = db!.auth;
    let alive = true;
    // Only signal that the originating tab has the answers. No answers or tokens cross tabs.
    const channel = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel("skn-login-progress") : null;
    let requested = false;
    function announce() {
      if (current.current && pendingFor(current.current, authEmail))
        channel?.postMessage({ready:true});
    }
    let authEmail = "";
    channel?.addEventListener("message", ({data: msg}) => {
      if (msg?.ask) {requested = true; announce();}
      if (msg?.ready && current.current && returned) setOtherTab(true);
    });
    async function restore(initial: boolean) {
      const ticket = ++generation.current;
      try {
        const init = await auth.initialize();
        if (initial && returned) history.replaceState(null, "", "/#signin");
        if (initial && (init.error || callback.searchParams.has("error") || callback.hash.includes("error="))) throw Error();
        const result = await auth.getSession();
        if (!result.data.session) {
          if (result.error || (initial && returned)) throw Error();
          const saved = pendingFor();
          if (saved) {
            pending.current = true;
            setResume(saved);
            history.replaceState(null, "", "/#signin");
          }
          return;
        }
        const { data: { user: verified } } = await auth.getUser();
        if (!verified?.email) throw Error();
        const { data: profile } = await db!.from("profiles").select("display_name").eq("user_id", verified.id).maybeSingle();
        if (!alive || ticket !== generation.current) return;
        authEmail = verified.email;
        const transfer = pendingFor(verified.id,verified.email);
        pending.current = false;
        current.current = verified.id;
        const name = profile?.display_name || verified.user_metadata?.full_name || verified.email.split("@")[0];
        if (returned || transfer || ["", "#signin", "#create"].includes(location.hash)) {
          history.replaceState(null, "", "/#home");
        }
        if (initial && returned && !transfer) channel?.postMessage({ask:true});
        if (transfer && requested) announce();
        setResume(null);
        setHandoff(transfer);
        setError("");
        setUser({ id: verified.id, email: verified.email, name: String(name) });
      } catch {
        if (!alive || ticket !== generation.current) return;
        if (initial) {
          setResume(pendingFor());
          history.replaceState(null, "", "/#signin");
        }
        setError(failed);
      } finally {
        if (alive && ticket === generation.current) setLoading(false);
      }
    }
    const { data } = auth.onAuthStateChange((event, session) => {
      if (current.current && (event === "SIGNED_OUT" || (session && session.user.id !== current.current))) {
        generation.current++;
        current.current = "";
        pending.current = false;
        forgetPending();
        setHandoff(null);
        setUser(null);
        history.replaceState(null, "", "/#signin");
        location.reload();
      } else if (event === "SIGNED_IN" && pending.current && !current.current) {
        // Supabase broadcasts sign-ins across tabs. Leave its auth lock before getUser.
        setTimeout(() => { if (alive && pending.current) void restore(false); }, 0);
      }
    });
    void restore(true);
    return () => { alive = false; channel?.close(); data.subscription.unsubscribe(); };
  }, []);

  async function authenticate(method: "google" | "email" | "code", email: string, code: string, transfer: () => Handoff | null) {
    pending.current = true;
    setError("");
    try {
      remember(transfer(),method === "google" ? "" : email);
    } catch {
      pending.current = false;
      forgetPending();
      return "Your browser couldn’t save sign-in progress. Allow site storage and try again in this tab.";
    }
    try {
      if (method === "google") {
        const {error} = await db!.auth.signInWithOAuth({provider:"google",options:{redirectTo:endpoint}});
        if (error) throw error;
      } else if (method === "email") {
        const {error} = await db!.auth.signInWithOtp({email,options:{emailRedirectTo:endpoint}});
        if (error) throw error;
      } else {
        const {error} = await db!.auth.verifyOtp({email,token:code,type:"email"});
        if (error) throw error;
      }
      return "";
    } catch (err) {
      if (method !== "code") { pending.current = false; forgetPending(); }
      return method === "code" ? "That code is invalid or expired. Try the latest email." : failed;
    }
  }
  async function signOut() {
    const {error} = await db!.auth.signOut({scope:"local"});
    if (error) window.alert("Unable to sign out. Please try again.");
  }
  async function edit(name: string) {
    if (!name || !user?.id) return "Enter your name.";
    const {error} = await db!.from("profiles").upsert({display_name:name},{onConflict:"user_id"});
    if(error)return "Could not update your profile. Please retry.";
    setUser({...user,name});
    return "";
  }
  return {user,resume,otherTab,loading,error,authenticate,edit,signOut,handoff,sessionEnded:false,
    finishHandoff:()=>{forgetPending();setHandoff(null)},enter:()=>"Use Google or email.",remove:()=>{},
    cancelLogin:()=>{pending.current=false;forgetPending();}};
}
