import { Wordmark } from "../brand/Wordmark";
import { demoProfile } from "../../domain/clinicians";
import { Guidance } from "../components/Guidance";
import { indiaDate } from "../../domain/india";
import { PreviewNotice } from "../config";
import { priceLabel } from "../data/sources";
import { clinician } from "../data/opinions";
import { useState, useEffect } from "react";
import { Sun, Moon, ArrowLeft } from "lucide-react";
import {
  cases,
  decision,
  initialSteps,
  loadFixtures,
  publish,
  channelName,
  type CaseFile,
} from "../data/cases";
import { doctor, type Direction } from "../data/reviews";
import { products } from "../data/mock";
import { rankOptions } from "../data/engine";
import { lines, core } from "../onboarding/questions";
import { reason, timing, compatibility } from "../data/plan";
import { read, write } from "../data/storage";
import { applyTheme } from "../site/reader";
import type { Routine } from "../data/models";
import type { Manual } from "../data/tracking";
import "./reviewer.css";
const filters = ["Pending", "Waiting for answers", "Completed"];
function phase(c: CaseFile) {
  if (c.clarification) return 0;
  return c.review.status === "Reviewed"
    ? 2
    : c.review.status === "Information requested"
      ? 1
      : 0;
}
export function Reviewer() {
  const [access, grant] = useState(false),
    [queue, refresh] = useState<CaseFile[]>([]),
    [filter, setFilter] = useState(0),
    [file, open] = useState<CaseFile | null>(null);
  const [notice, setNotice] = useState(""),
    [dark, theme] = useState(document.documentElement.dataset.theme === "dark");
  const [loading, setLoading] = useState(false);
  const [queueError, setQueueError] = useState("");
  useEffect(() => {
    document
      .querySelector<HTMLElement>(".workspace h1")
      ?.focus({ preventScroll: true });
  }, [access, file]);
  function reload() {
    try {
      refresh(cases());
      setQueueError("");
    } catch {
      refresh([]);
      setQueueError(
        "We couldn’t open the queue. Check site permissions and try again.",
      );
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    document.title = "SKN ID · Reviewer workspace";
    if (!access) return;
    reload();
    window.addEventListener("storage", reload);
    return () => window.removeEventListener("storage", reload);
  }, [access]);
  function close(message = "") {
    setNotice(message);
    open(null);
    reload();
    window.scrollTo(0, 0);
  }
  const [identity, switchTo] = useState(() => {
    const n = Number(new URLSearchParams(location.search).get("opinion"));
    return Number.isSafeInteger(n) && n > 1 ? clinician(n) : doctor.name;
  });
  const clinicianInfo = demoProfile(identity);
  const assigned = queue.filter(
    (c) => (c.opinion?.clinician ?? doctor.name) === identity,
  );
  const visible = assigned.filter((c) => phase(c) === filter);
  return (
    <main className="workspace">
      <div className="deskBar row">
        <div className="row">
          <span className="logo"><Wordmark /></span>
          <span>Reviewer workspace</span>
        </div>
        <div className="row">
          <button
            className="icon"
            aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
            onClick={() => {
              const next = dark ? "light" : "dark";
              applyTheme(next);
              write("skn-theme", next);
              theme(!dark);
            }}
          >
            {dark ? <Sun /> : <Moon />}
          </button>
          {access && (
            <button
              className="link"
              onClick={() => {
                grant(false);
                refresh([]);
                open(null);
                setNotice("");
              }}
            >
              Sign out
            </button>
          )}
        </div>
      </div>
      <PreviewNotice />
      {!access ? (
        <section className="reviewLogin">
          <img src="/meera.webp" alt="Fictional reviewer" />
          <h1 tabIndex={-1}>Reviewer access</h1>
          <p>
            Explore fictional cases as a simulated dermatologist. No patients
            are contacted.
          </p>
          <button
            className="primary"
            onClick={() => {
              setLoading(true);
              grant(true);
            }}
          >
            Open workspace
          </button>
        </section>
      ) : file ? (
        file.clarification ? (
          <Reply file={file} close={close} />
        ) : (
          <CaseEditor file={file} close={close} />
        )
      ) : (
        <div className="inbox">
          <div className="deskTabs">
            <label>
              Simulated reviewer
              <select
                className="identity"
                value={identity}
                onChange={(e) => {
                  switchTo(e.target.value);
                  setFilter(0);
                  setNotice("");
                }}
              >
                {[
                  ...new Set([
                    doctor.name,
                    ...queue.map((c) => c.opinion?.clinician ?? doctor.name),
                  ]),
                ].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
            {filters.map((f, i) => (
              <button
                key={f}
                aria-pressed={i === filter}
                onClick={() => setFilter(i)}
              >
                {f}
                <span>{assigned.filter((x) => phase(x) === i).length}</span>
              </button>
            ))}
          </div>
          <section>
            <h1 tabIndex={-1}>
              {filter === 0 ? "Review requests" : filters[filter]}
            </h1>
            <p>
              {[clinicianInfo.location, ...clinicianInfo.languages].join(" · ")}
            </p>
            {notice && <p role="status">{notice}</p>}
            {queueError && (
              <p role="alert">
                {queueError}{" "}
                <button className="link" onClick={reload}>
                  Retry
                </button>
              </p>
            )}
            {loading && <p role="status">Loading review requests…</p>}
            {!loading && !queueError && visible.length === 0 && (
              <p role="status">
                {filter === 0
                  ? "No review requests for this dermatologist."
                  : filter === 1
                    ? "No cases are waiting for a reply."
                    : "Completed reviews will appear here."}
              </p>
            )}
            {visible.map((c) => (
              <button
                className="caseRow"
                key={c.prefix + (c.key ?? "") + c.opinion?.number}
                onClick={() => {
                  open(c);
                  window.scrollTo(0, 0);
                }}
              >
                <span>
                  <b>{c.user.name}</b>
                  {c.opinion && (
                    <small>
                      {c.clarification
                        ? "Clarification"
                        : "Opinion " + c.opinion.number}{" "}
                      · {c.opinion.clinician}
                    </small>
                  )}
                  {!c.opinion && <small>{c.user.email}</small>}
                </span>
                <span>
                  {lines(c.answers, "concerns")[0]}
                  <small>
                    {c.review.status} · {indiaDate(c.answers.submitted!)}
                  </small>
                </span>
                <span>{phase(c) === 0 ? "Review case" : "View case"}</span>
              </button>
            ))}
            <button
              className="link"
              onClick={() => {
                try {
                  loadFixtures();
                } catch {
                  setQueueError(
                    "We couldn’t add the examples. Check available space and try again.",
                  );
                  return;
                }
                switchTo(doctor.name);
                setNotice("");
                reload();
                setFilter(0);
              }}
            >
              Explore example cases
            </button>
          </section>
        </div>
      )}
    </main>
  );
}
function CaseEditor({
  file,
  close,
}: {
  file: CaseFile;
  close: (message?: string) => void;
}) {
  const { answers: q, review: r, prefs } = file;
  const locked = phase(file) !== 0;
  const assessment = rankOptions(q, prefs);
  const { flags, holds } = assessment;
  const candidates = locked
    ? products.filter((p) => r.ids.includes(p.id))
    : assessment.candidates;
  const [steps, setSteps] = useState(() => r.directions ?? initialSteps(file));
  const [note, setNote] = useState(r.note ?? ""),
    [guidance, setGuidance] = useState(r.guidance ?? ""),
    [request, ask] = useState(""),
    [error, warn] = useState("");
  const [images, setImages] = useState<string[]>([]);

  useEffect(() => {
    if (file.opinion || locked || typeof BroadcastChannel === "undefined")
      return;
    const ch = new BroadcastChannel(channelName(file));
    ch.onmessage = (e) => {
      if (Array.isArray(e.data))
        setImages(
          e.data.filter(
            (s) =>
              typeof s === "string" &&
              s.startsWith("blob:" + location.origin + "/"),
          ),
        );
    };
    ch.postMessage("preview");
    return () => ch.close();
  }, [file, locked]);
  function update(index: number, value: Partial<Direction>) {
    setSteps(steps.map((s, i) => (i === index ? { ...s, ...value } : s)));
  }
  function publishResult(info: boolean) {
    if (info && !request.trim())
      return warn("Write the question you want the user to answer.");
    if (
      !info &&
      (!note.trim() || steps.some((s) => s.id >= 0 && !s.how.trim()))
    )
      return warn(
        "Include a personalised note and instructions for each approved product.",
      );
    try {
      const notified = publish(
        file,
        decision(
          file,
          steps,
          note.trim(),
          guidance.trim(),
          info ? request.trim() : "",
        ),
      );
      close(
        (info ? "Information requested. " : "Review submitted. ") +
          (notified
            ? "The user has been notified."
            : "The update is saved, but the notification couldn’t be delivered."),
      );
    } catch (e) {
      warn(String(e));
    }
  }
  const proposed = decision(file, steps, note, guidance, "");
  const planned: Routine = { AM: [], PM: [] };
  for (const id of proposed.ids)
    for (const t of timing(products[id], proposed).times)
      planned[t].push({ id, done: false });
  const tracker = file.opinion
    ? { manual: [], days: {} as Record<string, Routine> }
    : read<{ manual: Manual[]; days: Record<string, Routine> }>(
        file.prefix + "tracker",
        { manual: [], days: {} },
      );
  const latest = tracker.days[Object.keys(tracker.days).sort().pop() || ""];
  const messages = compatibility(q, planned, tracker.manual, proposed);
  const original = r.originalIds ?? r.ids;
  return (
    <section className="caseFile">
      <button className="link back" onClick={() => close()}>
        <ArrowLeft size={18} />
        Review queue
      </button>
      <h1 tabIndex={-1}>{file.user.name}</h1>
      <p>
        {!file.opinion && file.user.email + " · "}
        {r.status} · Fictional case ·{" "}
        {!file.opinion
          ? "Initial review · Free"
          : file.opinion.fee
            ? "Simulated payment · ₹" + file.opinion.fee
            : "Previous pricing"}
      </p>
      {file.opinion && (
        <div className="caseFlags">
          <h2>
            Independent opinion {file.opinion.number} · {file.opinion.clinician}
          </h2>
          <p>Sharing confirmed · Prior opinions are withheld.</p>
          {file.opinion.reason && <p>Reason · {file.opinion.reason}</p>}
          {file.opinion.questions && (
            <p>Questions · {file.opinion.questions}</p>
          )}
          {file.opinion.messages.map((m, i) => (
            <p key={i}>
              {m.question} · {m.answer}
            </p>
          ))}
        </div>
      )}
      <div className="caseColumns">
        <div>
          <section className="caseFlags">
            <h2>Review flags</h2>
            <p>
              Confirmed allergies ·{" "}
              {q.confirmedAllergies
                ?.map((v) => (v === "Other" ? q.answers.allergiesOther : v))
                .join(", ") || "None recorded"}
            </p>
            <p>Reaction to products · {lines(q, "sensitive")[0]}</p>
            {[...holds, ...flags].map((f) => (
              <p key={f}>{f}</p>
            ))}
            <Guidance />
          </section>
          <h2>Reported answers</h2>
          <dl>
            {core.map((item) => (
              <div key={item.id}>
                <dt>{item.label}</dt>
                <dd>
                  {lines(q, item.id).map((line, i) => (
                    <div key={i}>{line}</div>
                  ))}
                </dd>
              </div>
            ))}
          </dl>
          <h3>Additional notes</h3>
          <p>{q.answers.notes || "None added"}</p>
          {!file.opinion && (
            <>
              <h3>Consented photos</h3>
              {images.length ? (
                <div className="casePhotos">
                  {images.map((url) => (
                    <a key={url} href={url} target="_blank" rel="noreferrer">
                      <img src={url} alt="Shared photo" />
                    </a>
                  ))}
                </div>
              ) : (
                <p>
                  No active previews. Photos are temporary and available only
                  while the submitting tab is open.
                </p>
              )}
              <h3>Latest tracker</h3>
              {latest ? (
                (["AM", "PM"] as const).map((t) => (
                  <p key={t}>
                    {t} ·{" "}
                    {latest[t]
                      .map(
                        (s) =>
                          products[s.id]?.name ||
                          tracker.manual.find((m) => m.id === s.id)?.name,
                      )
                      .join(", ") || "No steps"}
                  </p>
                ))
              ) : (
                <p>No recorded products</p>
              )}
            </>
          )}
        </div>
        <div>
          <h2>Preliminary recommendations</h2>
          <p>
            Budget · ₹{prefs.min.toLocaleString("en-IN")}–₹
            {prefs.max.toLocaleString("en-IN")} per product ·{" "}
            {prefs.attributes.join(", ") || "No attribute filters"}
            {prefs.avoid && " · Avoiding " + prefs.avoid}
          </p>
          <p>
            {original.map((id) => products[id].name).join(" · ") ||
              "No matching products"}
          </p>
          <h2>{locked ? "Decision" : "Review the routine"}</h2>
          {r.request && <p>Requested information · {r.request}</p>}
          <fieldset disabled={locked}>
            {steps.map((s, i) => {
              const p = products[s.id];
              const options = candidates.filter(
                (x) => x.category === s.category,
              );
              return (
                <section className="decisionStep" key={s.category}>
                  <label>
                    {s.category}
                    <select
                      value={s.id}
                      onChange={(e) => {
                        const next = products[Number(e.target.value)];
                        update(i, {
                          id: Number(e.target.value),
                          how: next ? timing(next, r).how : "",
                          precaution: "",
                        });
                      }}
                    >
                      <option value={-1}>Remove step</option>
                      {options.map((x) => (
                        <option key={x.id} value={x.id}>
                          {x.brand} · {x.name} · {priceLabel(x)}
                          {original.includes(x.id) ? " (original)" : ""}
                        </option>
                      ))}
                    </select>
                  </label>
                  {p && (
                    <>
                      <div className="reviewItem">
                        <img
                          src={"/" + p.id + (p.id >= 8 ? ".jpg" : ".webp")}
                          alt={p.name}
                        />
                        <div>
                          <p>{reason(p, q)}</p>
                          <small>{p.ingredients}</small>
                        </div>
                      </div>
                      <label>
                        Schedule for {s.category}
                        <select
                          value={s.when}
                          onChange={(e) => update(i, { when: e.target.value })}
                        >
                          {(s.category === "Sunscreen"
                            ? ["AM"]
                            : s.category === "Serum"
                              ? ["AM", "PM", "Alternate PM"]
                              : ["AM", "PM", "AM/PM"]
                          ).map((t) => (
                            <option key={t}>{t}</option>
                          ))}
                        </select>
                      </label>
                      <label>
                        How to use {s.category}
                        <textarea
                          rows={2}
                          value={s.how}
                          onChange={(e) => update(i, { how: e.target.value })}
                        />
                      </label>
                      <label>
                        Precautions for {s.category}
                        <input
                          value={s.precaution}
                          onChange={(e) =>
                            update(i, { precaution: e.target.value })
                          }
                        />
                      </label>
                    </>
                  )}
                </section>
              );
            })}
            <h3>Review preview</h3>
            {(["AM", "PM"] as const).map((t) => (
              <p key={t}>
                {t} ·{" "}
                {planned[t].map((s) => products[s.id].name).join(" → ") ||
                  "No steps"}
              </p>
            ))}
            {messages.map((msg) => (
              <p key={msg}>{msg}</p>
            ))}
            <label>
              Personalised note
              <textarea
                rows={4}
                value={note}
                placeholder="Explain the important decisions and changes."
                onChange={(e) => setNote(e.target.value)}
              />
            </label>
            <label>
              Routine precautions
              <textarea
                rows={2}
                value={guidance}
                onChange={(e) => setGuidance(e.target.value)}
              />
            </label>
            {!locked && (
              <>
                <p>
                  Submitting approves only the selected products in this
                  simulation. The user’s tracker stays unchanged.
                </p>
                <button
                  className="primary"
                  onClick={() => publishResult(false)}
                >
                  Submit completed review
                </button>
                <label>
                  Question for the user
                  <textarea
                    rows={2}
                    value={request}
                    onChange={(e) => ask(e.target.value)}
                  />
                </label>
                <button className="outline" onClick={() => publishResult(true)}>
                  Request information
                </button>
              </>
            )}
          </fieldset>
          {error && <p role="alert">{error}</p>}
        </div>
      </div>
    </section>
  );
}
function Reply({
  file,
  close,
}: {
  file: CaseFile;
  close: (message?: string) => void;
}) {
  const [reply, set] = useState(""),
    [error, warn] = useState("");
  return (
    <section className="caseFile">
      <button className="link back" onClick={() => close()}>
        Review queue
      </button>
      <h1 tabIndex={-1}>Free clarification</h1>
      <p>
        {file.opinion?.clinician} · {file.user.name}
      </p>
      <h2>Original feedback</h2>
      <p>{file.review.note}</p>
      <p>{file.review.guidance}</p>
      {file.review.ids.map((id) => (
        <p key={id}>
          {products[id].name} · {timing(products[id], file.review).how}
        </p>
      ))}
      {file.opinion?.clarifications.map((c, i) => (
        <div key={i}>
          <h3>{c.question}</h3>
          <p>{c.answer}</p>
        </div>
      ))}
      <label>
        Correction or clarification
        <textarea
          rows={4}
          value={reply}
          onChange={(e) => set(e.target.value)}
        />
      </label>
      <button
        disabled={!reply.trim()}
        className="primary"
        onClick={() => {
          try {
            const notified = publish(file, file.review, reply.trim());
            close(
              notified
                ? "Reply sent. The user has been notified."
                : "Reply saved. The notification couldn’t be delivered.",
            );
          } catch (e) {
            warn(String(e));
          }
        }}
      >
        Send free reply
      </button>
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
