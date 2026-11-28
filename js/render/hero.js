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
  under: { t: "Mashy Tamam", cls: "ok" },
  on: { t: "Mazbout", cls: "ok" },
  over: { t: "Bel Ra7a", cls: "warn" },
  overspent: { t: "3adeena el 7ad", cls: "bad" },
  closed: { t: "5eles", cls: "ok" },
  future: { t: "Gay", cls: "ok" },
  none: { t: "Mafeesh Mizaneya", cls: "warn" },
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
        ? `<button class="ghost-btn" data-act="carry-over" data-carry="${prevRem}">Ra7el ${fmt(prevRem)} ${cur} mn ${monthShort(prevYM)}</button>`
        : "";
    hero.className = "card hero hero-setup";
    hero.innerHTML = `
      <span class="e-icon">${icon(st.isFuture ? "sparkles" : "wallet")}</span>
      <h3>${st.isFuture ? `Bet5atat l ${monthShort(viewYM)} badry?` : `Shahr gedid, ahlan!`}</h3>
      <p>Zawed el felous gaya mnein el shahr da — mortab, freelance, el 3eila — w Fluus hay7seblak el fadel.</p>
      <div class="setup-btns">
        <button class="save-btn small" data-act="edit-balance">Zabat el Mizaneya</button>
        ${carryBtn}
      </div>`;
    tiles.innerHTML = "";
    return;
  }

  hero.className = "card hero";

  const label = !st.hasStart ? "Etsaraf l7ad dlwa2ty" : isCurrent ? "El Fadel mn el Mizaneya" : st.isFuture ? "Mizaneya Mo5atata" : "5alast be";
  const numVal = st.hasStart ? rem : spent;

  let track = "";
  if (st.hasStart && m.start > 0) {
    const pct = Math.round((spent / m.start) * 100);
    if (rem < 0) {
      track = `
        <div class="track-wrap">
          <div class="track"><i class="t-over"></i></div>
          <div class="track-legend"><span>${pct}% etsaraf (${esc(fmt(spent))} ${cur})</span><span class="c-error">zawedt ${esc(fmt(-rem))} ${cur}</span></div>
        </div>`;
    } else {
      const w = Math.max(0, Math.min(100, (spent / m.start) * 100));
      track = `
        <div class="track-wrap">
          <div class="track" role="img" aria-label="${pct}% mn el mizaneya etsaraf">${w > 0 ? `<i class="t-spent" style="width:${w}%"></i>` : ""}<i class="t-left"></i></div>
          <div class="track-legend"><span>${pct}% etsaraf (${esc(fmt(spent))} ${cur})</span><span class="tl-r">${100 - pct}% fadel</span></div>
        </div>`;
    }
  }

  let pills = "";
  if (isCurrent && st.hasStart) {
    const allowance = rem < 0
      ? `<div class="pill bad">${icon("alert")}<div class="pill-txt"><span class="label">Masrouf el Yom</span><b>Mafadelsh 7aga — zawedt ${esc(fmt(-rem))} ${cur}</b></div></div>`
      : `<div class="pill pill-day">${icon("sun")}<div class="pill-txt"><span class="label">Masrouf el Yom</span><b>Te2dar tesraf ${esc(fmt(st.safeToday))} ${cur}</b></div></div>`;
    const diff = st.spent - st.idealSpent;
    let run;
    if (st.pace === "under") run = `<div class="pill good">${icon("check")}<div class="pill-txt"><span class="label">Sor3et el Saraf</span><b>${esc(fmt(-diff))} ${cur} ta7t el mo3adal</b></div></div>`;
    else if (st.pace === "on") run = `<div class="pill good">${icon("scale")}<div class="pill-txt"><span class="label">Sor3et el Saraf</span><b>Mazbout 3al mo3adal</b></div></div>`;
    else run = `<div class="pill warn">${icon("trend-up")}<div class="pill-txt"><span class="label">Sor3et el Saraf</span><b>${esc(fmt(diff))} ${cur} fo2 el mo3adal</b></div></div>`;
    pills = `<div class="pills">${allowance}${run}</div>`;
  } else if (!st.hasStart) {
    pills = `<button class="set-link" data-act="edit-balance">Zawed masader el da5l 3ashan tetabe3 el fadel →</button>`;
  }

  hero.innerHTML = `
    <div class="hero-top">
      <div>
        <span class="label">${label}</span>
        <div class="hero-num${st.hasStart && rem < 0 ? " is-low" : ""}"><span class="t-display" id="r-remaining">${esc(fmt(numVal))}</span><span class="cur">${cur}</span></div>
      </div>
      <button class="cap" data-act="edit-balance" aria-label="3adel el mizaneya">
        <span class="label">El Sa2f</span>
        <span class="cap-val">${st.hasStart ? `${esc(fmt(m.start))} ${cur}` : "7aded"}${icon("edit")}</span>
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
    <div class="card tile"><span class="label">El Mizaneya</span>
      <span class="tile-v">${st.hasStart ? esc(fmt(m.start)) : "—"} <span class="label">${cur}</span></span></div>
    <div class="card tile"><span class="label">Etsaraf</span>
      <span class="tile-v">${esc(fmt(spent))} <span class="label">${cur}</span></span></div>
    <div class="card tile"><span class="label">El 7ala</span>
      <div class="tile-status ${p.cls}"><span class="dot"></span>${p.t}</div></div>`;

  if (isCurrent && rem !== null) document.title = `Fluus · fadel ${fmt(rem)} ${state.currency}`;
  else document.title = "Fluus · فلوس";
}
