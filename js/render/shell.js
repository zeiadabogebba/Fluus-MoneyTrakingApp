import { $ } from "../dom.js";
import { state } from "../state.js";
import { viewYM } from "../viewState.js";
import { currentPeriodYM, monthLabel, periodRange } from "../utils/dates.js";
import { periodStats } from "../utils/period.js";
import { renderHero } from "./hero.js";
import { renderChips } from "./chips.js";
import { renderLatest } from "./overview.js";
import { renderInsights } from "./insights.js";
import { renderFilters, renderHistory } from "./history.js";
import { renderBudget } from "../features/budget.js";
import { t } from "../i18n.js";

// Every view has its own period bar; they all show the same period.
export function renderMonthNav() {
  const pd = state.payDay || 1;
  const name = pd !== 1 ? periodRange(viewYM, pd, true) : monthLabel(viewYM);
  const cp = currentPeriodYM();
  let sub, past = false;
  if (viewYM === cp) {
    const { daysLeft } = periodStats(viewYM);
    sub = daysLeft === 1 ? t("days.last") : t("days.left", { n: daysLeft });
  } else if (viewYM > cp) {
    sub = t("days.upcoming");
  } else {
    sub = t("days.closed");
    past = true;
  }
  document.querySelectorAll("[data-month-name]").forEach((el) => { el.textContent = name; });
  document.querySelectorAll("[data-month-sub]").forEach((el) => {
    el.textContent = sub;
    el.parentElement.className = past ? "days-pill is-past" : "days-pill";
  });
}

export function renderGreeting() {
  const h = new Date().getHours();
  const [text, ic] =
    h < 5 ? [t("greet.night"), "bedtime"]
    : h < 12 ? [t("greet.morning"), "wb_sunny"]
    : h < 18 ? [t("greet.noon"), "partly_cloudy_day"]
    : [t("greet.evening"), "nights_stay"];
  $("#greeting").textContent = text;
  $("#greet-ic").textContent = ic;
}

export function syncCur() {
  document.querySelectorAll("[data-cur]").forEach((el) => (el.textContent = state.currency));
}

export function renderAll() {
  renderMonthNav();
  renderHero();
  renderChips();
  renderLatest();
  renderInsights();
  renderFilters();
  renderHistory();
  renderBudget();
  syncCur();
}
