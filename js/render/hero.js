import { $ } from "../dom.js";
import { state, monthData, spentOf, remainingOf } from "../state.js";
import { viewYM } from "../viewState.js";
import { currentPeriodYM, shiftYM, periodStartOf, daysInYM, monthShort } from "../utils/dates.js";
import { fmt, esc } from "../utils/format.js";
import { icon } from "../icons.js";

const RING_R = 88;
const RING_C = 2 * Math.PI * RING_R;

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
    const v = from + (to - from) * ease(p);
    el.innerHTML = esc(fmt(v)) + suffixHTML;
    if (p < 1) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

export function renderHero() {
  const hero = $("#hero");
  const m = monthData(viewYM);
  const cur = esc(state.currency);
  const isCurrent = viewYM === currentPeriodYM();
  const spent = spentOf(viewYM);
  const rem = remainingOf(viewYM);

  if (m.start === null && m.tx.length === 0) {
    const prevYM = shiftYM(viewYM, -1);
    const prevRem = remainingOf(prevYM);
    const carryBtn =
      prevRem !== null && prevRem > 0
        ? `<button class="ghost-btn" data-act="carry-over" data-carry="${prevRem}">Carry over ${fmt(prevRem)} ${cur} from ${monthShort(prevYM)}</button>`
        : "";
    const isFutureSetup = viewYM > currentPeriodYM();
    hero.className = "card hero hero-setup";
    hero.innerHTML = `
      <span class="e-icon">${icon(isFutureSetup ? "sparkles" : "wallet")}</span>
      <h3>${isFutureSetup ? `Planning ahead for ${monthShort(viewYM)}?` : `New period, who dis?`}</h3>
      <p>Set the amount you're starting this period with — you can edit it anytime.</p>
      <div class="setup-btns">
        <button class="save-btn small" data-act="edit-balance">Set starting balance</button>
        ${carryBtn}
      </div>`;
    return;
  }

  hero.className = "card hero";

  const hasStart = m.start !== null && m.start > 0;
  const pct = hasStart ? Math.max(0, Math.min(1, rem / m.start)) : 0;
  const grad = pct > 0.5 ? "rg-ok" : pct > 0.2 ? "rg-warn" : "rg-low";
  const dashoffset = RING_C * (1 - pct);

  const totalDays = daysInYM(viewYM);
  const pStart = periodStartOf(viewYM);
  const dayOfMonth = isCurrent
    ? Math.max(1, Math.min(totalDays, Math.round((Date.now() - pStart) / 86400000) + 1))
    : totalDays;
  const daysLeft = Math.max(1, totalDays - dayOfMonth + 1);

  let centerHTML;
  if (m.start === null) {
    centerHTML = `
      <span class="r-label">spent</span>
      <span class="r-num" id="r-remaining">${esc(fmt(spent))}<span class="r-cur">${cur}</span></span>
      <button class="r-set" data-act="edit-balance">set starting balance</button>`;
  } else {
    centerHTML = `
      <span class="r-label">${isCurrent ? "left" : "ended with"}</span>
      <span class="r-num${rem < 0 ? " is-low" : ""}" id="r-remaining">${esc(fmt(rem))}<span class="r-cur">${cur}</span></span>
      <span class="r-pct">${Math.round(pct * 100)}% of ${esc(fmt(m.start))}</span>`;
  }

  let pillsHTML = "";
  if (isCurrent && m.start !== null) {
    const safe = Math.floor(Math.max(0, rem) / daysLeft);
    const safePill =
      rem < 0
        ? `<span class="pill bad">${icon("alert")} Overspent by ${esc(fmt(-rem))} ${cur}</span>`
        : `<span class="pill good">${icon("sun")} Safe today: ${esc(fmt(safe))} ${cur}</span>`;
    const idealSpent = (m.start * dayOfMonth) / totalDays;
    let pacePill = "";
    if (spent > idealSpent * 1.05) pacePill = `<span class="pill bad">${icon("trend-up")} ${esc(fmt(spent - idealSpent))} ${cur} over pace</span>`;
    else if (spent < idealSpent * 0.95) pacePill = `<span class="pill good">${icon("trend-down")} ${esc(fmt(idealSpent - spent))} ${cur} under pace</span>`;
    else pacePill = `<span class="pill warn">${icon("scale")} right on pace</span>`;
    pillsHTML = `<div class="pills">${safePill}${pacePill}</div>`;
  }

  const pencil = `<svg viewBox="0 0 24 24" width="10" height="10" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.85 2.85 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5z"/></svg>`;
  const statsHTML = `
    <div class="hero-stats">
      <button class="hs" data-act="edit-balance">
        <span class="hs-label">started ${pencil}</span>
        <span class="hs-val">${m.start === null ? "—" : esc(fmt(m.start))}</span>
      </button>
      <div class="hs">
        <span class="hs-label">spent</span>
        <span class="hs-val">${esc(fmt(spent))}</span>
      </div>
      <div class="hs">
        ${isCurrent
          ? `<span class="hs-label">days left</span><span class="hs-val">${daysLeft}</span>`
          : `<span class="hs-label">spendings</span><span class="hs-val">${m.tx.length}</span>`}
      </div>
    </div>`;

  hero.innerHTML = `
    <div class="ring-wrap">
      <svg class="ring" viewBox="0 0 200 200">
        <defs>
          <linearGradient id="rg-ok" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#34d399"/><stop offset="100%" stop-color="#22d3ee"/>
          </linearGradient>
          <linearGradient id="rg-warn" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#fbbf24"/><stop offset="100%" stop-color="#f97316"/>
          </linearGradient>
          <linearGradient id="rg-low" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#fb7185"/><stop offset="100%" stop-color="#f43f5e"/>
          </linearGradient>
        </defs>
        <circle class="ring-track" cx="100" cy="100" r="${RING_R}"/>
        <circle class="ring-prog" cx="100" cy="100" r="${RING_R}"
          stroke="url(#${grad})"
          stroke-dasharray="${RING_C}"
          stroke-dashoffset="${RING_C}"/>
      </svg>
      <div class="ring-center">${centerHTML}</div>
    </div>
    ${pillsHTML}
    ${statsHTML}`;

  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      const prog = hero.querySelector(".ring-prog");
      if (prog) prog.style.strokeDashoffset = dashoffset;
    })
  );

  if (m.start !== null) {
    const el = $("#r-remaining");
    animateNumber(el, lastShownRemaining, rem, `<span class="r-cur">${cur}</span>`);
    if (rem < 0) el.classList.add("is-low");
    lastShownRemaining = rem;
  }

  if (isCurrent && rem !== null) document.title = `Fluus · ${fmt(rem)} ${state.currency} left`;
  else document.title = "Fluus · فلوس";
}
