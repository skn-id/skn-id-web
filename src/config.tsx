/// <reference types="vite/client" />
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
  return preview ? (
    <div className="previewNotice">
      <strong>Preview</strong> · Recommendations, dermatologist reviews and
      payments are simulated. Prices are examples.
    </div>
  ) : null;
}
