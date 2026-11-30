import { $ } from "../dom.js";
import { state, accounts, accountById, accountBalance, defaultAccount, transfers } from "../state.js";
import { uid, round2, esc, fmt } from "../utils/format.js";
import { icon } from "../icons.js";
import { persist } from "../persist.js";
import { toast } from "../ui/toast.js";
import { openSheet, closeSheets } from "../ui/sheets.js";
import { renderAll } from "../render/shell.js";
import { t as tr } from "../i18n.js";

// Moving money between two accounts: one side goes down, the other up, by the
// same amount. Nothing stops the "from" side going below zero; a negative
// balance is how the app shows that spendings outran what the account holds.
let from = null;
let to = null;

const amount = () => {
  const n = Number($("#mv-amt").value.replace(/[,\s]/g, ""));
  return Number.isFinite(n) && n > 0 ? round2(n) : 0;
};

function chips(boxId, selected, attr) {
  $(boxId).innerHTML = accounts().map((a) =>
    `<button class="cchip${a.id === selected ? " active" : ""}" style="--c:${a.color}" ${attr}="${esc(a.id)}">${icon(a.icon)}<span>${esc(a.name)}</span></button>`).join("");
}

function render() {
  chips("#mv-from", from, "data-mv-from");
  chips("#mv-to", to, "data-mv-to");
  const bal = accountBalance(accountById(from));
  $("#mv-has").textContent = bal === null ? "" : tr("mv.has", { a: `${fmt(bal)} ${state.currency}` });
  $("#btn-save-move").disabled = !(from && to && from !== to && amount() > 0);
}

export function openMoveSheet() {
  const list = accounts();
  from = (defaultAccount() || list[0])?.id || null;
  to = list.find((a) => a.id !== from)?.id || null;
  const bal = accountBalance(accountById(from));
  $("#mv-amt").value = bal > 0 ? String(bal) : "";
  render();
  openSheet("#sheet-move");
}

function save() {
  const amt = amount();
  const a = accountById(from), b = accountById(to);
  if (!a || !b || a === b || !(amt > 0)) return;
  const entry = { id: uid(), from: a.id, to: b.id, amt };
  transfers().push(entry);
  persist();
  closeSheets();
  renderAll();
  toast(tr("mv.done", { a: `${fmt(amt)} ${state.currency}`, f: a.name, t: b.name }), {
    action: tr("c.undo"),
    onAction() {
      const list = transfers();
      const i = list.findIndex((x) => x.id === entry.id);
      if (i !== -1) list.splice(i, 1);
      persist();
      renderAll();
    },
  });
}

document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-move],[data-mv-from],[data-mv-to]");
  if (!el) return;
  if (el.dataset.move !== undefined) return openMoveSheet();
  if (el.dataset.mvFrom) {
    from = el.dataset.mvFrom;
    if (to === from) to = accounts().find((a) => a.id !== from)?.id || null;
    const bal = accountBalance(accountById(from));
    $("#mv-amt").value = bal > 0 ? String(bal) : "";
  } else if (el.dataset.mvTo) {
    to = el.dataset.mvTo;
    if (from === to) from = accounts().find((a) => a.id !== to)?.id || null;
  }
  render();
});
$("#mv-amt").addEventListener("input", render);
$("#btn-save-move").addEventListener("click", save);
