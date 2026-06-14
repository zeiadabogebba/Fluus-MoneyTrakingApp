import { $ } from "../dom.js";
import { state, monthData, ensureMonth } from "../state.js";
import { viewYM, setViewYM } from "../viewState.js";
import { currentPeriodYM, dayOrd } from "../utils/dates.js";
import { fmt } from "../utils/format.js";
import { persist } from "../persist.js";
import { toast } from "../ui/toast.js";
import { openSheet, closeSheets } from "../ui/sheets.js";
import { pads, padValue, renderPad, registerPad, fmtBuffer } from "../ui/keypad.js";
import { renderAll } from "../render/shell.js";

registerPad("bal", () => {
  $("#bal-val").textContent = fmtBuffer(pads.bal);
});

export function openBalanceSheet() {
  const m = monthData(viewYM);
  pads.bal = m.start === null ? "" : String(m.start % 1 === 0 ? m.start : m.start.toFixed(2));
  $("#balance-sub").textContent = `The money you're starting this period with. You can change it anytime.`;

  const pd = state.payDay || 1;
  const sel = $("#pay-day-sel");
  sel.innerHTML = Array.from({ length: 31 }, (_, i) => {
    const n = i + 1;
    return `<button class="pdr-day${n === pd ? " active" : ""}" data-pd="${n}">${n}</button>`;
  }).join("");
  $("#pdr-cur").textContent = dayOrd(pd);
  sel.querySelector(".pdr-day.active")?.scrollIntoView({ inline: "center", block: "nearest" });

  renderPad("bal");
  openSheet("#sheet-balance");
}

function saveBalance() {
  const amt = padValue("bal");
  ensureMonth(viewYM).start = amt;
  state.payDay = parseInt(document.querySelector(".pdr-day.active")?.dataset.pd) || 1;
  persist();
  closeSheets();
  setViewYM(currentPeriodYM());
  renderAll();
  toast(`Starting balance set: ${fmt(amt)} ${state.currency}`);
}

$("#pay-day-sel").addEventListener("click", (e) => {
  const t = e.target.closest("[data-pd]");
  if (!t) return;
  document.querySelectorAll(".pdr-day").forEach((b) => b.classList.remove("active"));
  t.classList.add("active");
  $("#pdr-cur").textContent = dayOrd(parseInt(t.dataset.pd));
});

$("#btn-save-bal").addEventListener("click", saveBalance);
