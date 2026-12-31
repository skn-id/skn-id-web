import { offer } from "../../domain/opinions";
import { Opinions } from "../components/Opinions";
import { ArrowLeft } from "lucide-react";
import { useState } from "react";
import { useSkin } from "../state";
import { doctor, profileOf } from "../data/reviews";
import { Plan } from "../components/Plan";
import { assess } from "../data/engine";

import { products } from "../data/mock";
import { keyOf, useThread } from "../data/opinions";
function Portrait() {
  const [failed, fail] = useState(false);
  return failed ? (
    <div
      className="portraitFallback"
      role="img"
      aria-label="Portrait unavailable"
    >
      MK
    </div>
  ) : (
    <img src={doctor.portrait} alt={doctor.name} onError={() => fail(true)} />
  );
}
export function Doctor() {
  return (
    <div className="account">
      <a className="link back" href="#skin">
        <ArrowLeft size={18} />
        skn id
      </a>
      <div className="doctorDetail">
        <Portrait />
        <div>
          <h1>{doctor.name}</h1>
          <h3>{doctor.title}</h3>
          <p>{doctor.bio}</p>
          {doctor.fictional && <p>Fictional profile · Synthetic portrait</p>}
        </div>
      </div>
      {[
        ["Location", doctor.location],
        ["Specialisation", doctor.specialisation],
        ["Medical degree", doctor.qualifications.primary ?? "Unverified"],
        [
          "Specialist qualification",
          doctor.qualifications.specialist ?? "Unverified",
        ],
        [
          "State medical council",
          doctor.registration.stateMedicalCouncil ?? "Not listed",
        ],
        [
          "Registration number",
          doctor.registration.registrationNumber ??
            "Not applicable · fictional",
        ],
        ["Languages", doctor.languages.join(", ")],
        ...(doctor.experience
          ? [["Experience", doctor.experience + " years"]]
          : []),
      ].map(([k, v]) => (
        <div className="row stat" key={k}>
          <span>{k}</span>
          {v}
        </div>
      ))}
    </div>
  );
}
function ReviewerIdentity({ showLink = false }: { showLink?: boolean } = {}) {
  return (
    <a
      href="#doctor"
      className="identityPerson"
      aria-label={
        showLink
          ? "View profile for " + doctor.name
          : "View " + doctor.name + "’s profile"
      }
    >
      <Portrait />
      <span>
        <strong>{doctor.name}</strong>
        <small>{doctor.title}</small>
        {showLink && <span className="profileLink">View profile</span>}
      </span>
    </a>
  );
}
function Etching() {
  return (
    <svg
      aria-hidden="true"
      className="etch"
      viewBox="0 0 360 300"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.1"
      strokeLinecap="round"
    >
      {Array.from({ length: 25 }, (_, i) => {
        const r = 12 + i * 7;
        return (
          <path
            key={i}
            strokeDasharray={`${r * 2.6} ${5 + (i % 4)} ${r * 1.35} 9`}
            strokeDashoffset={i * 5}
            d={`M ${177 - r * 1.45} 335 C ${187 - r * 1.18} 250 ${183 - r} 200 ${183 - r} 133 a ${r} ${r * 0.97} 0 1 1 ${2 * r} 0 Q ${183 + r} 279 ${107 + r * 1.1} 342`}
          />
        );
      })}
    </svg>
  );
}
export function Skin() {
  const {
    user,
    review,
    submittedDraft: draft,
    pending,
    editSkin,
    prefs,
    prefix,
  } = useSkin();
  const firstName = user?.name.trim().split(/\s+/)[0];
  const thread = useThread(keyOf(prefix, draft.submitted!));
  const last = thread?.opinions[thread.opinions.length - 1];
  const profile = profileOf(draft);
  const goals = assess(draft)
    .reported.goals.slice(0, 2)
    .map((v) => v.toLowerCase());
  const type =
    profile.type === "Unsure" || draft.answers.skin === "Other"
      ? ""
      : profile.type + " skin";
  const focus = new Intl.ListFormat("en-IN").format(goals);
  const summary = focus
    ? type
      ? type + " with " + focus
      : "Your focus is " + focus
    : type || "Your skin profile is ready";
  const status =
    last && last.number > 1
      ? last.review.status === "Reviewed"
        ? "Opinion " + last.number + " ready"
        : last.review.request
          ? "Reply needed"
          : "Opinion " + last.number + " pending"
      : "Reviewed";
  return (
    <>
      <section className="metalID">
        <Etching />
        <div className="idIntro">
          <h1>{firstName ? firstName + "’s SKN ID" : "Your SKN ID"}</h1>
          <p>{summary}.</p>
        </div>
        <div className={"idBase" + (pending ? " awaiting" : "")}>
          {(!pending || review.reviewer) && <ReviewerIdentity showLink />}
          {pending ? (
            <div className="pending" role="status">
              {review.status === "Information requested" ? (
                <>
                  <strong>More information needed</strong>
                  <p>
                    Open your preliminary recommendations to see your
                    dermatologist’s question.
                  </p>
                  <small>Simulated review</small>
                </>
              ) : (
                <>
                  <strong>Your dermatologist review is on its way.</strong>
                  <p>
                    A dermatologist will review your skin profile and
                    recommendations. We’ll let you know when your updated skn id
                    is ready.
                  </p>
                  <small>
                    {review.status === "Under review" ? "Under review · " : ""}
                    {offer.estimate} · Simulated review
                  </small>
                </>
              )}
            </div>
          ) : (
            <div className="idState" role="status">
              {status} · Simulated
            </div>
          )}
          <a href="#review" className="idAction">
            {pending ? "View preliminary recommendations" : "View review"}
          </a>
        </div>
      </section>
      <section className="profileSummary">
        <div className="row">
          <h2>Skin profile</h2>
          <button
            className="link"
            onClick={editSkin}
            aria-label="Edit skin information"
          >
            Edit
          </button>
        </div>
        <dl>
          {[
            ["Skin type", profile.type],
            ["Sensitivity", profile.sensitivity],
            ["Main concerns", profile.concerns],
            [
              "Budget per product",
              prefs.min
                ? "₹" +
                  prefs.min.toLocaleString("en-IN") +
                  "–₹" +
                  prefs.max.toLocaleString("en-IN")
                : prefs.max === 5000
                  ? "Flexible"
                  : "Up to ₹" + prefs.max.toLocaleString("en-IN"),
            ],
          ].map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </section>
      <Plan />
    </>
  );
}
export function ReviewDetail() {
  const { review, submittedDraft: draft, pending, editSkin, show } = useSkin();
  const requested = review.status === "Information requested";
  return (
    <article className="reviewDetail">
      <a className="link back" href="#skin">
        <ArrowLeft size={18} />
        skn id
      </a>
      <h1>{pending ? "Preliminary review" : "Dermatologist review"}</h1>
      {pending ? (
        <div className="reviewMessage">
          <h2>
            {requested
              ? "More information needed"
              : review.status === "Pending"
                ? "Awaiting review"
                : "Under review"}
          </h2>
          <p>
            {requested
              ? review.request || "Update your answers to continue."
              : "Free simulated review · " + offer.estimate}
          </p>
          {requested ? (
            <button className="outline" onClick={editSkin}>
              Update answers
            </button>
          ) : (
            <button className="link" onClick={() => show("review")}>
              Preview review options
            </button>
          )}
        </div>
      ) : (
        <div className="reviewMessage">
          <div className="reviewBy">
            <ReviewerIdentity />
            <small>Simulated · {review.date}</small>
          </div>
          <p>{review.note}</p>
          {review.guidance && <p>{review.guidance}</p>}
          <details open>
            <summary>Products and changes</summary>
            <p>
              {review.ids.map((id) => products[id].name).join(" · ") ||
                "No approved products"}
            </p>
            {review.changes?.map((line, i) => (
              <p key={i}>{line}</p>
            ))}
          </details>
        </div>
      )}
      <Plan detail />
      {!pending && <Opinions stamp={draft.submitted!} key={draft.submitted} />}
    </article>
  );
}
