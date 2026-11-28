import { $ } from "../dom.js";
import { state } from "../state.js";
import { viewYM } from "../viewState.js";
import { currentPeriodYM, ymParts, monthLabel } from "../utils/dates.js";
import { periodStats } from "../utils/period.js";
import { renderHero } from "./hero.js";
import { renderChips } from "./chips.js";
import { renderLatest } from "./overview.js";
import { renderInsights } from "./insights.js";
import { renderFilters, renderHistory } from "./history.js";
import { renderBudget } from "../features/budget.js";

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
  const label = $("#month-sub");
  const pill = label.parentElement;
  if (viewYM === cp) {
    const { daysLeft } = periodStats(viewYM);
    label.textContent = daysLeft === 1 ? "A5er Yom" : `Fadel ${daysLeft} ${daysLeft <= 10 ? "Ayam" : "Yom"}`;
    pill.className = "days-pill";
  } else if (viewYM > cp) {
    label.textContent = "Gay";
    pill.className = "days-pill";
  } else {
    label.textContent = "5eles";
    pill.className = "days-pill is-past";
  }
}

export function renderGreeting() {
  const h = new Date().getHours();
  const [text, ic] =
    h < 5 ? ["Sahran lessa?", "bedtime"]
    : h < 12 ? ["Saba7 el 5eir", "wb_sunny"]
    : h < 18 ? ["Masa2 el 5eir", "partly_cloudy_day"]
    : ["Masa2 el nour", "nights_stay"];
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
