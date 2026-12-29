// Fictional offer. No billing service or transaction is involved.
export const offer = {
  priceINR: 499,
  estimate: "About 24 hours",
  includes:
    "Independent assessment, written feedback and an AM/PM product plan where appropriate.",
};
export function quote(number: number) {
  return { ...offer, priceINR: number > 1 ? offer.priceINR : 0 };
}
