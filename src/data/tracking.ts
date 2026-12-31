import { indiaDay } from "../../domain/india";
import { useState, useEffect } from "react";
import { routine, products } from "./mock";
import { read, useStored } from "./storage";
import type { Period, Routine, SkinCheckIn } from "./models";

export const periods: Period[] = ["AM", "PM"];
import type { Manual } from "./models";
export type { Manual } from "./models";
type Tracker = {
  manualHistory?: Record<string, Record<number, Manual>>;
  notes?: Record<string, string>;
  days: Record<string, Routine>;
  checks: Record<string, SkinCheckIn>;
  manual: Manual[];
};
export const keyOf = (date: Date) =>
  [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
export function due(step: Routine["PM"][number], day: string) {
  return (
    !step.alternateFrom ||
    (Date.parse(day) - Date.parse(step.alternateFrom)) % (2 * 86400000) === 0
  );
}
export const empty: Routine = { AM: [], PM: [] };
function copyPlan(r: Routine): Routine {
  return {
    AM: r.AM.map((s) => ({ ...s, done: false })),
    PM: r.PM.map((s) => ({ ...s, done: false })),
  };
}
function seed(prefix: string, demo: boolean, dates: Date[]): Tracker {
  const tracker: Tracker = { days: {}, checks: {}, manual: [] };
  dates.forEach((date, i) => {
    const key = keyOf(date);
    const old = read<Routine | null>(
      prefix + "routine-" + date.toDateString(),
      null,
    );
    if (old) tracker.days[key] = old;
    else if (demo) {
      const day = copyPlan(routine);
      for (const t of periods)
        day[t].forEach(
          (s, j) =>
            (s.done = i % 6 !== 0 && (i + j + (t === "PM" ? 1 : 0)) % 5 !== 0),
        );
      tracker.days[key] = i ? day : routine;
      if (i && i % 3 === 1)
        tracker.checks[key] = {
          date: key,
          feeling: i % 2 ? "Comfortable" : "Dry",
          notes:
            i % 2
              ? "Light layers felt comfortable today."
              : "A little tight around my cheeks.",
        };
    }
  });
  return tracker;
}
export function useTracking(prefix: string | null, demo: boolean) {
  const [now, time] = useState(() => new Date());
  useEffect(() => {
    let timer: number;
    function refresh() {
      window.clearTimeout(timer);
      time(new Date());
      // Refresh on the clock boundary as well as after sleep or tab suspension.
      timer = window.setTimeout(refresh, 30000 - (Date.now() % 30000));
    }
    refresh();
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
  const today = indiaDay(now);
  // The calendar grid performs civil date arithmetic, independent of the device clock.
  const anchor = new Date(today + "T12:00:00");
  const dates = Array.from(
    { length: 30 },
    (_, i) =>
      new Date(
        anchor.getFullYear(),
        anchor.getMonth(),
        anchor.getDate() - i,
        12,
      ),
  );

  const [first] = useState(() =>
    seed(prefix ?? "", demo, prefix === null ? [] : dates),
  );
  const [tracker, store] = useStored(
    prefix === null ? null : prefix + "tracker",
    first,
  );
  const [selectedDate, chooseDate] = useState("");
  const [noteDrafts, setNoteDrafts] = useState<Record<string,string>>({});
  function discardNoteDraft(key: string) {
    setNoteDrafts(prev => { const next={...prev}; delete next[key]; return next; });
  }
  function setNoteDraft(key: string, value: string) {
    if(value===(tracker.notes?.[key]??"")) discardNoteDraft(key);
    else setNoteDrafts(prev => ({...prev,[key]:value}));
  }
  useEffect(()=>{
    if(!Object.keys(noteDrafts).length)return;
    function block(event: BeforeUnloadEvent){event.preventDefault();event.returnValue="";}
    window.addEventListener("beforeunload",block);
    return ()=>window.removeEventListener("beforeunload",block);
  },[noteDrafts]);
  const date =
    selectedDate && selectedDate <= today
      ? new Date(selectedDate + "T12:00:00")
      : dates[0];
  const day = keyOf(date);
  const latest = Object.keys(tracker.days)
    .filter((k) => k < today)
    .sort()
    .pop();
  const steps =
    tracker.days[today] ?? copyPlan(latest ? tracker.days[latest] : empty);
  useEffect(() => {
    if (!tracker.days[today])
      store((prev) => ({ ...prev, days: { ...prev.days, [today]: steps } }));
  }, [today]);
  function saveNote(key: string, value: string) {
    store((prev) => ({ ...prev, notes: { ...prev.notes, [key]: value } }));
    discardNoteDraft(key);
  }
  function setSteps(value: Routine, manual = tracker.manual) {
    // Preserve the previous description on days where a custom item was used.
    const manualHistory = { ...tracker.manualHistory };
    if (manual !== tracker.manual)
      for (const old of tracker.manual) {
        if (manual.includes(old)) continue;
        for (const [key, plan] of Object.entries(tracker.days)) {
          if (key >= today || manualHistory[key]?.[old.id]) continue;
          if (periods.some((t) => plan[t].some((s) => s.id === old.id)))
            manualHistory[key] = { ...manualHistory[key], [old.id]: old };
        }
      }
    store({
      ...tracker,
      days: { ...tracker.days, [today]: value },
      manual,
      manualHistory,
    });
  }
  const [period, setPeriod] = useState<Period>("AM");
  function toggle(id: number) {
    setSteps({
      ...steps,
      [period]: steps[period].map((s) =>
        s.id === id ? { ...s, done: !s.done } : s,
      ),
    });
  }
  function reorder(i: number, offset: number) {
    const list = [...steps[period]];
    if (!list[i + offset]) return;
    list.splice(i + offset, 0, ...list.splice(i, 1));
    setSteps({ ...steps, [period]: list });
  }
  function project(
    id: number,
    times: Period[],
    manual?: Manual,
    alternate = false,
  ) {
    const updated = { ...steps };
    for (const t of periods) {
      if (!times.includes(t)) updated[t] = steps[t].filter((s) => s.id !== id);
      else {
        const category = manual?.category ?? products[id]?.category;
        const other = steps[t].filter(
          (s) =>
            s.id !== id &&
            category !== "Other" &&
            (products[s.id] ?? tracker.manual.find((m) => m.id === s.id))
              ?.category === category,
        );
        const current = steps[t].find((s) => s.id === id) ?? {
          id,
          done: false,
        };
        const list = steps[t].filter((s) => !other.includes(s) && s.id !== id);
        const index = steps[t].findIndex(
          (s) => s.id === id || other.includes(s),
        );
        const next = list.findIndex((s) => rank(s.id) > rank(id, manual));
        list.splice(
          index >= 0 ? index : next >= 0 ? next : list.length,
          0,
          current,
        );
        updated[t] = list;
      }
    }
    if (products[id]?.category === "Serum")
      updated.PM = updated.PM.map((s) =>
        s.id === id
          ? {
              ...s,
              alternateFrom: alternate ? s.alternateFrom || today : undefined,
            }
          : s,
      );
    return updated;
  }
  function assign(
    id: number,
    times: Period[],
    manual?: Manual,
    alternate = false,
  ) {
    setSteps(
      project(id, times, manual, alternate),
      manual
        ? [...tracker.manual.filter((p) => p.id !== id), manual]
        : tracker.manual,
    );
  }
  const rank = (id: number, manual?: Manual) => {
    const c =
      manual?.category ??
      products[id]?.category ??
      tracker.manual.find((m) => m.id === id)?.category;
    return [
      "Cleanser",
      "Toner",
      "Serum",
      "Moisturiser",
      "Other",
      "Sunscreen",
    ].indexOf(c || "Other");
  };
  function merge(period: Period, ids: number[], replace = false) {
    const list = steps[period].filter(
      (step) =>
        !replace ||
        !ids.some((id) => id !== step.id && rank(id) === rank(step.id)),
    );
    for (const id of ids)
      if (!list.some((step) => step.id === id)) list.push({ id, done: false });
    return { ...steps, [period]: list.sort((a, b) => rank(a.id) - rank(b.id)) };
  }
  function check(feeling: string, notes: string, image: string) {
    const checks = {
      ...tracker.checks,
      [today]: { date: today, feeling, notes, image },
    };
    store({ ...tracker, checks });
  }
  return {
    dates,
    today,
    day,
    date,
    chooseDate,
    saveNote,
    noteDrafts, setNoteDraft, discardNoteDraft,
    tracker,
    project,
    merge,
    setSteps,
    steps,
    period,
    setPeriod,
    toggle,
    reorder,
    assign,
    check,
    now,
  };
}
