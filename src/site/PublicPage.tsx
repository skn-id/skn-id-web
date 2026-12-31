import { Wordmark } from "../brand/Wordmark";
import type { ReactNode } from "react";
import { Moon, Sun } from "lucide-react";
import { faq, fee, pages, paths, type PublicPath } from "./pages";
import { Notice } from "./Notice";

function Answers({ extended = false }: { extended?: boolean }) {
  const questions = extended
    ? [
        ...faq,
        [
          "Why do prices differ across shops?",
          "Offers and pack sizes vary. Sample prices exclude delivery and basket discounts. A retailer may have changed its price or stock since the example was recorded.",
        ],
        [
          "Do customer ratings mean a product suits me?",
          "No. They describe shoppers’ experiences. A rating is separate from the simulated review and may cover more than one pack size.",
        ],
        [
          "Can I use skn id for a diagnosis?",
          "No. This preview does not provide medical care, prescriptions or real consultations.",
        ],
        [
          "Will a second opinion replace my routine?",
          "No. Compare the opinions in your report. You decide which changes to make to your tracker.",
        ],
      ]
    : faq;
  return (
    <div>
      {questions.map(([title, text]) => (
        <details key={title}>
          <summary>{title}</summary>
          <p>{text}</p>
        </details>
      ))}
    </div>
  );
}

function Guide({ path }: { path: Exclude<PublicPath, "/"> }) {
  const pricing = path === "/review-process/";
  if (path === "/faq/")
    return (
      <section className="publicBlock questionsBlock guide">
        <h1>Frequently asked questions</h1>
        <Answers extended />
      </section>
    );
  const sections = pricing
    ? [
        [
          "Before the review",
          "Your first report is preliminary. The preview shows how a reviewer could ask a follow-up question before making changes. No dermatologist receives your answers.",
        ],
        [
          "What changed?",
          "Open View review in the example report. Compare the morning and evening steps, product changes, frequency and precautions. Only the selected items are marked as reviewed in the simulation.",
        ],
        [
          "A correction or a second opinion?",
          "Use Report an issue for a free correction or clarification. For another perspective, add an optional question and confirm what may be shared. The initial simulated review is free. Each additional opinion shows a fee of " +
            fee +
            " before confirmation. No money changes hands.",
        ],
        [
          "When opinions differ",
          "Opinion history keeps the reports separate. The tracker stays as you left it. For real decisions or conflicting advice, speak with a qualified dermatologist.",
        ],
      ]
    : [
        [
          "Start with your preferences",
          "Ten questions cover your skin, routine, concerns and budget. A photo is optional. The example report uses fictional answers to illustrate the process.",
        ],
        [
          "Compare like for like",
          "Choose a maximum price per product. For example, compare a 50 g pack with another 50 g pack of the same variant. Check the size and available stock before comparing prices in ₹. Delivery is separate.",
        ],
        [
          "Choose one option for each step",
          "Alternatives are choices for the same step. Compare what each is intended to address, instructions and sample prices. Ingredient preferences are separate from benefits. Check the current pack before buying.",
        ],
        [
          "Keep morning and evening separate",
          "The report lists AM and PM steps in order. Saving a product bookmarks it. Adding it to the tracker changes your plan only when you confirm.",
        ],
      ];
  return (
    <article className="publicBlock guide">
      <h1>
        {pricing
          ? "How a simulated review works"
          : "Planning a routine around your budget"}
      </h1>
      {sections.map(([title, copy]) => (
        <section key={title}>
          <h2>{title}</h2>
          <p>{copy}</p>
        </section>
      ))}
      <a className="siteTextLink" href={pricing ? "/faq/" : "/review-process/"}>
        {pricing ? "Questions about the preview" : "How reviews work"}
      </a>
    </article>
  );
}

