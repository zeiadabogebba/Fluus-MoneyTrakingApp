import { $ } from "../dom.js";
import { state, monthData } from "../state.js";
import { viewYM } from "../viewState.js";
import { dayKeyOf, dayLabelOf, timeOf, monthLabel } from "../utils/dates.js";
import { esc, fmt } from "../utils/format.js";
import { categoryTotals } from "../utils/period.js";
import { icon } from "../icons.js";

export let filterCat = null;

export function setFilterCat(name) {
  filterCat = name;
}

const REST_COLOR = "var(--s-bright)";

function renderLedgerHead() {
  const m = monthData(viewYM);
  const spent = m.tx.reduce((s, t) => s + t.amt, 0);
  $("#ledger-head").innerHTML = `
    <div class="ledger-head">
      <span class="label c-tertiary">Archive • ${esc(monthLabel(viewYM))}</span>
      <div class="lh-row">
        <div>
          <h2 class="lh-title">Sijill el-Masarif</h2>
          <span class="lh-sub">سجل المصاريف // GENERAL LEDGER</span>
        </div>
        <div class="lh-total">
          <span class="label">Outflow total</span>
          <div><b>${esc(fmt(spent))}</b><small>${esc(state.currency)}</small></div>
        </div>
      </div>
    </div>`;
}

function renderAllocation() {
  const m = monthData(viewYM);
  const box = $("#allocation");
  if (m.tx.length === 0) { box.innerHTML = ""; return; }
  const cur = esc(state.currency);
  const spent = m.tx.reduce((s, t) => s + t.amt, 0);
  const cats = categoryTotals(m);
  const top = cats.slice(0, 4);
  const restAmt = cats.slice(4).reduce((s, c) => s + c.amt, 0);
  const pct = (a) => Math.round((a / spent) * 100);

  const segs = top.map((c, i) => `<i style="width:${(c.amt / spent) * 100}%; background:${c.color}; animation-delay:${i * 60}ms" title="${esc(c.name)} (${pct(c.amt)}%)"></i>`).join("")
    + (restAmt > 0 ? `<i style="width:${(restAmt / spent) * 100}%; background:${REST_COLOR}; animation-delay:${top.length * 60}ms" title="Everything else (${pct(restAmt)}%)"></i>` : "");

  const items = top.map((c) => `
    <button class="alloc-item${filterCat === c.name ? " active" : ""}" data-filter="${esc(c.name)}">
      <span class="ai-l"><span class="dot" style="background:${c.color}"></span>
        <span style="min-width:0"><span class="ai-name">${esc(c.name)}</span><span class="ai-pct">${pct(c.amt)}% of outflow</span></span></span>
      <span class="ai-amt">${esc(fmt(c.amt))} ${cur}</span>
    </button>`).join("");

  box.innerHTML = `
    <div class="card alloc">
      <div class="alloc-h">
        <h3>${icon("pie")}Spending allocation</h3>
        <span class="count-pill">• ${m.tx.length} ${m.tx.length === 1 ? "entry" : "entries"}</span>
      </div>
      <div class="segbar">${segs}</div>
      <div class="alloc-grid">${items}</div>
      ${restAmt > 0 ? `<div class="alloc-rest"><span style="display:flex;align-items:center;gap:8px"><span class="dot" style="background:${REST_COLOR}"></span>Everything else · ${cats.length - 4} more</span><span class="mono">${pct(restAmt)}% · ${esc(fmt(restAmt))} ${cur}</span></div>` : ""}
    </div>`;
}

export function renderFilters() {
  const m = monthData(viewYM);
  const box = $("#filters");
  renderLedgerHead();
  renderAllocation();
  if (m.tx.length === 0) { box.innerHTML = ""; return; }
  const seen = new Map();
  for (const t of m.tx) {
    const e = seen.get(t.name);
    if (e) e.n++;
    else seen.set(t.name, { color: t.color, n: 1 });
  }
  if (filterCat && !seen.has(filterCat)) filterCat = null;
  let html = `<button class="fchip${filterCat === null ? " active" : ""}" data-filter="">All (${m.tx.length})</button>`;
  for (const [name, e] of seen) {
    html += `<button class="fchip${filterCat === name ? " active" : ""}" data-filter="${esc(name)}">
      <span class="f-dot" style="background:${e.color}"></span>${esc(name)}</button>`;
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

  if (txs.length === 0) {
    list.innerHTML = `
      <div class="empty">
        <span class="e-icon">${icon(m.tx.length === 0 ? "sprout" : "search")}</span>
        <div class="e-title">${m.tx.length === 0 ? "Nothing spent yet" : "Nothing here"}</div>
        <div class="e-sub">${m.tx.length === 0 ? "Enjoy it while it lasts — tap a Quick Vault slot to log your first one." : "No spendings match this filter."}</div>
      </div>`;
    return;
  }

  const todayKey = dayKeyOf(Date.now());
  const dayTotals = new Map();
  for (const t of txs) {
    const k = dayKeyOf(t.ts);
    dayTotals.set(k, (dayTotals.get(k) || 0) + t.amt);
  }

  let html = "";
  let curDay = null;
  let i = 0;
  for (const t of txs) {
    const dk = dayKeyOf(t.ts);
    if (dk !== curDay) {
      curDay = dk;
      const lbl = dayLabelOf(t.ts);
      const full = new Date(t.ts).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
      html += `<div class="day-head${dk === todayKey ? " is-today" : ""}">
        <span class="day-label">${lbl === "Today" || lbl === "Yesterday" ? `${lbl} — ${full}` : lbl}</span>
        <span class="day-total">−${esc(fmt(dayTotals.get(dk)))} ${cur}</span></div>`;
    }
    html += `
      <button class="tx" style="--c:${t.color}; animation-delay:${Math.min(i * 25, 250)}ms" data-tx="${t.id}">
        <span class="tx-emoji">${icon(t.icon)}</span>
        <span class="tx-mid">
          <span class="tx-name">${esc(t.note || t.name)}</span>
          <span class="tx-time">${timeOf(t.ts)}</span>
        </span>
        <span class="tx-amt">−${esc(fmt(t.amt))} ${cur}</span>
        <span class="tx-tags"><span class="tag"><span class="dot" style="background:${t.color}"></span>${esc(t.name)}</span></span>
      </button>`;
    i++;
  }
  list.innerHTML = html;
}
