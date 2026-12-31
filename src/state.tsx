import { applyTheme } from "./site/reader";
import { useReminders } from "./components/Reminders";
import {
  createContext,
  useContext,
  useMemo,
  useRef,
  useState,
  useEffect,
} from "react";
import { initial, preferences, migrate } from "./onboarding/questions";
import type { useSession } from "./onboarding/session";
import type { Questionnaire, Preferences } from "./data/models";
import { original, keyOf, saveThread } from "./data/opinions";
import { useInbox } from "./data/inbox";
import { user as sample, products, defaults } from "./data/mock";
export const go = (route: string) => {
  location.hash = route;
};
import { useStored, read, write } from "./data/storage";
import { due, useTracking } from "./data/tracking";
import {
  example,
  prelim,
  recommendations,
  sampleReview,
  complete,
  type Review,
} from "./data/reviews";
export type Panel =
  | "preferences"
  | "notifications"
  | "quick"
  | "buy"
  | "add"
  | "help"
  | "privacy"
  | "check"
  | "personal"
  | "delete"
  | "terms"
  | "settings"
  | "reminders"
  | "manual"
  | "plan"
  | "choose"
  | "review"
  | "appearance"
  | "";
export function useApp(session: ReturnType<typeof useSession>) {
  const { user } = session;
  const [notice, flash] = useState<{
    text: string;
    success?: boolean;
    label?: string;
    action?: () => void;
  } | null>(null);
  const [previous, remember] = useState("");

  const [intent, setIntent] = useState<"save" | "report">(session.resume?.action ?? "save");
  function requestAccount(action: "save" | "report") {
    setIntent(action);
    go("create");
  }
  const [lastSaved, stamp] = useState(0);

  const demo = !session.authenticate && user?.email === sample.email;
  const prefix = demo ? "" : (user?.id ?? user?.email ?? "guest") + "-";
  const accountKey = (suffix: string) => (user ? prefix + suffix : null);
  const draftKey = "skn-" + prefix + "draft";
  const [draft, setDraft] = useState<Questionnaire>(() =>
    !user
      ? session.resume?.draft ?? initial
      : migrate(
          read<Questionnaire>(
            prefix + "draft",
            demo
              ? (read<Questionnaire[]>(prefix + "history", [])[0] ?? example)
              : initial,
          ),
        ),
  );
  const [photos, setPhotos] = useState<string[]>([]);
  const [photoConsent, allowPhotos] = useState(false);
  const photoUrls = useRef(photos);
  useEffect(() => {
    photoUrls.current = photos;
  }, [photos]);
  useEffect(
    () => () => photoUrls.current.forEach((url) => URL.revokeObjectURL(url)),
    [],
  );
  function clearPhotos() {
    photos.forEach((url) => URL.revokeObjectURL(url));
    setPhotos([]);
    allowPhotos(false);
  }
  function update(next: Questionnaire) {
    if (!user) setIntent("save");
    const saved = !!user && write(draftKey, JSON.stringify(next));
    if (saved) stamp(Date.now());
    setDraft(next);
    return saved;
  }
  function start() {
    if (draft.step === "intro") update({ ...draft, step: "age" });
    go("questions");
  }
  const tracking = useTracking(user ? prefix : null, demo);
  const [history, archive] = useStored<Questionnaire[]>(
    accountKey("history"),
    draft.submitted ? [draft] : [],
  );
  const [initialReview] = useState(() =>
    demo ? sampleReview : prelim(draft, preferences(draft)),
  );
  const [review, setReview] = useStored<Review>(
    accountKey("review"),
    initialReview,
  );
  const [settings, configure] = useStored(accountKey("settings"), {
    reports: true,
    products: true,

  });

  const submittedDraft = draft.submitted ? draft : history[0];
  const pending = !!submittedDraft && review.status !== "Reviewed";
  const unfinished = !draft.submitted;
  useEffect(() => {
    if (!user) return;
    function sync(event: StorageEvent) {
      if (event.key === "skn-" + prefix + "review" && event.newValue) {
        const next = read<Review | null>(prefix + "review", null);
        if (next && next.caseVersion === draft.submitted) {
          setReview(next);
          flash({
            text:
              next.status === "Reviewed"
                ? "Your reviewed SKN ID is ready"
                : next.status === "Information requested"
                  ? "More information requested"
                  : "Your review status has changed",
            label: "View report",
            action: () => go("skin"),
          });
        }
      }
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [prefix, draft.submitted, user?.email]);
  useEffect(() => {
    if (!draft.submitted || !photos.length || !photoConsent) return;
    if (!pending || review.status === "Information requested") {
      clearPhotos();
      return;
    }
    if (typeof BroadcastChannel === "undefined") return;
    const channel = new BroadcastChannel(
      "skn-preview-" + prefix + draft.submitted,
    );
    channel.onmessage = (e) => {
      if (e.data === "preview") channel.postMessage(photos);
    };
    channel.postMessage(photos);
    const end = () => channel.postMessage([]);
    window.addEventListener("pagehide", end);
    return () => {
      window.removeEventListener("pagehide", end);
      channel.postMessage([]);
      channel.close();
    };
  }, [photos, draft.submitted, review.status, photoConsent]);
  function editSkin() {
    if (draft.submitted) clearPhotos();
    if (draft.submitted)
      update({
        ...migrate(draft),
        consent: false,
        submitted: undefined,
        step: "review",
        editing: false,
      });
    else if (draft.step === "intro") update({ ...draft, step: "age" });
    go("questions");
  }
  const [route, setRoute] = useState(
    location.hash.slice(1) || (user ? "home" : "welcome"),
  );
  const [theme, setTheme] = useState(document.documentElement.dataset.theme!);
  const [saved, setSaved] = useStored<number[]>(accountKey("saved"), []);
  const [choices, setChoices] = useStored<Record<string, number>>(
    accountKey("choices"),
    {},
  );
  function chooseProduct(id: number) {
    setChoices((prev) => ({ ...prev, [products[id].category]: id }));
  }
  const [prefs, setPrefs] = useStored<Preferences>(
    accountKey("prefs"),
    defaults,
  );
  useEffect(() => {
    if (!user || !submittedDraft?.submitted || review.status !== "Reviewed")
      return;
    const key = keyOf(prefix, submittedDraft.submitted);
    try {
      if (!read(key, null))
        saveThread(key, null, original(submittedDraft, prefs, review));
    } catch {
      flash({
        text: "We couldn’t save your review history. Free up space and try again.",
      });
    }
  }, [prefix, submittedDraft, review, prefs, user]);
  const inbox = useInbox(user ? prefix : null, demo);
  const { setAlerts } = inbox;
  const [panel, show] = useState<Panel>("");
  const [selected, select] = useState(0);
  function assignments(id: number) {
    return (["AM", "PM"] as const).filter((t) =>
      tracking.steps[t].some((step) => step.id === id),
    );
  }

  useEffect(() => {
    if (!user && route === "start") {
      if (draft.step === "intro") update({...draft,step:"age"});
      window.history.replaceState(null,"","#questions");
      setRoute("questions");
    }
  }, [route, user]);
  useEffect(() => {
    function move() {
      const next = location.hash.slice(1) || (user ? "home" : "welcome");
      remember(route);
      flash((current) => (current?.label ? null : current));

      setRoute(next);
      show("");
      tracking.chooseDate("");
    }
    window.addEventListener("hashchange", move);
    return () => window.removeEventListener("hashchange", move);
  }, [route]);
  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    const root = document.documentElement;
    root.classList.add("changing-theme");
    applyTheme(next);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => root.classList.remove("changing-theme")),
    );
    write("skn-theme", next);
    setTheme(next);
  }
  function save(id: number) {
    const removing = saved.includes(id);
    setSaved(removing ? saved.filter((n) => n !== id) : [id, ...saved]);
    flash(
      removing
        ? {
            text: "Removed from saved products",
            action: () =>
              setSaved((current) =>
                current.includes(id) ? current : [id, ...current],
              ),
          }
        : {
            success: true,
            text: "Saved to favourites",
            label: "View saved",
            action: () => go("saved"),
          },
    );
  }
  function add(id: number) {
    select(id);
    show("add");
  }

  function notify(title: string, body: string, route = "skin") {
    setAlerts((prev) =>
      [{ title, body, route, read: false }, ...prev].slice(0, 40),
    );
  }
  function submit(source = draft) {
    window.scrollTo(0, 0);
    if (!user || source.submitted || !source.consent) return;
    const submitted = { ...source, submitted: new Date().toISOString() };
    const answered = preferences(source);
    const filters = {
      ...prefs,
      min: 0,
      max: answered.max,
      avoid: answered.avoid,
    };
    setPrefs(filters);
    update(submitted);
    archive([submitted, ...history]);
    setChoices({});
    setReview(prelim(source, filters));
    if (!photoConsent) clearPhotos();
    if (settings.reports)
      notify(
        "Dermatologist review pending",
        "Your preliminary picks are ready.",
      );
    go("skin");
  }
  function changeReview(status: Review["status"]) {
    const result =
      status === "Reviewed"
        ? complete(submittedDraft, review, prefs)
        : { ...review, status };
    setReview(result);
    if (settings.reports)
      notify(
        status === "Reviewed" ? "Your SKN ID is ready" : status,
        status === "Information requested"
          ? "Please update your current routine."
          : status === "Reviewed"
            ? "Read your dermatologist’s note."
            : "Your review is in progress.",
      );
    flash({
      text: status === "Reviewed" ? "Your updated SKN ID is ready" : status,
    });
    if (panel === "review") show("");
  }
  useEffect(() => {
    if (
      !pending ||
      review.holds?.length ||
      review.status === "Information requested" ||
      unfinished
    )
      return;
    const elapsed =
      tracking.now.getTime() - Date.parse(submittedDraft.submitted!);
    if (elapsed >= 3600000 && review.status === "Pending")
      changeReview("Under review");
  }, [tracking.now, pending]);
  const needsReminder = (slot:"AM"|"PM") => !unfinished && tracking.steps[slot].some(
    step=>due(step,tracking.today) && !step.done
  );
  const reminders = useReminders(user ? "skn-"+prefix+"routine-alerts" : null,
    {AM: needsReminder("AM"), PM: needsReminder("PM")}, title=>{
      notify(title, "You have steps left for today.", "routine");
      flash({text:title,label:"View routine",action:()=>go("routine")});
    });
  const count=tracking.steps.AM.length+tracking.steps.PM.length;
  const wasEmpty=useRef(!count);
  const [offered,offerReminders]=useStored(accountKey("reminders-offered"),false);
  useEffect(()=>{
    if(count && wasEmpty.current && !offered && user) {
      offerReminders(true);
      if(!reminders.schedule.AM.on && !reminders.schedule.PM.on)
        flash({text:"Routine saved",label:"Set reminders",action:()=>show("reminders")});
    }
    wasEmpty.current=!count;
  },[count,offered,user]);
  function applyPrefs(next: Preferences, quick = false) {
    if (quick) {
      setPrefs(next);
      flash(null);
      return;
    }
    if (
      settings.products &&
      !unfinished &&
      JSON.stringify(next) !== JSON.stringify(prefs)
    )
      notify(
        "Product picks updated",
        "Your preferences have changed.",
        "products",
      );
    setPrefs(next);
    flash({
      success: true,
      text: "Preferences updated",
      action: () => setPrefs(prefs),
    });
  }
  const [previewFilters, preview] = useState<Preferences | null>(null);
  const activePrefs =
    panel === "preferences" && previewFilters ? previewFilters : prefs;
  const { picks, extras } = useMemo(
    () => recommendations(review, activePrefs),
    [review, activePrefs],
  );
  return {
    ...session,
    intent,
    requestAccount,
    prefix,
    notice,
    flash,
    assignments,
    lastSaved,
    previous,

    submittedDraft,
    ...tracking,
    history,
    review,
    changeReview,
    settings,
    reminders,
    configure,
    choices,
    chooseProduct,
    applyPrefs,
    preview,
    activePrefs,
    editSkin,
    extras,
    demo,
    draft,
    update,
    start,
    pending,
    unfinished,
    submit,
    photos,
    setPhotos,
    photoConsent,
    allowPhotos,
    clearPhotos,
    route,
    theme,
    toggleTheme,
    saved,
    save,
    prefs,
    setPrefs,
    ...inbox,
    panel,
    show,
    selected,
    select,
    add,
    picks,
  };
}
export const Context = createContext<ReturnType<typeof useApp>>(null!);
export const useSkin = () => useContext(Context);
