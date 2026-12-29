import { demoProfile } from "../../domain/clinicians";
import { indiaDate } from "../../domain/india";
import { useState, useRef, useLayoutEffect, useId } from "react";
import { X } from "lucide-react";
import { useSkin } from "../state";
import {
  request,
  saveThread,
  useThread,
  keyOf,
  titleOf,
  type Opinion,
} from "../data/opinions";
import { quote } from "../../domain/opinions";
import { products } from "../data/mock";
import { doctor } from "../data/reviews";
import { timing } from "../data/plan";
import "./opinions.css";

function steps(o: Opinion) {
  return o.review.ids.map((id) => {
    const p = products[id],
      t = timing(p, o.review),
      d = o.review.directions?.find((s) => s.id === id);
    return {
      category: p.category,
      name: p.name,
      when: d?.when ?? t.times.join("/"),
      how: t.how,
      frequency: t.frequency,
      precaution: d?.precaution ?? "",
    };
  });
}
function compare(a: Opinion, b: Opinion) {
  const left = steps(a),
    right = steps(b);
  const rows = [...new Set([...left, ...right].map((s) => s.category))].map(
    (category) => {
      const describe = (list: typeof left) => {
        const s = list.find((x) => x.category === category);
        return s
          ? [s.name, s.when, s.frequency, s.how, s.precaution]
              .filter(Boolean)
              .join(" · ")
          : "Not included";
      };
      return [category, describe(left), describe(right)];
    },
  );
  rows.push(
    ["Precautions", a.review.guidance ?? "", b.review.guidance ?? ""],
    ["Feedback", a.review.note ?? "", b.review.note ?? ""],
  );
  return rows.filter(([, x, y]) => x !== y);
}
function Details({ entry }: { entry: Opinion }) {
  const profile = demoProfile(entry.clinician);
  const r = entry.review;
  return (
    <article className="opEntry">
      <h3>{entry.clinician}</h3>
      <p>
        {r.date} ·{" "}
        {entry.fee
          ? "₹" + entry.fee + " simulated"
          : entry.number === 1
            ? "Free"
            : "Previous pricing"}
      </p>
      <details>
        <summary>Dermatologist profile</summary>
        <p>Dermatologist · Fictional profile</p>
        <p>{profile.location}</p>
        {profile.languages.length > 0 && (
          <p>Languages · {profile.languages.join(", ")}</p>
        )}
        <p>
          {entry.number === 1
            ? doctor.bio
            : "Independent reviewer for this simulated case. Credentials are unverified."}
        </p>
      </details>
      <p>{r.note}</p>
      {r.guidance && <p>{r.guidance}</p>}
      <h3>Recommendations</h3>
      {steps(entry).map((s) => (
        <details key={s.category}>
          <summary>
            {s.when} · {s.name}
          </summary>
          <p>
            {s.frequency} · {s.how}
          </p>
          {s.precaution && <p>{s.precaution}</p>}
        </details>
      ))}
      {!r.ids.length && <p>No products recommended.</p>}
      {entry.clarifications.map((c, i) => (
        <div key={i}>
          <h3>Clarification · {indiaDate(c.date)}</h3>
          <p>{c.question}</p>
          <p>{c.answer ?? "Waiting for a reply"}</p>
        </div>
      ))}
    </article>
  );
}
type Mode = "request" | "history" | "clarify" | "reply" | "";
export function Opinions({
  stamp,
  archive = false,
}: {
  stamp: string;
  archive?: boolean;
}) {
  const { prefix, prefs } = useSkin(),
    key = keyOf(prefix, stamp),
    thread = useThread(key);
  const [mode, setMode] = useState<Mode>(""),
    [index, select] = useState(0),
    [against, change] = useState(0),
    [error, warn] = useState(""),
    [status, notify] = useState("");
  const snapshot = useRef("");
  const dialog = useRef<HTMLDialogElement>(null),
    label = useId();
  useLayoutEffect(() => {
    const el = dialog.current;
    if (!mode || !el) return;
    el.showModal();
    el.scrollTop = 0;
    el.querySelector("h2")?.focus();
    return () => el.close();
  }, [mode]);
  if (!thread) return null;
  const entries = thread.opinions,
    last = entries[entries.length - 1],
    pending = last.review.status !== "Reviewed",
    waiting = last.review.status === "Information requested";
  const done = entries.filter((e) => e.review.status === "Reviewed"),
    entry = done[index] ?? done[0],
    number = entries.length + 1,
    offer = quote(number);
  const differences =
    entry.number !== done[against]?.number ? compare(done[against], entry) : [];
  const trigger =
    number === 2 ? "Request a second opinion" : "Request another opinion";
  function open(next: Mode, i = done.length - 1) {
    snapshot.current = JSON.stringify(thread);
    select(i);
    change(i === 0 && done.length > 1 ? 1 : 0);
    warn("");
    notify("");
    setMode(next);
  }
  const heading =
    mode === "history"
      ? "Opinion history"
      : mode === "clarify"
        ? "Free clarification"
        : mode === "reply"
          ? "Reply to your reviewer"
          : trigger;
  const hasOpen = entry.clarifications.some((c) => !c.answer);
  return (
    <div className="opinions">
      {pending ? (
        <div role="status">
          <strong>
            {titleOf(last.number)} ·{" "}
            {waiting
              ? "Reply needed"
              : last.review.status === "Under review"
                ? "Under review"
                : "Assigned"}
          </strong>
          <p>
            {last.clinician} ·{" "}
            {last.fee ? "Simulated ₹" + last.fee : "Previous pricing"} ·{" "}
            {quote(last.number).estimate}
          </p>
          {waiting ? (
            <>
              <p>{last.review.request}</p>
              <button className="outline" onClick={() => open("reply")}>
                Send information
              </button>
            </>
          ) : (
            <small>We’ll notify you here when it’s ready.</small>
          )}
        </div>
      ) : (
        !archive && (
          <div className="offerLine">
            <button
              className="outline"
              aria-haspopup="dialog"
              onClick={() => open("request")}
            >
              {trigger}
            </button>
            <small>₹{offer.priceINR} · Simulated payment</small>
          </div>
        )
      )}
      {done.length > 1 && <small>Your original plan is unchanged.</small>}
      {done.some((o) => o.clarifications.some((c) => !c.answer)) && (
        <small role="status">Support request pending</small>
      )}
      <div className="opLinks">
        <button className="link" onClick={() => open("history")}>
          Opinion history ({done.length})
        </button>
      </div>
      {status && <small role="status">{status}</small>}
      {mode && (
        <dialog
          ref={dialog}
          aria-labelledby={label}
          onCancel={() => setMode("")}
          className="opDialog"
        >
          <div className="sheet" key={mode}>
            <div className="row">
              <h2 tabIndex={-1} id={label}>
                {heading}
              </h2>
              <button
                className="icon"
                aria-label="Close"
                onClick={() => setMode("")}
              >
                <X />
              </button>
            </div>
            {mode === "history" ? (
              <>
                <p>Simulated reviews · Your routine is unchanged.</p>
                <label>
                  Review
                  <select
                    value={index}
                    onChange={(e) => {
                      const i = Number(e.target.value);
                      select(i);
                      change(i === 0 ? 1 : 0);
                    }}
                  >
                    {done.map((o, i) => (
                      <option key={i} value={i}>
                        {titleOf(o.number)} ·{" "}
                        {o.review.date?.replace(/[A-Za-z]{4,}/g, (word) =>
                          word.slice(0, 3),
                        )}
                      </option>
                    ))}
                  </select>
                </label>
                {differences.length > 0 && (
                  <small>
                    <strong>Guidance differs.</strong> Resolve conflicting
                    advice before changing your routine.
                  </small>
                )}
                <Details entry={entry} />
                {!hasOpen && (
                  <button
                    className="link"
                    onClick={() => open("clarify", index)}
                  >
                    Report an issue
                  </button>
                )}
                {done.length > 1 && (
                  <section className="opDiff">
                    <h3>Compare opinions</h3>
                    <label>
                      Compare with
                      <select
                        value={against}
                        onChange={(e) => change(Number(e.target.value))}
                      >
                        {done.map(
                          (o, i) =>
                            i !== index && (
                              <option key={i} value={i}>
                                {o.number} · {o.clinician}
                              </option>
                            ),
                        )}
                      </select>
                    </label>
                    {differences.length ? (
                      <>
                        {differences.map(([name, x, y]) => (
                          <details key={name}>
                            <summary>{name}</summary>
                            <p>
                              <b>{done[against].clinician}</b>
                              <br />
                              {x || "None added"}
                            </p>
                            <p>
                              <b>{entry.clinician}</b>
                              <br />
                              {y || "None added"}
                            </p>
                          </details>
                        ))}
                      </>
                    ) : (
                      <p>These recommendations and notes match.</p>
                    )}
                  </section>
                )}
              </>
            ) : (
              mode && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const f = new FormData(e.currentTarget),
                      text = (key: string) => String(f.get(key) ?? "").trim();
                    const next = structuredClone(thread),
                      target = next.opinions[index];
                    try {
                      if (snapshot.current !== JSON.stringify(thread))
                        throw Error(
                          "This report changed. Close this window and reopen the report.",
                        );
                      if (mode === "request") {
                        if (pending || Number(f.get("number")) !== number)
                          throw Error(
                            "This request changed. Reopen the report.",
                          );
                        request(
                          next,
                          text("reason"),
                          text("questions"),
                          f.has("consent"),
                          prefs,
                        );
                      } else {
                        if (!text("message"))
                          throw Error("Add a message before sending.");
                        if (mode === "clarify") {
                          if (hasOpen)
                            throw Error("A clarification is already pending.");
                          target.clarifications.push({
                            question: text("message"),
                            date: new Date().toISOString(),
                          });
                        } else {
                          if (!waiting)
                            throw Error("This question was already answered.");
                          const o = next.opinions[next.opinions.length - 1];
                          o.messages.push({
                            question: o.review.request!,
                            answer: text("message"),
                          });
                          delete o.review.request;
                          o.review.status = "Under review";
                        }
                      }
                      saveThread(key, thread, next);
                      setMode("");
                      notify(
                        mode === "request"
                          ? "Request submitted. No payment was taken."
                          : "Message sent. We’ll notify you when your reviewer replies.",
                      );
                    } catch (e) {
                      warn(
                        e instanceof Error
                          ? e.message
                          : "Unable to save. Try again.",
                      );
                    }
                  }}
                >
                  {mode === "request" ? (
                    <>
                      <p>
                        Another dermatologist will independently review this
                        case without seeing earlier opinions. Your current plan
                        stays in place.
                      </p>
                      <div className="opQuote">
                        <strong>
                          ₹{offer.priceINR} · Simulated payment ·{" "}
                          {offer.estimate}
                        </strong>
                        <p>{offer.includes}</p>
                        <small>No real payment will be taken.</small>
                      </div>
                      <label>
                        Why another opinion? (optional)
                        <textarea rows={2} name="reason" maxLength={1000} />
                      </label>
                      <label>
                        Additional concerns or questions (optional)
                        <textarea rows={2} name="questions" maxLength={1000} />
                      </label>
                      <input type="hidden" name="number" value={number} />
                      <label className="opCheck">
                        <input type="checkbox" required name="consent" />I agree
                        to share my name and questionnaire, including health
                        information, product preferences and these messages with
                        the new dermatologist. Photos are excluded.
                      </label>
                      <small>
                        Fictional data only. Corrections and clarifications are
                        always free.
                      </small>
                      <button
                        type="submit"
                        disabled={pending}
                        className="primary"
                      >
                        Simulate ₹{offer.priceINR} payment and request
                      </button>
                    </>
                  ) : (
                    <>
                      <p>
                        {mode === "reply"
                          ? last.review.request
                          : "Ask " +
                            entry.clinician +
                            " to clarify incomplete guidance or correct an error. This is free and won’t use an opinion."}
                      </p>
                      <label>
                        Your message
                        <textarea
                          required
                          rows={4}
                          name="message"
                          maxLength={1000}
                        />
                      </label>
                      <button type="submit" className="primary">
                        Send message
                      </button>
                    </>
                  )}
                  {error && <p role="alert">{error}</p>}
                </form>
              )
            )}
          </div>
        </dialog>
      )}
    </div>
  );
}
