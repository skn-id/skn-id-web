export const email = "myskn.id@gmail.com";
export const company = {
  "/about/": {
    label: "About skn id",
    intro: "A personal guide to choosing skincare and keeping a routine in India.",
    sections: [
      ["What we’re building", "Start with what you notice about your skin. Compare a few choices for each step within your budget, see what a reviewer would change and keep track of your mornings and evenings."],
      ["Where we are today", "Our examples illustrate how to compare products and build a routine. Professional consultations, dermatologist reviews and paid opinions are not currently available."],
    ],
  },
  "/contact/": {
    label: "Contact",
    intro: "Questions about skn id, accessibility feedback or help with your account?",
    sections: [["How to reach us", "Describe what you were trying to do and what happened. For your privacy, leave out passwords, sign-in codes, photos and medical details. This inbox cannot provide medical advice or urgent care."]],
  },
  "/brand-partnerships/": {
    label: "Brand partnerships",
    intro: "Tell us about skincare products available in India.",
    sections: [["What to share", "Include your brand, official product pages, pack sizes and a business contact. Please include the source for any ingredient or product claims. An enquiry does not guarantee a listing or a recommendation."]],
  },
  "/dermatologist-partnerships/": {
    label: "Dermatologist partnerships",
    intro: "Interested in reviewing skincare routines or helping us evaluate guidance for India?",
    sections: [["Introduce yourself", "Tell us your areas of practice, languages and professional contact details. Please do not send patient details, identity documents or certificates by email. Registration checks would be required before clinical work begins."]],
  },
};

export const policies = {
  "/privacy/": {
    label: "Privacy policy",
    intro: "This policy explains how skn id handles information when you plan a routine, compare products or manage an account in India.",
    sections: [
      ["Starting without an account", "Your unsaved answers stay in the current tab. Leaving, refreshing or being inactive for 30 minutes can clear them. Your browser remembers your theme separately."],
      ["Signing in", "We use your email address to send a sign-in link or code through Supabase. This happens even if you do not complete registration. An account may also include your display name and a record of your consent."],
      ["Your skin profile", "If you choose to save your answers, we use them to resume your questionnaire and prepare recommendations. They may include skin concerns, allergies, current treatments and product preferences. Do not submit real medical details or personal photographs while clinical services are unavailable."],
      ["Saved information", "Connected accounts store saved questionnaires, reports, bookmarks and routine records online. Notes and check-ins help you follow your progress. Browser-only sessions save information on this device, where others using the same browser may see it."],
      ["Notifications and links", "If you enable routine reminders, your selected times are stored in this browser. A reminder may appear on a shared screen. You can turn reminders off in your notification preferences. When you follow a store link, that retailer’s privacy policy applies."],
      ["Your choices", "Contact us to ask about access, corrections, withdrawal of consent or deletion. Clearing your browser removes local information but does not delete information saved to an online account."],
    ],
  },
  "/terms/": {
    label: "Terms of use",
    intro: "skn id helps adults in India organise skincare routines, compare products and keep track of their progress.",
    sections: [
      ["Your account", "Use an email address you control and keep sign-in codes private. Do not enter information about another person or try to access their records. Contact us if you believe someone has used your account without permission."],
      ["Using recommendations", "Product suggestions reflect the answers and preferences you supply. They cannot establish that a product is suitable for you. Read the pack instructions and check the formulation before buying."],
      ["Service availability", "Dermatologist reviews and paid opinions are not currently available. Examples explain how these features would work. They do not create a consultation, booking or charge."],
      ["Retail purchases", "Purchases take place directly with the retailer. Check the variant, price, delivery charges and return conditions before ordering. The retailer handles payment, fulfilment and returns."],
    ],
  },
  "/medical-disclaimer/": {
    label: "Medical disclaimer",
    intro: "skn id provides skincare information. It does not diagnose conditions, prescribe treatment or provide emergency care.",
    sections: [
      ["Understanding your report", "Preliminary suggestions are based on questionnaire answers. Illustrations of changes to a routine are not professional assessments or endorsements. Dermatologist reviews are not yet available."],
      ["When to seek care", "Speak with a qualified clinician about symptoms, allergies, medication or changes to prescribed treatment. Do not delay medical care because of a recommendation. In an emergency, contact local emergency services."],
    ],
  },
  "/affiliate-disclosure/": {
    label: "Affiliate disclosure",
    intro: "Product links lead to external retailers serving India. skn id does not sell or dispatch the products shown.",
    sections: [
      ["Commercial links", "An affiliate link can earn a commission when you make a purchase. Any commission arrangement or sponsored placement must be identified alongside the relevant link before it is offered. A listing does not imply a partnership or professional endorsement."],
      ["Comparing prices", "Illustrative prices in rupees are not offers. Check the price for the exact size and variant, including delivery to your PIN code, on the retailer’s website."],
    ],
  },
  "/payments-and-refunds/": {
    label: "Refund and cancellation policy",
    intro: "skn id is not currently accepting paid bookings or collecting payments for reviews.",
    sections: [
      ["Dermatologist opinions", "The first review is planned to be free. Additional opinions would be optional, with the fee and cancellation and refund terms shown before you confirm. Corrections and clarifications would remain free. Viewing an example does not place an order."],
      ["Retail orders", "To cancel a product order, request a return or check a refund, contact the retailer named on your invoice. Its cancellation and return terms apply."],
      ["Unexpected charges", "If you see a charge you believe came from skn id, contact us with the date and amount. Do not send card details, bank credentials, UPI PINs or one-time passwords."],
    ],
  },
  "/data-requests/": {
    label: "Data deletion and privacy requests",
    intro: "You can ask about your saved information, request a correction or ask us to delete data associated with your account.",
    sections: [
      ["How to make a request", "Email us from your account address. Tell us which records your request concerns, such as a questionnaire or routine history. Do not include medical details, photographs, passwords or sign-in codes."],
      ["What happens next", "We may need to verify your identity before discussing records. Ask us about the scope of removal, including any information that may need to be retained. Sending an email does not automatically erase an account or its backups."],
      ["Information on your device", "To remove an unsigned draft, choose Discard answers. Clearing site data can remove preferences and other local profiles in the same browser. It does not remove records held online or by retailers."],
    ],
  },
};
export const information = { ...company, ...policies };
export type InfoPath = keyof typeof information;
