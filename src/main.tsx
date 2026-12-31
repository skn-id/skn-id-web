import { connected } from "./onboarding/connected";
import { Wordmark } from "./brand/Wordmark";
import { enableTheme } from "./site/reader";
import { pages } from "./site/pages";
import { PreviewNotice } from "./config";
import { createRoot } from "react-dom/client";
import { Bell } from "lucide-react";
import { Navigation } from "./components/Navigation";
import { Recovery } from "./components/Recovery";
import { Feedback } from "./components/Feedback";
import { lazy, Suspense, useLayoutEffect } from "react";
import "./styles.css";
import "./onboarding/flow.css";
import { useSession } from "./onboarding/session";
import { Auth, Intro, Theme } from "./onboarding/Auth";
import { HandoffScreen, useTemporaryDraft } from "./onboarding/Temporary";
import { initial } from "./onboarding/questions";
import { Questions } from "./onboarding/Survey";
import { DraftHome, Completion } from "./onboarding/Status";
import { Context, useApp } from "./state";
import { Routine } from "./pages/Routine";
import { Profile, History } from "./pages/Profile";
import { Skin, Doctor, ReviewDetail } from "./pages/Review";
import "./refine.css";
import "./audit.css";
import "./plan.css";
import "./options.css";
import "./public.css";
import "./report.css";
import "./final.css";
import { Landing } from "./pages/Landing";
import { Home, Saved } from "./pages/Screens";
import { Panels } from "./components/Panels";
import { Plan } from "./components/Plan";
import { Detail } from "./components/Products";
import { products } from "./data/mock";
const Reviewer = lazy(async () => ({
  default: (await import("./pages/Reviewer")).Reviewer,
}));
const publicTags = Array.from(document.head.querySelectorAll("[data-public]"));
function App() {
  const session = useSession();
  if (session.loading) return <main role="status">Checking your session…</main>;
  if (session.otherTab) return <main><h1>Signed in</h1><p>Return to your original questionnaire tab to confirm your answers and continue.</p><a href="/" className="primary">Open home</a></main>;
  return (
    <Recovery
      key={session.user?.id || session.user?.email || "guest"}
      signOut={session.user ? session.signOut : undefined}
    >
      <Session session={session} />
    </Recovery>
  );
}
function Session({ session }: { session: ReturnType<typeof useSession> }) {
  const app = useApp(session),
    { route, user, unfinished, draft, show, alerts, panel } = app;
  useTemporaryDraft(
    (!user && draft.step !== "intro") || !!session.handoff,
    (expired) => {
      if (user) session.finishHandoff();
      else { if (expired) session.cancelLogin(); app.update(initial); }
      if (!expired) return;
      location.replace(user ? "#home" : "#intro");
      app.flash({
        text: "Unsaved answers cleared after 30 minutes of inactivity.",
      });
    },
  );
  useLayoutEffect(() => {
    const main = document.querySelector("main");
    if (!main) return;

    // Never derive metadata from an account, question or medical record.
    const publicHome = !!main.matches(".publicPage");
    const anchor = publicHome && document.getElementById(route);
    const restored = window.history.state?.sknLanding;
    if (publicHome && Number.isFinite(restored)) window.scrollTo(0, restored);
    else if (anchor) anchor.scrollIntoView();
    else if (!publicHome) {
      // On mobile, main itself is the only scroll surface. Reset both surfaces.
      main.scrollTo({ top: 0, left: 0, behavior: "instant" });
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    }
    document.title = publicHome
      ? pages["/"].title
      : user
        ? "skn id"
        : ["intro", "questions"].includes(route)
          ? "Skin questionnaire · skn id"
          : route === "create"
            ? "Create an account · skn id"
            : "Sign in · skn id";
    for (const tag of publicTags) {
      if (!publicHome) tag.remove();
      else if (!tag.isConnected) document.head.append(tag);
    }
    if (route !== "questions" && !anchor) {
      main.tabIndex = -1;
      main.focus({ preventScroll: true });
    }
    if (publicHome) {
      // A hash transition can temporarily replace a long landing page with a short form.
      // Save the outgoing entry before the browser clamps the document scroll position.
      function rememberPosition(event: MouseEvent) {
        if (!(event.target instanceof Element)) return;
        const href = event.target.closest("a")?.getAttribute("href");
        if (href?.startsWith("#"))
          window.history.replaceState({...window.history.state, sknLanding: window.scrollY}, "");
      }
      document.addEventListener("click", rememberPosition, true);
      return () => document.removeEventListener("click", rememberPosition, true);
    }
  }, [route, user?.id]);
  const product = products[Number(route.split("/")[1])];
  const onboarding =
    user && session.handoff ? (
      <HandoffScreen transfer={session.handoff} />
    ) : route === "welcome" ||
      (!user && !["intro", "questions", "create", "signin"].includes(route)) ? (
      <Landing />
    ) : !user && (route === "signin" || route === "create") ? (
      <Auth />
    ) : unfinished && route === "intro" ? (
      <Intro />
    ) : unfinished && route === "questions" ? (
      draft.step === "intro" ? (
        <Intro />
      ) : (
        <Questions />
      )
    ) : null;
  if (onboarding)
    return (
      <Context.Provider value={app}>
        {onboarding}
        <Feedback />
      </Context.Provider>
    );
  return (
    <Context.Provider value={app}>
      <aside>
        <a className="logo" href="#home">
          <Wordmark />
        </a>
        <Navigation />
        <button className="help" onClick={() => show("help")}>
          Help & support
        </button>
      </aside>
      <main>
        <header>
          <a className="logo" href="#home">
            <Wordmark />
          </a>
          <div className="tools">
            <Theme />
            <button
              className="icon relative"
              aria-label="Notifications"
              aria-description={
                app.inboxDamaged
                  ? "Some notifications couldn’t be loaded"
                  : alerts.filter((a) => !a.read).length + " unread"
              }
              onClick={() => show("notifications")}
            >
              <Bell />
              {(app.inboxDamaged || alerts.some((a) => !a.read)) && <i />}
            </button>
            <a href="#profile" className="avatar" aria-label="Profile">
              {user?.name
                .split(/\s+/)
                .map((n) => n[0])
                .join("")
                .slice(0, 2)
                .toUpperCase()}
            </a>
          </div>
        </header>
        <PreviewNotice />
        {route === "history" ? (
          <History />
        ) : unfinished &&
          (!app.history.length || route === "home") &&
          route !== "profile" &&
          route !== "saved" ? (
          <DraftHome />
        ) : route === "review" ? (
          <ReviewDetail />
        ) : route === "doctor" &&
          (!app.pending ||
            app.review.reviewer ||
            app.review.status === "Under review") ? (
          <Doctor />
        ) : route === "skin" || route === "questions" ? (
          <>
            {unfinished && <Completion />}
            <Skin />
          </>
        ) : route === "routine" ? (
          <Routine />
        ) : route === "profile" ? (
          <Profile />
        ) : route === "saved" ? (
          <Saved />
        ) : route === "products" ? (
          <Plan catalog />
        ) : route.startsWith("product/") && product ? (
          <Detail key={product.id} p={product} />
        ) : (
          <Home />
        )}
      </main>
      <Feedback />
      {panel && <Panels key={panel} />}
    </Context.Provider>
  );
}
// The full demonstration is local only. The public-only build omits this entry.
const path = location.pathname.replace(/\/$/, "");
if (
  !["127.0.0.1", "localhost", "[::1]"].includes(location.hostname) ||
  (path && path !== "/index.html" && path !== "/reviewer")
) {
  enableTheme();
} else if (connected && import.meta.env.VITE_LOGIN_ORIGIN &&
           location.origin !== import.meta.env.VITE_LOGIN_ORIGIN) {
  location.replace(new URL("/" + (/^#[a-z]+$/.test(location.hash) ? location.hash : ""), import.meta.env.VITE_LOGIN_ORIGIN).href);
} else if (path === "/reviewer" && import.meta.env.VITE_ACCOUNT_ORIGIN) {
  // The configured development account app owns connected reviewer routes.
  location.replace(new URL("/reviewer", import.meta.env.VITE_ACCOUNT_ORIGIN).href);
} else
  createRoot(document.getElementById("root")!).render(
    location.pathname.replace(/\/$/, "") === "/reviewer" ? (
      <Recovery reloadOnRetry>
        <Suspense
          fallback={<main role="status">Opening reviewer workspace…</main>}
        >
          <Reviewer />
        </Suspense>
      </Recovery>
    ) : (
      <App />
    ),
  );
