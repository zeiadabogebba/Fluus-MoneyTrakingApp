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

function animateNumber(el, from, to) {
  if (from === null || from === to || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    el.textContent = fmt(to);
    return;
  }
  const dur = 750;
  const t0 = performance.now();
  const ease = (x) => 1 - Math.pow(1 - x, 3);
  function frame(now) {
    const p = Math.min(1, (now - t0) / dur);
    el.textContent = fmt(from + (to - from) * ease(p));
    if (p < 1) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

const PACE = {
  under: { t: "On Track", cls: "ok" },
  on: { t: "On Pace", cls: "ok" },
  over: { t: "Over Pace", cls: "warn" },
  overspent: { t: "Overspent", cls: "bad" },
  closed: { t: "Closed", cls: "ok" },
  future: { t: "Upcoming", cls: "ok" },
  none: { t: "No cap set", cls: "warn" },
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
      <p>Add where this period's money comes from — salary, freelance, family — and Fluus tracks what's left.</p>
      <div class="setup-btns">
        <button class="save-btn small" data-act="edit-balance">Set up budget</button>
        ${carryBtn}
      </div>`;
    tiles.innerHTML = "";
    return;
  }

  hero.className = "card hero";

  const label = !st.hasStart ? "Spent so far" : isCurrent ? "Remaining Budget" : st.isFuture ? "Planned Budget" : "Ended With";
  const numVal = st.hasStart ? rem : spent;

  let track = "";
  if (st.hasStart && m.start > 0) {
    const pct = Math.round((spent / m.start) * 100);
    if (rem < 0) {
      track = `
        <div class="track-wrap">
          <div class="track"><i class="t-over"></i></div>
          <div class="track-legend"><span>${pct}% allocated (${esc(fmt(spent))} ${cur} spent)</span><span class="c-error">${esc(fmt(-rem))} ${cur} over</span></div>
        </div>`;
    } else {
      const w = Math.max(0, Math.min(100, (spent / m.start) * 100));
      track = `
        <div class="track-wrap">
          <div class="track" role="img" aria-label="${pct}% of the budget spent">${w > 0 ? `<i class="t-spent" style="width:${w}%"></i>` : ""}<i class="t-left"></i></div>
          <div class="track-legend"><span>${pct}% allocated (${esc(fmt(spent))} ${cur} spent)</span><span class="tl-r">${100 - pct}% remaining</span></div>
        </div>`;
    }
  }

  let pills = "";
  if (isCurrent && st.hasStart) {
    const allowance = rem < 0
      ? `<div class="pill bad">${icon("alert")}<div class="pill-txt"><span class="label">Daily Allowance</span><b>Nothing left — ${esc(fmt(-rem))} ${cur} over</b></div></div>`
      : `<div class="pill"><span class="pill-emoji">☀️</span><div class="pill-txt"><span class="label">Daily Allowance</span><b>${esc(fmt(st.safeToday))} ${cur} safe spend</b></div></div>`;
    const diff = st.spent - st.idealSpent;
    let run;
    if (st.pace === "under") run = `<div class="pill good">${icon("check")}<div class="pill-txt"><span class="label">Run Rate Pace</span><b>${esc(fmt(-diff))} ${cur} under pace</b></div></div>`;
    else if (st.pace === "on") run = `<div class="pill good">${icon("scale")}<div class="pill-txt"><span class="label">Run Rate Pace</span><b>Right on pace</b></div></div>`;
    else run = `<div class="pill warn">${icon("trend-up")}<div class="pill-txt"><span class="label">Run Rate Pace</span><b>${esc(fmt(diff))} ${cur} over pace</b></div></div>`;
    pills = `<div class="pills">${allowance}${run}</div>`;
  } else if (!st.hasStart) {
    pills = `<button class="set-link" data-act="edit-balance">Add income sources to track what's left →</button>`;
  }

  hero.innerHTML = `
    <div class="hero-top">
      <div>
        <span class="label">${label}</span>
        <div class="hero-num${st.hasStart && rem < 0 ? " is-low" : ""}"><span class="t-display" id="r-remaining">${esc(fmt(numVal))}</span><span class="cur">${cur}</span></div>
      </div>
      <button class="cap" data-act="edit-balance" aria-label="Edit starting balance">
        <span class="label">Cap</span>
        <span class="cap-val">${st.hasStart ? `${esc(fmt(m.start))} ${cur}` : "Set"}${icon("edit")}</span>
      </button>
    </div>
    ${track}
    ${pills}`;

  if (st.hasStart) {
    animateNumber($("#r-remaining"), lastShownRemaining, rem);
    lastShownRemaining = rem;
  }

  const p = PACE[st.pace];
  tiles.innerHTML = `
    <div class="card tile"><span class="label">Start Budget</span>
      <span class="tile-v">${st.hasStart ? esc(fmt(m.start)) : "—"} <span class="label">${cur}</span></span></div>
    <div class="card tile"><span class="label">Total Logged</span>
      <span class="tile-v">${esc(fmt(spent))} <span class="label">${cur}</span></span></div>
    <div class="card tile"><span class="label">Pace Status</span>
      <div class="tile-status ${p.cls}"><span class="dot"></span>${p.t}</div></div>`;

  if (isCurrent && rem !== null) document.title = `Fluus · ${fmt(rem)} ${state.currency} left`;
  else document.title = "Fluus · فلوس";
}
