import { offer } from "../../domain/opinions";

// Only these paths can produce public documents, metadata or sitemap entries.
export const pages = {
  "/": {
    label: "Home",
    title: "skn id | Personalised skincare routines in India",
    description:
      "Explore how skn id builds a morning and evening routine around your preferences and budget in ₹. Product prices, reviews and payments are simulated.",
  },
  "/how-it-works/": {
    label: "How it works",
    title: "How to plan a skincare routine on a budget | skn id",
    description:
      "See how the skn id preview uses your answers, per-product budget and preferences to organise AM and PM steps and compare the same pack size in India.",
  },
  "/review-process/": {
    label: "Review",
    title: "Dermatologist reviews and second opinions | skn id preview",
    description:
      "Learn how a simulated skn id review works, what changes in the report and how to compare a second opinion. No medical advice or real payments.",
  },
  "/faq/": {
    label: "FAQ",
    title: "skn id FAQs | Photos, product prices and privacy",
    description:
      "Find out whether photos are optional, how sample prices in India are compared, what stays on the device and how simulated review fees work.",
  },
};
export type PublicPath = keyof typeof pages;
export const paths = Object.keys(pages) as PublicPath[];
export const fee = "₹" + offer.priceINR.toLocaleString("en-IN");
export const faq = [
  [
    "Is the dermatologist review free?",
    "In the preview, your first review is free. Each additional opinion costs " +
      fee +
      " in simulated payments. Corrections and clarifications are free. No money is collected.",
  ],
  [
    "Can I set a budget?",
    "Yes. Choose a limit per product and adjust it in your report. You can also filter by preferences such as vegan or fragrance-free.",
  ],
  [
    "Do I need a photo?",
    "No. You can complete the questionnaire without photos. Use fictional answers and images only.",
  ],
  [
    "Where do I buy the products?",
    "Where to buy links to retailers serving India. Compare the same pack size in ₹, then check the current price and delivery to your PIN code on the retailer’s website.",
  ],
  [
    "What happens to my information?",
    "Unsigned answers stay in this tab. Leaving, refreshing or 30 minutes of inactivity can clear them. Signed-in preview data stays on this device and may be visible to others using the same browser. Delete your fictional account from Profile.",
  ],
];
