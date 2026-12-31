import { Star, Heart, Plus, ImageOff, ArrowLeft } from "lucide-react";
import { useState } from "react";
import { useSkin, go } from "../state";
import type { Product } from "../data/models";

import {
  reason,
  indicators,
  timing,
  compatibility,
  ordered,
  productCautions,
} from "../data/plan";
import { ratings, priceLabel as price, reviewNotes } from "../data/sources";
export function Benefits({ p }: { p: Product }) {
  const { submittedDraft, draft } = useSkin();
  return (
    <div className="benefits" aria-label="Product benefits">
      {indicators(p, submittedDraft || draft).map((label) => (
        <span key={label}>{label}</span>
      ))}
    </div>
  );
}
export function Photo({
  p,
  retryable = false,
}: {
  p: Product;
  retryable?: boolean;
}) {
  const [error, fail] = useState(false);
  const [loaded, ready] = useState(false);
  return (
    <div className="photo" aria-busy={!loaded && !error}>
      {error ? (
        <div className="photoError">
          <ImageOff role="img" aria-label={"Image unavailable for " + p.name} />
          {retryable && (
            <button type="button" className="link" onClick={() => fail(false)}>
              Retry image
            </button>
          )}
        </div>
      ) : (
        <img
          src={"/" + p.id + (p.id >= 8 ? ".jpg" : ".webp")}
          loading={retryable ? "eager" : "lazy"}
          decoding="async"
          alt={p.brand + " " + p.name}
          onLoad={() => ready(true)}
          onError={() => fail(true)}
        />
      )}
      {retryable && !loaded && !error && (
        <span className="srOnly" role="status">
          Loading product image…
        </span>
      )}
      {ratings[p.id] && (
        <span
          className="ratingNotch"
          role="img"
          aria-label={ratings[p.id].average + " out of 5 on Nykaa"}
        >
          <Star size={13} fill="currentColor" />
          {ratings[p.id].average}
        </span>
      )}
    </div>
  );
}
export function Save({ p }: { p: Product }) {
  const { saved, save } = useSkin(),
    active = saved.includes(p.id);
  return (
    <button
      className="save icon"
      aria-label={(active ? "Remove from saved products: " : "Save ") + p.name}
      aria-pressed={active}
      onClick={() => save(p.id)}
    >
      <Heart size={20} fill={active ? "currentColor" : "none"} />
    </button>
  );
}

