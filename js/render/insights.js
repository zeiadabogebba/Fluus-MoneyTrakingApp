import { $ } from "../dom.js";
import { state } from "../state.js";
import { viewYM } from "../viewState.js";
import { ymParts, monthShort, dayKeyOf } from "../utils/dates.js";
import { round2, esc, fmt } from "../utils/format.js";
import { periodStats, perDayTotals, categoryTotals, kfmt, dayDate } from "../utils/period.js";
import { icon } from "../icons.js";

const MAXSEG = 6;
const REST_COLOR = "var(--s-bright)";

function periodRangeLabel() {
  const pd = state.payDay || 1;
  if (pd === 1) return monthShort(viewYM);
  const [y, mo] = ymParts(viewYM);
  const s = new Date(y, mo - 1, pd).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  const e = new Date(y, mo, pd - 1).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  return `${s} – ${e}`;
}

// The pace card: one honest status, one witty headline, one plain sentence.
function paceCard(st, cats) {
  const cur = esc(state.currency);
  const { spent, m } = st;
  const top = cats[0];
  const topShare = Math.round((top.amt / spent) * 100);
  const todaySpent = m.tx.filter((t) => dayKeyOf(t.ts) === dayKeyOf(Date.now())).reduce((s, t) => s + t.amt, 0);
  const projEnd = st.hasStart ? round2(m.start - st.avg * st.totalDays) : null;
  const gapPct = st.hasStart && st.idealSpent > 0 ? Math.round(Math.abs(1 - spent / st.idealSpent) * 100) : 0;

  let tag, head, ar, body, color, ic;
  switch (st.pace) {
    case "under":
      tag = "On pace"; head = "Mashy 3al 7elw"; ar = "ماشي على الحلو"; color = "var(--secondary)"; ic = "trend-down";
      body = `Spending is <em>${gapPct}% below</em> pace for day ${st.dayOfPeriod}. Projected to end with <b>~${esc(fmt(projEnd))} ${cur}</b>.`;
      break;
    case "on":
      tag = "Steady"; head = "Right on plan"; ar = "ماشي مظبوط"; color = "var(--tertiary)"; ic = "scale";
      body = `Averaging <b>${esc(fmt(st.avg))} ${cur}/day</b> — within 5% of plan.`
        + (projEnd !== null && projEnd < 0 ? ` Trending <em>${esc(fmt(-projEnd))} ${cur} over</em> the cap by period end, so ease off a little.` : ` Projected to end with <b>~${esc(fmt(projEnd))} ${cur}</b>.`);
      break;
    case "over":
      tag = "Over pace"; head = "Easy ya basha"; ar = "بالراحة يا باشا"; color = "var(--primary)"; ic = "trend-up";
      body = `You're <em>${gapPct}% above</em> pace — burning faster than the period. ${projEnd !== null ? `At this rate you end on <b>${esc(fmt(projEnd))} ${cur}</b>.` : ""}`;
      break;
    case "overspent":
      tag = "Overspent"; head = "Past the cap"; ar = "عدّينا الميزانية"; color = "var(--error)"; ic = "alert";
      body = `Spent <b>${esc(fmt(-st.rem))} ${cur}</b> more than the starting balance this period.`;
      break;
    case "closed":
      tag = "Wrapped"; head = "Period closed"; ar = "خلصت"; color = "var(--secondary)"; ic = "check";
      body = `Spent <b>${esc(fmt(spent))} ${cur}</b> and ended with <b>${esc(fmt(st.rem))} ${cur}</b>.`;
      break;
    default:
      tag = "Tracking"; head = "Logging the masareef"; ar = "بنسجل"; color = "var(--tertiary)"; ic = "sparkles";
      body = `<b>${esc(fmt(spent))} ${cur}</b> logged so far. Set a starting balance to see pace.`;
  }
  if (st.isCurrent && todaySpent === 0 && new Date().getHours() >= 18) {
    body += ` Zero spent today — el ma7af-za level 100.`;
  } else if (topShare >= 30 && st.pace !== "overspent") {
    body += ` <em>${esc(top.name)}</em> swallowed ${topShare}% of it.`;
  }

  return `
    <div class="card pace-card" style="--pc:${color}">
      <div style="min-width:0; position:relative; z-index:1">
        <span class="label pc-tag"><span class="dot"></span>Pace insight • ${tag}</span>
        <div class="pc-head"><b>${head}</b><span dir="rtl">(${ar})</span></div>
        <p>${body}</p>
      </div>
      <span class="pc-ic">${icon(ic)}</span>
    </div>`;
}

