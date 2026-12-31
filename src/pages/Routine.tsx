import { useRef, useState, useEffect } from "react";
import { Bell, ChevronLeft, ChevronRight, X } from "lucide-react";
import { Warnings } from "../components/Plan";
import { compatibility } from "../data/plan";
import { Check, ChevronUp, ChevronDown, Ellipsis, Plus } from "lucide-react";
import { useStorageIssue } from "../data/storage";
import { useSkin } from "../state";
import { products } from "../data/mock";
import { due, keyOf, periods, empty } from "../data/tracking";
import { Photo } from "../components/Products";

export function CheckIn() {
  const { tracker, today, show } = useSkin();
  const saved = tracker.checks[today];
  return (
    <button className="row checkin card" onClick={() => show("check")}>
      <span>
        <b>{saved ? "Today’s check-in" : "How does your skin feel today?"}</b>
        <span>{saved ? saved.feeling : "Add a check-in"}</span>
        {saved?.image && (
          <img
            alt="Today’s check-in"
            src={saved.image}
            width={52}
            height={52}
          />
        )}
      </span>
    </button>
  );
}

export function Routine({ preview = false }: { preview?: boolean }) {
  const {
    steps,
    review,
    submittedDraft,

    show,

    period,
    setPeriod,
    tracker,
    day,
    today,
  } = useSkin();
  const current = day === today || preview;
  const plan = current ? steps : tracker.days[day] || empty;
  const list = plan[period];
  const scheduled = (s: (typeof list)[number]) => due(s, preview ? today : day);
  const active = list.filter(scheduled);
  const count = active.filter((s) => s.done).length;
  const all = [...plan.AM, ...plan.PM].filter(scheduled);
  const done = all.filter((s) => s.done).length;
  const recorded = tracker.checks[day];

  const progress = (
    <progress
      max={active.length || 1}
      value={count}
      aria-label="Routine completion"
    />
  );
  const switcher = (
    <div className="switch">
      {periods.map((t) => (
        <button
          key={t}
          aria-pressed={period === t}
          onClick={() => setPeriod(t)}
        >
          {t}
        </button>
      ))}
    </div>
  );
  const routineList = (
    <>
      {active.length > 0 ? (
        <div className="progress" aria-live="polite">
          {progress}
          <span>
            {count}/{active.length} done
          </span>
        </div>
      ) : list.length ? null : (
        <p className="empty">
          {current
            ? "Add your first " +
              (period === "AM" ? "morning" : "evening") +
              " product."
            : "No steps recorded."}
        </p>
      )}
      {list.map((step, index) => (
        <RoutineCard
          key={step.id}
          {...{ step, index, preview, current, length: list.length }}
        />
      ))}
      {current && (!preview || !list.length) && (
        <button className="link addStep" onClick={() => show("choose")}>
          <Plus size={18} />
          Add a product
        </button>
      )}
    </>
  );
  if (preview)
    return (
      <div className="card preview">
        <div className="row">
          <h2>Today’s routine</h2>
          {switcher}
        </div>
        {routineList}
        <a href="#routine" className="link routineLink">
          View routine
        </a>
      </div>
    );
  return (
    <div className="tracker">
      <Calendar />
      <div className="trackingColumns">
        <div className="daySummary">
          {" "}
          {!all.length ? (
            <p className="empty">No steps scheduled.</p>
          ) : (
            <div className="daily">
              <div className="dial">
                <svg viewBox="0 0 100 100" aria-hidden="true">
                  <circle cx="50" cy="50" r="45" />
                  <circle
                    cx="50"
                    cy="50"
                    r="45"
                    pathLength="100"
                    strokeDasharray={(done * 100) / all.length + " 100"}
                  />
                </svg>
                <b>{Math.round((100 * done) / all.length)}%</b>
              </div>
              <div>
                <h2>
                  {done === all.length
                    ? "All done"
                    : current
                      ? "Today’s progress"
                      : "Daily progress"}
                </h2>
                <p>
                  {done} of {all.length} steps complete
                </p>
              </div>
            </div>
          )}
          {current ? (
            <CheckIn />
          ) : (
            <div className="pastCheck">
              <h3>{recorded?.feeling || "No check-in"}</h3>
              {recorded?.notes && <p>{recorded.notes}</p>}
              {recorded?.image && <img src={recorded.image} alt="Check-in" />}
            </div>
          )}
        </div>
        <div className="row">
          <h2>{period === "AM" ? "Morning" : "Evening"}</h2>
          {switcher}
        </div>
        {routineList}
        <Notes key={day} />
        {current && all.length > 0 && (
          <Warnings
            messages={compatibility(
              submittedDraft,
              steps,
              tracker.manual,
              review,
            )}
          />
        )}
      </div>
    </div>
  );
}
function RoutineCard({
  step,
  index,
  preview,
  current,
  length,
}: {
  step: (typeof empty.AM)[number];
  index: number;
  preview: boolean;
  current: boolean;
  length: number;
}) {
  const { tracker, today, day, reorder, add, toggle } = useSkin();
  const { id, done } = step;
  const p = products[id],
    item =
      p ??
      (!current ? tracker.manualHistory?.[day]?.[id] : undefined) ??
      tracker.manual.find((x) => x.id === id);
  if (!item) return null;
  const content = (
    <>
      {p ? (
        <Photo p={p} />
      ) : (
        <div className="manualPhoto">{item.name.slice(0, 1)}</div>
      )}
      <div>
        <b>{preview ? item.category : item.name}</b>
        <p>
          {[item.brand, preview ? item.name : item.category]
            .filter(Boolean)
            .join(" · ")}
        </p>
        {step.alternateFrom && (
          <p>
            {due(step, preview ? today : day)
              ? "Every other evening"
              : "Rest evening · Skip this step"}
          </p>
        )}
        {!preview && item.usage && <p>{item.usage}</p>}
      </div>
    </>
  );
  return (
    <div className={preview ? "step" : "routineItem"} key={id}>
      {!preview && (
        <div className="order">
          <span>{index + 1}</span>
          {current && (
            <>
              <button
                className="icon"
                disabled={!index}
                onClick={() => reorder(index, -1)}
                aria-label={"Move " + item.name + " up"}
              >
                <ChevronUp size={17} />
              </button>
              <button
                className="icon"
                disabled={index === length - 1}
                onClick={() => reorder(index, 1)}
                aria-label={"Move " + item.name + " down"}
              >
                <ChevronDown size={17} />
              </button>
            </>
          )}
        </div>
      )}
      {p ? (
        <a href={"#product/" + id}>{content}</a>
      ) : (
        <div className="manualContent">{content}</div>
      )}
      <div className="stepTools">
        <button
          disabled={!current || !due(step, preview ? today : day)}
          aria-pressed={done}
          className="icon tick"
          aria-label={"Complete " + item.name}
          onClick={() => toggle(id)}
        >
          {done && <Check size={16} />}
        </button>
        {!preview && current && (
          <button
            className="icon"
            aria-label={"Edit " + item.name}
            onClick={() => add(id)}
          >
            <Ellipsis size={21} />
          </button>
        )}
      </div>
    </div>
  );
}
function Notes() {
  const { tracker, day, saveNote, noteDrafts, setNoteDraft } = useSkin();
  const issue = useStorageIssue();
  const saved = tracker.notes?.[day] ?? "";
  const value = noteDrafts[day] ?? saved;
  return (
    <section className="personal">
      <h2>
        <label htmlFor="note">Personal notes</label>
      </h2>
      <textarea
        id="note"
        rows={3}
        maxLength={2000}
        value={value}
        onChange={(e) => setNoteDraft(day,e.target.value)}
        placeholder="What did you notice?"
      />
      <button
        className="link"
        disabled={value === saved}
        onClick={() => saveNote(day, value)}
      >
        Save note
      </button>
      <span role="status">
        {value !== saved ? "Unsaved changes" : saved && !issue ? "Saved" : ""}
      </span>
    </section>
  );
}
function Calendar() {
  const { show, reminders, date, today, day, dates, tracker, chooseDate, steps, discardNoteDraft } = useSkin();
  const earliest = [
    keyOf(dates[29]),
    ...Object.keys(tracker.days),
    ...Object.keys(tracker.checks),
    ...Object.keys(tracker.notes ?? {}),
  ].sort()[0];
  const [month, setMonth] = useState<Date | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (month && !dialog.current?.open) dialog.current?.showModal();
  }, [month]);
  function choose(k: string) {
    if (
      k !== day &&
      document.querySelector<HTMLTextAreaElement>("#note")?.value !==
        (tracker.notes?.[day] ?? "") &&
      !confirm("Discard your unsaved note?")
    )
      return;
    if(k!==day)discardNoteDraft(day);
    chooseDate(k === today ? "" : k);
    dialog.current?.close();
  }
  const shift = (d: Date, n: number) =>
    new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const start = keyOf(shift(date, 6)) > today ? dates[6] : date;
  function cell(d: Date, small = false) {
    const k = keyOf(d),
      plan = k === today ? steps : (tracker.days[k] ?? empty);
    const rates = periods.map((t) => {
      const dueSteps = plan[t].filter((s) => due(s, k));
      return Math.round(
        (100 * dueSteps.filter((s) => s.done).length) / (dueSteps.length || 1),
      );
    });
    const checked = !!tracker.checks[k];
    return (
      <button
        key={k}
        disabled={k > today || k < earliest}
        aria-current={k === today ? "date" : undefined}
        aria-pressed={day === k}
        onClick={() => choose(k)}
        aria-label={
          d.toLocaleDateString("en-IN", { dateStyle: "full" }) +
          ", AM " +
          rates[0] +
          "%, PM " +
          rates[1] +
          "%" +
          (checked ? ", check-in saved" : "")
        }
      >
        {small && (
          <span>{d.toLocaleDateString("en-IN", { weekday: "short" })}</span>
        )}
        {d.getDate()}
        <span className="markers">
          {rates.map((n, i) => (
            <i key={i}>
              <b style={{ width: n + "%" }} />
            </i>
          ))}
          {checked && <em />}
        </span>
      </button>
    );
  }
  const monthAt = (n: number) =>
    new Date(date.getFullYear(), date.getMonth() + n, 1);
  const move = (n: number) =>
    new Date(month!.getFullYear(), month!.getMonth() + n, 1);
  return (
    <>
      <div className="row">
        <div className="reminderTitle">
          <h1>My routine</h1>
          <button className="icon" aria-label="Routine reminders" onClick={()=>show("reminders")}><Bell size={19}/></button>
        </div>
        <button className="link" onClick={() => setMonth(monthAt(0))}>
          View all days
        </button>
      </div>
      {reminders.problem && <p role="status">{reminders.problem}</p>}
      <div className="week">
        {Array.from({ length: 7 }, (_, i) => cell(shift(start, i), true))}
      </div>
      <div className="row dateRow">
        <p>{date.toLocaleDateString("en-IN", { dateStyle: "full" })}</p>
        {day !== today && (
          <button className="link" onClick={() => choose(today)}>
            Today
          </button>
        )}
      </div>
      {month && (
        <dialog
          className="calendar"
          ref={dialog}
          onClose={() => setMonth(null)}
          aria-label="Routine calendar"
        >
          <div className="row">
            <button className="link" onClick={() => choose(today)}>
              Today
            </button>
            <button
              className="icon"
              aria-label="Close calendar"
              onClick={() => dialog.current?.close()}
            >
              <X />
            </button>
          </div>
          <div className="row">
            <button
              className="icon"
              disabled={keyOf(month) <= earliest}
              onClick={() => setMonth(move(-1))}
              aria-label="Previous month"
            >
              <ChevronLeft />
            </button>
            <h2 aria-live="polite">
              {month.toLocaleDateString("en-IN", {
                month: "long",
                year: "numeric",
              })}
            </h2>
            <button
              className="icon"
              disabled={keyOf(move(1)) > today}
              onClick={() => setMonth(move(1))}
              aria-label="Next month"
            >
              <ChevronRight />
            </button>
          </div>
          {reminders.problem && <p role="status">{reminders.problem}</p>}
      <div className="week">
            {["M", "T", "W", "T", "F", "S", "S"].map((v, i) => (
              <span key={i}>{v}</span>
            ))}
            {Array.from({ length: (month.getDay() + 6) % 7 }, (_, i) => (
              <span key={"gap" + i} aria-hidden="true" />
            ))}
            {Array.from({ length: shift(move(1), -1).getDate() }, (_, i) =>
              cell(shift(month, i)),
            )}
          </div>
          <p>Left bar · AM　 Right bar · PM　 • Check-in</p>
          <div className="row consistency">
            {periods.map((t) => (
              <span key={t}>
                {t} ·{" "}
                {
                  dates.filter((d) => {
                    const k = keyOf(d),
                      r = tracker.days[k]?.[t].filter((s) => due(s, k));
                    return r?.length && r.every((s) => s.done);
                  }).length
                }{" "}
                of the last 30 days
              </span>
            ))}
          </div>
        </dialog>
      )}
    </>
  );
}
