import { monthData, spentOf, remainingOf, budgetOf } from "../state.js";
import { currentPeriodYM, periodStartOf, daysInYM } from "./dates.js";

const DAY = 86400000;

// Calendar-day index of a timestamp within a period (0 = first day). Uses
// date parts, not elapsed ms, so evening spends and DST shifts land on the
// right day.
const utcDay = (d) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
export const dayIndex = (ts, pStart) => Math.round((utcDay(new Date(ts)) - utcDay(new Date(pStart))) / DAY);

// Local midnight of day i of a period.
export const dayDate = (pStart, i) => {
  const s = new Date(pStart);
  return new Date(s.getFullYear(), s.getMonth(), s.getDate() + i);
};

// Everything the dashboards need about one pay period, derived in one place.
export function periodStats(ym) {
  const m = monthData(ym);
  const cp = currentPeriodYM();
  const isCurrent = ym === cp;
  const isFuture = ym > cp;
  const spent = spentOf(ym);
  const rem = remainingOf(ym);
  const totalDays = daysInYM(ym);
  const pStart = periodStartOf(ym);
  const dayOfPeriod = isCurrent
    ? Math.max(1, Math.min(totalDays, dayIndex(Date.now(), pStart) + 1))
    : totalDays;
  const daysLeft = Math.max(1, totalDays - dayOfPeriod + 1);
  const avg = spent / Math.max(1, dayOfPeriod);
  const budget = budgetOf(ym);
  const hasStart = budget !== null;
  const idealSpent = hasStart ? (budget * dayOfPeriod) / totalDays : null;
  const safeToday = hasStart && rem > 0 ? Math.floor(rem / daysLeft) : 0;

  let pace = "none";
  if (!hasStart) pace = "none";
  else if (rem < 0) pace = "overspent";
  else if (!isCurrent) pace = isFuture ? "future" : "closed";
  else if (spent > idealSpent * 1.05) pace = "over";
  else if (spent < idealSpent * 0.95) pace = "under";
  else pace = "on";

  return { m, budget, isCurrent, isFuture, spent, rem, totalDays, pStart, dayOfPeriod, daysLeft, avg, hasStart, idealSpent, safeToday, pace };
}

export function perDayTotals(ym, stats = periodStats(ym)) {
  const perDay = new Array(stats.totalDays).fill(0);
  for (const t of stats.m.tx) {
    const idx = dayIndex(t.ts, stats.pStart);
    if (idx >= 0 && idx < stats.totalDays) perDay[idx] += t.amt;
  }
  return perDay;
}

export function categoryTotals(m) {
  const byCat = {};
  for (const t of m.tx) {
    if (!byCat[t.name]) byCat[t.name] = { name: t.name, icon: t.icon, color: t.color, amt: 0, n: 0 };
    byCat[t.name].amt += t.amt;
    byCat[t.name].n++;
  }
  return Object.values(byCat).sort((a, b) => b.amt - a.amt);
}

// Compact money for tight spots: 1,420 -> 1.4k
export const kfmt = (n) => (Math.abs(n) >= 1000 ? (n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(/\.0$/, "") + "k" : String(Math.round(n)));
