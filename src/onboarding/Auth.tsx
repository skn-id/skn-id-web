import { Wordmark } from "../brand/Wordmark";
import { PreviewNotice } from "../config";
import { useRef, useState } from "react";
import { Sun, Moon } from "lucide-react";
import { useSkin } from "../state";
import { user as sample } from "../data/mock";
export function Theme() {
  const { theme, toggleTheme } = useSkin();
  return (
    <button
      className="icon"
      aria-label={
        "Switch to " + (theme === "dark" ? "light" : "dark") + " theme"
      }
      onClick={toggleTheme}
    >
      {theme === "dark" ? <Sun /> : <Moon />}
    </button>
  );
}
export function Brand() {
  return <span className="logo"><Wordmark /></span>;
}
export function WelcomeHeader() {
  const { signOut, user } = useSkin();
  return (
    <header>
      <Brand />
      <div className="tools">
        {user && (
          <button className="link" onClick={signOut}>
            Sign out
          </button>
        )}
        <Theme />
      </div>
    </header>
  );
}
export function Auth() {
  const { route, enter, sessionEnded, draft, intent } = useSkin();
  const temporary = draft.step !== "intro";
  const report = intent === "report";
  const busy = useRef(false);
  const create = route !== "signin";
  const [error, setError] = useState("");
  const swap = (
    <p className="swap">
      {create ? "Already have an account?" : "New to skn id?"}{" "}
      <a onClick={() => setError("")} href={create ? "#signin" : "#create"}>
        {create ? "Sign in" : "Create account"}
      </a>
    </p>
  );
  return (
    <main className="onboard">
      <WelcomeHeader />
      <PreviewNotice />
      <div className={temporary ? "welcome accountPrompt" : "welcome"}>
        <div className="hero">
          <h2>
            Skincare that
            <br />
            gets you
          </h2>
        </div>
        <form
          className="entry"
          key={route}
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            const email = String(data.get("email")).trim().toLowerCase();
            const name = create ? String(data.get("name")).trim() : undefined;
            if (create && !name)
              return setError("Enter a name for your profile.");
            if (!/^[a-z0-9._+-]+@example\.com$/.test(email))
              return setError(
                "Use a fictional address ending in @example.com.",
              );
            if (temporary && !data.has("associate"))
              return setError("Please confirm before saving your answers.");
            if (busy.current) return;
            busy.current = true;
            const message = enter(
              email,
              name,
              temporary
                ? {
                    draft: { ...draft, consent: report },
                    action: intent,
                  }
                : undefined,
            );
            if (message) busy.current = false;
            setError(message);
          }}
        >
          <h1>
            {temporary
              ? report
                ? "Your answers are ready"
                : "Save your progress"
              : create
                ? "Create your account"
                : "Welcome back"}
          </h1>
          {temporary ? (
            <>
              <p>
                {create ? "Create an account" : "Sign in"} to save your profile,
                see personalised recommendations, get a free simulated
                dermatologist review and track your routine.
              </p>
              {swap}
            </>
          ) : (
            <p role={sessionEnded && !create ? "status" : undefined}>
              {sessionEnded && !create
                ? "Your session ended. Sign in again to continue."
                : create
                  ? "Start your free skn id with a few questions about your skin."
                  : "Use the email you signed up with on this device."}
            </p>
          )}
          {create && (
            <label>
              First name
              <input
                name="name"
                autoComplete="off"
                placeholder="Mira"
                maxLength={32}
                required
              />
            </label>
          )}
          <label>
            Email address
            <input
              name="email"
              type="email"
              autoComplete="off"
              placeholder="mira@example.com"
              required
            />
          </label>
          <p className="hint">Use a fictional @example.com address.</p>
          {temporary && (
            <label className="consent">
              <input name="associate" type="checkbox" required />
              {report
                ? "I agree to save these fictional answers to this account and use them for my report and simulated review."
                : "I agree to save these fictional answers as a draft on this account."}
            </label>
          )}
          {error && <p role="alert">{error}</p>}
          <button className="primary">
            {create ? "Create account" : "Sign in"}
          </button>
          {!temporary && swap}
          {temporary ? (
            <>
              <a className="link demo" href="#questions">
                Back to questionnaire
              </a>
              <p className="hint">
                Unsaved answers clear if you leave or refresh.
              </p>
            </>
          ) : (
            <button
              type="button"
              className="link demo"
              onClick={() => enter(sample.email)}
            >
              Explore a finished report
            </button>
          )}
        </form>
      </div>
    </main>
  );
}
export function Intro() {
  const { start, user, draft } = useSkin();
  return (
    <main className="onboard">
      <WelcomeHeader />
      <PreviewNotice />
      <div className="welcome">
        <div className="hero" aria-hidden="true" />
        <div className="entry">
          <h1>Meet your skn id</h1>
          <p>
            Answer a few questions about your skin and receive personalised
            recommendations with a free dermatologist review.
          </p>
          <p>
            {user
              ? "Your progress saves automatically."
              : "Start without an account. Sign in to save or see your report. Leaving, refreshing or 30 minutes of inactivity clears your unsaved answers."}
          </p>
          <button className="primary" onClick={start}>
            {draft.step === "intro"
              ? "Start questionnaire"
              : "Continue questionnaire"}
          </button>
          <a className="link demo" href={user ? "#home" : "#welcome"}>
            Maybe later
          </a>
          <p className="hint disclosure">
            Simulated review · Use fictional answers only
          </p>
        </div>
      </div>
    </main>
  );
}
