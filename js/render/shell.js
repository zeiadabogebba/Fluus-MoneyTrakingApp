import { $ } from "../dom.js";
import { state } from "../state.js";
import { viewYM } from "../viewState.js";
import { currentPeriodYM, ymParts, monthLabel } from "../utils/dates.js";
import { periodStats } from "../utils/period.js";
import { renderHero } from "./hero.js";
import { renderChips } from "./chips.js";
import { renderLatest, renderHorizon } from "./overview.js";
import { renderInsights } from "./insights.js";
import { renderFilters, renderHistory } from "./history.js";

export function renderMonthNav() {
  const pd = state.payDay || 1;
  if (pd !== 1) {
    const [y, mo] = ymParts(viewYM);
    const s = new Date(y, mo - 1, pd).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
    const e = new Date(y, mo, pd - 1).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
    $("#month-name").textContent = `${s} – ${e}`;
  } else {
    $("#month-name").textContent = monthLabel(viewYM);
  }
  const cp = currentPeriodYM();
  const pill = $("#month-sub");
  if (viewYM === cp) {
    const { daysLeft } = periodStats(viewYM);
    pill.textContent = daysLeft === 1 ? "Last day" : `${daysLeft} days left`;
    pill.className = "rb-pill is-live";
  } else if (viewYM > cp) {
    pill.textContent = "Upcoming";
    pill.className = "rb-pill is-future";
  } else {
    pill.textContent = "Closed";
    pill.className = "rb-pill is-past";
  }
}

export function renderGreeting() {
  const h = new Date().getHours();
  $("#greeting").textContent =
    h < 5 ? "Sahran lessa? 🌙" : h < 12 ? "Sabah el kheir ☀️" : h < 18 ? "Masa el kheir 🌤️" : "Masa el noor 🌙";
}

export function syncCur() {
  document.querySelectorAll("[data-cur]").forEach((el) => (el.textContent = state.currency));
}

export function renderAll() {
  renderMonthNav();
  renderHero();
  renderChips();
  renderLatest();
  renderHorizon();
  renderInsights();
  renderFilters();
  renderHistory();
  syncCur();
}
