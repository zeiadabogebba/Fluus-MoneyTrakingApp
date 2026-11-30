import { round2 } from "./utils/format.js";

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
// An account's balance is what the user typed (`opening`, as of `openingTs`),
// plus income deposited into it (for carry-overs, only the top-up in `dep`), minus spendings paid from it — counting only
// entries created after the balance was typed (the typed number already
// includes anything earlier). Creation time comes from the uid() timestamp.
export const createdAt = (rec, fallback = 0) => {
  const id = String(rec.id || "");
  const c = parseInt(id.slice(0, -5), 36);
  return c > 1.5e12 && c < 4e12 ? c : fallback;
};

export function accountBalance(a) {
  if (!a || typeof a.opening !== "number") return null;
  const since = a.openingTs || 0;
  let bal = a.opening;
  for (const m of Object.values(state.months)) {
    if (Array.isArray(m.income)) for (const x of m.income) {
      // Carried-over entries only add their top-up (`dep`): the leftover is
      // usually already sitting in the account from last month.
      if (x.acct === a.id && createdAt(x) >= since) bal += typeof x.dep === "number" ? x.dep : x.amt;
    }
    for (const t of m.tx) {
      if (t.acct === a.id && createdAt(t, t.ts) >= since) bal -= t.amt;
    }
  }
  return round2(bal);
}

// Sum of every account that has a balance set (null if none do).
export function accountsTotal() {
  const vals = accounts().map(accountBalance).filter((v) => v !== null);
  return vals.length ? round2(vals.reduce((s, v) => s + v, 0)) : null;
}
