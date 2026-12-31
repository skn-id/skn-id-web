import { Guidance } from "./Guidance";
import {
  useState,
  useEffect,
  useRef,
  type FocusEvent,
  type KeyboardEvent,
} from "react";
import {
  Sun,
  Moon,
  ChevronLeft,
  ChevronRight,
  Heart,
  SlidersHorizontal,
} from "lucide-react";
import { go, useSkin } from "../state";
import { Quick, Photo, Save, Benefits } from "./Products";
import {
  concerns,
  typeName,
  sensitive,
  compatibility,
  existingRoutineWarning,
  ordered,
  productCautions,
  reason,
  timing,
} from "../data/plan";
import { defaults, products, attributes } from "../data/mock";
import { priceLabel } from "../data/sources";
import { periods } from "../data/tracking";
import type { Period, Product, Routine } from "../data/models";

export function Warnings({
  messages,
  alwaysShowSources = false,
}: {
  messages: string[];
  alwaysShowSources?: boolean;
}) {
  if (!messages.length) return alwaysShowSources ? <Guidance /> : null;
  return (
    <section className="warnings" aria-label="Things to keep in mind">
      <h3>Things to keep in mind</h3>
      <ul>
        {messages.map((msg) => (
          <li key={msg}>{msg}</li>
        ))}
      </ul>
      <Guidance />
    </section>
  );
}

export function PlanDialog() {
  const {
    merge,
    choices,
    today,
    setSteps,
    picks,
    extras,
    review,
    period,
    steps,
    tracker,
    submittedDraft,
    show,
    flash,
  } = useSkin();
  const [replace, choose] = useState(false);
  const list = ordered(picks, extras, review, period, choices);
  const ids = list.map((p) => p.id);
  const merged = merge(period, ids, replace);
  const [move, setMove] = useState(false);
  const serum = list.find((p) => p.category === "Serum");
  const moveFromAM =
    period === "PM" && serum && steps.AM.some((s) => s.id === serum.id);
  if (moveFromAM && move) merged.AM = steps.AM.filter((s) => s.id !== serum.id);
  if (period === "PM" && serum)
    merged.PM = merged.PM.map((s) =>
      s.id === serum.id
        ? {
            ...s,
            alternateFrom: review.reduced
              ? s.alternateFrom || today
              : undefined,
          }
        : s,
    );

  const replaced = steps[period].filter(
    (step) => !merge(period, ids, true)[period].some((s) => step.id === s.id),
  );
  const messages = compatibility(
    submittedDraft,
    merged,
    tracker.manual,
    review,
  );
  return (
    <>
      <p>
        {period === "AM" ? "Morning" : "Evening"} · {list.length} steps
      </p>
      {list.map((p) => (
        <div key={p.id} className="miniProduct planLine">
          <Photo p={p} />
          <div>
            {p.name}
            <p>
              {timing(p, review).frequency}
              {review.ids.includes(p.id) ? "" : " · Not reviewed"}
            </p>
          </div>
        </div>
      ))}
      {moveFromAM && (
        <label className="consent">
          <input
            type="checkbox"
            checked={move}
            onChange={(e) => setMove(e.target.checked)}
          />
          Move {serum.name} out of the morning routine to follow the evening
          schedule
        </label>
      )}
      {replaced.length > 0 && (
        <label className="consent">
          <input
            type="checkbox"
            checked={replace}
            onChange={(e) => choose(e.target.checked)}
          />
          Replace existing steps in the same category (
          {replaced
            .map(
              (s) =>
                products[s.id]?.name ??
                tracker.manual.find((x) => x.id === s.id)?.name,
            )
            .join(", ")}
          )
        </label>
      )}
      <Warnings messages={messages} />
      <p>
        Confirm any moves or replacements above to avoid duplicate steps. Other
        products stay in your tracker.
      </p>
      <button
        disabled={(!!replaced.length && !replace) || (!!moveFromAM && !move)}
        className="primary"
        onClick={() => {
          setSteps(merged);
          show("");
          flash({
            success: true,
            text: period + " routine saved",
            label: "View routine",
            action: () => go("routine"),
          });
        }}
      >
        Add to {period} routine
      </button>
    </>
  );
}

