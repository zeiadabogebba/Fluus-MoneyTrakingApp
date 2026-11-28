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

export function renderMonthNav() {
  const pd = state.payDay || 1;
  if (pd !== 1) {
    $("#month-name").textContent = periodRange(viewYM, pd, true);
  } else {
    $("#month-name").textContent = monthLabel(viewYM);
  }
  const cp = currentPeriodYM();
  const label = $("#month-sub");
  const pill = label.parentElement;
  if (viewYM === cp) {
    const { daysLeft } = periodStats(viewYM);
    label.textContent = daysLeft === 1 ? t("days.last") : t("days.left", { n: daysLeft });
    pill.className = "days-pill";
  } else if (viewYM > cp) {
    label.textContent = t("days.upcoming");
    pill.className = "days-pill";
  } else {
    label.textContent = t("days.closed");
    pill.className = "days-pill is-past";
  }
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
