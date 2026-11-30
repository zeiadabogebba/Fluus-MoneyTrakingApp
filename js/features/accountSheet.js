import { $ } from "../dom.js";
import { state, accounts, accountById, accountBalance } from "../state.js";
import { uid, round2 } from "../utils/format.js";
import { currentPeriodYM, periodStartOf } from "../utils/dates.js";
import { ACCT_ICONS, icon } from "../icons.js";

const ACCT_COLORS = ["#2f7d6d", "#cd704f", "#4a6fa5", "#b08a3e", "#8a5a83", "#3d6b4c", "#a3543b", "#6b7f99"];
import { persist } from "../persist.js";
import { toast } from "../ui/toast.js";
import { openSheet, closeSheets } from "../ui/sheets.js";
import { renderAll } from "../render/shell.js";
import { t as tr } from "../i18n.js";

let editingId = null;
let pickedIcon = null;
let makeDefault = false;
let delArmTimer = null;

// The field holds what the account had when the current pay period started.
const startBalance = (a) => accountBalance(a, periodStartOf(currentPeriodYM()));

export function openAccountSheet(id = null) {
  const a = id ? accountById(id) : null;
  editingId = a ? a.id : null;
  pickedIcon = a ? a.icon : null;
  // The first account becomes the default automatically.
  makeDefault = a ? state.defaultAccount === a.id : accounts().length === 0;
  $("#acct-name").value = a ? a.name : "";
  $("#acct-purpose").value = a ? a.purpose || "" : "";
  const bal = a ? startBalance(a) : null;
  $("#acct-balance").value = bal === null ? "" : String(bal);
  $("#acct-title").textContent = tr(a ? "acct.edit" : "acct.new");
  $("#acct-save-label").textContent = tr(a ? "c.save" : "acct.create");
  const del = $("#btn-del-acct");
  del.hidden = !a;
  del.classList.remove("armed");
  del.textContent = tr("c.delete");
  render();
  openSheet("#sheet-account");
  if (!a) setTimeout(() => $("#acct-name").focus(), 380);
}

function colorFor() {
  const a = editingId && accountById(editingId);
  return a ? a.color : ACCT_COLORS[accounts().length % ACCT_COLORS.length];
}

function render() {
  $("#acct-icons").innerHTML = ACCT_ICONS.map(
    (id) => `<button class="eg${pickedIcon === id ? " active" : ""}" data-acct-icon="${id}" aria-label="${id}">${icon(id)}</button>`
  ).join("");
  const pv = $("#acct-preview");
  pv.style.setProperty("--c", colorFor());
  pv.querySelector(".cp-emoji").innerHTML = icon(pickedIcon || "wallet");
  pv.querySelector(".cp-name").textContent = $("#acct-name").value.trim() || tr("acct.preview");
  const sw = $("#acct-default");
  sw.setAttribute("aria-checked", String(makeDefault));
  sw.classList.toggle("on", makeDefault);
  $("#btn-save-acct").disabled = !($("#acct-name").value.trim() && pickedIcon);
}

function save() {
  const name = $("#acct-name").value.trim();
  const purpose = $("#acct-purpose").value.trim();
  if (!name || !pickedIcon) return;
  const list = accounts();
  if (list.some((a) => a.id !== editingId && a.name.toLowerCase() === name.toLowerCase())) {
    toast(tr("acct.exists"));
    return;
  }
  const rawBal = $("#acct-balance").value.replace(/[,\s]/g, "");
  if (rawBal && !Number.isFinite(Number(rawBal))) {
    toast(tr("acct.nan"));
    return;
  }
  let acct;
  if (editingId) {
    acct = accountById(editingId);
    Object.assign(acct, { name, purpose, icon: pickedIcon });
  } else {
    acct = { id: uid(), name, purpose, icon: pickedIcon, color: colorFor() };
    list.push(acct);
  }
  // Re-anchor the balance only when the typed number changed.
  if (!rawBal) { delete acct.opening; delete acct.openingTs; }
  else {
    const typed = round2(Number(rawBal));
    if (typed !== startBalance(acct)) { acct.opening = typed; acct.openingTs = Date.now(); }
  }
  if (makeDefault) state.defaultAccount = acct.id;
  else if (state.defaultAccount === acct.id) state.defaultAccount = null;
  persist();
  closeSheets();
  renderAll();
  toast(editingId ? tr("acct.updated", { n: name }) : tr("acct.added", { n: name, def: makeDefault }));
}

function remove() {
  const b = $("#btn-del-acct");
  if (!b.classList.contains("armed")) {
    b.classList.add("armed");
    b.textContent = tr("c.sure");
    clearTimeout(delArmTimer);
    delArmTimer = setTimeout(() => { b.classList.remove("armed"); b.textContent = tr("c.delete"); }, 2600);
    return;
  }
  const list = accounts();
  const idx = list.findIndex((a) => a.id === editingId);
  if (idx === -1) return;
  const [acct] = list.splice(idx, 1);
  const wasDefault = state.defaultAccount === acct.id;
  if (wasDefault) state.defaultAccount = null;
  persist();
  closeSheets();
  renderAll();
  toast(tr("acct.removed", { n: acct.name }), {
    action: tr("c.undo"),
    onAction() {
      accounts().splice(Math.min(idx, accounts().length), 0, acct);
      if (wasDefault) state.defaultAccount = acct.id;
      persist();
      renderAll();
    },
  });
}

document.addEventListener("click", (e) => {
  const t = e.target.closest("[data-acct-icon]");
  if (!t) return;
  pickedIcon = t.dataset.acctIcon;
  render();
});
$("#acct-name").addEventListener("input", render);
$("#acct-default").addEventListener("click", () => { makeDefault = !makeDefault; render(); });
$("#btn-save-acct").addEventListener("click", save);
$("#btn-del-acct").addEventListener("click", remove);
