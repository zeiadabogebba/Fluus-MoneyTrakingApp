import { $ } from "./dom.js";
import { state, monthData, ensureMonth } from "./state.js";
import { viewYM, setViewYM } from "./viewState.js";
import { shiftYM, periodStartOf } from "./utils/dates.js";
import { round2, fmt } from "./utils/format.js";
import { dayIndex, dayDate } from "./utils/period.js";
import { persist } from "./persist.js";
import { toast } from "./ui/toast.js";
import { closeSheets } from "./ui/sheets.js";
import { pads, padValue, renderPad, padInput } from "./ui/keypad.js";
import { renderAll } from "./render/shell.js";
import { manageCats, removeCategory } from "./render/chips.js";
import { setFilterCat, renderFilters, renderHistory } from "./render/history.js";
import { resetRemainingAnimation } from "./render/hero.js";
import { openAddSheet, pickCategory } from "./features/addSheet.js";
import { openBalanceSheet } from "./features/balanceSheet.js";
import { openCatSheet, pickIcon } from "./features/categorySheet.js";
import { exportBackup } from "./features/settings.js";
import { showTab } from "./ui/tabs.js";
import { setChartMode, renderInsights } from "./render/insights.js";

function goToMonth(ym) {
  setViewYM(ym);
  setFilterCat(null);
  resetRemainingAnimation();
  renderAll();
}

$("#m-prev").addEventListener("click", () => goToMonth(shiftYM(viewYM, -1)));
$("#m-next").addEventListener("click", () => goToMonth(shiftYM(viewYM, +1)));

document.addEventListener("click", (e) => {
  const t = e.target.closest("[data-key],[data-qamt],[data-act],[data-chip-cat],[data-pick-cat],[data-tx],[data-filter],[data-leg],[data-bar-day],[data-icon-pick],[data-tab],[data-chart-mode]");
  if (!t) return;

  if (t.dataset.chartMode) {
    setChartMode(t.dataset.chartMode);
    renderInsights();
    return;
  }

  if (t.dataset.tab) {
    showTab(t.dataset.tab);
    return;
  }

  if (t.dataset.key !== undefined) {
    const pad = t.closest(".keypad").dataset.pad;
    padInput(pad, t.dataset.key);
    return;
  }

  if (t.dataset.qamt !== undefined) {
    const v = round2(padValue("add") + Number(t.dataset.qamt));
    pads.add = v % 1 === 0 ? String(v) : v.toFixed(2);
    renderPad("add");
    return;
  }

  if (t.dataset.act) {
    switch (t.dataset.act) {
      case "close-sheet": closeSheets(); return;
      case "pad-clear": pads.add = ""; renderPad("add"); return;
      case "edit-balance": openBalanceSheet(); return;
      case "carry-over": {
        ensureMonth(viewYM).start = round2(Number(t.dataset.carry));
        persist(); renderAll();
        toast(`Carried over ${fmt(Number(t.dataset.carry))} ${state.currency}`);
        return;
      }
      case "new-cat": openCatSheet(true); return;
      case "new-cat-home": openCatSheet(false); return;
      case "export": exportBackup(); return;
    }
    return;
  }

  if (t.dataset.chipCat) {
    if (manageCats) removeCategory(t.dataset.chipCat);
    else openAddSheet({ catName: t.dataset.chipCat });
    return;
  }

  if (t.dataset.pickCat) {
    pickCategory(t.dataset.pickCat, t.dataset.icon, t.dataset.color);
    return;
  }

  if (t.dataset.tx) {
    const tx = monthData(viewYM).tx.find((x) => x.id === t.dataset.tx);
    if (tx) openAddSheet({ tx });
    return;
  }

  if (t.dataset.filter !== undefined) {
    setFilterCat(t.dataset.filter || null);
    renderFilters();
    renderHistory();
    return;
  }

  if (t.dataset.leg) {
    setFilterCat(t.dataset.leg === "__rest__" ? null : t.dataset.leg);
    renderFilters();
    renderHistory();
    showTab("history");
    return;
  }

  if (t.dataset.barDay) {
    const i = Number(t.dataset.barDay);
    const pStart = periodStartOf(viewYM);
    const date = dayDate(pStart, i);
    const total = monthData(viewYM).tx
      .filter((x) => dayIndex(x.ts, pStart) === i)
      .reduce((s, x) => s + x.amt, 0);
    const label = date.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
    toast(`${label} — ${total ? fmt(total) + " " + state.currency : "nothing spent"}`);
    return;
  }

  if (t.dataset.iconPick) {
    pickIcon(t.dataset.iconPick);
    return;
  }
});
