import { $ } from "../dom.js";
import { state, spentOf } from "../state.js";
import { viewYM } from "../viewState.js";
import { ymParts, monthShort, monthLabel, dayKeyOf, shiftYM } from "../utils/dates.js";
import { round2, esc, fmt } from "../utils/format.js";
import { periodStats, perDayTotals, categoryTotals, kfmt, dayDate } from "../utils/period.js";
import { icon } from "../icons.js";

const MAXSEG = 6;
const REST_COLOR = "var(--highest)";

export let chartMode = "daily";
export function setChartMode(mode) {
  if (["daily", "weekly", "monthly"].includes(mode)) chartMode = mode;
}

function periodRangeLabel() {
  const pd = state.payDay || 1;
  if (pd === 1) return monthLabel(viewYM);
  const [y, mo] = ymParts(viewYM);
  const s = new Date(y, mo - 1, pd).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  const e = new Date(y, mo, pd - 1).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  return `${s} – ${e}`;
}

function paceCard(st, cats) {
  const cur = esc(state.currency);
  const { spent, m } = st;
  const top = cats[0];
  const topShare = Math.round((top.amt / spent) * 100);
  const todaySpent = m.tx.filter((t) => dayKeyOf(t.ts) === dayKeyOf(Date.now())).reduce((s, t) => s + t.amt, 0);
  const projEnd = st.hasStart ? Math.round(m.start - st.avg * st.totalDays) : null;
  const gapPct = st.hasStart && st.idealSpent > 0 ? Math.round(Math.abs(1 - spent / st.idealSpent) * 100) : 0;

  let tone = "", chip, head, ar, body, ic = "thumb";
  switch (st.pace) {
    case "under":
      chip = "On Pace"; head = "Mashy 3al 7elw"; ar = "ماشي على الحلو";
      body = `Spending is <b>${gapPct}% below</b> pace for day ${st.dayOfPeriod}. Projected savings: <b>~${esc(fmt(projEnd))} ${cur}</b> this period.`;
      break;
    case "on":
      chip = "Steady"; head = "Right on plan"; ar = "ماشي مظبوط"; ic = "scale";
      body = `Averaging <b>${esc(fmt(st.avg))} ${cur}/day</b> — within 5% of plan.`
        + (projEnd < 0 ? ` Trending <b>${esc(fmt(-projEnd))} ${cur} over</b> the cap by period end, so ease off a little.` : ` Projected to end with <b>~${esc(fmt(projEnd))} ${cur}</b>.`);
      if (projEnd < 0) tone = " warn";
      break;
    case "over":
      tone = " warn"; chip = "Over Pace"; head = "Easy ya basha"; ar = "بالراحة يا باشا"; ic = "trend-up";
      body = `You're <b>${gapPct}% above</b> pace — burning faster than the period. At this rate you end on <b>${esc(fmt(projEnd))} ${cur}</b>.`;
      break;
    case "overspent":
      tone = " bad"; chip = "Overspent"; head = "Past the cap"; ar = "عدّينا الميزانية"; ic = "alert";
      body = `Spent <b>${esc(fmt(-st.rem))} ${cur}</b> more than the starting balance this period.`;
      break;
    case "closed":
      chip = "Wrapped"; head = "Period closed"; ar = "خلصت"; ic = "check";
      body = `Spent <b>${esc(fmt(spent))} ${cur}</b> and ended with <b>${esc(fmt(st.rem))} ${cur}</b>.`;
      break;
    default:
      chip = "Tracking"; head = "Logging the masareef"; ar = "بنسجل"; ic = "sparkles";
      body = `<b>${esc(fmt(spent))} ${cur}</b> logged so far. Set a starting balance to see pace.`;
  }
  if (st.isCurrent && todaySpent === 0 && new Date().getHours() >= 18) body += ` Zero spent today — el ma7af-za level 100.`;
  else if (topShare >= 30 && st.pace !== "overspent") body += ` ${esc(top.name)} swallowed ${topShare}% of it.`;

  return `
    <div class="pace${tone}">
      <div class="pace-body">
        <div class="pace-tags"><span class="label">Pace Insight</span><span class="pace-chip"><span class="dot"></span>${chip}</span></div>
        <p class="pace-head">${head} <span dir="rtl">(${ar})</span></p>
        <p>${body}</p>
      </div>
      <span class="pace-ic">${icon(ic)}</span>
    </div>`;
}

