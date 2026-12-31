import { Wordmark } from "../brand/Wordmark";
import type { ReactNode } from "react";
import { Menu, Moon, Sun } from "lucide-react";
import { faq, fee, pages, type PublicPath } from "./pages";
import { company, policies, email, information, type InfoPath } from "./info";


function Answers({ extended = false }: { extended?: boolean }) {
  const questions = extended
    ? [
        ...faq,
        [
          "Why do prices differ across shops?",
          "Offers and pack sizes vary. Illustrative prices exclude delivery and basket discounts. A retailer may have changed its price or stock since the example was recorded.",
        ],
        [
          "Do customer ratings mean a product suits me?",
          "No. They describe shoppers’ experiences. A rating is separate from a professional assessment and may cover more than one pack size.",
        ],
        [
          "Can I use skn id for a diagnosis?",
          "No. skn id does not provide diagnosis, prescriptions or consultations.",
        ],
        [
          "Will a second opinion replace my routine?",
          "No. Compare the opinions in your report. You decide which changes to make to your tracker.",
        ],
      ]
    : faq.map(([title, copy]) => title === "Is the dermatologist review free?"
      ? [title, "A free dermatologist review is planned for launch. Reviews are not yet available."]
      : [title, copy]);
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
  if (path in information) {
    const doc = information[path as InfoPath];
    const policy = path in policies;
    return <article className="guide">
      <h1>{doc.label}</h1>
      {policy && <p className="draftPolicy">Draft · Effective date pending approval</p>}
      <p>{doc.intro}</p>
      {doc.sections.map(([title, body]) => <section key={title}><h2>{title}</h2><p>{body}</p></section>)}
      <a className="siteTextLink" href={"mailto:" + email + "?subject=" + encodeURIComponent(doc.label)}>{email}</a>
      {path === "/privacy/" && <p><a className="siteTextLink" href="/data-requests/">Data deletion and privacy requests</a></p>}
    </article>;
  }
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
          "Professional reviews are not yet available. When they open, a dermatologist will check your answers and preliminary routine and may ask a follow-up question. We aim to respond in about 24 hours, subject to availability.",
        ],
        [
          "What changed?",
          "Look for changes to products, frequency or timing in your AM and PM routines. A review would cover only the products considered, not every alternative.",
        ],
        [
          "A correction or a second opinion?",
          "Use Report an issue for a free correction or clarification. For another perspective, add an optional question and confirm what may be shared. The planned first review is free. Each additional opinion would cost " +
            fee +
            ". Paid opinions are not yet available.",
        ],
        [
          "When opinions differ",
          "Opinion history keeps the reports separate. The tracker stays as you left it. For real decisions or conflicting advice, speak with a qualified dermatologist.",
        ],
      ]
    : [
        [
          "Start with your preferences",
          "Ten questions cover your skin, routine, concerns and budget. You can start without a photo or an account.",
        ],
        [
          "Compare like for like",
          "Choose a maximum price per product. For example, compare a 50 g pack with another 50 g pack of the same variant. Check the size and available stock before comparing prices in ₹. Delivery is separate.",
        ],
        [
          "Choose one option for each step",
          "Alternatives are choices for the same step. Compare what each is intended to address, instructions and prices. Ingredient preferences are separate from benefits. Check the current pack before buying.",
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
          ? "How dermatologist reviews work"
          : "Planning a routine around your budget"}
      </h1>
      {sections.map(([title, copy]) => (
        <section key={title}>
          <h2>{title}</h2>
          <p>{copy}</p>
        </section>
      ))}
      <a className="siteTextLink" href={pricing ? "/faq/" : "/review-process/"}>
        {pricing ? "Read the FAQs" : "How reviews work"}
      </a>
    </article>
  );
}

