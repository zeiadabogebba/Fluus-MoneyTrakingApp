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

// ---- The budget ---------------------------------------------------------------
// The budget covers the default (spending) account plus any accounts the user
// adds to it (`budgetAccts`, e.g. Cash): income deposited into them, or with no
// account picked, and spendings paid from them. Money moved into them from an
// outside account (savings, say) adds to the budget; money moved out to one
// takes from it. Moves between budget accounts change nothing. With no default
// account set, everything counts and transfers don't matter.
export const budgetAcctIds = () => {
  const d = state.defaultAccount;
  if (!d || !accounts().some((a) => a.id === d)) return null;
  const extra = (Array.isArray(state.budgetAccts) ? state.budgetAccts : []).filter((id) => id !== d && accounts().some((a) => a.id === id));
  return [d, ...extra];
};

export const inBudget = (rec) => {
  const ids = budgetAcctIds();
  return !ids || !rec.acct || ids.includes(rec.acct);
};

// Net money moved into the budget accounts from outside ones during a period.
export const budgetTransfersOf = (ym) => {
  const ids = budgetAcctIds();
  if (!ids) return 0;
  let net = 0;
  for (const x of transfers()) {
    if (periodYMOf(createdAt(x)) !== ym) continue;
    const fromIn = ids.includes(x.from), toIn = ids.includes(x.to);
    if (toIn && !fromIn) net += x.amt;
    else if (fromIn && !toIn) net -= x.amt;
  }
  return round2(net);
};

export const budgetOf = (ym) => {
  const list = incomeOf(ym).filter(inBudget);
  const net = budgetTransfersOf(ym);
  if (!list.length && !net) return null;
  return round2(list.reduce((s, x) => s + x.amt, 0) + net);
};

export const spentOf = (ym) => round2(monthData(ym).tx.filter(inBudget).reduce((s, t) => s + t.amt, 0));

export const remainingOf = (ym) => {
  const b = budgetOf(ym);
  return b === null ? null : round2(b - spentOf(ym));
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

// Every account always has a balance. Without a typed one it starts at zero
// and is built from everything that ever went in or out of it.
export function accountBalance(a, until = Infinity) {
  if (!a) return null;
  const typed = typeof a.opening === "number";
  const since = typed && a.openingTs ? periodStartOf(periodYMOf(a.openingTs)) : 0;
  const counts = (c) => c >= since && c < until;
  const isDef = state.defaultAccount === a.id;
  let bal = typed ? a.opening : 0;
  for (const ym of Object.keys(state.months)) {
    // Income with no account picked lands in the default account. A carried-
    // over entry is last month's leftover, money the account already holds,
    // so only the top-up (`dep`) is added. In the month the balance was typed
    // the typed start-of-month balance already includes the leftover, so only
    // what it falls short of the carry by is added (all of it if 0 was typed).
    const lastMonthCounted = since < periodStartOf(ym);
    for (const x of incomeOf(ym)) {
      if (!((x.acct === a.id || (isDef && !x.acct)) && counts(createdAt(x)))) continue;
      bal += !x.carry ? x.amt : lastMonthCounted ? x.dep || 0 : Math.max(0, x.amt - Math.max(0, a.opening));
    }
    for (const t of state.months[ym].tx) {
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

// All the money across every account (null when there are no accounts).
export function accountsTotal() {
  const vals = accounts().map((a) => accountBalance(a)).filter((v) => v !== null);
  return vals.length ? round2(vals.reduce((s, v) => s + v, 0)) : null;
}