const categories = ["Cleanser", "Serum", "Moisturiser", "Sunscreen"];
function OverviewColumn({ time, list }: { time: Period; list: Product[] }) {
  const { review, setPeriod, show, steps } = useSkin();
  const morning = time === "AM";
  const added = list.every((p) =>
    steps[time].some(
      (s) =>
        s.id === p.id &&
        (p.category !== "Serum" ||
          morning ||
          (!!s.alternateFrom === !!review.reduced &&
            !steps.AM.some((a) => a.id === p.id))),
    ),
  );
  return (
    <section className="overviewColumn">
      <h3>
        {morning ? <Sun size={19} /> : <Moon size={18} />}
        {morning ? "Morning" : "Evening"} <small>{time}</small>
      </h3>
      <ol>
        {list.map((p) => {
          const s = timing(p, review);
          return (
            <li key={p.id}>
              <details>
                <summary>
                  {p.category}
                  <span>
                    {s.frequency === "Every other evening"
                      ? s.frequency
                      : morning
                        ? "Every morning"
                        : "Every evening"}
                  </span>
                </summary>
                <p>
                  {p.name} · {s.how}
                </p>
                <a className="link" href={"#product/" + p.id}>
                  View product
                </a>
              </details>
            </li>
          );
        })}
      </ol>
      {!list.length ? (
        <p>No matching products</p>
      ) : added ? (
        <a className="outline" href="#routine" onClick={() => setPeriod(time)}>
          View {time} routine
        </a>
      ) : (
        <button
          className="primary"
          onClick={() => {
            setPeriod(time);
            show("plan");
          }}
        >
          Add {time} routine
        </button>
      )}
    </section>
  );
}
// A partly visible next card is useful for touch, but native Tab navigation
// considers even a sliver visible. Reveal just the horizontal container.
function revealItem(event: FocusEvent<HTMLDivElement>) {
  const rail = event.currentTarget;
  const target = event.target;
  if (target === rail || !target.matches(":focus-visible")) return;
  const item = target.closest<HTMLElement>(".optionCard") ?? target;
  const bounds = rail.getBoundingClientRect();
  const box = item.getBoundingClientRect();
  if (box.left < bounds.left || box.right > bounds.right) {
    rail.scrollBy({ left: box.left - bounds.left - 3, behavior: "instant" });
  }
}

function moveBetweenCards(event: KeyboardEvent<HTMLDivElement>) {
  if (event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return;
  const { key, currentTarget: rail } = event;
  if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(key)) return;
  const cards = Array.from(rail.querySelectorAll<HTMLElement>(".optionCard"));
  if (cards.length < 2) return;
  const target = event.target as HTMLElement;
  const current = target.closest<HTMLElement>(".optionCard");
  const index = current
    ? cards.indexOf(current)
    : cards.findIndex(
        (card) =>
          card.getBoundingClientRect().left >=
          rail.getBoundingClientRect().left - 1,
      );
  const next =
    key === "Home"
      ? 0
      : key === "End"
        ? cards.length - 1
        : Math.min(
            cards.length - 1,
            Math.max(0, index + (key === "ArrowRight" ? 1 : -1)),
          );
  event.preventDefault();
  const selector = target.matches(".save")
    ? ".save"
    : target.matches(".quick")
      ? ".quick"
      : target.matches(".choiceInfo")
        ? ".choiceInfo"
        : target.matches(".comparison a")
          ? ".comparison a"
          : ".pack a";
  cards[next].querySelector<HTMLElement>(selector)?.focus();
}