const screens = {
  id: [700, 556, "How a completed dermatologist review appears on a named SKN ID card"],
  profile: [700, 390, "Skin type, sensitivity, concerns and per-product budget"],
  feedback: [700, 856, "Example change moving a serum to the evening"],
  products: [1408, 1388, "Alternative cleansers with benefits, pack sizes and illustrative prices"],
  offers: [700, 728, "The same cleanser at two retailers, with delivery information and example prices"],
  am: [700, 714, "Morning checklist with cleanser, moisturiser and sunscreen"],
  pm: [700, 682, "Evening checklist with cleanser, serum and moisturiser"],
  calendar: [780, 964, "A month of completed morning and evening steps and check-ins"],
  checkin: [700, 480, "A fully completed day and a saved skin check-in"],
  notes: [700, 456, "A saved note about the morning routine"],
} as const;
type Screen = keyof typeof screens;
function Capture({name}: {name: Screen}) {
  const [width, height, alt] = screens[name];
  return <>{(["dark","light"] as const).map(mode =>
    <img key={mode} className={mode} src={"/examples/" + mode + "-" + name + ".webp"}
      width={width} height={height} loading="lazy" alt={alt} />
  )}</>;
}

function Examples({title, choices}: {title: string; choices: [Screen,string][]}) {
  return <fieldset className="samples">
    <legend className="siteVisuallyHidden">{title}</legend>
    {choices.map(([key, label], index) => <div key={key}>
      <input type="radio" name={title} id={"show-"+key} defaultChecked={index === 0} />
      <label htmlFor={"show-"+key}>{label}</label>
      <div className={"frame frame-"+key}><Capture name={key} /></div>
    </div>)}
  </fieldset>;
}

const steps = [
  ["Tell us about your skin", "Start with ten questions. Create an account when you’re ready to save your answers or see your report."],
  ["See your first recommendations", "Explore a preliminary morning and evening routine, with a reason for each step."],
  ["Get dermatologist guidance", "Get a free dermatologist review at launch, with guidance on what to keep, change or simplify."],
  ["Make it a habit", "Choose products that match your preferences, follow your routine and check in with your skin."],
];

