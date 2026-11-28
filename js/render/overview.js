import { $ } from "../dom.js";
import { state } from "../state.js";
import { viewYM } from "../viewState.js";
import { dayLabelOf, timeOf } from "../utils/dates.js";
import { esc, fmt, round2 } from "../utils/format.js";
import { periodStats, perDayTotals } from "../utils/period.js";
import { icon } from "../icons.js";

export function renderLatest() {
  const box = $("#latest");
  const { m } = periodStats(viewYM);
  if (m.tx.length === 0) { box.innerHTML = ""; return; }
  const t = m.tx.reduce((a, b) => (b.ts > a.ts ? b : a));
  const cur = esc(state.currency);
  box.innerHTML = `
    <div class="sec-head">
      <span class="sec-label">Sec.02 // Latest log</span>
      <button class="link-btn" data-tab="history">View history ${icon("arrow-r")}</button>
    </div>
    <button class="card log-card" style="--c:${t.color}" data-tx="${t.id}" aria-label="Edit ${esc(t.name)} spending">
      <span class="log-ic">${icon(t.icon)}</span>
      <span class="log-mid">
        <span class="log-title">${esc(t.note || t.name)}</span>
        <span class="log-meta"><span>${dayLabelOf(t.ts)}, ${timeOf(t.ts)}</span><span class="tag"><span class="dot" style="background:${t.color}"></span>${esc(t.name)}</span></span>
      </span>
      <span class="log-amt"><b>−${esc(fmt(t.amt))}</b><span>${cur}</span></span>
    </button>`;
}

// Last 3 actual days + 2 projected days at the current average, with the
// projected end-of-period balance.
export function renderHorizon() {
  const box = $("#horizon");
  const st = periodStats(viewYM);
  if (!st.isCurrent || !st.hasStart || st.m.tx.length === 0 || st.dayOfPeriod < 2) { box.innerHTML = ""; return; }

  const cur = esc(state.currency);
  const perDay = perDayTotals(viewYM, st);
  const today = st.dayOfPeriod - 1;
  const actual = [today - 2, today - 1, today].map((i) => (i >= 0 ? perDay[i] : 0));
  const proj = st.daysLeft > 1 ? [st.avg, st.avg] : [];
  const vals = [...actual, ...proj];
  const max = Math.max(...vals, 1);
  const bars = vals
    .map((v, i) => {
      const cls = i === 2 ? "sp-today" : i > 2 ? "sp-proj" : "";
      const h = Math.max(8, (v / max) * 100);
      const title = i < 2 ? `${2 - i} day${i === 0 ? "s" : ""} ago` : i === 2 ? "Today" : `Projected +${i - 2}`;
      return `<i class="${cls}" style="height:${h}%; animation-delay:${i * 60}ms" title="${title}: ${fmt(v)} ${state.currency}"></i>`;
    })
    .join("");

  const projEnd = round2(st.m.start - st.avg * st.totalDays);
  const good = projEnd >= 0;
  box.innerHTML = `
    <div class="horizon">
      <div>
        <span class="label">${st.daysLeft}-day horizon pace</span>
        <p>Projected ${good ? "surplus" : "shortfall"} at current run-rate:
          <b class="${good ? "c-secondary" : "c-error"}">${good ? "+" : "−"}${esc(fmt(Math.abs(projEnd)))} ${cur}</b></p>
      </div>
      <div class="spark" aria-hidden="true">${bars}</div>
    </div>`;
}
