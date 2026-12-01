import { $ } from "../dom.js";
import { state, remainingOf } from "../state.js";
import { viewYM } from "../viewState.js";
import { shiftYM, monthShort } from "../utils/dates.js";
import { fmt, esc } from "../utils/format.js";
import { periodStats } from "../utils/period.js";
import { icon } from "../icons.js";
import { t } from "../i18n.js";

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

const PACE_CLS = { under: "ok", on: "ok", over: "warn", overspent: "bad", closed: "ok", future: "ok", none: "warn" };

export function renderHero() {
  const hero = $("#hero");
  const tiles = $("#tiles");
  const st = periodStats(viewYM);
  const { m, spent, rem, isCurrent } = st;
  const cur = esc(state.currency);
  const money = (v) => `${esc(fmt(v))} ${cur}`;

  if (!st.hasStart && m.start === null && m.tx.length === 0) {
    const prevYM = shiftYM(viewYM, -1);
    const prevRem = remainingOf(prevYM);
    const carryBtn =
      prevRem !== null && prevRem > 0
        ? `<button class="ghost-btn" data-act="carry-over" data-carry="${prevRem}">${t("hero.carry", { a: money(prevRem), m: esc(monthShort(prevYM)) })}</button>`
        : "";
    hero.className = "card hero hero-setup";
    hero.innerHTML = `
      <span class="e-icon">${icon(st.isFuture ? "sparkles" : "wallet")}</span>
      <h3>${st.isFuture ? t("hero.future", { m: esc(monthShort(viewYM)) }) : t("hero.new")}</h3>
      <p>${t("hero.setupP")}</p>
      <div class="setup-btns">
        <button class="save-btn small" data-act="edit-balance">${t("hero.setupBtn")}</button>
        ${carryBtn}
      </div>`;
    tiles.innerHTML = "";
    return;
  }

  hero.className = "card hero";

  const label = t(!st.hasStart ? "hero.spentSoFar" : isCurrent ? "hero.remaining" : st.isFuture ? "hero.planned" : "hero.ended");
  const numVal = st.hasStart ? rem : spent;

  let track = "";
  if (st.hasStart && st.budget > 0) {
    const pct = Math.round((spent / st.budget) * 100);
    if (rem < 0) {
      track = `
        <div class="track-wrap">
          <div class="track"><i class="t-over"></i></div>
          <div class="track-legend"><span>${t("track.spent", { p: pct, a: money(spent) })}</span><span class="c-error">${t("track.over", { a: money(-rem) })}</span></div>
        </div>`;
    } else {
      const w = Math.max(0, Math.min(100, (spent / st.budget) * 100));
      track = `
        <div class="track-wrap">
          <div class="track" role="img" aria-label="${t("track.aria", { p: pct })}">${w > 0 ? `<i class="t-spent" style="width:${w}%"></i>` : ""}<i class="t-left"></i></div>
          <div class="track-legend"><span>${t("track.spent", { p: pct, a: money(spent) })}</span><span class="tl-r">${t("track.left", { p: 100 - pct })}</span></div>
        </div>`;
    }
  }

  let pills = "";
  if (isCurrent && st.hasStart) {
    const allowance = rem < 0
      ? `<div class="pill bad">${icon("alert")}<div class="pill-txt"><span class="label">${t("pill.day")}</span><b>${t("pill.nothingLeft", { a: money(-rem) })}</b></div></div>`
      : `<div class="pill pill-day">${icon("sun")}<div class="pill-txt"><span class="label">${t("pill.day")}</span><b>${t("pill.dayAmt", { a: money(st.safeToday) })}</b></div></div>`;
    const diff = st.spent - st.idealSpent;
    let run;
    if (st.pace === "under") run = `<div class="pill good">${icon("check")}<div class="pill-txt"><span class="label">${t("pill.run")}</span><b>${t("run.under", { a: money(-diff) })}</b></div></div>`;
    else if (st.pace === "on") run = `<div class="pill good">${icon("scale")}<div class="pill-txt"><span class="label">${t("pill.run")}</span><b>${t("run.on")}</b></div></div>`;
    else run = `<div class="pill warn">${icon("trend-up")}<div class="pill-txt"><span class="label">${t("pill.run")}</span><b>${t("run.over", { a: money(diff) })}</b></div></div>`;
    pills = `<div class="pills">${allowance}${run}</div>`;
  } else if (!st.hasStart) {
    pills = `<button class="set-link" data-act="edit-balance">${t("hero.setLink")} ${icon("arrow-r")}</button>`;
  }

  hero.innerHTML = `
    <div class="hero-top">
      <div>
        <span class="label">${label}</span>
        <div class="hero-num${st.hasStart && rem < 0 ? " is-low" : ""}"><span class="t-display" id="r-remaining">${esc(fmt(numVal))}</span><span class="cur">${cur}</span></div>
      </div>
      <button class="cap" data-act="edit-balance" aria-label="${t("hero.capAria")}">
        <span class="label">${t("hero.cap")}</span>
        <span class="cap-val">${st.hasStart ? `${esc(fmt(st.budget))} ${cur}` : t("hero.capSet")}${icon("edit")}</span>
      </button>
    </div>
    ${track}
    ${pills}`;

  if (st.hasStart) {
    animateNumber($("#r-remaining"), lastShownRemaining, rem);
    lastShownRemaining = rem;
  }

  const pcls = PACE_CLS[st.pace];
  tiles.innerHTML = `
    <div class="card tile"><span class="label">${t("tile.budget")}</span>
      <span class="tile-v">${st.hasStart ? esc(fmt(st.budget)) : "—"} <span class="label">${cur}</span></span></div>
    <div class="card tile"><span class="label">${t("tile.spent")}</span>
      <span class="tile-v">${esc(fmt(spent))} <span class="label">${cur}</span></span></div>
    <div class="card tile"><span class="label">${t("tile.status")}</span>
      <div class="tile-status ${pcls}"><span class="dot"></span>${t("pace." + st.pace)}</div></div>`;

  if (isCurrent && rem !== null) document.title = t("title.left", { a: `${fmt(rem)} ${state.currency}` });
  else document.title = t("title.plain");
}
