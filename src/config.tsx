/// <reference types="vite/client" />
import { Notice } from "./site/Notice";
// Release gates. A production build alone must never imply a live service.
const verified = {
  accounts: false,
  recommendations: false,
  reviews: false,
  payments: false,
  catalogue: false,
};
export const preview =
  import.meta.env.VITE_SKN_MODE !== "production" ||
  !Object.values(verified).every(Boolean);
export function PreviewNotice() {
  return preview ? <Notice /> : null;
}
