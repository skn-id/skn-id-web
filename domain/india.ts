// Keep instants as UTC timestamps. Only presentation and daily boundaries use IST.
export const indiaZone = "Asia/Kolkata";
const calendar = new Intl.DateTimeFormat("en-IN", {
  timeZone: indiaZone,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const hour = new Intl.DateTimeFormat("en-IN", {
  timeZone: indiaZone,
  hour: "2-digit",
  hourCycle: "h23",
});
export const indiaHour = (when: Date) => Number(hour.format(when));
export function indiaDay(when: Date | number) {
  const fields = Object.fromEntries(
    calendar.formatToParts(when).map(({ type, value }) => [type, value]),
  );
  return [fields.year, fields.month, fields.day].join("-");
}
export function indiaDate(when: Date | string | number, full = false) {
  return new Date(when).toLocaleDateString("en-IN", {
    timeZone: indiaZone,
    dateStyle: full ? "full" : "long",
  });
}
// Optional mobile contact. Format only, never proof of identity or ownership.
export function mobileIN(value: string) {
  const digits = value.trim().replace(/[ ()-]/g, "");
  if (!digits) return "";
  const match = /^(?:\+?91|0)?([6-9]\d{9})$/.exec(digits);
  return match ? "+91" + match[1] : null;
}
