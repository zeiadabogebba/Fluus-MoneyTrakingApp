import { state } from "../state.js";
import { lang } from "../i18n.js";

export const ymKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
export const currentYM = () => ymKey(new Date());

export const ymParts = (ym) => ym.split("-").map(Number);

// Pay period a moment belongs to. Periods are keyed by the month they start
// in, so with payDay 15, Nov 9 belongs to "2026-10" (Oct 15 - Nov 14).
export const periodYMOf = (ts) => {
  const pd = (state && state.payDay) || 1;
  const d = new Date(ts);
  if (pd === 1) return ymKey(d);
  return d.getDate() >= pd ? ymKey(d) : shiftYM(ymKey(d), -1);
};

export const currentPeriodYM = () => periodYMOf(Date.now());

export const periodStartOf = (ym) => {
  const pd = (state && state.payDay) || 1;
  const [y, m] = ymParts(ym);
  return new Date(y, m - 1, pd, 0, 0, 0, 0).getTime();
};

export const dayOrd = (n) => {
  if (n > 3 && n < 21) return n + "th";
  return n + (["th", "st", "nd", "rd"][n % 10] || "th");
};

export const shiftYM = (ym, delta) => {
  const [y, m] = ymParts(ym);
  return ymKey(new Date(y, m - 1 + delta, 1));
};

export const daysInYM = (ym) => {
  const [y, m] = ymParts(ym);
  return new Date(y, m, 0).getDate();
};

const MONTHS = {
  fr: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
  ar: ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"],
};
const MONTHS_SHORT_FR = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// "November 2026" / "نوفمبر 2026"
export const monthLabel = (ym) => {
  const [y, m] = ymParts(ym);
  return `${MONTHS[lang][m - 1]} ${y}`;
};

// "November" / "نوفمبر"
export const monthShort = (ym) => MONTHS[lang][ymParts(ym)[1] - 1];

export const dayKeyOf = (ts) => {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

// Weekday names, Sunday first (matches Date#getDay)
const WEEKDAYS = {
  fr: ["el 7ad", "el Etnein", "el Talat", "el Arba3", "el 5amees", "el Gom3a", "el Sabt"],
  ar: ["الأحد", "الاتنين", "التلات", "الأربع", "الخميس", "الجمعة", "السبت"],
};

// "26 Nov" / "26 نوفمبر"; withYear adds the year
export const dayMonth = (ts, withYear = false) => {
  const d = new Date(ts);
  const mon = lang === "ar" ? MONTHS.ar[d.getMonth()] : MONTHS_SHORT_FR[d.getMonth()];
  return `${d.getDate()} ${mon}${withYear ? ` ${d.getFullYear()}` : ""}`;
};

// "el 5amees 26 Nov" / "الخميس 26 نوفمبر"
export const weekdayLabel = (ts) => `${WEEKDAYS[lang][new Date(ts).getDay()]} ${dayMonth(ts)}`;

export const dayLabelOf = (ts) => {
  const k = dayKeyOf(ts);
  if (k === dayKeyOf(Date.now())) return lang === "ar" ? "النهارده" : "Enharda";
  if (k === dayKeyOf(Date.now() - 864e5)) return lang === "ar" ? "إمبارح" : "Embare7";
  return weekdayLabel(ts);
};

// "2:05 PM" / "2:05 م"
export const timeOf = (ts) =>
  new Date(ts).toLocaleTimeString(lang === "ar" ? "ar-EG-u-nu-latn" : "en-US", { hour: "numeric", minute: "2-digit" });

// Period range for a pay day other than the 1st: "27 Nov – 26 Dec"
export const periodRange = (ym, payDay, withYear = false) => {
  const [y, mo] = ymParts(ym);
  return `${dayMonth(new Date(y, mo - 1, payDay))} – ${dayMonth(new Date(y, mo, payDay - 1), withYear)}`;
};