export function renderInsights() {
  const box = $("#insights");
  const st = periodStats(viewYM);
  const { m, spent } = st;
  const cur = esc(state.currency);

  const header = `
    <div class="an-bar">
      <div class="an-title"><span class="label">Velocity // ${esc(periodRangeLabel())}</span><h2>Analytics</h2></div>
      <button class="chip-btn" data-act="export">${icon("download")}Export</button>
    </div>`;

  if (m.tx.length === 0) {
    box.innerHTML = header + `
      <div class="card empty">
        <span class="e-icon">${icon("chart")}</span>
        <div class="e-title">No data yet</div>
        <div class="e-sub">${m.start !== null ? `Fresh period, full wallet — ${esc(fmt(m.start))} ${cur} ready. Yalla!` : "Log a few spendings and the charts wake up."}</div>
      </div>`;
    return;
  }

  const cats = categoryTotals(m);
  const top = cats[0];

  // 2×2 metric grid
  let fourth;
  if (st.isCurrent && st.hasStart && st.dayOfPeriod >= 3) {
    const projSpend = round2(st.avg * st.totalDays);
    const under = projSpend <= m.start;
    fourth = `<div class="metric"><span class="label">Sec.04 // Projected</span>
      <div class="m-val ${under ? "c-secondary" : "c-error"}">${esc(fmt(projSpend))}<small>${cur}</small></div>
      <div class="m-sub ${under ? "c-secondary" : "c-error"}">${icon(under ? "check" : "alert")}${under ? "Under" : "Over"} ${esc(fmt(m.start))} cap</div></div>`;
  } else if (!st.isCurrent && st.rem !== null) {
    fourth = `<div class="metric"><span class="label">Sec.04 // Ended with</span>
      <div class="m-val ${st.rem >= 0 ? "c-secondary" : "c-error"}">${esc(fmt(st.rem))}<small>${cur}</small></div>
      <div class="m-sub">${icon("wallet")}Final balance</div></div>`;
  } else {
    fourth = `<div class="metric"><span class="label">Sec.04 // Categories</span>
      <div class="m-val">${cats.length}</div>
      <div class="m-sub">${icon("tag")}In use this period</div></div>`;
  }
  const metrics = `
    <div class="metrics">
      <div class="metric"><span class="label">Sec.01 // Spent</span>
        <div class="m-val">${esc(fmt(spent))}<small>${cur}</small></div>
        <div class="m-sub">${icon("receipt")}${m.tx.length} spending${m.tx.length === 1 ? "" : "s"}</div></div>
      <div class="metric"><span class="label">Sec.02 // Avg / day</span>
        <div class="m-val">${esc(fmt(st.avg))}<small>${cur}</small></div>
        <div class="m-sub">${icon("sun")}Over ${st.dayOfPeriod} day${st.dayOfPeriod === 1 ? "" : "s"}</div></div>
      <div class="metric" style="--c:${top.color}; --c-ink: color-mix(in srgb, ${top.color}, #000 var(--ink-cat))"><span class="label">Sec.03 // Top slot</span>
        <div class="m-val c-primary">${esc(fmt(top.amt))}<small class="c-primary">${cur}</small></div>
        <div class="m-sub"><span class="m-cat">${icon(top.icon)}</span>${esc(top.name)} • ${Math.round((top.amt / spent) * 100)}% share</div></div>
      ${fourth}
    </div>`;

  // Daily histogram
  const perDay = perDayTotals(viewYM, st);
  const maxDay = Math.max(...perDay, 1);
  const todayIdx = st.isCurrent ? st.dayOfPeriod - 1 : -1;
  const spikeIdx = perDay.indexOf(maxDay);
  const spikeShown = maxDay > st.avg * 1.6 && spikeIdx !== todayIdx;
  let bars = "";
  for (let i = 0; i < st.totalDays; i++) {
    const v = perDay[i];
    const h = v === 0 ? 2 : Math.max(5, (v / maxDay) * 100);
    const cls = i === todayIdx ? "b-today" : st.isCurrent && i > todayIdx ? "b-future" : v === 0 ? "b-zero" : spikeShown && i === spikeIdx ? "b-spike" : "";
    const d = dayDate(st.pStart, i);
    bars += `<button class="bar-col" data-bar-day="${i}" aria-label="${d.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}: ${fmt(v)} ${esc(state.currency)}">
      <span class="bar ${cls}" style="height:${h}%; animation-delay:${Math.min(i * 12, 320)}ms"></span></button>`;
  }
  const avgPct = Math.min(100, (st.avg / maxDay) * 100);
  const spikePill = spikeShown
    ? `<span class="spike-pill" style="left:calc(8px + (100% - 16px) * ${(spikeIdx + 0.5) / st.totalDays})">↑ ${kfmt(maxDay)} ${cur}</span>`
    : "";
  const axisDate = (i) => dayDate(st.pStart, i).toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
  const axisPts = [0, Math.round(st.totalDays / 3), Math.round((2 * st.totalDays) / 3), st.totalDays - 1];
  const axis = axisPts
    .map((i, k) => (k === 3 && st.isCurrent
      ? `<span class="ax-today">Today (${st.dayOfPeriod})</span>`
      : `<span>${axisDate(i)}${spikeShown && Math.abs(i - spikeIdx) <= 1 ? " • spike" : ""}</span>`))
    .join("");

  const histogram = `
    <div class="card panel">
      <div class="panel-h">
        <div><span class="label">Velocity histogram</span><h3>Daily spending — ${esc(periodRangeLabel())}</h3></div>
        ${st.isCurrent ? `<span class="count-pill c-tertiary">● Day ${st.dayOfPeriod}</span>` : ""}
      </div>
      <div class="hist">
        ${spikePill}
        <div class="avg-line" style="bottom:${avgPct}%"><span>AVG ${kfmt(st.avg)} ${cur}</span></div>
        ${bars}
      </div>
      <div class="hist-axis">${axis}</div>
    </div>`;

  // Where it went — ranked
  const segs = cats.slice(0, MAXSEG);
  const restAmt = cats.slice(MAXSEG).reduce((s, c) => s + c.amt, 0);
  const segbar = segs.map((c, i) => `<i style="width:${(c.amt / spent) * 100}%; background:${c.color}; animation-delay:${i * 50}ms"></i>`).join("")
    + (restAmt > 0 ? `<i style="width:${(restAmt / spent) * 100}%; background:${REST_COLOR}"></i>` : "");
  if (restAmt > 0) segs.push({ name: "Everything else", icon: "banknote", color: REST_COLOR, amt: restAmt, rest: true });
  const rows = segs.map((c, i) => {
    const p = Math.round((c.amt / spent) * 100);
    return `
      <button class="rank-row" style="--c:${c.color}" data-leg="${c.rest ? "__rest__" : esc(c.name)}">
        <span class="rr-top">
          <span class="rr-l"><span class="rr-ic">${icon(c.icon)}</span><span class="rr-name">${esc(c.name)}</span></span>
          <span class="rr-r"><span class="rr-amt">${esc(fmt(c.amt))} <small>${cur}</small></span><span class="rr-pct">${p}%</span></span>
        </span>
        <span class="rr-track"><i style="width:${Math.min(100, (c.amt / cats[0].amt) * 100)}%; animation-delay:${i * 50}ms"></i></span>
      </button>`;
  }).join("");

  const ranked = `
    <div class="card panel">
      <div class="panel-h">
        <div><span class="label">Ledger rank</span><h3>Where it went</h3></div>
        <span class="count-pill">${cats.length} ${cats.length === 1 ? "category" : "categories"}</span>
      </div>
      <div class="segbar thin">${segbar}</div>
      <div class="rank">${rows}</div>
    </div>`;

  box.innerHTML = header + paceCard(st, cats) + metrics + histogram + ranked;
}
