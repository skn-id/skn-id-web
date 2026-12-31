import {
  useEffectEvent,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { PreviewNotice } from "../config";
import { raw, useStorageIssue, retry } from "../data/storage";
import { go, useSkin } from "../state";
import { WelcomeHeader } from "./Auth";

import type { Handoff } from "./session";

const idleLimit = 30 * 60 * 1000;

// Clear in-memory answers independently of the consented sign-in transfer.
export function useTemporaryDraft(
  active: boolean,
  onClear: (expired: boolean) => void,
) {
  const clear = useEffectEvent(onClear);
  useEffect(() => {
    if (!active) return;
    let deadline = 0;
    let timer: number;
    function expire() {
      clearTimeout(timer);
      clear(true);
    }
    function refresh() {
      if (deadline && Date.now() >= deadline) return expire();
      deadline = Date.now() + idleLimit;
      clearTimeout(timer);
      timer = window.setTimeout(expire, idleLimit);
    }
    function check() {
      if (Date.now() >= deadline) expire();
    }
    // Remove answers from the document before it enters the back/forward cache.
    function hide(event: PageTransitionEvent) {
      if (event.persisted) flushSync(() => clear(false));
    }
    refresh();
    window.addEventListener("pagehide", hide);
    window.addEventListener("keydown", refresh);
    window.addEventListener("pointerdown", refresh);
    window.addEventListener("input", refresh);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pagehide", hide);
      window.removeEventListener("keydown", refresh);
      window.removeEventListener("pointerdown", refresh);
      window.removeEventListener("input", refresh);
      document.removeEventListener("visibilitychange", check);
    };
  }, [active]);
}

export function HandoffScreen({ transfer }: { transfer: Handoff }) {
  const { authenticate, draft, history, prefix, finishHandoff, update, submit, flash, user } =
    useSkin();
  const issue = useStorageIssue();
  const done = useRef(false);
  const [changed, setChanged] = useState(false);
  const [snapshot] = useState(() => raw("skn-" + prefix + "draft"));
  const submitted = !!draft.submitted;
  const existingDraft = !submitted && draft.step !== "intro";
  const conflict = !!authenticate || existingDraft || submitted || history.length > 0;

  function finish(useNew: boolean) {
    if (done.current || !user) return;
    if (
      useNew &&
      (issue ||
        raw("skn-" + prefix + "draft") !== snapshot ||
        (!authenticate && raw("skn-session") !== user.email))
    ) {
      setChanged(true);
      return;
    }
    done.current = true;
    finishHandoff();
    if (!useNew) {
      go(submitted ? "skin" : "home");
    } else if (transfer.action === "report") {
      submit(transfer.draft);
    } else {
      if (update(transfer.draft))
        flash({ success: true, text: "Questionnaire saved" });
      go("home");
    }
  }
  useLayoutEffect(() => {
    if (!conflict && !issue && !changed) finish(true);
  }, [conflict, issue, changed]);

  if (!conflict && !issue && !changed)
    return <main role="status">Preparing your profile…</main>;
  return (
    <main className="onboard">
      <WelcomeHeader />
      <PreviewNotice />
      <div className="welcome accountPrompt">
        <div className="hero" aria-hidden="true" />
        <div className="entry">
          <h1>
            {issue || changed
              ? "Your answers haven’t been added"
              : authenticate ? "Confirm your account" : existingDraft
                ? "You already have a draft"
                : "You already have a skin profile"}
          </h1>
          {issue || changed ? (
            <>
              <p role="alert">
                {changed
                  ? "This account changed in another tab. Reload to see its latest answers. Your temporary answers will be discarded."
                  : "Check site permissions and available space. Keep this tab open to retain your answers."}
              </p>
              {issue === "write" && !changed && (
                <button className="primary" onClick={retry}>
                  Retry
                </button>
              )}
              <button
                className="link demo"
                onClick={() => {
                  finishHandoff();
                  location.reload();
                }}
              >
                Discard new answers and reload
              </button>
            </>
          ) : (
            <>
              {authenticate && <p>Continue with {user?.email}? Your fictional answers will be saved in this browser for this account.</p>}
              <p>
                {existingDraft
                  ? "Using these answers will replace your saved draft."
                  : submitted || history.length ? "Using these answers starts a new questionnaire. Your previous submissions stay in History." : ""}{" "}
                Your routine won’t change.
              </p>
              <button className="primary" onClick={() => finish(true)}>
                {existingDraft ? "Replace saved draft" : "Use new answers"}
              </button>
              <button className="link demo" onClick={() => finish(false)}>
                Discard new answers
              </button>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
