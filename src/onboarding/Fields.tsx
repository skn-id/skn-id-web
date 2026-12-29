import { Check } from "lucide-react";
import { useSkin } from "../state";
import {
  details,
  exclusive,
  selections,
  tones,
  type Question,
} from "./questions";
import type { Questionnaire } from "../data/models";

export function Fields({
  q,
  change,
}: {
  q: Question;
  change: (next: Questionnaire) => void;
}) {
  const { draft } = useSkin();
  const chosen = selections(draft, q.id);
  const confirmed = draft.confirmedAllergies || [];
  const tone = q.id === "tone";
  function pick(option: string) {
    const values = chosen.includes(option)
      ? chosen.filter((v) => v !== option)
      : exclusive.includes(option)
        ? [option]
        : [...chosen.filter((v) => !exclusive.includes(v)), option];
    const next = {
      ...draft,
      answers: { ...draft.answers, [q.id]: q.multiple ? values : option },
    };
    if (q.id === "allergies")
      next.confirmedAllergies = confirmed.filter((v) => values.includes(v));
    const active = details(next, q.id);
    for (const [key] of details(draft, q.id))
      if (!active.some(([k]) => k === key)) delete next.answers[key];
    change(next);
  }
  return (
    <>
      <div
        className={
          "choices " +
          (tone ? "tones" : q.options!.length > 4 ? "compact" : "") +
          (q.id === "concerns" ? " concerns" : "")
        }
        role={q.multiple ? "group" : "radiogroup"}
        aria-labelledby="prompt"
      >
        {q.options!.map((option, i) => {
          const checked = chosen.includes(option),
            swatch = tone && i < 10;
          return (
            <label
              key={option}
              className={
                (checked ? "chosen " : "") +
                (swatch ? "swatch" : tone ? "toneSkip" : "")
              }
              style={swatch ? { backgroundColor: tones[i] } : undefined}
            >
              <input
                type={q.multiple ? "checkbox" : "radio"}
                name={q.id}
                checked={checked}
                aria-label={option}
                onChange={() => pick(option)}
              />
              {swatch ? (
                <span
                  className="toneNumber"
                  style={{ color: i < 5 ? "#151515" : "#fff" }}
                >
                  {i + 1}
                </span>
              ) : (
                option
              )}
              <span className="mark">{checked && <Check size={15} />}</span>
            </label>
          );
        })}
      </div>
      {tone && (
        <a
          className="link scale"
          href="https://skintone.google/the-scale"
          target="_blank"
          rel="noreferrer"
        >
          About the Monk Skin Tone Scale
        </a>
      )}
      {q.id === "age" && chosen.includes("Under 18") && (
        <p>
          Use fictional answers only. Photo upload is unavailable for under-18
          profiles.
        </p>
      )}
      {q.id === "allergies" && chosen.some((v) => !exclusive.includes(v)) && (
        <fieldset className="confirmAllergy">
          <legend>Which are confirmed allergies? (optional)</legend>
          <p>Other selections are saved as preferences.</p>
          {chosen.map((v) => (
            <label key={v}>
              <input
                type="checkbox"
                checked={confirmed.includes(v)}
                onChange={(e) =>
                  change({
                    ...draft,
                    confirmedAllergies: e.target.checked
                      ? [...confirmed, v]
                      : confirmed.filter((x) => x !== v),
                  })
                }
              />
              {v === "Other" ? draft.answers.allergiesOther || "Other" : v}
            </label>
          ))}
        </fieldset>
      )}
      {details(draft, q.id).map(([key, label, required]) => (
        <label className="extraField" key={key}>
          {label}
          {!required && " (optional)"}
          <textarea
            rows={required ? 2 : 3}
            maxLength={400}
            aria-required={required}
            value={draft.answers[key] || ""}
            onChange={(e) =>
              change({
                ...draft,
                answers: { ...draft.answers, [key]: e.target.value },
              })
            }
          />
        </label>
      ))}
    </>
  );
}

export function PhotoInput({ warn }: { warn: (message: string) => void }) {
  const { photos, setPhotos, photoConsent, allowPhotos, draft, update } =
    useSkin();
  function replace(next: string[]) {
    photos
      .filter((url) => !next.includes(url))
      .forEach((url) => URL.revokeObjectURL(url));
    setPhotos(next);
    update({ ...draft, consent: false });
  }
  function input(title: string, index = -1, camera = false) {
    return (
      <label className="upload">
        {title}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          capture={camera ? "user" : undefined}
          multiple={index === -1 && !camera}
          disabled={!photoConsent}
          onChange={(e) => {
            const files = Array.from(e.target.files || []);
            e.target.value = "";
            if (!files.length) return;
            if (
              files.some(
                (file) =>
                  !["image/jpeg", "image/png", "image/webp"].includes(
                    file.type,
                  ) || file.size > 5000000,
              )
            )
              return warn("Choose JPG, PNG or WebP files up to 5 MB each.");
            if (index < 0 && photos.length + files.length > 3)
              return warn("Use up to three photos. Remove one to make room.");
            warn("");
            const urls = files.map((f) => URL.createObjectURL(f));
            const next = photos.slice();
            next.splice(
              index < 0 ? photos.length : index,
              index < 0 ? 0 : 1,
              ...urls,
            );
            replace(next);
          }}
        />
      </label>
    );
  }
  if (["Under 18", "Prefer not to say"].includes(String(draft.answers.age)))
    return <p>Photo upload is available only for adult profiles.</p>;
  return (
    <>
      <p>
        Use up to three fictional images in natural light, in focus and without
        filters.
      </p>
      <label className="consent">
        <input
          type="checkbox"
          checked={photoConsent}
          onChange={(e) => {
            allowPhotos(e.target.checked);
            if (!e.target.checked) replace([]);
          }}
        />
        I agree to process these fictional photos on this device and share them
        with the simulated reviewer.
      </label>
      <p className="hint">
        Photos stay on this device. Reviewer access ends when you reload, sign
        out or receive a response.
      </p>
      <div className="photoOptions">
        {photos.length < 3 && (
          <>
            {input("Upload from device")}
            {"ontouchstart" in window && input("Take a photo", -1, true)}
          </>
        )}
      </div>
      {photos.map((url, i) => (
        <div className="photoEdit" key={url}>
          <img
            className="previewPhoto"
            src={url}
            alt={"Sample " + (i + 1)}
            onError={() => {
              replace(photos.filter((x) => x !== url));
              warn("That photo could not be opened. Try a different file.");
            }}
          />
          {input("Replace", i)}
          <button
            className="link"
            type="button"
            onClick={() => replace(photos.filter((x) => x !== url))}
          >
            Remove
          </button>
        </div>
      ))}
    </>
  );
}
