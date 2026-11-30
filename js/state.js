import { round2 } from "./utils/format.js";
import { periodStartOf, periodYMOf } from "./utils/dates.js";

export const LS_KEY = "fluus-v1";

export function freshState() {
  return {
    v: 1,
    currency: "LE",
    payDay: null,
    categories: [],
    months: {},
  };
}

function load() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return freshState();
    const s = JSON.parse(raw);
    if (!s || s.v !== 1 || typeof s.months !== "object" || !Array.isArray(s.categories)) return freshState();
    return s;
  } catch {
    return freshState();
  }
}

export let state = load();

export function setState(next) {
  state = next;
}

export function saveLocal() {
  state.updatedAt = Date.now();
  localStorage.setItem(LS_KEY, JSON.stringify(state));
}

export const monthData = (ym) => state.months[ym] || { start: null, tx: [] };

export const ensureMonth = (ym) => {
  if (!state.months[ym]) state.months[ym] = { start: null, tx: [] };
  return state.months[ym];
};

export const spentOf = (ym) => monthData(ym).tx.reduce((s, t) => s + t.amt, 0);

export const remainingOf = (ym) => {
  const m = monthData(ym);
  return m.start === null ? null : round2(m.start - spentOf(ym));
};

// ---- Income sources (per period) -------------------------------------------
// A period's budget (`start`) is the sum of its income sources. Months created
// before income sources existed only have `start`; they read as one source.
export const incomeOf = (ym) => {
  const m = monthData(ym);
  if (Array.isArray(m.income)) return m.income;
  return m.start !== null ? [{ id: "legacy", source: "Starting balance", amt: m.start }] : [];
};

export function setIncome(ym, list) {
  const m = ensureMonth(ym);
  m.income = list;
  m.start = list.length ? round2(list.reduce((s, x) => s + x.amt, 0)) : null;
}

// ---- Spending accounts (global) --------------------------------------------
export const accounts = () => (Array.isArray(state.accounts) ? state.accounts : (state.accounts = []));
export const accountById = (id) => accounts().find((a) => a.id === id) || null;
export const defaultAccount = () => accountById(state.defaultAccount);
// Display name for a spending's account; falls back to the snapshot if the account was deleted.
export const txAccountName = (t) => (t.acct ? (accountById(t.acct)?.name || t.acctName || null) : null);

// ---- Account balances --------------------------------------------------------
// An account's balance is what the user typed (`opening`), plus income
// deposited into it (for carry-overs, only the top-up in `dep`), minus
// spendings paid from it. The typed number is what the account held at the
// start of the pay period it was typed in, so every entry from that period on
// counts. `until` stops the count at a moment (the balance as of then).
// Spendings with no account picked are paid from the default account.
// Transfers between accounts move money out of one and into the other.
// Creation time comes from the uid() timestamp.
export const createdAt = (rec, fallback = 0) => {
  const id = String(rec.id || "");
  const c = parseInt(id.slice(0, -5), 36);
  return c > 1.5e12 && c < 4e12 ? c : fallback;
};

export const transfers = () => (Array.isArray(state.transfers) ? state.transfers : (state.transfers = []));

// When money first comes into an account with no balance typed (income
// deposited into it, or a transfer to it), it starts tracking from zero at the
// start of that pay period. Returns that moment, or null if nothing came in.
function firstDepositTs(a) {
  let first = Infinity;
  for (const m of Object.values(state.months)) {
    if (Array.isArray(m.income)) for (const x of m.income) if (x.acct === a.id) first = Math.min(first, createdAt(x));
  }
  for (const x of transfers()) if (x.to === a.id) first = Math.min(first, createdAt(x));
  return first === Infinity ? null : first;
}

export function accountBalance(a, until = Infinity) {
  if (!a) return null;
  const typed = typeof a.opening === "number";
  const anchor = typed ? a.openingTs || 0 : firstDepositTs(a);
  if (anchor === null) return null;
  const since = anchor ? periodStartOf(periodYMOf(anchor)) : 0;
  const counts = (c) => c >= since && c < until;
  const isDef = state.defaultAccount === a.id;
  let bal = typed ? a.opening : 0;
  for (const m of Object.values(state.months)) {
    if (Array.isArray(m.income)) for (const x of m.income) {
      // Carried-over entries only add their top-up (`dep`): the leftover is
      // usually already sitting in the account from last month.
      if (x.acct === a.id && counts(createdAt(x))) bal += typeof x.dep === "number" ? x.dep : x.amt;
    }
    for (const t of m.tx) {
      if ((t.acct === a.id || (isDef && !t.acct)) && counts(createdAt(t, t.ts))) bal -= t.amt;
    }
  }
  for (const x of transfers()) {
    if (!counts(createdAt(x))) continue;
    if (x.from === a.id) bal -= x.amt;
    if (x.to === a.id) bal += x.amt;
  }
  return round2(bal);
}

// Sum of every account that has a balance set (null if none do).
export function accountsTotal() {
  const vals = accounts().map(accountBalance).filter((v) => v !== null);
  return vals.length ? round2(vals.reduce((s, v) => s + v, 0)) : null;
}