function chartPanel(st) {
  const cur = esc(state.currency);
  let bars = "", axis = "", title, pill = "";

  if (chartMode === "daily") {
    title = "Daily Spending";
    const perDay = perDayTotals(viewYM, st);
    const max = Math.max(...perDay, 1);
    const todayIdx = st.isCurrent ? st.dayOfPeriod - 1 : -1;
    const spikes = perDay
      .map((v, i) => ({ v, i }))
      .filter((d) => d.v > st.avg * 2 && d.i !== todayIdx)
      .sort((a, b) => b.v - a.v)
      .slice(0, 2)
      .map((d) => d.i);
    for (let i = 0; i < st.totalDays; i++) {
      const v = perDay[i];
      const h = v === 0 ? 2 : Math.max(5, (v / max) * 100);
      const cls = i === todayIdx ? "b-today" : st.isCurrent && i > todayIdx ? "b-future" : spikes.includes(i) ? "b-spike" : v === 0 ? "b-zero" : "";
      const d = dayDate(st.pStart, i);
      bars += `<button class="bar-col" data-bar-day="${i}" aria-label="${d.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}: ${fmt(v)} ${cur}">
        ${spikes.includes(i) && !(spikes.some((j) => Math.abs(j - i) <= 2 && perDay[j] > v)) ? `<span class="bar-tag">${kfmt(v)}</span>` : ""}
        <span class="bar ${cls}" style="height:${h}%; animation-delay:${Math.min(i * 12, 320)}ms"></span>
        ${i === todayIdx ? `<span class="bar-today-dot"></span>` : ""}
      </button>`;
    }
    const ax = (i) => dayDate(st.pStart, i).toLocaleDateString("en-GB", { month: "short", day: "numeric" });
    const sp = [...spikes].sort((a, b) => a - b);
    const spikeTxt = sp.length ? `<span class="ax-spike">Day ${sp.map((i) => dayDate(st.pStart, i).getDate()).join("-")} ${sp.length > 1 ? "spikes" : "spike"}</span>` : "";
    const mid = Math.floor(st.totalDays / 2);
    axis = `<span>${ax(0)}</span>${spikeTxt}<span>${ax(mid)}</span>${st.isCurrent ? `<span class="ax-today">Today (${dayDate(st.pStart, todayIdx).getDate()})</span>` : `<span>${ax(st.totalDays - 1)}</span>`}`;
    if (st.isCurrent) pill = `<span class="today-pill"><span class="dot"></span>Day ${st.dayOfPeriod} (Today)</span>`;
  } else if (chartMode === "weekly") {
    title = "Weekly Spending";
    const perDay = perDayTotals(viewYM, st);
    const weeks = [];
    for (let i = 0; i < st.totalDays; i += 7) weeks.push(perDay.slice(i, i + 7).reduce((s, v) => s + v, 0));
    const max = Math.max(...weeks, 1);
    const curW = st.isCurrent ? Math.floor((st.dayOfPeriod - 1) / 7) : -1;
    weeks.forEach((v, w) => {
      const h = v === 0 ? 2 : Math.max(5, (v / max) * 100);
      const cls = w === curW ? "b-today" : st.isCurrent && w > curW ? "b-future" : v === 0 ? "b-zero" : "";
      bars += `<div class="bar-col" title="Week ${w + 1}: ${fmt(v)} ${esc(state.currency)}">
        ${v > 0 ? `<span class="bar-tag bar-tag-quiet">${kfmt(v)}</span>` : ""}
        <span class="bar ${cls}" style="height:${h}%; animation-delay:${w * 60}ms"></span></div>`;
    });
    axis = weeks.map((_, w) => `<span${w === curW ? ' class="ax-today"' : ""}>W${w + 1}</span>`).join("");
    if (curW >= 0) pill = `<span class="today-pill"><span class="dot"></span>Week ${curW + 1} (Now)</span>`;
  } else {
    title = "Spending by Period";
    const yms = Array.from({ length: 6 }, (_, k) => shiftYM(viewYM, k - 5));
    const vals = yms.map((ym) => spentOf(ym));
    const max = Math.max(...vals, 1);
    vals.forEach((v, k) => {
      const h = v === 0 ? 2 : Math.max(5, (v / max) * 100);
      const cls = k === 5 ? "b-today" : v === 0 ? "b-zero" : "";
      bars += `<div class="bar-col" title="${esc(monthShort(yms[k]))}: ${fmt(v)} ${esc(state.currency)}">
        ${v > 0 ? `<span class="bar-tag bar-tag-quiet">${kfmt(v)}</span>` : ""}
        <span class="bar ${cls}" style="height:${h}%; animation-delay:${k * 60}ms"></span></div>`;
    });
    axis = yms.map((ym, k) => `<span${k === 5 ? ' class="ax-today"' : ""}>${esc(monthShort(ym).slice(0, 3))}</span>`).join("");
    pill = `<span class="today-pill"><span class="dot"></span>Last 6 periods</span>`;
  }

  return `
    <div class="card panel">
      <div class="panel-h">
        <div><h2>${title}</h2><p>${esc(periodRangeLabel())}</p></div>
        ${pill}
      </div>
      <div class="chart">
        <div class="bars bars-${chartMode}">${bars}</div>
        <div class="axis">${axis}</div>
      </div>
    </div>`;
}

