import { $ } from "../dom.js";
import { state, monthData, spentOf, remainingOf } from "../state.js";
import { viewYM } from "../viewState.js";
import { currentPeriodYM, periodStartOf, daysInYM, ymParts, monthShort, dayKeyOf } from "../utils/dates.js";
import { round2, esc, fmt } from "../utils/format.js";
import { icon } from "../icons.js";

const DONUT_R = 48;
const DONUT_C = 2 * Math.PI * DONUT_R;

export function renderInsights() {
  const box = $("#insights");
  const m = monthData(viewYM);
  const cur = esc(state.currency);
  const isCurrent = viewYM === currentPeriodYM();
  const spent = spentOf(viewYM);
  const rem = remainingOf(viewYM);
  const totalDays = daysInYM(viewYM);
  const pStart = periodStartOf(viewYM);
  const dayOfMonth = isCurrent
    ? Math.max(1, Math.min(totalDays, Math.round((Date.now() - pStart) / 86400000) + 1))
    : totalDays;

  if (m.tx.length === 0) {
    box.innerHTML =
      m.start !== null
        ? `<div class="insight-line">${icon("sparkles", "il-ic")}<span>Fresh period, full wallet — ${esc(fmt(m.start))} ${cur} ready. Yalla!</span></div>`
        : "";
    return;
  }

  const byCat = {};
  for (const t of m.tx) {
    if (!byCat[t.name]) byCat[t.name] = { name: t.name, icon: t.icon, color: t.color, amt: 0 };
    byCat[t.name].amt += t.amt;
  }
  const cats = Object.values(byCat).sort((a, b) => b.amt - a.amt);
  const top = cats[0];

  const avg = spent / Math.max(1, dayOfMonth);
  let line;
  const hour = new Date().getHours();
  const todaySpent = m.tx.filter((t) => dayKeyOf(t.ts) === dayKeyOf(Date.now())).reduce((s, t) => s + t.amt, 0);
  const topShare = Math.round((top.amt / spent) * 100);
  if (!isCurrent) {
    line = `Period wrapped — spent ${esc(fmt(spent))} ${cur}${rem !== null ? `, ended with ${esc(fmt(rem))} ${cur}` : ""}.`;
  } else if (todaySpent === 0 && hour >= 18) {
    line = `Zero spent today — el ma7af-za level 100. Respect.`;
  } else if (m.start !== null && spent > (m.start * dayOfMonth) / totalDays * 1.08) {
    line = `Easy ya basha — you're burning faster than the period. ~${esc(fmt(avg))} ${cur}/day so far.`;
  } else if (topShare >= 30) {
    line = `<b>${esc(top.name)}</b> swallowed ${topShare}% of your spending so far.`;
  } else if (m.start !== null && spent < (m.start * dayOfMonth) / totalDays * 0.92) {
    line = `Mashy 3al 7elw — spending below pace. Keep it up!`;
  } else {
    line = `Steady — averaging ${esc(fmt(avg))} ${cur}/day this period.`;
  }

  let fourth;
  if (isCurrent && m.start !== null && dayOfMonth >= 3) {
    const proj = round2(m.start - avg * totalDays);
    fourth = `<div class="stat"><div class="st-label">projected end</div>
      <div class="st-val">${esc(fmt(proj))} <span class="st-cur">${cur}</span></div>
      <div class="st-sub">at current pace</div></div>`;
  } else if (!isCurrent && rem !== null) {
    fourth = `<div class="stat"><div class="st-label">ended with</div>
      <div class="st-val">${esc(fmt(rem))} <span class="st-cur">${cur}</span></div>
      <div class="st-sub">final balance</div></div>`;
  } else {
    fourth = `<div class="stat"><div class="st-label">spendings</div>
      <div class="st-val">${m.tx.length}</div>
      <div class="st-sub">logged this period</div></div>`;
  }

  const statsHTML = `
    <div class="stats-grid">
      <div class="stat"><div class="st-label">total spent</div>
        <div class="st-val">${esc(fmt(spent))} <span class="st-cur">${cur}</span></div>
        <div class="st-sub">${m.tx.length} spending${m.tx.length === 1 ? "" : "s"}</div></div>
      <div class="stat"><div class="st-label">avg / day</div>
        <div class="st-val">${esc(fmt(avg))} <span class="st-cur">${cur}</span></div>
        <div class="st-sub">over ${dayOfMonth} day${dayOfMonth === 1 ? "" : "s"}</div></div>
      <div class="stat"><div class="st-label">top category</div>
        <div class="st-val st-cat"><span class="st-ic" style="color:${top.color}">${icon(top.icon)}</span>${esc(top.name)}</div>
        <div class="st-sub">${esc(fmt(top.amt))} ${cur}</div></div>
      ${fourth}
    </div>`;

  const perDay = new Array(totalDays).fill(0);
  for (const t of m.tx) {
    const idx = Math.round((t.ts - pStart) / 86400000);
    if (idx >= 0 && idx < totalDays) perDay[idx] += t.amt;
  }
  const maxDay = Math.max(...perDay, 1);
  const todayIdx = isCurrent ? Math.max(0, Math.round((Date.now() - pStart) / 86400000)) : -1;
  let barsHTML = "";
  for (let i = 0; i < totalDays; i++) {
    const v = perDay[i];
    const h = v === 0 ? 2 : Math.max(5, (v / maxDay) * 100);
    const cls = i === todayIdx ? "b-today" : isCurrent && i > todayIdx ? "b-future" : v === 0 ? "b-zero" : "";
    const calDate = new Date(pStart + i * 86400000).getDate();
    const showLbl = i === 0 || calDate % 5 === 0 || i === todayIdx;
    barsHTML += `
      <button class="bar-col" data-bar-day="${i}" aria-label="Day ${calDate}">
        <span class="bar ${cls}" style="height:${h}%; animation-delay:${Math.min(i * 12, 320)}ms"></span>
        <span class="bar-day ${i === todayIdx ? "bd-today" : ""}">${showLbl ? calDate : ""}</span>
      </button>`;
  }

  const MAXSEG = 6;
  const segs = cats.slice(0, MAXSEG);
  const restAmt = cats.slice(MAXSEG).reduce((s, c) => s + c.amt, 0);
  if (restAmt > 0) segs.push({ name: "everything else", icon: "banknote", color: "#64748b", amt: restAmt, rest: true });
  const gap = segs.length > 1 ? 0.012 : 0;
  let acc = 0;
  let arcs = "";
  for (const s of segs) {
    const frac = s.amt / spent;
    const dash = Math.max(frac - gap, 0.004) * DONUT_C;
    arcs += `<circle cx="60" cy="60" r="${DONUT_R}" stroke="${s.color}"
      stroke-dasharray="${dash} ${DONUT_C - dash}" stroke-dashoffset="${-acc * DONUT_C}"/>`;
    acc += frac;
  }
  const legendHTML = segs
    .map(
      (s) => `
    <button class="leg" data-leg="${s.rest ? "__rest__" : esc(s.name)}">
      <span class="leg-dot" style="background:${s.color}"></span>
      <span class="leg-name">${esc(s.name)}</span>
      <span class="leg-amt">${esc(fmt(s.amt))}</span>
      <span class="leg-pct">${Math.round((s.amt / spent) * 100)}%</span>
    </button>`
    )
    .join("");

  box.innerHTML = `
    <div class="insight-line">${icon("sparkles", "il-ic")}<span>${line}</span></div>
    ${statsHTML}
    <div class="card chart-card">
      <div class="card-title">${(() => {
        const pd = state.payDay || 1;
        if (pd === 1) return "DAILY SPENDING — " + esc(monthShort(viewYM)).toUpperCase();
        const [y, mo] = ymParts(viewYM);
        const s = new Date(y, mo - 1, pd).toLocaleDateString("en-GB", { day: "numeric", month: "short" }).toUpperCase();
        const e = new Date(y, mo, pd - 1).toLocaleDateString("en-GB", { day: "numeric", month: "short" }).toUpperCase();
        return `DAILY SPENDING — ${s} – ${e}`;
      })()}</div>
      <div class="bars">${barsHTML}</div>
    </div>
    <div class="card chart-card">
      <div class="card-title">WHERE IT WENT</div>
      <div class="donut-flex">
        <div class="donut-wrap">
          <svg class="donut" viewBox="0 0 120 120">${arcs}</svg>
          <div class="donut-center"><span class="dc-emoji" style="color:${top.color}">${icon(top.icon)}</span><span class="dc-label">top</span></div>
        </div>
        <div class="legend">${legendHTML}</div>
      </div>
    </div>`;
}
