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
