import {
  allergyHits,
  compatibility,
  timing,
  productCautions,
} from "../data/plan";
import { ReminderForm } from "./Reminders";
import { Warnings } from "./Plan";
import { Photo } from "./Products";
import { useEffect, useState } from "react";
import { go, useSkin } from "../state";
import { attributes, defaults, products } from "../data/mock";
import { periods } from "../data/tracking";
import { allowed } from "../data/engine";
import { recommendations } from "../data/reviews";
import type { Period } from "../data/models";

export function Filters() {
  const { preview, review, prefs, applyPrefs, show, unfinished } = useSkin();
  const [draft, set] = useState(prefs);
  const { picks, extras } = recommendations(review, draft);
  const invalid = draft.max <= 0 || draft.min < 0 || draft.min > draft.max;
  useEffect(() => {
    preview(draft);
    return () => preview(null);
  }, [draft, preview]);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (invalid) return;
        applyPrefs(draft);
        show("");
      }}
    >
      {[1, 2, 3, 0]
        .map((i) => attributes[i])
        .map((a) => (
          <label className="row stat" key={a}>
            {a}
            <input
              className="toggle"
              type="checkbox"
              role="switch"
              checked={draft.attributes.includes(a)}
              onChange={(e) =>
                set({
                  ...draft,
                  attributes: e.target.checked
                    ? [...draft.attributes, a]
                    : draft.attributes.filter((x) => x !== a),
                })
              }
            />
          </label>
        ))}
      <div className="actions">
        {(["min", "max"] as const).map((k) => (
          <label key={k}>
            {k === "min" ? "Minimum" : "Maximum"} (₹)
            <input
              type="number"
              min={k === "max" ? draft.min : 0}
              value={draft[k] || ""}
              placeholder="0"
              required={k === "max"}
              onChange={(e) => set({ ...draft, [k]: Number(e.target.value) })}
            />
          </label>
        ))}
      </div>
      <label>
        Ingredients or brands to avoid
        <input
          placeholder="Separate with commas"
          value={draft.avoid}
          onChange={(e) => set({ ...draft, avoid: e.target.value })}
        />
      </label>
      <p className="hint">
        Prices are illustrative. Check the full ingredient list on the pack.
        Check current labels before buying.
      </p>
      {invalid ? (
        <p role="alert">
          Enter a positive maximum at least as high as the minimum.
        </p>
      ) : (
        !unfinished && (
          <p role="status">
            {picks.length + extras.length} matching products · {extras.length}{" "}
            unreviewed alternatives
          </p>
        )
      )}
      <div className="actions">
        <button className="outline" type="button" onClick={() => set(defaults)}>
          Reset preferences
        </button>
        <button className="primary" disabled={invalid}>
          Done
        </button>
      </div>
    </form>
  );
}
export function Assignment() {
  const {
    selected,
    review,
    submittedDraft,
    tracker,
    steps,
    project,
    chooseProduct,
    assign,
    show,
    period,
    panel,
    setPeriod,
    flash,
  } = useSkin();
  const [confirm, ask] = useState(false);
  const own = tracker.manual.find((p) => p.id === selected);
  const product = products[selected];
  const custom = panel === "manual" || !!own;
  const existing = periods.filter((t) =>
    steps[t].some((s) => s.id === selected),
  );
  const scope =
    existing.length === 2
      ? "both your morning and evening routines"
      : existing[0] === "AM"
        ? "your morning routine"
        : "your evening routine";
  const [times, change] = useState<Period[]>(
    existing.length
      ? existing
      : product
        ? timing(product, review).times
        : [period],
  );
  const [entry, setEntry] = useState(
    own || {
      id: selected,
      brand: "",
      name: "",
      category: "Cleanser",
      usage: "",
      ingredients: "",
    },
  );
  const combined = project(selected, times, custom ? entry : undefined);
  const replaced = times.flatMap((t) =>
    steps[t]
      .filter(
        (s) =>
          s.id !== selected && !combined[t].some((next) => next.id === s.id),
      )
      .map(
        (s) =>
          t +
          " · " +
          (products[s.id] ?? tracker.manual.find((m) => m.id === s.id))?.name,
      ),
  );
  const [approved, approve] = useState("");
  const replacement = replaced.join(", ");
  const needsApproval = replaced.length > 0 && approved !== replacement;
  const messages = compatibility(
    submittedDraft,
    combined,
    custom
      ? [...tracker.manual.filter((m) => m.id !== selected), entry]
      : tracker.manual,
    review,
  );
  const specific = product ? productCautions(product, submittedDraft) : [];
  const [error, warn] = useState("");
  return (
    <form
      className="assign"
      onChange={(e) => {
        if (custom) {
          const data = new FormData(e.currentTarget);
          setEntry({ ...entry, ...Object.fromEntries(data.entries()) });
        }
      }}
      onSubmit={(e) => {
        e.preventDefault();
        if (review.holds?.length)
          return warn(
            "Product changes are on hold. See your report for details.",
          );
        if (
          product &&
          (!allowed(selected, review.excluded) ||
            review.removed?.includes(selected) ||
            (review.directions && !review.slots?.includes(product.category)))
        )
          return warn(
            "This product is excluded from the current plan. Review the report before making changes.",
          );
        const data = new FormData(e.currentTarget);
        const val = (key: string) => String(data.get(key) || "").trim();
        if (
          times.length &&
          allergyHits(submittedDraft, custom ? entry : product).length
        )
          return warn(
            "This matches a confirmed allergy. Remove the step or check the product details.",
          );
        if (custom) {
          const name = val("name"),
            brand = val("brand");
          if (!name) return warn("Enter a product name.");
          const duplicate = [...products, ...tracker.manual].find(
            (p) =>
              p.id !== selected &&
              p.name.trim().replace(/\s+/g, " ").toLowerCase() ===
                name.replace(/\s+/g, " ").toLowerCase() &&
              (!brand ||
                !p.brand ||
                p.brand.toLowerCase() === brand.toLowerCase()),
          );
          if (duplicate) {
            warn("This product already exists. Choose it from your products.");
            return;
          }
          if (needsApproval)
            return warn("Confirm the replacement before saving.");
          assign(selected, times, {
            id: selected,
            name,
            brand,
            category: val("category"),
            usage: val("usage"),
            ingredients: val("ingredients"),
          });
        } else {
          if (needsApproval)
            return warn("Confirm the replacement before saving.");
          chooseProduct(selected);
          assign(
            selected,
            times,
            undefined,
            timing(product, review).frequency === "Every other evening",
          );
        }
        flash({
          success: true,
          text: "Routine saved · " + times.join(" and "),
          label: "View routine",
          action: () => go("routine"),
        });
        if (times.length && !times.includes(period)) setPeriod(times[0]);
        show("");
      }}
    >
      {custom ? (
        <>
          <label>
            Product name
            <input
              name="name"
              required
              maxLength={60}
              defaultValue={own?.name}
            />
          </label>
          <label>
            Brand (optional)
            <input name="brand" maxLength={40} defaultValue={own?.brand} />
          </label>
          <label>
            Category
            <select name="category" defaultValue={own?.category}>
              {[
                "Cleanser",
                "Serum",
                "Moisturiser",
                "Sunscreen",
                "Toner",
                "Other",
              ].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label>
            Active ingredients (optional)
            <input
              name="ingredients"
              maxLength={240}
              defaultValue={own?.ingredients}
            />
          </label>
          <label>
            Instructions (optional)
            <input name="usage" maxLength={130} defaultValue={own?.usage} />
          </label>
        </>
      ) : (
        <div className="miniProduct">
          <Photo p={product} />
          <div>
            {product.name}
            <p>{product.brand}</p>
          </div>
        </div>
      )}
      {periods.map((t) => (
        <label key={t} className="row stat">
          {t === "AM" ? "Morning · AM" : "Evening · PM"}
          <input
            type="checkbox"
            disabled={
              !!product &&
              !existing.includes(t) &&
              !timing(product, review).times.includes(t)
            }
            checked={times.includes(t)}
            onChange={(e) =>
              change(
                e.target.checked ? [...times, t] : times.filter((x) => x !== t),
              )
            }
          />
        </label>
      ))}
      {replacement && (
        <label className="consent">
          <input
            type="checkbox"
            checked={!needsApproval}
            onChange={(e) => {
              approve(e.target.checked ? replacement : "");
              warn("");
            }}
          />
          Replace {replacement}
        </label>
      )}
      {times.length > 0 && <Warnings messages={[...specific, ...messages]} />}
      {error && <p role="alert">{error}</p>}
      <div className="routineFooter">
        {!confirm && (
          <button className="primary" disabled={!times.length}>
            {existing.length ? "Save changes" : "Save routine"}
          </button>
        )}
        {confirm ? (
          <div className="confirmation">
            <p role="status">
              Remove {product?.name || own?.name} from {scope}?
            </p>
            <div className="actions">
              <button
                autoFocus
                className="outline"
                type="button"
                onClick={() => ask(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="primary destructive"
                onClick={() => {
                  assign(selected, []);
                  flash({ text: "Removed from " + scope });
                  show("");
                }}
              >
                Remove
              </button>
            </div>
          </div>
        ) : (
          existing.length > 0 && (
            <button
              className="link removeStep"
              type="button"
              onClick={() => {
                ask(true);
              }}
            >
              Remove from routine
            </button>
          )
        )}
      </div>
    </form>
  );
}
export function Choose() {
  const {
    show,
    tracker,
    add,
    picks,
    extras,
    select,
    saved,
    assignments,
    review,
  } = useSkin();
  const items = [
    ...new Set([
      ...picks,
      ...extras,
      ...products.filter((p) => saved.includes(p.id)),
      ...tracker.manual,
    ]),
  ];
  return (
    <>
      <button
        className="primary"
        onClick={() => {
          select(Date.now());
          show("manual");
        }}
      >
        Add my own product
      </button>
      {items.map((p) => (
        <button className="row stat" key={p.id} onClick={() => add(p.id)}>
          <div className="miniProduct">
            {products[p.id] && <Photo p={products[p.id]} />}
            <div>
              {p.name}
              <p>
                {p.brand}
                {"price" in p && !review.ids.includes(p.id)
                  ? " · Not reviewed"
                  : ""}
              </p>
            </div>
          </div>
          <span>{assignments(p.id).join(" / ")}</span>
        </button>
      ))}
      <button
        className="link"
        onClick={() => {
          show("");
          go("products");
        }}
      >
        Browse recommendations
      </button>
    </>
  );
}
export function Journal() {
  const { tracker, today, show, check, flash } = useSkin();
  const [loading, busy] = useState(false);
  const previous = tracker.checks[today];
  const [choice, choose] = useState(previous?.feeling || "");
  const [notes, write] = useState(previous?.notes || "");
  const [image, setImage] = useState(previous?.image || "");
  const [error, warn] = useState("");
  return (
    <>
      <div className="filters">
        {[
          "Comfortable",
          "Dry",
          "Oily",
          "Sensitive",
          "Irritated",
          "Breaking out",
        ].map((f) => (
          <button key={f} aria-pressed={choice === f} onClick={() => choose(f)}>
            {f}
          </button>
        ))}
      </div>
      <label>
        Notes (optional)
        <textarea
          rows={3}
          maxLength={400}
          value={notes}
          onChange={(e) => write(e.target.value)}
        />
      </label>
      <p>
        Keep personal details and photos out of these entries.
        Delete your account to clear your history.
      </p>
      <label className="upload">
        Add a photo
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            busy(true);
            try {
              if (
                file.size > 5000000 ||
                !["image/jpeg", "image/png", "image/webp"].includes(file.type)
              )
                throw Error();
              const bitmap = await createImageBitmap(file);
              const canvas = document.createElement("canvas");
              const scale = Math.min(
                1,
                192 / Math.max(bitmap.width, bitmap.height),
              );
              canvas.width = bitmap.width * scale;
              canvas.height = bitmap.height * scale;
              canvas
                .getContext("2d")!
                .drawImage(bitmap, 0, 0, canvas.width, canvas.height);
              bitmap.close();
              setImage(canvas.toDataURL("image/jpeg", 0.72));
              warn("");
            } catch {
              warn("Choose a valid JPG, PNG or WebP up to 5 MB.");
            } finally {
              busy(false);
            }
          }}
        />
      </label>
      {error && <p role="alert">{error}</p>}
      {image && (
        <>
          <img className="previewPhoto" src={image} alt="Check-in photo" />
          <button className="link" onClick={() => setImage("")}>
            Remove photo
          </button>
        </>
      )}
      <button
        className="primary"
        disabled={!choice || loading}
        onClick={() => {
          check(choice, notes, image);
          flash({ success: true, text: "Check-in saved" });
          show("");
        }}
      >
        {loading ? "Preparing photo…" : "Save check-in"}
      </button>
    </>
  );
}
export function Settings() {
  const {
    panel,
    show,
    edit, authenticate,
    flash,
    user,
    remove,
    theme,
    toggleTheme,
    settings,
    reminders,
    configure,
    changeReview,
    review,
    demo,
  } = useSkin();
  const [error, warn] = useState("");
  if (panel === "personal")
    return (
      <form
        className="assign"
        onSubmit={async (e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          const message = await edit(
            String(data.get("name")).trim(),
            String(data.get("email")).trim().toLowerCase(),
            String(data.get("mobile") ?? ""),
          );
          if (message) warn(message);
          else {
            flash({ success: true, text: "Profile updated" });
            show("");
          }
        }}
      >
        <label>
          Name
          <input
            name="name"
            defaultValue={user?.name}
            maxLength={48}
            required
          />
        </label>
        <label>
          Email address
          <input
            type="email"
            name="email"
            defaultValue={user?.email}
            readOnly={demo || !!authenticate}
            required
          />
        </label>
        <p>
          {authenticate ? "Your verified sign-in address." : demo
            ? "Your email address is fixed."
            : "Use an @example.com address."}
        </p>
        {!authenticate && <><label>
          Mobile number (optional)
          <input
            name="mobile"
            type="tel"
            inputMode="tel"
            autoComplete="off"
            defaultValue={user?.mobile}
            placeholder="+91 XXXXX XXXXX"
            maxLength={22}
            aria-describedby="phoneHint"
          />
        </label>
        <p id="phoneHint">
          Use an Indian phone number. We won’t call or send an SMS.
        </p></>}
        {error && <p role="alert">{error}</p>}
        <button className="primary">Save changes</button>
      </form>
    );
  if (panel === "delete")
    return (
      <>
        <p>
          {demo
            ? "This discards your changes to this profile."
            : "This permanently deletes your account, answers, photos and routine from this device."}
        </p>
        <div className="actions">
          <button className="outline" onClick={() => show("")}>
            Cancel
          </button>
          <button className="primary destructive" onClick={remove}>
            {demo ? "Reset profile" : "Delete account"}
          </button>
        </div>
      </>
    );
  if (panel === "appearance")
    return (
      <>
        {["dark", "light"].map((t) => (
          <label key={t} className="row stat">
            {t === "dark" ? "Dark" : "Light"}
            <input
              type="radio"
              name="appearance"
              checked={theme === t}
              onChange={toggleTheme}
            />
          </label>
        ))}
      </>
    );
  if (panel === "reminders")
    return <ReminderForm model={reminders} close={()=>{
      show("");
      flash({success:true,text:"Reminder preferences saved"});
    }}/>;
  if (panel === "settings")
    return (
      <>
        {(["reports", "products"] as const).map((key, i) => (
          <label className="row stat" key={key}>
            {["Review updates", "Product updates"][i]}
            <input
              type="checkbox"
              role="switch"
              className="toggle"
              checked={settings[key]}
              onChange={() => configure({ ...settings, [key]: !settings[key] })}
            />
          </label>
        ))}
        <button className="row stat" onClick={()=>show("reminders")}>Routine reminders
          <span>{[reminders.schedule.AM.on && "AM",reminders.schedule.PM.on && "PM"].filter(Boolean).join(" + ") || "Off"}</span>
        </button>
        <button className="link" onClick={() => show("notifications")}>
          View notifications
        </button>
      </>
    );
  if (panel === "terms")
    return (
      <p>
        skn id does not provide medical advice or endorsements. Others using this device can see your
        details. External retailer links open third-party sites with their own
        privacy policies.
      </p>
    );
  if (panel === "review")
    return (
      <>
        <p>Explore review outcomes. No request will be sent.</p>
        {(["Under review", "Information requested", "Reviewed"] as const)
          .filter((s) => s !== review.status)
          .map((s) => (
            <button
              key={s}
              className="row stat"
              onClick={() => changeReview(s)}
            >
              {s === "Reviewed" ? "Complete review" : s}
            </button>
          ))}
      </>
    );
  return null;
}
