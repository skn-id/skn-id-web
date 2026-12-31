import { information, type InfoPath } from "./info";
import { offer } from "../../domain/opinions";

// Only these paths can produce public documents, metadata or sitemap entries.
const documents = Object.fromEntries(
  Object.entries(information).map(([path, doc]) => [
    path, { label: doc.label, title: doc.label + " | skn id", description: doc.intro },
  ]),
) as Record<InfoPath, {label: string; title: string; description: string}>;

export const pages = {
  "/": {
    label: "Home",
    title: "skn id | Personalised skincare routines in India",
    description:
      "Personalised skincare for Indian skin, tailored to your skin type, routine, preferences and budget in ₹. A free dermatologist review is planned for launch.",
  },
  "/how-it-works/": {
    label: "How it works",
    title: "How to plan a skincare routine on a budget | skn id",
    description:
      "See how skn id uses your answers, per-product budget and preferences to organise AM and PM steps and compare the same pack size in India.",
  },
  "/review-process/": {
    label: "Dermatologist reviews",
    title: "Dermatologist reviews and second opinions | skn id",
    description:
      "Learn about planned dermatologist reviews, routine adjustments and additional opinions in India. Bookings are not yet available.",
  },
  "/faq/": {
    label: "FAQs",
    title: "skn id FAQs | Photos, product prices and privacy",
    description:
      "Find out whether photos are optional, how prices in India are compared, what stays on the device and which review fees are planned.",
  },
  ...documents,
};
export type PublicPath = keyof typeof pages;
export const paths = Object.keys(pages) as PublicPath[];
export const fee = "₹" + offer.priceINR.toLocaleString("en-IN");
export const faq = [
  [
    "Is the dermatologist review free?",
    "Reviews are not yet available. We plan to include the first review free and charge " +
      fee +
      " per additional opinion. Corrections and clarifications will remain free.",
  ],
  [
    "How are my recommendations chosen?",
    "Your answers about skin type, sensitivity, concerns, daily habits and budget shape the preliminary routine.",
  ],
  [
    "Can I set a budget?",
    "Yes. Choose a limit per product and adjust it in your report. You can also filter by preferences such as vegan or fragrance-free.",
  ],
  [
    "Do I need a photo?",
    "No. You can complete the questionnaire without photos.",
  ],
  [
    "Where do I buy the products?",
    "Where to buy links to retailers serving India. Compare the same pack size in ₹, then check the current price and delivery to your PIN code on the retailer’s website.",
  ],
  [
    "What happens to my information?",
    "Unsigned answers stay in this tab. Leaving, refreshing or 30 minutes of inactivity can clear them. If you sign in and agree to save, your answers are linked to your account.",
  ],
  [
    "Can I choose ingredient preferences?",
    "Yes. Combine vegan, cruelty-free, fragrance-free and naturally derived ingredient filters. Some combinations may have fewer matching products.",
  ],
  [
    "What can I track?",
    "Mark morning and evening steps, record how your skin feels and add a note. Open the calendar to revisit previous days.",
  ],
  [
    "When will my review be ready?",
    "We’re planning for about 24 hours after submission. This is an estimate. Reviews are not yet open for booking.",
  ],
];
