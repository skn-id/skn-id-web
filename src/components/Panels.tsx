import { indiaDate } from "../../domain/india";
import { rankedListings, lowestPrice, inr } from "../data/sources";
import { PlanDialog } from "./Plan";
import { useEffect, useRef, useState, useLayoutEffect } from "react";
import { X, ArrowUpRight } from "lucide-react";
import { useSkin, go } from "../state";
import { Photo } from "./Products";
import { products } from "../data/mock";
import { Filters, Assignment, Choose, Journal, Settings } from "./Actions";
const personalIdCopy = (text: string) => text.replace(/\b(?:Skin|SKN) ID\b/gi, "SKN ID");
const titles = {
  plan: "Add routine",
  personal: "Edit personal details",
  delete: "Delete account?",
  appearance: "Appearance",
  settings: "Notification preferences",
  reminders: "Routine reminders",
  review: "Review options",
  terms: "Terms and Privacy Policy",
  choose: "Add a product",
  manual: "My product",
  preferences: "Product preferences",
  notifications: "Notifications",
  quick: "Product options",
  buy: "Where to buy",
  add: "Add to routine",
  help: "Help and support",
  privacy: "Data and privacy",
  check: "How does your skin feel today?",
};
function InboxRecovery({ onRepair }: { onRepair: () => void }) {
  const { repairInbox } = useSkin();
  const [confirm, ask] = useState(false);
  const [failed, fail] = useState(false);
  return (
    <div className="inboxRecovery">
      <p role="status">
        Some notifications couldn’t be loaded. Changes to your inbox are
        temporary until you repair it.
      </p>
      {confirm ? (
        <>
          <p>
            Remove unreadable notifications? We’ll keep the readable ones. Your
            reports and routine won’t change.
          </p>
          <button
            className="outline"
            onClick={() => {
              if (repairInbox()) onRepair();
              else fail(true);
            }}
          >
            Remove unreadable notifications
          </button>
          <button
            className="link"
            onClick={() => {
              ask(false);
              fail(false);
            }}
          >
            Cancel
          </button>
          {failed && (
            <p role="alert">
              We couldn’t repair your inbox. Check available space and try
              again.
            </p>
          )}
        </>
      ) : (
        <button className="link" onClick={() => ask(true)}>
          Repair notifications
        </button>
      )}
    </div>
  );
}
export function Panels() {
  const { panel, show, steps, selected, alerts, setAlerts, inboxDamaged } =
    useSkin();
  const [offline, disconnect] = useState(!navigator.onLine);
  const [copied, copy] = useState("");
  const [repaired, setRepaired] = useState(false);
  useEffect(() => {
    function refresh() {
      disconnect(!navigator.onLine);
    }
    window.addEventListener("offline", refresh);
    window.addEventListener("online", refresh);
    return () => {
      window.removeEventListener("offline", refresh);
      window.removeEventListener("online", refresh);
    };
  }, []);
  const dialog = useRef<HTMLDialogElement>(null);
  const p = products[selected];
  useLayoutEffect(() => {
    const el = dialog.current!;
    const box = document.activeElement?.getBoundingClientRect();
    el.showModal();
    if (panel === "quick" && box && innerWidth >= 780) {
      const left = Math.min(
        innerWidth - el.offsetWidth - 16,
        Math.max(16, box.right - el.offsetWidth),
      );
      const top =
        box.bottom + el.offsetHeight + 18 < innerHeight
          ? box.bottom + 8
          : Math.max(16, box.top - el.offsetHeight - 8);
      Object.assign(el.style, {
        margin: "0",
        left: left + "px",
        top: top + "px",
      });
    }
    return () => el.close();
  }, []);
  function close() {
    show("");
  }
  if (!panel) return null;
  const existing = [...steps.AM, ...steps.PM].some((s) => s.id === selected);
  return (
    <dialog
      className={panel === "quick" ? "quickMenu" : ""}
      ref={dialog}
      onCancel={close}
      aria-labelledby="title"
      onClick={(e) => {
        if (e.target === dialog.current) close();
      }}
    >
      <div className="sheet">
        <div className="row">
          <h2 id="title">
            {panel === "add" && existing ? "Edit routine" : titles[panel]}
          </h2>
          <button className="icon" onClick={close} aria-label="Close">
            <X />
          </button>
        </div>
        <Settings />
        {panel === "quick" && (
          <>
            <p>
              {p.brand} · {p.name}
            </p>
            <button className="primary" onClick={() => show("buy")}>
              Where to buy
            </button>
            <button className="outline" onClick={() => show("add")}>
              {existing ? "Edit routine" : "Add to routine"}
            </button>
          </>
        )}
        {panel === "plan" && <PlanDialog />}
        {panel === "preferences" && <Filters />}
        {panel === "choose" && <Choose />}
        {panel === "check" && <Journal />}
        {(panel === "manual" || panel === "add") && <Assignment />}
        {panel === "notifications" && inboxDamaged && (
          <InboxRecovery onRepair={() => setRepaired(true)} />
        )}
        {panel === "notifications" && repaired && !inboxDamaged && (
          <p role="status">Inbox repaired.</p>
        )}
        {panel === "notifications" && !alerts.length && !inboxDamaged && (
          <>
            <p role="status">
              You’re all caught up. New updates will appear here.
            </p>
            <button className="link" onClick={() => show("settings")}>
              Notification settings
            </button>
          </>
        )}
        {panel === "notifications" && alerts.length > 0 && (
          <>
            <button
              className="link"
              disabled={alerts.every((a) => a.read)}
              onClick={() =>
                setAlerts(alerts.map((a) => ({ ...a, read: true })))
              }
            >
              Mark all as read
            </button>
            {alerts.map((a, i) => (
              <button
                className="notice"
                aria-label={
                  (a.read ? "Read, " : "Unread, ") +
                  personalIdCopy(a.title) +
                  ". " +
                  personalIdCopy(a.body)
                }
                key={i}
                onClick={() => {
                  setAlerts(
                    alerts.map((b, j) => (i === j ? { ...b, read: true } : b)),
                  );
                  close();
                  go(a.route);
                  if (a.route === location.hash.slice(1)) {
                    document.querySelector("main")?.scrollTo(0, 0);
                    window.scrollTo(0, 0);
                  }
                }}
              >
                {!a.read && (
                  <>
                    <i />
                    <span className="srOnly">Unread: </span>
                  </>
                )}
                {personalIdCopy(a.title)}
                <p>{personalIdCopy(a.body)}</p>
              </button>
            ))}
          </>
        )}
        {panel === "buy" && (
          <>
            <div className="miniProduct">
              <Photo p={p} />
              <div>
                {p.name}
                <p>
                  {p.brand} · {p.size}
                </p>
              </div>
            </div>
            {offline ? (
              <p role="alert">
                You’re offline. Reconnect to open a store or copy the name.
              </p>
            ) : (
              <div className="offers">
                <p>
                  Illustrative prices for one pack, before delivery. Check
                  availability for your PIN code on the retailer’s site.
                </p>
                {rankedListings(p).map((r) => {
                  const best =
                    r.available &&
                    r.price !== null &&
                    r.price === lowestPrice(p);
                  return (
                    <a
                      className="retailer"
                      href={r.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      key={r.url}
                    >
                      <div className="row">
                        {r.logo && (
                          <img src={r.logo} alt="" width={24} height={24} />
                        )}
                        <strong>{r.store}</strong>
                        <span className={best ? "lowest" : ""}>
                          {r.price !== null
                            ? inr(r.price)
                            : "Price unavailable"}
                        </span>
                      </div>
                      <div className="row">
                        <span>{r.available ? "In stock" : "Out of stock"}</span>
                        {best && <b className="lowest">Lowest price</b>}
                      </div>
                      {r.note && <small>{r.note}</small>}
                      {r.available && (
                        <small>
                          {r.shipping ?? "Delivery charges at checkout"}
                        </small>
                      )}
                      <div className="row">
                        <small>
                          {r.price === null ? "Stock checked" : "Price checked"}{" "}
                          {indiaDate(r.verified! + "T00:00:00+05:30")}
                        </small>
                        <span className="visit">
                          {r.available ? "Buy" : "View store"}{" "}
                          <ArrowUpRight size={15} />
                        </span>
                      </div>
                    </a>
                  );
                })}
              </div>
            )}
            <button
              className="link"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(p.brand + " " + p.name);
                  copy("Product name copied");
                } catch {
                  copy("Select the name above to copy it manually.");
                }
              }}
            >
              Copy product name
            </button>
            <span role="status">{copied}</span>
          </>
        )}
        {panel === "help" && (
          <>
            <details>
              <summary>Where are my saved products?</summary>
              <p>
                Tap the heart to save a product. Find it in Profile or skn id.
              </p>
            </details>
            <details>
              <summary>How do I edit my routine?</summary>
              <p>
                Choose AM or PM. Use the arrows to reorder steps and the three
                dots to change or remove a product. Tap a checked circle to undo
                completion.
              </p>
            </details>
            <details>
              <summary>What are active ingredients?</summary>
              <p>
                These are ingredients used for a particular purpose, such as
                glycerin for hydration. Check the full label before choosing a
                product.
              </p>
            </details>
            <details>
              <summary>How does review work?</summary>
              <p>
                Open skn id to see preliminary recommendations or your completed
                review. Your dermatologist review is free.
                For corrections, open Opinion history and select Report an
                issue.
              </p>
            </details>
            <details>
              <summary>How do I resume?</summary>
              <p>
                Sign in with the same email on this device and choose Continue
                questionnaire on Home.
              </p>
            </details>
            <p>Live support is unavailable.</p>
          </>
        )}
        {panel === "privacy" && (
          <p>
            Anyone using this device may see your
            profile, answers, saved products, routine, notes and check-in
            photos. {import.meta.env.VITE_SUPABASE_URL ? "Your sign-in and display name use Supabase. Questionnaire progress is stored in this browser. Sign out on shared devices." : "You can delete your account in Profile."}
          </p>
        )}
      </div>
    </dialog>
  );
}