function Category({ group, chosen }: { group: Product[]; chosen: Product }) {
  const {
    review,
    pending,

    assignments,
    submittedDraft: q,
  } = useSkin();
  const [compare, toggle] = useState(false);
  const category = chosen.category;
  const rail = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState([false, false]);
  function inspect() {
    const el = rail.current;
    if (!el) return;
    const previous = el.scrollLeft > 2;
    const next = el.scrollWidth - el.clientWidth - el.scrollLeft > 2;
    setEdges((old) =>
      old[0] === previous && old[1] === next ? old : [previous, next],
    );
  }
  useEffect(() => {
    const obs = new ResizeObserver(inspect);
    obs.observe(rail.current!);
    inspect();
    return () => obs.disconnect();
  }, [group.length]);
  function scroll(by: number) {
    const el = rail.current!;
    if (el.children.length < 2) return;
    const delta =
      (el.children[1] as HTMLElement)?.offsetLeft -
      (el.children[0] as HTMLElement).offsetLeft;
    el.scrollBy({
      left: by * delta,
      behavior: matchMedia("(prefers-reduced-motion:reduce)").matches
        ? "instant"
        : "smooth",
    });
  }
  return (
    <section className="optionsGroup" aria-label={category + "s"}>
      <div className="row">
        <div className="categoryName">
          <h3>{category}s</h3>
          {(edges[0] || edges[1]) && (
            <>
              <button
                className="icon"
                aria-label={"Previous " + category + "s"}
                aria-disabled={!edges[0]}
                onClick={() => edges[0] && scroll(-1)}
              >
                <ChevronLeft size={18} />
              </button>
              <button
                className="icon"
                aria-label={"Next " + category + "s"}
                aria-disabled={!edges[1]}
                onClick={() => edges[1] && scroll(1)}
              >
                <ChevronRight size={18} />
              </button>
            </>
          )}
        </div>
        {group.length > 1 ? (
          <button
            className="link"
            aria-expanded={compare}
            onClick={() => toggle(!compare)}
          >
            {compare ? "Close comparison" : "Compare"}
          </button>
        ) : (
          <span className="hint">1 match</span>
        )}
      </div>
      <div
        ref={rail}
        onScroll={inspect}
        onFocusCapture={revealItem}
        onKeyDown={moveBetweenCards}
        className="optionRail"
        tabIndex={edges[0] || edges[1] ? 0 : -1}
        role="group"
        aria-label={category + " options"}
      >
        {group.map((p) => {
          const inTracker = assignments(p.id);
          return (
            <article key={p.id} className="product optionCard">
              <div className="pack">
                <a href={"#product/" + p.id}>
                  <Photo p={p} />
                </a>
                <Save p={p} />
              </div>
              <a href={"#product/" + p.id} className="choiceInfo">
                <p>{p.brand}</p>
                <h4>{p.name}</h4>
                <div className="cost">
                  <span className={p.price === null ? "unpriced" : undefined}>
                    {priceLabel(p)}
                  </span>{" "}
                  <small>· {p.size}</small>
                </div>
                <Benefits p={p} />
              </a>
              <p className="decision">
                {!review.ids.includes(p.id)
                  ? "Alternative · Not reviewed"
                  : pending
                    ? "Preliminary"
                    : "Reviewed · Simulated"}
              </p>
              {compare && group.length > 1 && (
                <div className="comparison">
                  {p.price !== null && (
                    <p>
                      {"₹" +
                        (p.price / parseFloat(p.size)).toFixed(2) +
                        " per " +
                        p.size.split(" ")[1]}
                    </p>
                  )}
                  <p>{p.attributes.join(" · ")}</p>
                  <p>{reason(p, q)}</p>
                  <a href={"#product/" + p.id} className="link">
                    View details
                  </a>
                </div>
              )}
              <div className="pickRow">
                {inTracker.length > 0 && (
                  <span className="hint">{inTracker.join("/")}</span>
                )}
                <Quick p={p} />
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
export function Plan({
  catalog = false,
  detail = false,
}: {
  catalog?: boolean;
  detail?: boolean;
}) {
  const {
    picks,
    extras,
    review,
    submittedDraft: q,
    show,
    tracker,
    steps,
    choices,
    activePrefs: prefs,
    pending,
  } = useSkin();
  const am = ordered(picks, extras, review, "AM", choices),
    pm = ordered(picks, extras, review, "PM", choices);
  const selected = [...new Set([...am, ...pm])];
  const plan: Routine = {
    AM: am.map((p) => ({ id: p.id, done: false })),
    PM: pm.map((p) => ({ id: p.id, done: false })),
  };
  const messages = new Set(compatibility(q, plan, tracker.manual, review));
  for (const p of selected)
    for (const msg of productCautions(p, q)) messages.add(msg);
  const combined = { ...plan };
  for (const t of periods)
    combined[t] = [
      ...plan[t],
      ...steps[t].filter(
        (s) =>
          !plan[t].some(
            (p) =>
              p.id === s.id ||
              products[p.id].category === products[s.id]?.category,
          ),
      ),
    ];
  for (const msg of compatibility(q, combined, tracker.manual, review))
    if (!messages.has(msg)) messages.add("With your tracker · " + msg);
  for (const id of review.removed ?? [])
    if (periods.some((t) => steps[t].some((s) => s.id === id)))
      messages.add(
        products[id].name +
          " is still in your tracker. Replace or remove it to follow the simulated review.",
      );
  if (!review.holds?.length && !am.some((p) => p.category === "Sunscreen"))
    messages.add(
      "No sunscreen matches your filters. The morning plan is missing sun protection.",
    );
  const focus = concerns(q);
  if (review.holds?.length || review.directions?.length === 0)
    return (
      <section className={catalog ? "collection" : "plan"}>
        {catalog ? (
          <h1>Product options</h1>
        ) : (
          <h2>
            {detail
              ? "Your routine"
              : pending
                ? "Precautions"
                : "Review changes"}
          </h2>
        )}
        <p>
          {review.holds?.join(" ") ||
            "No products were approved in this simulated review. Read the reviewer’s note before changing your routine."}
        </p>
        <a className="link" href={catalog ? "#skin" : "#profile"}>
          {catalog ? "View report" : "Review profile"}
        </a>
      </section>
    );
  const critical = [...messages].filter(
    (m) =>
      /hold |allerg|ingredient lists|clinician|prescri|pregnan|pause |reaction|reviewed serum|alternate evenings only|before combining|no sunscreen|removed|outside its reviewed/i.test(
        m,
      ) ||
      review.directions?.some((d) => d.precaution && m.includes(d.precaution)),
  );
  if (!detail && review.directions && review.guidance)
    critical.push(review.guidance);
  const approach =
    review.approach ??
    (sensitive(q)
      ? "With your sensitivity in mind, keep cleansing and moisturising simple and introduce one change at a time."
      : typeName(q) === "Dry" || focus.includes("Dryness")
        ? "For your dry areas, use gentle layers and follow cleansing with moisture to help hold water in your skin."
        : focus.includes("Excess oil") || typeName(q) === "Oily"
          ? "For the shine you mentioned, start with a gentle wash and keep your moisturising layer light."
          : focus.includes("Pigmentation")
            ? "To help protect areas of uneven tone, make sun protection your last morning step."
            : "Keep your " +
              (typeName(q) === "Unsure"
                ? "skin"
                : typeName(q).toLowerCase() + " skin") +
              " comfortable with a consistent cleanse and light moisture.");
  const unreviewed = selected.some((p) => !review.ids.includes(p.id));
  if (detail)
    return (
      <section className="plan">
        <h2>Recommended routine</h2>
        {unreviewed && (
          <p>
            Alternatives haven’t been reviewed. Confirm suitability before use.
          </p>
        )}

        <p className="approach">{approach}</p>
        {selected.length > 0 && (
          <div className="overview">
            <OverviewColumn time="AM" list={am} />
            <OverviewColumn time="PM" list={pm} />
          </div>
        )}

        {!selected.length && (
          <a href="#skin" className="link">
            Check your product preferences
          </a>
        )}
        <Warnings
          alwaysShowSources
          messages={[...messages].filter((m) => m !== review.guidance)}
        />
        {review.flags?.map((f) => (
          <p key={f} className="hint">
            {f}
          </p>
        ))}
      </section>
    );
  return (
    <section className={catalog ? "collection" : "plan"}>
      {!catalog && <ReviewChanges critical={critical} />}
      <div className="row sectionTitle">
        {catalog ? <h1>Product options</h1> : <h2>Recommended products</h2>}
        <div className="recommendTools">
          <button className="link" onClick={() => show("preferences")}>
            <SlidersHorizontal size={17} />
            <span>Preferences</span>
          </button>
          <a href="#saved" className="link">
            <Heart size={17} />
            <span>Saved products</span>
          </a>
        </div>
      </div>
      <PreferenceChips />
      {catalog && <p className="hint">Choose one product per step.</p>}
      {unreviewed && (
        <p className="hint">
          Confirm suitability before using unreviewed alternatives.
        </p>
      )}
      {selected.length === 0 ? (
        <div className="card">
          <h3>No matching picks</h3>
          <p>Check your filters or budget. Allergy exclusions stay in place.</p>
          <ResetOptions />
        </div>
      ) : (
        <>
          {prefs.avoid && (
            <button
              className="selectedFilters"
              onClick={() => show("preferences")}
            >
              Avoiding {prefs.avoid}
            </button>
          )}
          {categories.map((category) => {
            const chosen = selected.find((p) => p.category === category);
            if (!chosen)
              return review.slots?.includes(category) ||
                review.ids.some((id) => products[id].category === category) ? (
                <p className="hint" key={category}>
                  {category} · No match for your preferences
                </p>
              ) : null;
            return (
              <Category
                key={category}
                chosen={chosen}
                group={[...picks, ...extras].filter(
                  (p) => p.category === category,
                )}
              />
            );
          })}
        </>
      )}
      {!catalog && (
        <a href="#products" className="link browse">
          Browse product options
        </a>
      )}
    </section>
  );
}

function ResetOptions() {
  const { applyPrefs } = useSkin();
  return (
    <button className="outline" onClick={() => applyPrefs(defaults)}>
      Reset filters
    </button>
  );
}

function PreferenceChips() {
  const { activePrefs: prefs, applyPrefs, picks, extras } = useSkin();
  const selected = prefs.attributes;
  return (
    <>
      <div
        className="quickPrefs"
        onFocusCapture={revealItem}
        role="group"
        aria-label="Quick product preferences"
      >
        {[
          "All",
          attributes[1],
          attributes[2],
          attributes[3],
          attributes[0],
        ].map((label) => {
          const all = label === "All",
            active = all ? !selected.length : selected.includes(label);
          return (
            <button
              type="button"
              key={label}
              aria-pressed={active}
              onClick={() =>
                applyPrefs(
                  {
                    ...prefs,
                    attributes: all
                      ? []
                      : active
                        ? selected.filter((x) => x !== label)
                        : [...selected, label],
                  },
                  true,
                )
              }
            >
              {label}
            </button>
          );
        })}
      </div>
      <span className="filterCount" role="status">
        {picks.length + extras.length} matching products
      </span>
    </>
  );
}
function ReviewChanges({ critical }: { critical: string[] }) {
  const { review, pending } = useSkin();
  const changes = review.changes ?? [];
  const relevant = changes.filter(
    (c) => c !== "No product or schedule changes.",
  );
  const first = relevant[0]?.replace(" No products removed.", "");
  if (!critical.length && !changes.length) return null;
  return (
    <div className="changes">
      <h2>{pending ? "Precautions" : "Review changes"}</h2>
      {!pending && changes.length > 0 && (
        <p>
          {first
            ? first.length > 130
              ? first.slice(0, 127) + "…"
              : first
            : changes[0]}{" "}
          {relevant.length > 1 && (
            <a className="link" href="#review">
              View all {relevant.length} changes
            </a>
          )}
        </p>
      )}
      {critical.length > 0 && (
        <div
          className="planAlerts"
          role="note"
          aria-label="Important precautions"
        >
          <div>
            {[...new Set(critical)].map((m) => (
              <p key={m}>
                {m === existingRoutineWarning
                  ? "Check compatibility before combining routines."
                  : m}
              </p>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