export function Quick({ p }: { p: Product }) {
  const { show, select } = useSkin();
  return (
    <button
      className="icon outline quick"
      aria-label={"Options for " + p.name}
      aria-haspopup="dialog"
      onClick={(e) => {
        e.currentTarget.focus({ preventScroll: true });
        select(p.id);
        show("quick");
      }}
    >
      <Plus size={20} />
    </button>
  );
}
export function Grid({ items }: { items: Product[] }) {
  const { assignments, route, select, show, review } = useSkin();
  return (
    <div className="grid">
      {items.map((p) => {
        const times = assignments(p.id);
        return (
          <article className="product" key={p.id}>
            <a
              href={"#product/" + p.id}
              aria-label={
                p.name + " by " + p.brand + ", " + p.size + ", " + price(p)
              }
            >
              <Photo p={p} />
              <h3>{p.name}</h3>
              <p>{p.brand}</p>
              <p>
                {p.category} · {p.size}
              </p>
              <Benefits p={p} />
              {!review.ids.includes(p.id) && (
                <p>
                  {review.removed?.includes(p.id)
                    ? "Removed in simulated review"
                    : "Not reviewed"}
                </p>
              )}
            </a>
            <Save p={p} />
            <div className="row priceRow">
              <div>
                <strong className={p.price === null ? "unpriced" : undefined}>
                  {price(p)}
                </strong>
                <small>{times.join("/")}</small>
              </div>
              <Quick p={p} />
            </div>
            {route === "saved" && (
              <button
                className="link source"
                onClick={() => {
                  select(p.id);
                  show("buy");
                }}
              >
                Where to buy
              </button>
            )}
          </article>
        );
      })}
    </div>
  );
}
export function Recommendations() {
  const { picks, extras, choices, review, pending, show } = useSkin();
  const items = [
    ...new Set([
      ...ordered(picks, extras, review, "AM", choices),
      ...ordered(picks, extras, review, "PM", choices),
    ]),
  ];
  return (
    <section>
      <div className="row sectionTitle">
        <h2>{pending ? "Preliminary picks" : "Picked for you"}</h2>
        <a className="link" href="#products">
          View all
        </a>
      </div>
      {items.length ? (
        <Grid items={items} />
      ) : (
        <div className="card">
          <h3>No matching picks</h3>
          <button className="outline" onClick={() => show("preferences")}>
            Edit preferences
          </button>
        </div>
      )}
    </section>
  );
}
export function Detail({ p }: { p: Product }) {
  const {
    pending,
    review,
    show,
    select,
    add,
    previous,
    assignments,
    picks,
    extras,
    choices,
    submittedDraft: q,
    tracker,
    steps,
  } = useSkin();
  const routes: Record<string, string> = {
    skin: "skn id",
    review: "Review",
    home: "Home",
    saved: "Saved products",
    routine: "Routine",
    products: "Products",
  };
  const origin = previous in routes ? previous : "products";
  const rating = ratings[p.id];
  const schedule = timing(p, review);
  const combined = { ...steps };
  const baseline = compatibility(q, steps, tracker.manual, review);
  for (const t of ["AM", "PM"] as const) {
    for (const other of ordered(picks, extras, review, t, choices)) {
      if (
        other.category !== p.category &&
        !combined[t].some((s) => s.id === other.id)
      )
        combined[t] = [...combined[t], { id: other.id, done: false }];
    }
  }
  const unrelated = compatibility(q, combined, tracker.manual, review);

  for (const t of schedule.times)
    if (!combined[t].some((s) => s.id === p.id))
      combined[t] = [...combined[t], { id: p.id, done: false }];

  const warnings = [
    ...productCautions(p, q),
    ...compatibility(q, combined, tracker.manual, review).filter(
      (m) =>
        m.includes(p.name) || (!baseline.includes(m) && !unrelated.includes(m)),
    ),
  ];
  const times = assignments(p.id);
  const removed = review.removed?.includes(p.id);
  const actions = (
    <div className="purchaseBar">
      <button
        className="primary"
        onClick={() => {
          select(p.id);
          show("buy");
        }}
      >
        Where to buy
      </button>
      <button className="outline" onClick={() => add(p.id)}>
        {times.length ? "Edit routine · " + times.join("/") : "Add to routine"}
      </button>
    </div>
  );
  return (
    <>
      <button className="link back" onClick={() => go(origin)}>
        <ArrowLeft size={19} />
        {routes[origin]}
      </button>
      <article className="detail">
        <div className="relative">
          <Photo p={p} retryable />
          <Save p={p} />
        </div>
        <div className="productStory">
          <p>{p.brand}</p>
          <h1>{p.name}</h1>
          {p.id >= 8 && (
            <small>
              Illustrative pack · Check the Indian label before buying.
            </small>
          )}
          {rating && (
            <button
              className="ratingLead"
              onClick={() =>
                document
                  .querySelector(".customerReviews")
                  ?.scrollIntoView({ block: "center" })
              }
            >
              <Star size={17} fill="currentColor" />
              <strong>{rating.average}</strong>{" "}
              {rating.reviews.toLocaleString("en-IN")} reviews
            </button>
          )}
          <div className="sizePrice">
            <strong className={p.price === null ? "unpriced" : undefined}>
              {price(p)}
            </strong>
            <span>
              {p.size} · {p.category}
            </span>
          </div>
          <Benefits p={p} />
          <section>
            <h3>
              {removed
                ? "Why this was removed"
                : review.ids.includes(p.id)
                  ? "Why we recommend it"
                  : "How this alternative fits"}
            </h3>
            <p>{removed ? review.changes?.join(" ") : reason(p, q)}</p>
            <small>
              {removed
                ? "Removed in simulated review"
                : pending
                  ? "Preliminary · Not reviewed"
                  : review.ids.includes(p.id)
                    ? "Approved in simulated review"
                    : "Alternative · not reviewed"}
            </small>
          </section>
          <section>
            <h3>How and when to use</h3>
            <p>
              {schedule.frequency} · {schedule.how}
            </p>
          </section>
          {warnings.length > 0 && (
            <section>
              <h3>Things to keep in mind</h3>
              <ul>
                {warnings.map((msg) => (
                  <li key={msg}>{msg}</li>
                ))}
              </ul>
            </section>
          )}
          <section>
            <h3>Ingredients and attributes</h3>
            <p>{p.ingredients}</p>
            <p>{p.attributes.join(" · ")}</p>
          </section>
          {rating && (
            <section className="customerReviews">
              <h3>Customer reviews</h3>
              <p>
                {rating.average}/5 from {rating.count.toLocaleString("en-IN")}{" "}
                Nykaa ratings · {rating.reviews.toLocaleString("en-IN")} reviews
              </p>
              <p>
                {Math.round((100 * rating.five) / rating.count)}% gave five
                stars. {reviewNotes[p.id]}
              </p>
              <a
                className="link"
                href={rating.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                View ratings on Nykaa ↗
              </a>
              {reviewNotes[p.id] && (
                <a
                  className="link"
                  target="_blank"
                  rel="noopener noreferrer"
                  href={rating.url.replace("/p/", "/reviews/")}
                >
                  Read original reviews ↗
                </a>
              )}
              <small>Across sizes · Ratings don’t determine suitability.</small>
            </section>
          )}
        </div>
      </article>
      {actions}
    </>
  );
}
