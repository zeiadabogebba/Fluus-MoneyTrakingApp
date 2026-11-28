import { $ } from "../dom.js";
import { state, setState } from "../state.js";
import { viewYM, setViewYM } from "../viewState.js";
import { currentPeriodYM, monthShort } from "../utils/dates.js";
import { persist } from "../persist.js";
import { toast } from "../ui/toast.js";
import { openSheet, closeSheets } from "../ui/sheets.js";
import { renderAll } from "../render/shell.js";
import { setFilterCat } from "../render/history.js";
import { resetRemainingAnimation } from "../render/hero.js";
import { renderSyncUI } from "../sync.js";

export function exportBackup() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  const d = new Date();
  a.download = `fluus-backup-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
  toast("Backup downloaded");
}

function importBackup(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const s = JSON.parse(reader.result);
      if (!s || s.v !== 1 || typeof s.months !== "object" || !Array.isArray(s.categories)) throw new Error("bad");
      setState(s);
      persist();
      setViewYM(currentPeriodYM());
      setFilterCat(null);
      resetRemainingAnimation();
      closeSheets();
      renderAll();
      toast("Backup restored");
    } catch {
      toast("Hmm, that file doesn't look like a Fluus backup");
    }
  };
  reader.readAsText(file);
}

let wipeArmTimer = null;
function onWipeMonth() {
  const b = $("#btn-wipe-month");
  if (!b.classList.contains("armed")) {
    b.classList.add("armed");
    b.textContent = "Sure? This deletes the whole month";
    wipeArmTimer = setTimeout(() => {
      b.classList.remove("armed");
      b.textContent = "Clear this month's data";
    }, 3000);
    return;
  }
  clearTimeout(wipeArmTimer);
  b.classList.remove("armed");
  b.textContent = "Clear this month's data";
  delete state.months[viewYM];
  resetRemainingAnimation();
  persist();
  closeSheets();
  renderAll();
  toast(`${monthShort(viewYM)} wiped clean`);
}

$("#btn-settings").addEventListener("click", () => {
  $("#set-currency").value = state.currency;
  renderSyncUI();
  openSheet("#sheet-settings");
});

$("#set-currency").addEventListener("change", () => {
  const v = $("#set-currency").value.trim();
  if (v) { state.currency = v; persist(); renderAll(); toast(`Currency set to ${v}`); }
});

$("#btn-export").addEventListener("click", exportBackup);
$("#btn-import").addEventListener("click", () => $("#file-import").click());
$("#file-import").addEventListener("change", (e) => {
  if (e.target.files[0]) importBackup(e.target.files[0]);
  e.target.value = "";
});
$("#btn-wipe-month").addEventListener("click", onWipeMonth);
