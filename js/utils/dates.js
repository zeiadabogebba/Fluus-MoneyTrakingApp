import { state } from "../state.js";

export const ymKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
export const currentYM = () => ymKey(new Date());

export const ymParts = (ym) => ym.split("-").map(Number);

export const currentPeriodYM = () => {
  const pd = (state && state.payDay) || 1;
  if (pd === 1) return currentYM();
  const d = new Date();
  return d.getDate() >= pd ? ymKey(d) : shiftYM(ymKey(d), -1);
};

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

export const monthLabel = (ym) => {
  const [y, m] = ymParts(ym);
  return new Date(y, m - 1, 1).toLocaleDateString("en-GB", { month: "long", year: "numeric" });
};

export const monthShort = (ym) => {
  const [y, m] = ymParts(ym);
  return new Date(y, m - 1, 1).toLocaleDateString("en-GB", { month: "long" });
};

export const dayKeyOf = (ts) => {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

// Egyptian Franco weekday names, Sunday first (matches Date#getDay)
export const WEEKDAYS = ["el 7ad", "el Etnein", "el Talat", "el Arba3", "el 5amees", "el Gom3a", "el Sabt"];

// "26 Nov"
export const dayMonth = (ts) => new Date(ts).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

// "el 5amees 26 Nov"
export const weekdayLabel = (ts) => `${WEEKDAYS[new Date(ts).getDay()]} ${dayMonth(ts)}`;

export const dayLabelOf = (ts) => {
  const k = dayKeyOf(ts);
  if (k === dayKeyOf(Date.now())) return "Enharda";
  if (k === dayKeyOf(Date.now() - 864e5)) return "Embare7";
  return weekdayLabel(ts);
};

export const timeOf = (ts) =>
  new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
