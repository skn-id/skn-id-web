import { PreviewNotice } from "./config";
import { Reviewer } from "./pages/Reviewer";
import { createRoot } from "react-dom/client";
import { Bell } from "lucide-react";
import { Navigation } from "./components/Navigation";
import { Recovery } from "./components/Recovery";
import { Feedback } from "./components/Feedback";
import { useLayoutEffect } from "react";
import "./styles.css";
import "./onboarding/flow.css";
import { useSession } from "./onboarding/session";
import { Auth, Intro, Theme } from "./onboarding/Auth";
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
function App() {
  const session = useSession();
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
  useLayoutEffect(() => {
    const main = document.querySelector("main");
    if (!main) return;
    main.scrollTop = 0;
    window.scrollTo(0, 0);
    const title = main.querySelector("h1");
    // Personal names, questions and review details must not enter browser history.
    document.title =
      user && route !== "welcome"
        ? "SKN ID"
        : title?.textContent
          ? title.textContent + " · SKN ID"
          : "SKN ID";
    if (route !== "questions") {
      main.tabIndex = -1;
      main.focus({ preventScroll: true });
    }
  }, [route, user?.id]);
  const product = products[Number(route.split("/")[1])];
  const onboarding =
    route === "welcome" || (!user && !["create", "signin"].includes(route)) ? (
      <Landing />
    ) : !user ? (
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
          SKN ID
        </a>
        <Navigation />
        <button className="help" onClick={() => show("help")}>
          Help & support
        </button>
      </aside>
      <main>
        <header>
          <a className="logo" href="#home">
            SKN ID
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
createRoot(document.getElementById("root")!).render(
  location.pathname.replace(/\/$/, "") === "/reviewer" ? (
    <Recovery>
      <Reviewer />
    </Recovery>
  ) : (
    <App />
  ),
);