export function PublicPage({
  path = "/", signedIn = false, infoOnly = false, accountOrigin, theme,
}: {
  path?: PublicPath;
  signedIn?: boolean;
  infoOnly?: boolean;
  accountOrigin?: string;
  theme?: ReactNode;

}) {
  const account = !signedIn && accountOrigin ? new URL(accountOrigin).origin + "/" : undefined;
  const active = !!account || !infoOnly;
  const base = path === "/" ? "" : "/";
  const start = account ? account + "#start" : active ? base + (signedIn ? "#home" : "#start") : "/how-it-works/";
  const signIn = (account || base) + "#signin";

  const action = signedIn ? "Open app" : "Get my skn id";
  function links(group: Record<string,{label:string}>) {
    return Object.entries(group).map(([href, {label}]) => (
      <a key={href} href={href} aria-current={href === path ? "page" : undefined}>{label}</a>
    ));
  }
  const explore = links({
    "/how-it-works/": pages["/how-it-works/"],
    "/review-process/": pages["/review-process/"],
    "/faq/": pages["/faq/"],
  });
  const entries = active && <>
    <a href={start}>{action}</a>
    {!signedIn && <a href={signIn}>Sign in</a>}
  </>;
  return <main className="publicPage">
    <div className="publicBar">
      <a href="/" className="logo" aria-label="skn id home"><Wordmark /></a>
      <div role="navigation" aria-label="Website" className="siteSections">{explore}</div>
      <div className="entryLinks">
        {theme ?? <button type="button" className="icon siteTheme" hidden aria-label="Switch theme"><Moon /><Sun /></button>}
        {!signedIn && active && <a href={signIn} className="link">Sign in</a>}
        {active && <a className="primary" href={start}>{action}</a>}
        <details className="siteMenu">
          <summary aria-label="Website menu"><Menu size={22} /></summary>
          <div role="navigation" aria-label="Mobile website">{explore}{entries}<a href="/contact/">Contact</a></div>
        </details>
      </div>
    </div>
    {path === "/" ? <>
      <section className="cover">
        <div className="art">
          <img src="/skin.webp" srcSet="/skin-mobile.webp 768w, /skin-medium.webp 1152w, /skin.webp 1536w"
            sizes="(max-width: 680px) 100vw, 72vw" fetchPriority="high" width={1536} height={1024}
            alt="A sweep of moisturiser on a cheek, with natural skin texture visible" />
        </div>
        <div className="coverCopy">
          <h1>Your skin,<br />understood</h1>
          <p>Personalised skincare for Indian skin, with a <strong>free dermatologist review</strong> at launch.</p>
          <div className="coverLinks">
            <a href={start} className="primary">{!active ? "Explore the process" : signedIn ? "Open my skn id" : "Get my skn id"}</a>
            <a href={active ? "#how" : "/review-process/"} className="siteTextLink">{active ? "How it works" : "About reviews"}</a>
          </div>
        </div>
      </section>
      <section className="spread reportStory publicSplit" id="reviews" tabIndex={-1}>
        <div>

          <h2>Dermatologist guidance, without the guesswork</h2>
          <p>Get a routine shaped around your skin, then see what a dermatologist recommends keeping, changing or simplifying.</p>
          <div className="reviewPromise"><strong>Free dermatologist review</strong><small>Available when we launch</small></div>
          <a href="/review-process/" className="siteTextLink">How dermatologist reviews work</a>
        </div>
        <div className="reportVisual">
          <Examples title="Your report" choices={[["id","SKN ID"],["profile","Skin profile"],["feedback","Review"]]} />
          <p className="captureNote">How your report will look after review. The profile and reviewer shown are illustrative; reviews open at launch.</p>
        </div>
      </section>
      <section className="spread portrait" id="review">
        <img src="/portraits.webp" srcSet="/portraits-mobile.webp 768w, /portraits.webp 1254w"
          sizes="(max-width: 680px) 95vw, 44vw" width={1254} height={1254} loading="lazy"
          alt="Three people of different ages and skin tones smiling together" />
        <div>

          <h2>Designed around Indian skin</h2>
          <p>Oily, dry, normal or combination, no two people have the same skin. We consider sensitivity, pigmentation, your climate, time outdoors and the products already on your shelf.</p>
          <p>Tell us what’s working and what isn’t, so your skincare fits the way you live.</p>
        </div>
      </section>
      <section className="spread process contrastBlock" id="how" tabIndex={-1}>
        <div><h2>Your routine in four steps</h2></div>
        <ol>{steps.map(([title, text])=><li key={title}><h3>{title}</h3><p>{text}</p></li>)}</ol>
      </section>
      <section className="spread choices">
        <div>

          <h2>Skincare on your terms</h2>
          <p>Vegan, cruelty-free, fragrance-free or naturally derived? Find products that match your preferences and budget, and compare the benefits before you choose.</p>
          <p>Compare the same pack size across Indian retailers in ₹. The prices shown illustrate how it works.</p>
        </div>
        <Examples title="Product options" choices={[["products","Alternatives"],["offers","Retailer prices"]]} />
      </section>
      <section className="spread">
        <div>

          <h2>Make good skin habits your own</h2>
          <p>Keep mornings simple and evenings consistent. Follow your AM and PM steps, set reminders and notice how your skin feels over time.</p>
          <p>Change up your products as your needs change, with your routine history and notes in one place.</p>
        </div>
        <Examples title="Your routine" choices={[["am","AM"],["pm","PM"],["calendar","Calendar"],["checkin","Check-in"],["notes","Notes"]]} />
      </section>
      <section id="faq" tabIndex={-1} className="spread questionsBlock">
        <div><h2>Questions?</h2><a href="/faq/" className="siteTextLink">All FAQs</a></div>
        <Answers />
      </section>
      <section className="lastWord contrastBlock">
        <div className="closingSymbol" aria-hidden="true" />
        <div className="closingCopy">

          <h2>Let’s find what works for you</h2>
          <p>Answer ten simple questions to find a routine that feels right for you.</p>
          <a className="primary" href={start}>{active ? action : "How it works"}</a>
        </div>
      </section>
    </> : <><Guide path={path} /></>}
    <footer>
      <div className="footerBrand">
        <a href="/" className="logo" aria-label="skn id home"><span className="lockup" role="img" aria-label="skn id" /></a>
        <p>Personalised skincare for Indian skin.</p>
      </div>
      <div className="footerNav" role="navigation" aria-label="Explore"><h2>Explore</h2>{explore}{entries}</div>
      <div className="footerNav" role="navigation" aria-label="Company"><h2>Company</h2>{links(company)}</div>
      <div className="footerNav" role="navigation" aria-label="Legal"><h2>Legal &amp; privacy</h2>{links(policies)}</div>
      <div className="footerBottom"><span>© {new Date().getFullYear()} skn id</span><span>Made for India</span></div>
    </footer>
  </main>;
}
