import { PreviewNotice } from "../config";
import { useStorageIssue, retry } from "../data/storage";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Pencil } from "lucide-react";
import { useSkin, go } from "../state";
import { Brand, Theme } from "./Auth";
import { core, questions, lines, valid, progress, initial } from "./questions";
import type { Questionnaire } from "../data/models";
import { Fields, PhotoInput } from "./Fields";

const unsignedQuestions = questions.filter((q) => q.id !== "photo");
export function Questions() {
  const {
    user,
    requestAccount,
    draft,
    update,
    submit,
    photos,
    clearPhotos,
    flash,
    lastSaved,
    history,
  } = useSkin();
  const issue = useStorageIssue();
  const [error, warn] = useState("");
  const exit = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const list = user ? questions : unsignedQuestions;
  const index = list.findIndex((q) => q.id === draft.step);
  const q = list[index],
    value = draft.answers[q.id] || "",
    review = q.id === "review";
  useEffect(() => {
    window.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
    warn("");
  }, [q.id]);
  function invalid(message: string) {
    warn(message);
    requestAnimationFrame(() =>
      document
        .querySelector(".question [role=alert]")
        ?.scrollIntoView({ block: "center" }),
    );
  }
  function answer(next: Questionnaire) {
    warn("");
    if (
      q.id === "age" &&
      ["Under 18", "Prefer not to say"].includes(String(next.answers.age))
    )
      clearPhotos();
    update({ ...next, consent: false });
  }
  function move(step: string, editing = false) {
    update({ ...draft, step, editing });
  }
  function advance(skip = false) {
    if (review) {
      const missing = core.find((item) => !valid(draft, item));
      if (missing) return move(missing.id, true);
      if (!user) return requestAccount("report");
      if (!draft.consent)
        return invalid("Please confirm before submitting your answers.");
      if (issue)
        return invalid(
          "Save your changes before submitting. Free up space and try again.",
        );
      submit();
      return;
    }
    if (!q.optional && !valid(draft, q))
      return invalid(
        value.length
          ? "Please describe your selection to continue."
          : "Choose an answer to continue.",
      );
    const next = {
      ...draft,
      answers: { ...draft.answers },
      completed: [...new Set([...draft.completed, q.id])],
    };
    if (skip) {
      delete next.answers[q.id];
      if (q.id === "photo") clearPhotos();
      next.consent = false;
    }
    next.step = draft.editing ? "review" : list[index + 1].id;
    next.editing = false;
    update(next);
  }
  function back() {
    if (draft.editing) {
      move("review");
      return;
    }
    if (!index) {
      go("intro");
      return;
    }
    move(list[index - 1].id);
  }
  return (
    <main className="onboard survey">
      <header>
        <Brand />
        <div className="tools">
          <Theme />
          <button
            className="link"
            onClick={() =>
              user ? exit.current?.showModal() : requestAccount("save")
            }
          >
            Save &amp; Exit
          </button>
        </div>
      </header>
      <PreviewNotice />
      <form
        className="question"
        autoComplete="off"
        onSubmit={(e) => {
          e.preventDefault();
          advance();
        }}
      >
        <div className="row qbar">
          <button type="button" className="link" onClick={back}>
            <ArrowLeft size={18} />
            Back
          </button>
          <span aria-live="polite">
            {!issue && lastSaved > 0 && "Saved · "}
            {index < core.length
              ? "Question " + (index + 1) + " of " + core.length
              : q.label}
          </span>
        </div>
        <progress
          max={100}
          value={progress(draft)}
          aria-label="Questionnaire progress"
        />
        <h1 tabIndex={-1} ref={heading} id="prompt">
          {q.title}
        </h1>
        <p>
          {[
            q.optional ? "Optional." : "",
            q.multiple
              ? "Select all that apply."
              : q.options && !q.hint
                ? "Choose one."
                : "",
            q.hint,
          ]
            .filter(Boolean)
            .join(" ")}
        </p>
        {review ? (
          <>
            <div className="summary">
              {list.slice(0, -1).map((item) => {
                const summary = lines(draft, item.id);
                return (
                  <button
                    type="button"
                    key={item.id}
                    aria-label={"Edit " + item.label}
                    onClick={() => move(item.id, true)}
                  >
                    <span>
                      <span>{item.label}</span>
                      {item.id === "photo" && photos.length ? (
                        <span className="reviewPhotos">
                          {photos.map((url, i) => (
                            <img
                              src={url}
                              alt={"Sample " + (i + 1)}
                              key={url}
                            />
                          ))}
                        </span>
                      ) : summary.length ? (
                        summary.map((v, i) => (
                          <span key={i} className="answerLine">
                            {v}
                          </span>
                        ))
                      ) : item.optional ? (
                        "Skipped"
                      ) : (
                        "Answer needed"
                      )}
                    </span>
                    <Pencil size={17} />
                  </button>
                );
              })}
            </div>
            {user ? (
              <label className="consent">
                <input
                  type="checkbox"
                  checked={draft.consent}
                  onChange={(e) => {
                    warn("");
                    update({ ...draft, consent: e.target.checked });
                  }}
                />
                I confirm these are fictional answers and agree to use them for
                a simulated review on this device.
              </label>
            ) : (
              <p className="hint">
                Sign in to see your report. You can add optional photos later
                with your permission.
              </p>
            )}
          </>
        ) : q.options ? (
          <Fields key={q.id} q={q} change={answer} />
        ) : q.id === "photo" ? (
          <PhotoInput warn={invalid} />
        ) : (
          <textarea
            aria-labelledby="prompt"
            rows={6}
            maxLength={800}
            placeholder="Share anything we might have missed..."
            value={value}
            onChange={(e) =>
              answer({
                ...draft,
                answers: { ...draft.answers, notes: e.target.value },
              })
            }
          />
        )}
        {["health", "allergies", "sensitive", "notes"].includes(q.id) && (
          <p className="hint">Simulated review · Use fictional details only.</p>
        )}
        {user && review && history.length > 0 && (
          <button
            type="button"
            className="link"
            onClick={() => {
              if (
                window.confirm(
                  "Discard these edits and return to your last submitted answers?",
                )
              ) {
                clearPhotos();
                update(history[0]);
                go("skin");
              }
            }}
          >
            Discard edits
          </button>
        )}
        {error && <p role="alert">{error}</p>}
        <div className="qactions">
          {q.optional && (
            <button
              type="button"
              className="link"
              onClick={() => advance(true)}
            >
              {q.id === "photo" ? "Skip for now" : "Skip"}
            </button>
          )}
          <button className="primary" type="submit">
            {review
              ? "Get my skn id"
              : draft.editing
                ? "Save changes"
                : "Continue"}
          </button>
        </div>
        {!user && (
          <div className="unsignedNote">
            <span>Unsaved · Leaving or refreshing may clear your answers.</span>
            <button
              type="button"
              className="link"
              onClick={() => exit.current?.showModal()}
            >
              Discard draft
            </button>
          </div>
        )}
      </form>
      <dialog ref={exit} aria-labelledby="exitTitle">
        <div className="sheet">
          {!user ? (
            <>
              <h2 id="exitTitle">Discard your answers?</h2>
              <p>This will clear the unsaved questionnaire from this tab.</p>
              <div className="actions">
                <button
                  className="outline"
                  onClick={() => exit.current?.close()}
                >
                  Keep going
                </button>
                <button
                  className="danger"
                  onClick={() => {
                    exit.current?.close();
                    update(initial);
                    go("welcome");
                  }}
                >
                  Discard answers
                </button>
              </div>
            </>
          ) : (
            <>
              <h2 id="exitTitle">Save your place?</h2>
              <p>
                {issue
                  ? "We couldn’t save your latest answers. Free up storage and retry before leaving."
                  : "Continue from Home on this device. Photo previews clear when you reload."}
              </p>
              <div className="actions">
                <button
                  className="outline"
                  onClick={() => exit.current?.close()}
                >
                  Keep going
                </button>
                <button
                  className="primary"
                  onClick={() => {
                    if (issue) {
                      retry();
                      return;
                    }
                    exit.current?.close();
                    flash({ success: true, text: "Questionnaire saved" });
                    go("home");
                  }}
                >
                  {issue ? "Retry" : "Save & Exit"}
                </button>
              </div>
            </>
          )}
        </div>
      </dialog>
    </main>
  );
}