export function PublicPage({
  path = "/",
  signedIn = false,
  infoOnly = false,
  accountOrigin,
  theme,
  notice = <Notice />,
}: {
  path?: PublicPath;
  signedIn?: boolean;
  infoOnly?: boolean;
  accountOrigin?: string;
  theme?: ReactNode;
  notice?: ReactNode;
}) {
  // The connected account entry is opt-in and stays separate from the fictional demo.
  const account = !infoOnly && !signedIn ? accountOrigin : undefined;
  const start = infoOnly
    ? path === "/"
      ? "/how-it-works/"
      : "/"
    : account || (path === "/" ? "" : "/") + (signedIn ? "#home" : "#intro");
  const action = infoOnly
    ? path === "/"
      ? "How it works"
      : "Home"
    : signedIn
      ? "Open app"
      : "Get started";
  function links() {
    return paths.slice(1).map((href) => (
      <a
        key={href}
        href={href}
        aria-current={href === path ? "page" : undefined}
      >
        {pages[href].label}
      </a>
    ));
  }
  return (
    <main className="publicPage">
      <div className="publicBar row">
        <a href="/" className="logo" aria-label="skn id home">
          <Wordmark />
        </a>
        <div
          role="navigation"
          aria-label="Website"
          className="row siteSections"
        >
          {links()}
        </div>
        <div className="row">
          {theme ?? (
            <button
              type="button"
              className="icon siteTheme"
              hidden
              aria-label="Switch theme"
            >
              <Moon />
              <Sun />
            </button>
          )}
          {!signedIn && !infoOnly && (
            <a href={account || (path === "/" ? "#signin" : "/#signin")} className="link">
              Sign in
            </a>
          )}
          {!infoOnly && (
            <a className="primary" href={start}>
              {action}
            </a>
          )}
        </div>
      </div>
      {notice}
      {account && (
        <p className="previewNotice">Development account access.{" "}
          <a className="siteTextLink" href="/#intro">Explore the separate fictional demo</a>
        </p>
      )}
      {path === "/" ? (
        <>
          <section className="cover">
            <img
              src="/skin.webp"
              srcSet="/skin-mobile.webp 768w, /skin-medium.webp 1152w, /skin.webp 1536w"
              sizes="(max-width: 840px) 93vw, 80vw"
              fetchPriority="high"
              width={1536}
              height={1024}
              alt="A close-up of natural skin with a sweep of cream"
            />
            <div>
              <h1>
                Skincare that <br />
                gets you.
              </h1>
              <p>
                Explore personalised skincare picks in India, a routine that
                fits your budget and a free simulated dermatologist review.
              </p>
              <a className="primary" href={start}>
                {infoOnly
                  ? "How it works"
                  : signedIn
                    ? "Open my SKN ID"
                    : "Get your free SKN ID"}
              </a>
            </div>
          </section>
          <section className="publicBlock" id="how">
            <h2>How it works</h2>
            <div className="walkthrough">
              {[
                [
                  "Tell us about your skin",
                  "Answer ten questions about your skin, your routine and what you want to change.",
                ],
                [
                  "Explore your options",
                  "Compare suggested products by benefit, preference and price.",
                ],
                [
                  "Read your review",
                  "Read the simulated reviewer’s notes, see what changed and decide what to add to your routine.",
                ],
              ].map(([title, text], i) => (
                <div key={title}>
                  <span>0{i + 1}</span>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </div>
              ))}
            </div>
          </section>
          <section id="review" className="publicSplit">
            <img
              src="/portraits.webp"
              srcSet="/portraits-mobile.webp 768w, /portraits.webp 1254w"
              sizes="(max-width: 840px) 93vw, 44vw"
              fetchPriority="low"
              decoding="async"
              alt="Three South Asian adults of different ages in a black-and-white portrait"
              loading="lazy"
            />
            <div>
              <h2>Room for a second opinion.</h2>
              <p>
                Your first simulated review is free. Compare another opinion for{" "}
                {fee}. No real payment is taken.
              </p>
              <p>
                Use fictional details only. skn id does not provide medical
                advice.
              </p>
              <a className="siteTextLink" href="/review-process/">
                How reviews work
              </a>
            </div>
          </section>
          <section className="publicBlock publicSplit discovery">
            <div>
              <h2>Your daily routine</h2>
              <h3>Choose one product per step</h3>
              <p>
                Filter by budget, ingredients and preferences. Save favourites
                or visit a retailer.
              </p>
              <h3>Keep track, morning and evening</h3>
              <p>Track your routine and see how your skin feels over time.</p>
              <a className="primary" href={start}>
                {action}
              </a>
            </div>
            <div className="shelf">
              <img
                fetchPriority="low"
                loading="lazy"
                src="/0.webp"
                alt="Gentle cleanser"
              />
              <img
                fetchPriority="low"
                loading="lazy"
                src="/5.webp"
                alt="Hydrating serum"
              />
              <img
                fetchPriority="low"
                loading="lazy"
                src="/2.webp"
                alt="Moisturiser"
              />
            </div>
          </section>

          <section className="publicBlock questionsBlock" id="faq">
            <h2>Frequently asked questions</h2>
            <div>
              <Answers />
              <a className="siteTextLink" href="/faq/">
                All questions
              </a>
            </div>
          </section>
        </>
      ) : (
        <Guide path={path} />
      )}
      <footer>
        <div role="navigation" aria-label="Explore" className="siteFooterLinks">
          {links()}
        </div>
        <div className="row">
          <a href="/" className="logo">
            <Wordmark />
          </a>
          <span>Fictional data only</span>
          <a href={start}>{action}</a>
        </div>
      </footer>
    </main>
  );
}
