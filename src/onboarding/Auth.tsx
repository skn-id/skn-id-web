import googleMark from "../brand/google.svg";
import { Wordmark } from "../brand/Wordmark";
import { PreviewNotice } from "../config";
import { useRef, useState, useEffect } from "react";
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
function GoogleMark() { return <img src={googleMark} alt="" width={20} height={20} />; }
export function Auth() {
  const { route, enter, sessionEnded, draft, intent, authenticate } = useSkin();
  const temporary = draft.step !== "intro";
  const report = intent === "report";
  const busy = useRef(false);
  const create = route !== "signin";
  const [error, setError] = useState("");
  const [providerMessage, setProviderMessage] = useState("");
  const swap = (
    <p className="swap">
      {create ? "Already have an account?" : "New to skn id?"}{" "}
      <a onClick={() => setError("")} href={create ? "#signin" : "#create"}>
        {create ? "Sign in" : "Create an account"}
      </a>
    </p>
  );
  return (
    <main className="onboard authPage">
      <div className={temporary ? "welcome accountPrompt authLayout" : "welcome authLayout"}>
        <div className="hero authArt" aria-hidden="true">
          <h2>Skincare that<br />gets you</h2>
        </div>
        <div className="authColumn">
          <header className="authHeader">
            {temporary ? <Brand /> : <a className="logo" href="#welcome" aria-label="skn id home"><Wordmark /></a>}
            <div className="tools"><Theme /></div>
          </header>
        {authenticate ? <Login key={route}/> : <>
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
                "Use an address ending in @example.com.",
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
                see personalised recommendations and track your routine.
              </p>
              {swap}
            </>
          ) : (
            <p role={sessionEnded && !create ? "status" : undefined}>
              {sessionEnded && !create
                ? "Your session ended. Sign in again to continue."
                : create
                  ? "Build a skincare routine that fits you."
                  : "Sign in to manage your SKN ID."}
            </p>
          )}
          {!temporary && (
            <>
              <button className="googleAuth" type="button" onClick={() => setProviderMessage("Google sign-in is unavailable in this environment. Continue with email.")}>
                <GoogleMark /> <span>Continue with Google</span>
              </button>
              {providerMessage && <p className="hint" role="status">{providerMessage}</p>}
              <div className="authDivider"><span>or continue with email</span></div>
            </>
          )}
          {create && (
            <label>
              First name
              <input
                name="name"
                autoComplete="given-name"
                placeholder="Enter your first name"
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
              autoComplete="email"
              placeholder="name@email.com"
              required
            />
          </label>
          {temporary && (
            <label className="consent">
              <input name="associate" type="checkbox" required />
              {report
                ? "I agree to save my answers to this account and use them for my SKN ID report and review."
                : "I agree to save my answers as a draft on this account."}
            </label>
          )}
          {error && <p role="alert">{error}</p>}
          <button className="primary">
            {create ? "Create account" : "Sign in"}
          </button>
          {!temporary && swap}
          <p className="authTerms">By continuing, you agree to our <a href="/terms/" target="_blank" rel="noopener noreferrer">Terms of use</a> and <a href="/privacy/" target="_blank" rel="noopener noreferrer">Privacy policy</a>.</p>
          {temporary && (
            <>
              <a className="link demo" href="#questions">Back to questionnaire</a>
              <p className="hint">Unsaved answers clear if you leave or refresh.</p>
            </>
          )}
        </form>
        <div className="authDev">
          <PreviewNotice />
          <p>Use an @example.com email address.</p>
          {!temporary && <button type="button" className="link demo" onClick={() => enter(sample.email)}>Explore a finished report</button>}
        </div>
        </>}
        </div>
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
          <h1>Meet your SKN ID</h1>
          <p>
            Answer ten questions to build your personalised routine.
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
        </div>
      </div>
    </main>
  );
}

function Login() {
  const {route, draft, intent, authenticate, error, cancelLogin} = useSkin();
  const temporary = draft.step !== "intro";
  const [sent,setSent] = useState("");
  const [busy,wait] = useState(false);
  const [message,say] = useState("");
  const [consent,agree] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const latest = useRef({draft,intent,consent});
  latest.current = {draft,intent,consent};
  useEffect(()=>{
    function cancelOnBack(){ if (!["#signin","#create"].includes(location.hash)) cancelLogin(); }
    window.addEventListener("hashchange",cancelOnBack);
    return ()=>window.removeEventListener("hashchange",cancelOnBack);
  },[]);
  function transfer(){
    const {draft,intent,consent}=latest.current;
    if(!consent || draft.step==="intro")return null;
    return {draft:{...draft,consent:intent==="report"},action:intent};
  }
  async function run(method:"google"|"email"|"code"){
    if(!authenticate || busy)return;
    if(temporary&&!consent)return say("Confirm before linking these answers.");
    const data=new FormData(form.current!);
    const email=method==="code"?sent:String(data.get("email")||"").trim();
    wait(true);say("");
    const problem=await authenticate(method,email,String(data.get("otp")||"").trim(),transfer);
    wait(false);
    if(problem)return say(problem);
    if(method==="email")setSent(email);

  }
  return <form className="entry realLogin" ref={form} onSubmit={e=>{
    e.preventDefault();void run(sent?"code":"email");
  }}>
    <h1>{temporary ? intent==="report"?"Your answers are ready":"Save your progress" : route==="signin"?"Welcome back":"Create your account"}</h1>
    <p>{temporary?"Sign in to keep your progress. Confirm the account before saving.":"Sign in or create your skn id with Google or email."}</p>
    {temporary&&<label className="consent"><input type="checkbox" checked={consent} onChange={e=>{agree(e.target.checked);if(!e.target.checked)cancelLogin()}}/>Keep these fictional answers in this tab for up to 30 minutes during sign-in. I agree to save them to the account I confirm{intent==="report"?" for my simulated report":""}.</label>}
    {!sent ? <>
      <button type="button" className="googleAuth" disabled={busy} onClick={()=>void run("google")}><GoogleMark/><span>Continue with Google</span></button>
      <div className="authDivider"><span>or continue with email</span></div>
      <label>Email address<input name="email" type="email" autoComplete="email" placeholder="you@email.com" required/></label>
      <button className="primary" disabled={busy}>{busy?"Please wait…":"Continue with email"}</button>
    </> : <>
      <p role="status">Check {sent} for your sign-in link. Open it in this browser.{temporary?" Keep this tab open and return here after sign-in.":""} If the email includes a code, enter it here.</p>
      <label>Verification code<input name="otp" inputMode="numeric" autoComplete="one-time-code" required/></label>
      <button className="primary" disabled={busy}>Verify code</button>
      <button type="button" className="link demo" onClick={()=>{cancelLogin();setSent("");say("")}}>Use another sign-in method</button>
    </>}
    {(message||error)&&<p role="alert">{message||error}</p>}
    <p className="authTerms">By continuing, you agree to our <a href="/terms/" target="_blank" rel="noopener noreferrer">Terms of use</a> and <a href="/privacy/" target="_blank" rel="noopener noreferrer">Privacy policy</a>.</p>
    <a className="link demo" onClick={cancelLogin} href={temporary?"#questions":"#welcome"}>{temporary?"Back to questionnaire":"Back to home"}</a>
  </form>
}