export function renderInsights() {
  const box = $("#insights");
  const st = periodStats(viewYM);
  const { m, spent } = st;
  const cur = esc(state.currency);

  const header = `
    <div class="an-bar">
      <div class="seg" role="tablist" aria-label="Chart range">
        ${["daily", "weekly", "monthly"].map((k) => `<button role="tab" aria-selected="${chartMode === k}" class="${chartMode === k ? "active" : ""}" data-chart-mode="${k}">${k[0].toUpperCase() + k.slice(1)}</button>`).join("")}
      </div>
      <button class="export-btn" data-act="export">${icon("download")}Export</button>
    </div>`;

  const footer = `
    <div class="note-card">
      <div class="nc-l">
        <span class="nc-ic">${icon("ledger")}</span>
        <div><p>Local Ledger</p><p>Saved on this device · export a backup anytime</p></div>
      </div>
      ${icon("check")}
    </div>`;

  if (m.tx.length === 0) {
    box.innerHTML = header + `
      <div class="card empty">
        <span class="e-icon">${icon("chart")}</span>
        <div class="e-title">No data yet</div>
        <div class="e-sub">${m.start !== null ? `Fresh period, full wallet — ${esc(fmt(m.start))} ${cur} ready. Yalla!` : "Log a few spendings and the charts wake up."}</div>
      </div>` + (chartMode === "monthly" ? chartPanel(st) : "") + footer;
    return;
  }

  const cats = categoryTotals(m);
  const top = cats[0];

  let fourth;
  if (st.isCurrent && st.hasStart && st.dayOfPeriod >= 3) {
    const proj = Math.round(st.avg * st.totalDays);
    const under = proj <= m.start;
    fourth = `<div class="card metric"><span class="label">Projected Total</span>
      <div><div class="m-val"><span class="t-num">${esc(fmt(proj))}</span><small>${cur}</small></div>
      <p class="m-sub ${under ? "good" : "bad"}">${under ? "Under" : "Over"} ${esc(fmt(m.start))} cap</p></div></div>`;
  } else if (!st.isCurrent && st.rem !== null) {
    fourth = `<div class="card metric"><span class="label">Ended With</span>
      <div><div class="m-val"><span class="t-num">${esc(fmt(st.rem))}</span><small>${cur}</small></div>
      <p class="m-sub ${st.rem >= 0 ? "good" : "bad"}">Final balance</p></div></div>`;
  } else {
    fourth = `<div class="card metric"><span class="label">Categories</span>
      <div><div class="m-val"><span class="t-num">${cats.length}</span></div>
      <p class="m-sub">In use this period</p></div></div>`;
  }

  const metrics = `
    <div class="metrics">
      <div class="card metric"><span class="label">Total Spent</span>
        <div><div class="m-val"><span class="t-num">${esc(fmt(spent))}</span><small>${cur}</small></div>
        <p class="m-sub">${m.tx.length} transaction${m.tx.length === 1 ? "" : "s"}</p></div></div>
      <div class="card metric"><span class="label">Avg / Day</span>
        <div><div class="m-val"><span class="t-num">${esc(fmt(st.avg))}</span><small>${cur}</small></div>
        <p class="m-sub">Over ${st.dayOfPeriod} day${st.dayOfPeriod === 1 ? "" : "s"}</p></div></div>
      <div class="card metric"><span class="label">Top Velocity</span>
        <div><div class="m-val"><span class="t-num">${esc(fmt(top.amt))}</span><small>${cur}</small></div>
        <p class="m-sub">${esc(top.name)} · ${Math.round((top.amt / spent) * 100)}% share</p></div></div>
      ${fourth}
    </div>`;

  const segs = cats.slice(0, MAXSEG);
  const restAmt = cats.slice(MAXSEG).reduce((s, c) => s + c.amt, 0);
  const restN = cats.slice(MAXSEG).reduce((s, c) => s + c.n, 0);
  const strip = segs.map((c, i) => `<i style="width:${(c.amt / spent) * 100}%; background:${c.color}; animation-delay:${i * 50}ms"></i>`).join("")
    + (restAmt > 0 ? `<i style="width:${(restAmt / spent) * 100}%; background:${REST_COLOR}"></i>` : "");
  if (restAmt > 0) segs.push({ name: "Everything else", icon: "more", color: "var(--on-variant)", amt: restAmt, n: restN, rest: true });
  const rows = segs.map((c, i) => `
    <button class="rank-row" style="--c:${c.color}" data-leg="${c.rest ? "__rest__" : esc(c.name)}">
      <span class="rr-top">
        <span class="rr-l"><span class="rr-ic">${icon(c.icon)}</span>
          <span style="min-width:0"><span class="rr-name" style="display:block">${esc(c.name)}</span><span class="rr-sub">${c.n} spending${c.n === 1 ? "" : "s"}</span></span></span>
        <span class="rr-r"><span class="rr-amt" style="display:block">${esc(fmt(c.amt))} <small>${cur}</small></span><span class="rr-sub">${Math.round((c.amt / spent) * 100)}%</span></span>
      </span>
      <span class="rr-track"><i style="width:${Math.round((c.amt / spent) * 100)}%; animation-delay:${i * 50}ms"></i></span>
    </button>`).join("");

  const ranked = `
    <div class="card panel">
      <div class="panel-h">
        <div><h2>Where It Went</h2><p>Ranked expenditure ledger</p></div>
        <span class="cat-count">${cats.length} ${cats.length === 1 ? "Category" : "Categories"}</span>
      </div>
      <div class="segbar solid">${strip}</div>
      <div class="rank">${rows}</div>
    </div>`;

  box.innerHTML = header + paceCard(st, cats) + metrics + chartPanel(st) + ranked + footer;
}
