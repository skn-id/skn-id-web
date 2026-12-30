import { PreviewNotice } from "../config";
import { useState } from "react";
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
  return <span className="logo">SKN ID</span>;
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
  const { route, enter, sessionEnded } = useSkin();
  const create = route !== "signin";
  const [error, setError] = useState("");
  return (
    <main className="onboard">
      <WelcomeHeader />
      <PreviewNotice />
      <div className="welcome">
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
            setError(enter(email, name));
          }}
        >
          <h1>{create ? "Create your account" : "Welcome back"}</h1>
          <p role={sessionEnded && !create ? "status" : undefined}>
            {sessionEnded && !create
              ? "Your session ended. Sign in again to continue."
              : create
                ? "Start your free SKN ID with a few questions about your skin."
                : "Use the email you signed up with on this device."}
          </p>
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
          {error && <p role="alert">{error}</p>}
          <button className="primary">
            {create ? "Create account" : "Sign in"}
          </button>
          <p className="swap">
            {create ? "Already have an account?" : "New to SKN ID?"}{" "}
            <a
              onClick={() => setError("")}
              href={create ? "#signin" : "#create"}
            >
              {create ? "Sign in" : "Create account"}
            </a>
          </p>
          <button
            type="button"
            className="link demo"
            onClick={() => enter(sample.email)}
          >
            Explore a finished report
          </button>
        </form>
      </div>
    </main>
  );
}
export function Intro() {
  const { start } = useSkin();
  return (
    <main className="onboard">
      <WelcomeHeader />
      <PreviewNotice />
      <div className="welcome">
        <div className="hero" aria-hidden="true" />
        <div className="entry">
          <h1>Meet your SKN ID</h1>
          <p>
            Answer a few questions about your skin and receive personalised
            recommendations with a free dermatologist review.
          </p>
          <p>Your progress saves automatically.</p>
          <button className="primary" onClick={start}>
            Start questionnaire
          </button>
          <a className="link demo" href="#home">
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
