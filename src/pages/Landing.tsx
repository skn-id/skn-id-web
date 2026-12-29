import { offer } from "../../domain/opinions";
import { PreviewNotice } from "../config";
import { Theme } from "../onboarding/Auth";
import { useSkin } from "../state";
const faq = [
  [
    "Is the dermatologist review free?",
    "Your initial review is free. Additional opinions cost ₹" +
      offer.priceINR +
      " each. Corrections and clarifications are free. Reviews and payments are simulated.",
  ],
  [
    "Can I set a budget?",
    "Yes. Set a limit per product and choose preferences such as vegan or fragrance-free. Change them any time in your report.",
  ],
  [
    "Do I need a photo?",
    "No. You can complete your profile without photos. Use fictional answers and images only.",
  ],
  [
    "Where do I buy the products?",
    "Compare prices in ₹ for the same pack size. Check delivery to your PIN code and buy on the Indian retailer’s website.",
  ],
  [
    "What happens to my information?",
    "Only use fictional details. Anyone using this device may see your answers and routine. Questionnaire photos are temporary. You can delete your account in Profile.",
  ],
];
export function Landing() {
  const { user } = useSkin();
  const account = import.meta.env.VITE_ACCOUNT_ORIGIN;
  const start = user ? "#home" : account || "#create";
  return (
    <main className="publicPage">
      <div className="publicBar row">
        <span className="logo">SKN ID</span>
        <div className="row siteSections">
          {[
            ["How it works", "how"],
            ["Review", "review"],
            ["FAQ", "faq"],
          ].map(([text, id]) => (
            <button
              key={id}
              onClick={() => document.getElementById(id)?.scrollIntoView()}
            >
              {text}
            </button>
          ))}
        </div>
        <div className="row">
          <Theme />
          {!user && (
            <a href={account || "#signin"} className="link">
              Sign in
            </a>
          )}
          <a className="primary" href={start}>
            {user ? "Open app" : "Get started"}
          </a>
        </div>
      </div>
      <PreviewNotice />
      {account && !user && <p style={{textAlign:"center",padding:"0 16px"}}>Sign in to manage your development profile. <a href="#create" style={{textDecoration:"underline"}}>Explore the separate fictional demo</a></p>}
      <section className="cover">
        <img
          src="/skin.webp"
          alt="A close-up of natural skin with a sweep of cream"
        />
        <div>
          <h1>
            Skincare that
            <br />
            gets you.
          </h1>
          <p>
            Personalised product picks, a routine that fits your budget and a
            free simulated dermatologist review.
          </p>
          <a className="primary" href={start}>
            {user ? "Open my SKN ID" : "Get your free SKN ID"}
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
          src="/india-portraits.jpg"
          alt="Three South Asian adults of different ages in a black-and-white portrait"
          loading="lazy"
        />
        <div>
          <h2>Room for a second opinion.</h2>
          <p>
            Your first review is free. Request another independent opinion for ₹
            {offer.priceINR} and compare the two. No real payment is taken.
          </p>
          <p>
            Use fictional details only. SKN ID does not provide medical advice.
          </p>
        </div>
      </section>
      <section className="publicBlock publicSplit discovery">
        <div>
          <h2>Your daily routine</h2>
          <h3>Choose one product per step</h3>
          <p>
            Filter by budget, ingredients and preferences. Save favourites or
            visit a retailer.
          </p>
          <h3>Keep track, morning and evening</h3>
          <p>Track your routine and see how your skin feels over time.</p>
          <a className="primary" href={start}>
            {user ? "Open app" : "Get started"}
          </a>
        </div>
        <div className="shelf">
          <img loading="lazy" src="/0.webp" alt="Gentle cleanser" />
          <img loading="lazy" src="/5.webp" alt="Hydrating serum" />
          <img loading="lazy" src="/2.webp" alt="Moisturiser" />
        </div>
      </section>
      <section className="publicBlock questionsBlock" id="faq">
        <h2>Frequently asked questions</h2>
        <div>
          {faq.map(([title, text]) => (
            <details key={title}>
              <summary>{title}</summary>
              <p>{text}</p>
            </details>
          ))}
        </div>
      </section>
      <footer className="row">
        <span className="logo">SKN ID</span>
        <span>Fictional data only</span>
        <a href={start}>{user ? "Open app" : "Get started"}</a>
      </footer>
    </main>
  );
}
