import { $ } from "../dom.js";
import { state, monthData, txAccountName } from "../state.js";
import { viewYM } from "../viewState.js";
import { dayKeyOf, timeOf, monthLabel, dayMonth, weekdayLabel } from "../utils/dates.js";
import { esc, fmt } from "../utils/format.js";
import { categoryTotals } from "../utils/period.js";
import { icon } from "../icons.js";

export let filterCat = null;

export function setFilterCat(name) {
  filterCat = name;
}

const REST_COLOR = "var(--highest)";

function renderLedgerHead() {
  const m = monthData(viewYM);
  const cur = esc(state.currency);
  const spent = m.tx.reduce((s, t) => s + t.amt, 0);
  const pct = (a) => Math.round((a / spent) * 100);

  let alloc = "";
  if (m.tx.length) {
    const cats = categoryTotals(m);
    const top = cats.slice(0, 4);
    const rest = cats.slice(4);
    const restAmt = rest.reduce((s, c) => s + c.amt, 0);
    const segs = top.map((c, i) => `<i style="width:${(c.amt / spent) * 100}%; background:${c.color}; animation-delay:${i * 60}ms" title="${esc(c.name)} (${pct(c.amt)}%)"></i>`).join("")
      + (restAmt > 0 ? `<i style="width:${(restAmt / spent) * 100}%; background:${REST_COLOR}" title="Kol 7aga tanya (${pct(restAmt)}%)"></i>` : "");
    const items = top.map((c) => `
      <button class="alloc-item${filterCat === c.name ? " active" : ""}" data-filter="${esc(c.name)}">
        <span class="ai-l"><span class="dot" style="background:${c.color}"></span><span class="ai-name">${esc(c.name)}</span></span>
        <span class="ai-r"><span class="ai-amt">${esc(fmt(c.amt))} <small>${cur}</small></span><span class="ai-pct">${pct(c.amt)}%</span></span>
      </button>`).join("");
    const restNames = rest.slice(0, 3).map((c) => esc(c.name)).join(", ") + (rest.length > 3 ? "…" : "");
    alloc = `
      <div class="card alloc">
        <div class="alloc-h">
          <span class="t-label-md">Tawzee3 el Masarif</span>
          <span class="tag-pill"><span class="dot"></span>${m.tx.length} Masrouf Metsaggel</span>
        </div>
        <div class="segbar">${segs}</div>
        <div class="alloc-grid">${items}</div>
        ${restAmt > 0 ? `
        <div class="alloc-rest">
          <span class="ar-l"><span class="dot" style="background:var(--outline-v)"></span><b>Kol 7aga Tanya</b><span class="sub">(${restNames})</span></span>
          <span class="ar-r">${esc(fmt(restAmt))} <small>${cur}</small> <span>(${pct(restAmt)}%)</span></span>
        </div>` : ""}
      </div>`;
  }

  $("#ledger-head").innerHTML = `
    <section class="lh">
      <div class="lh-row">
        <div>
          <span class="lh-kicker">Arsheef • ${esc(monthLabel(viewYM))}</span>
          <h1 class="lh-title">Segel el Masarif <span class="ar">سجل المصاريف</span></h1>
        </div>
        <div class="lh-total">
          <span class="lbl">Egmaly el Saraf</span>
          <span class="t-display">${esc(fmt(spent))} <small>${cur}</small></span>
        </div>
      </div>
      ${alloc}
    </section>`;
}

export function renderFilters() {
  const m = monthData(viewYM);
  const box = $("#filters");
  renderLedgerHead();
  if (m.tx.length === 0) { box.innerHTML = ""; return; }
  const seen = new Set();
  for (const t of m.tx) seen.add(t.name);
  if (filterCat && !seen.has(filterCat)) filterCat = null;
  let html = `<button class="fchip${filterCat === null ? " active" : ""}" data-filter="">El Kol (${m.tx.length})</button>`;
  for (const name of seen) {
    html += `<button class="fchip${filterCat === name ? " active" : ""}" data-filter="${esc(name)}">${esc(name)}</button>`;
  }
  box.innerHTML = html;
}

function dayTitle(ts) {
  const k = dayKeyOf(ts);
  const short = dayMonth(ts);
  if (k === dayKeyOf(Date.now())) return { label: `Enharda — ${short}`, cls: " is-today" };
  if (k === dayKeyOf(Date.now() - 864e5)) return { label: `Embare7 — ${short}`, cls: " is-yday" };
  return { label: weekdayLabel(ts), cls: "" };
}

export function renderHistory() {
  const m = monthData(viewYM);
  const list = $("#tx-list");
  const cur = esc(state.currency);
  const txs = m.tx
    .filter((t) => !filterCat || t.name === filterCat)
    .sort((a, b) => b.ts - a.ts);

  if (txs.length === 0) {
    list.innerHTML = `
      <div class="empty">
        <span class="e-icon">${icon(m.tx.length === 0 ? "sprout" : "search")}</span>
        <div class="e-title">${m.tx.length === 0 ? "Lessa masraftsh 7aga" : "Mafeesh 7aga hena"}</div>
        <div class="e-sub">${m.tx.length === 0 ? "Estamte3 tool ma heya mawgouda — dous 3ala fe2a fel Ma7faza 3ashan tsaggel awel masrouf." : "Mafeesh masarif bel filter da."}</div>
      </div>`;
    return;
  }

  const groups = new Map();
  for (const t of txs) {
    const k = dayKeyOf(t.ts);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(t);
  }

  let html = "";
  let i = 0;
  for (const items of groups.values()) {
    const { label, cls } = dayTitle(items[0].ts);
    const total = items.reduce((s, t) => s + t.amt, 0);
    const rows = items.map((t) => `
      <button class="tx" style="--c:${t.color}; animation-delay:${Math.min(i++ * 25, 250)}ms" data-tx="${t.id}">
        <span class="tx-l">
          <span class="tx-emoji">${icon(t.icon)}</span>
          <span class="tx-mid">
            <span class="tx-name">${esc(t.note || t.name)}</span>
            <span class="tx-meta"><span>${timeOf(t.ts)}</span><span class="sep">•</span><span class="tx-tag">${esc(t.name)}</span>${txAccountName(t) ? `<span class="sep">•</span><span class="tx-acct">${esc(txAccountName(t))}</span>` : ""}</span>
          </span>
        </span>
        <span class="tx-r"><span class="t-num tx-amt">-${esc(fmt(t.amt))}</span><small>${cur}</small></span>
      </button>`).join("");
    html += `
      <div class="day${cls}">
        <div class="day-head">
          <span class="day-label"><span class="dot"></span>${label}</span>
          <span class="day-total">-${esc(fmt(total))} <small>${cur}</small></span>
        </div>
        <div class="card day-card">${rows}</div>
      </div>`;
  }
  html += `<div class="ledger-end">${icon("check")}<span>${txs.length} masrouf etsaggel ${filterCat ? `ta7t ${esc(filterCat)}` : "el shahr da"}</span></div>`;
  list.innerHTML = html;
}
