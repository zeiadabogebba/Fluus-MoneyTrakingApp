import { $ } from "../dom.js";
import { state, remainingOf } from "../state.js";
import { viewYM } from "../viewState.js";
import { shiftYM, monthShort } from "../utils/dates.js";
import { fmt, esc } from "../utils/format.js";
import { periodStats } from "../utils/period.js";
import { icon } from "../icons.js";

let lastShownRemaining = null;

export function resetRemainingAnimation() {
  lastShownRemaining = null;
}

function animateNumber(el, from, to, suffixHTML) {
  if (from === null || from === to || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    el.innerHTML = esc(fmt(to)) + suffixHTML;
    return;
  }
  const dur = 750;
  const t0 = performance.now();
  const ease = (x) => 1 - Math.pow(1 - x, 3);
  function frame(now) {
    const p = Math.min(1, (now - t0) / dur);
    el.innerHTML = esc(fmt(from + (to - from) * ease(p))) + suffixHTML;
    if (p < 1) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

const PACE_LABEL = {
  under: { t: "On Track", s: "Optimal zone", c: "c-secondary" },
  on: { t: "On Pace", s: "Right on plan", c: "c-tertiary" },
  over: { t: "Over Pace", s: "Slow down", c: "c-primary" },
  overspent: { t: "Overspent", s: "Past the cap", c: "c-error" },
  closed: { t: "Closed", s: "Period wrapped", c: "c-secondary" },
  future: { t: "Upcoming", s: "Not started", c: "c-tertiary" },
  none: { t: "No cap", s: "Set a balance", c: "c-tertiary" },
};

export function renderHero() {
  const hero = $("#hero");
  const tiles = $("#tiles");
  const st = periodStats(viewYM);
  const { m, spent, rem, isCurrent } = st;
  const cur = esc(state.currency);

  if (m.start === null && m.tx.length === 0) {
    const prevYM = shiftYM(viewYM, -1);
    const prevRem = remainingOf(prevYM);
    const carryBtn =
      prevRem !== null && prevRem > 0
        ? `<button class="ghost-btn" data-act="carry-over" data-carry="${prevRem}">Carry over ${fmt(prevRem)} ${cur} from ${monthShort(prevYM)}</button>`
        : "";
    hero.className = "card hero hero-setup";
    hero.innerHTML = `
      <span class="e-icon">${icon(st.isFuture ? "sparkles" : "wallet")}</span>
      <h3>${st.isFuture ? `Planning ahead for ${monthShort(viewYM)}?` : `New period, who dis?`}</h3>
      <p>Set the amount you're starting this period with — you can edit it anytime.</p>
      <div class="setup-btns">
        <button class="save-btn small" data-act="edit-balance">Set starting balance</button>
        ${carryBtn}
      </div>`;
    tiles.innerHTML = "";
    return;
  }

  hero.className = "card hero";
  const pencil = icon("pen");

  // Headline number + cap
  let label, numVal, numCls = "";
  if (!st.hasStart) {
    label = "Sec.01 // Spent so far";
    numVal = spent;
  } else {
    label = isCurrent ? "Sec.01 // Remaining budget" : st.isFuture ? "Sec.01 // Planned budget" : "Sec.01 // Ended with";
    numVal = rem;
    if (rem < 0) numCls = " is-low";
  }
  const capHTML = st.hasStart
    ? `<button class="cap" data-act="edit-balance" aria-label="Edit starting balance">
         <span class="label">Ceiling cap ${pencil}</span>
         <span class="cap-val">${esc(fmt(m.start))} ${cur}</span>
       </button>`
    : `<button class="cap" data-act="edit-balance"><span class="label">Ceiling cap ${pencil}</span><span class="cap-val">—</span></button>`;

  // Segmented gauge: spent vs what's left
  let gaugeHTML = "";
  if (st.hasStart && m.start > 0) {
    const spentPct = Math.max(0, Math.min(100, (spent / m.start) * 100));
    const leftPct = 100 - spentPct;
    if (rem < 0) {
      gaugeHTML = `
        <div class="gauge" role="img" aria-label="Overspent by ${esc(fmt(-rem))} ${cur}"><i class="g-seg g-over" style="width:100%"></i></div>
        <div class="gauge-legend">
          <span class="gl"><span class="dot dot-over"></span>Over by <b>${esc(fmt(-rem))} ${cur}</b></span>
          <span class="gl">Logged <b>${Math.round((spent / m.start) * 100)}%</b></span>
        </div>`;
    } else {
      gaugeHTML = `
        <div class="gauge" role="img" aria-label="${Math.round(spentPct)}% spent, ${Math.round(leftPct)}% left">
          ${spentPct > 0 ? `<i class="g-seg g-spent" style="width:${spentPct}%"></i>` : ""}
          ${leftPct > 0 ? `<i class="g-seg g-left" style="width:${leftPct}%"></i>` : ""}
        </div>
        <div class="gauge-legend">
          <span class="gl"><span class="dot dot-spent"></span>Logged: <b>${esc(fmt(spent))} ${cur} (${Math.round(spentPct)}%)</b></span>
          <span class="gl good"><span class="dot dot-left"></span>Safe: <b>${Math.round(leftPct)}%</b></span>
        </div>`;
    }
  }

  // Daily safe spend + run-rate strips (live period only)
  let stripsHTML = "";
  if (isCurrent && st.hasStart) {
    const safe = rem < 0
      ? `<div class="strip-h c-error">${icon("alert")}Overspent</div>
         <div class="strip-v c-error">${esc(fmt(-rem))}<small>${cur} over</small></div>`
      : `<div class="strip-h c-tertiary">${icon("sun")}Daily safe spend</div>
         <div class="strip-v">${esc(fmt(st.safeToday))}<small>${cur}/day</small></div>`;
    const diff = st.spent - st.idealSpent;
    let run;
    if (st.pace === "under") run = `<div class="strip-h c-secondary">${icon("check")}Run rate pace</div><div class="strip-v c-secondary">${esc(fmt(-diff))} ${cur}<small>under</small></div>`;
    else if (st.pace === "on") run = `<div class="strip-h c-tertiary">${icon("scale")}Run rate pace</div><div class="strip-v c-tertiary">On pace<small>±5%</small></div>`;
    else run = `<div class="strip-h c-primary">${icon("trend-up")}Run rate pace</div><div class="strip-v c-primary">${esc(fmt(diff))} ${cur}<small>over</small></div>`;
    stripsHTML = `<div class="strips"><div>${safe}</div><div>${run}</div></div>`;
  } else if (!st.hasStart) {
    stripsHTML = `<button class="set-link" data-act="edit-balance">Set a starting balance to track what's left →</button>`;
  }

  hero.innerHTML = `
    <div class="hero-top">
      <div>
        <span class="label">${label}</span>
        <div class="hero-num${numCls}" id="r-remaining">${esc(fmt(numVal))}<span class="h-cur">${cur}</span></div>
      </div>
      ${capHTML}
    </div>
    ${gaugeHTML}
    ${stripsHTML}`;

  const el = $("#r-remaining");
  if (st.hasStart) {
    animateNumber(el, lastShownRemaining, rem, `<span class="h-cur">${cur}</span>`);
    lastShownRemaining = rem;
  }

  // Summary tiles
  const p = PACE_LABEL[st.pace];
  tiles.innerHTML = `
    <div class="tile"><span class="label">Start budget</span>
      <div><div class="tile-v">${st.hasStart ? esc(fmt(m.start)) : "—"}</div><div class="tile-s">${cur} allocated</div></div></div>
    <div class="tile"><span class="label">Total logged</span>
      <div><div class="tile-v c-primary">${esc(fmt(spent))}</div><div class="tile-s">${m.tx.length} spending${m.tx.length === 1 ? "" : "s"}</div></div></div>
    <div class="tile"><span class="label">Pace status</span>
      <div><div class="tile-status ${p.c}"><span class="dot" style="background:currentColor;width:6px;height:6px"></span>${p.t}</div><div class="tile-s">${p.s}</div></div></div>`;

  if (isCurrent && rem !== null) document.title = `Fluus · ${fmt(rem)} ${state.currency} left`;
  else document.title = "Fluus · فلوس";
}
