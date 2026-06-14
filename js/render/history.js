import { $ } from "../dom.js";
import { state, monthData } from "../state.js";
import { viewYM } from "../viewState.js";
import { dayKeyOf, dayLabelOf, timeOf } from "../utils/dates.js";
import { esc, fmt } from "../utils/format.js";
import { icon } from "../icons.js";

export let filterCat = null;

export function setFilterCat(name) {
  filterCat = name;
}

export function renderFilters() {
  const m = monthData(viewYM);
  const box = $("#filters");
  if (m.tx.length === 0) { box.innerHTML = ""; return; }
  const seen = new Map();
  for (const t of m.tx) if (!seen.has(t.name)) seen.set(t.name, t);
  if (filterCat && !seen.has(filterCat)) filterCat = null;
  let html = `<button class="fchip${filterCat === null ? " active" : ""}" data-filter="">All</button>`;
  for (const [name, t] of seen) {
    html += `<button class="fchip${filterCat === name ? " active" : ""}" data-filter="${esc(name)}">
      <span class="f-dot" style="background:${t.color}"></span>${esc(name)}</button>`;
  }
  box.innerHTML = html;
}

export function renderHistory() {
  const m = monthData(viewYM);
  const list = $("#tx-list");
  const cur = esc(state.currency);
  const txs = m.tx
    .filter((t) => !filterCat || t.name === filterCat)
    .sort((a, b) => b.ts - a.ts);

  $("#tx-count").textContent = m.tx.length ? `${m.tx.length} this period` : "";

  if (txs.length === 0) {
    list.innerHTML = `
      <div class="empty">
        <span class="e-icon">${icon(m.tx.length === 0 ? "sprout" : "search")}</span>
        <div class="e-title">${m.tx.length === 0 ? "Nothing spent yet" : "Nothing here"}</div>
        <div class="e-sub">${m.tx.length === 0 ? "Enjoy it while it lasts — tap a category above to log your first one." : "No spendings match this filter."}</div>
      </div>`;
    return;
  }

  let html = "";
  let curDay = null;
  let i = 0;
  for (const t of txs) {
    const dk = dayKeyOf(t.ts);
    if (dk !== curDay) {
      curDay = dk;
      const dayTotal = txs.filter((x) => dayKeyOf(x.ts) === dk).reduce((s, x) => s + x.amt, 0);
      html += `<div class="day-head"><span class="day-label">${dayLabelOf(t.ts)}</span>
        <span class="day-total">${esc(fmt(dayTotal))} ${cur}</span></div>`;
    }
    html += `
      <button class="tx" style="--c:${t.color}; animation-delay:${Math.min(i * 25, 250)}ms" data-tx="${t.id}">
        <span class="tx-emoji">${icon(t.icon)}</span>
        <span class="tx-mid">
          <span class="tx-name">${esc(t.name)}</span>
          <span class="tx-note">${t.note ? esc(t.note) + " · " : ""}${timeOf(t.ts)}</span>
        </span>
        <span class="tx-amt">−${esc(fmt(t.amt))}</span>
      </button>`;
    i++;
  }
  list.innerHTML = html;
}
