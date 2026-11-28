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
import { t as tr, lang, setLang } from "../i18n.js";
import { renderGreeting } from "../render/shell.js";

export function exportBackup() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  const d = new Date();
  a.download = `fluus-backup-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
  toast(tr("set.backupDone"));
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
      toast(tr("set.restored"));
    } catch {
      toast(tr("set.badFile"));
    }
  };
  reader.readAsText(file);
}

let wipeArmTimer = null;
function onWipeMonth() {
  const b = $("#btn-wipe-month");
  if (!b.classList.contains("armed")) {
    b.classList.add("armed");
    b.textContent = tr("set.wipeSure");
    wipeArmTimer = setTimeout(() => {
      b.classList.remove("armed");
      b.textContent = tr("set.wipe");
    }, 3000);
    return;
  }
  clearTimeout(wipeArmTimer);
  b.classList.remove("armed");
  b.textContent = tr("set.wipe");
  delete state.months[viewYM];
  resetRemainingAnimation();
  persist();
  closeSheets();
  renderAll();
  toast(tr("set.wiped", { m: monthShort(viewYM) }));
}

function markLang() {
  document.querySelectorAll(".lang-opt").forEach((b) => {
    const on = b.dataset.lang === lang;
    b.classList.toggle("active", on);
    b.setAttribute("aria-checked", String(on));
  });
}

document.querySelectorAll(".lang-opt").forEach((b) =>
  b.addEventListener("click", () => {
    if (b.dataset.lang === lang) return;
    setLang(b.dataset.lang);
    markLang();
    renderGreeting();
    renderAll();
    renderSyncUI();
  })
);

$("#btn-settings").addEventListener("click", () => {
  markLang();
  $("#set-currency").value = state.currency;
  renderSyncUI();
  openSheet("#sheet-settings");
});

$("#set-currency").addEventListener("change", () => {
  const v = $("#set-currency").value.trim();
  if (v) { state.currency = v; persist(); renderAll(); toast(tr("set.currencySet", { v })); }
});

$("#btn-export").addEventListener("click", exportBackup);
$("#btn-import").addEventListener("click", () => $("#file-import").click());
$("#file-import").addEventListener("change", (e) => {
  if (e.target.files[0]) importBackup(e.target.files[0]);
  e.target.value = "";
});
$("#btn-wipe-month").addEventListener("click", onWipeMonth);
