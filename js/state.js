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
