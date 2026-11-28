import { $ } from "../dom.js";
import { state, monthData, ensureMonth, remainingOf, accounts, accountById, defaultAccount } from "../state.js";
import { viewYM } from "../viewState.js";
import { currentPeriodYM, ymKey, ymParts, monthShort } from "../utils/dates.js";
import { round2, esc, fmt, uid } from "../utils/format.js";
import { icon } from "../icons.js";
import { persist } from "../persist.js";
import { toast } from "../ui/toast.js";
import { openSheet, closeSheets } from "../ui/sheets.js";
import { pads, padValue, renderPad, registerPad, fmtBuffer } from "../ui/keypad.js";
import { renderAll } from "../render/shell.js";

let editingTxId = null;
let selectedCat = null;
let selectedAcct = null; // { id, name } — name is a snapshot in case the account is deleted later
let lastUsedCat = null;
let lastDeleted = null;
let deleteArmTimer = null;

export function selectCategory(cat) {
  selectedCat = { name: cat.name, icon: cat.icon, color: cat.color };
}

export function pickCategory(name, iconId, color) {
  selectedCat = { name, icon: iconId, color };
  renderAddCats();
  updateSaveState();
}

export function openAddSheet(opts = {}) {
  const { catName = null, tx = null, preserve = false } = opts;

  if (tx) {
    editingTxId = tx.id;
    pads.add = String(tx.amt % 1 === 0 ? tx.amt : tx.amt.toFixed(2));
    selectedCat = { name: tx.name, icon: tx.icon, color: tx.color };
    selectedAcct = tx.acct ? { id: tx.acct, name: accountById(tx.acct)?.name || tx.acctName || "Deleted account" } : null;
    $("#add-note").value = tx.note || "";
    const d = new Date(tx.ts);
    $("#edit-date").value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    $("#edit-extras").hidden = false;
    $("#add-title").textContent = "Edit Expense";
    $("#btn-save-label").textContent = "Save Changes";
  } else if (!preserve) {
    editingTxId = null;
    pads.add = "";
    $("#add-note").value = "";
    $("#edit-extras").hidden = true;
    $("#add-title").textContent = "Log Expense";
    $("#btn-save-label").textContent = "Confirm Expense";
    const def = defaultAccount();
    selectedAcct = def ? { id: def.id, name: def.name } : null;
    if (catName) {
      const c = state.categories.find((c) => c.name === catName);
      selectedCat = c ? { name: c.name, icon: c.icon, color: c.color } : null;
    } else if (lastUsedCat && state.categories.some((c) => c.name === lastUsedCat.name)) {
      selectedCat = lastUsedCat;
    } else {
      selectedCat = null;
    }
  }

  renderAddCats();
  renderAddAccts();
  renderPad("add");
  resetDeleteBtn();
  openSheet("#sheet-add");
}

function renderAddAccts() {
  const list = accounts();
  const block = $("#acct-block");
  block.hidden = list.length === 0 && !selectedAcct;
  if (block.hidden) return;
  const chip = (a, active, iconId, color) =>
    `<button class="cchip${active ? " active" : ""}" style="--c:${color}" data-pick-acct="${esc(a.id)}">${icon(iconId)}<span>${esc(a.name)}</span></button>`;
  let html = "";
  if (selectedAcct && !list.some((a) => a.id === selectedAcct.id)) html += chip(selectedAcct, true, "wallet", "var(--on-variant)");
  for (const a of list) html += chip(a, selectedAcct && selectedAcct.id === a.id, a.icon, a.color);
  $("#add-accts").innerHTML = html;
  const lbl = $("#add-acct-label");
  lbl.textContent = selectedAcct ? selectedAcct.name + (state.defaultAccount === selectedAcct.id ? " · default" : "") : "none";
  lbl.classList.toggle("is-empty", !selectedAcct);
}

export function pickAccount(id) {
  if (selectedAcct && selectedAcct.id === id) selectedAcct = null; // tap again to clear
  else {
    const a = accountById(id);
    if (a) selectedAcct = { id: a.id, name: a.name };
  }
  renderAddAccts();
}

document.addEventListener("click", (e) => {
  const t = e.target.closest("[data-pick-acct]");
  if (t) pickAccount(t.dataset.pickAcct);
});

function renderAddCats() {
  const row = $("#add-cats");
  let html = "";
  const inList = selectedCat && state.categories.some((c) => c.name === selectedCat.name);
  if (selectedCat && !inList) {
    html += catChipHTML(selectedCat, true);
  }
  for (const c of state.categories) {
    html += catChipHTML(c, selectedCat && selectedCat.name === c.name);
  }
  html += `<button class="cchip cchip-new" data-act="new-cat">${icon("plus")}<span>New</span></button>`;
  row.innerHTML = html;
  const lbl = $("#add-cat-label");
  lbl.textContent = selectedCat ? selectedCat.name : "pick one";
  lbl.classList.toggle("is-empty", !selectedCat);
}

const catChipHTML = (c, active) =>
  `<button class="cchip${active ? " active" : ""}" style="--c:${c.color}" data-pick-cat="${esc(c.name)}" data-icon="${esc(c.icon)}" data-color="${c.color}">
     ${icon(c.icon)}<span>${esc(c.name)}</span>
   </button>`;

function updateAfterLine() {
  const el = $("#amount-after");
  const rem = remainingOf(viewYM);
  const well = $("#forecast");
  if (rem === null || viewYM !== currentPeriodYM()) { well.hidden = true; return; }
  well.hidden = false;
  let base = rem;
  if (editingTxId) {
    const old = monthData(viewYM).tx.find((t) => t.id === editingTxId);
    if (old) base = round2(base + old.amt);
  }
  const after = round2(base - padValue("add"));
  el.textContent = fmt(after);
  well.classList.toggle("neg", after < 0);
}

function updateSaveState() {
  const v = padValue("add");
  $("#btn-save").disabled = !(v > 0 && selectedCat);
  $("#btn-save-amt").textContent = v > 0 ? `${fmt(v)} ${state.currency}` : "";
}

const ONES = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
function below1000(n) {
  const h = Math.floor(n / 100), r = n % 100;
  const tail = r < 20 ? ONES[r] : TENS[Math.floor(r / 10)] + (r % 10 ? "-" + ONES[r % 10] : "");
  if (!h) return tail;
  return `${ONES[h]} hundred${r ? " and " + tail : ""}`;
}
function intWords(n) {
  if (n === 0) return "zero";
  const parts = [];
  for (const [size, name] of [[1e6, "million"], [1e3, "thousand"], [1, ""]]) {
    const q = Math.floor(n / size);
    n %= size;
    if (q) parts.push(below1000(q) + (name ? " " + name : ""));
  }
  return parts.join(" ");
}
// "One hundred and forty-five Egyptian Pounds"
export function amountInWords(v, currency) {
  const unit = /^(le|egp|e£|ج\.?م)$/i.test(currency.trim()) ? "Egyptian Pounds" : currency;
  const int = Math.floor(v);
  const dec = Math.round((v - int) * 100);
  const w = intWords(int) + (dec ? ` and ${dec}/100` : "");
  return `${w[0].toUpperCase()}${w.slice(1)} ${unit}`;
}

registerPad("add", () => {
  $("#amount-val").textContent = fmtBuffer(pads.add);
  $("#amount-words").textContent = amountInWords(padValue("add"), state.currency);
  updateAfterLine();
  updateSaveState();
});

function saveTx() {
  const amt = padValue("add");
  if (!(amt > 0) || !selectedCat) return;
  const note = $("#add-note").value.trim();

  if (editingTxId) {
    const m = ensureMonth(viewYM);
    const idx = m.tx.findIndex((t) => t.id === editingTxId);
    if (idx === -1) return;
    const tx = m.tx[idx];
    tx.amt = amt;
    tx.name = selectedCat.name;
    tx.icon = selectedCat.icon;
    tx.color = selectedCat.color;
    tx.note = note;
    if (selectedAcct) { tx.acct = selectedAcct.id; tx.acctName = selectedAcct.name; }
    else { delete tx.acct; delete tx.acctName; }
    const dateVal = $("#edit-date").value;
    if (dateVal) {
      const [y, mo, d] = dateVal.split("-").map(Number);
      const old = new Date(tx.ts);
      const nd = new Date(y, mo - 1, d, old.getHours(), old.getMinutes());
      tx.ts = nd.getTime();
      const newYM = ymKey(nd);
      if (newYM !== viewYM) {
        m.tx.splice(idx, 1);
        ensureMonth(newYM).tx.push(tx);
        toast(`Moved to ${monthShort(newYM)}`);
      }
    }
  } else {
    let ts;
    if (viewYM === currentPeriodYM()) {
      ts = Date.now();
    } else {
      const pd = state.payDay || 1;
      const [y, mo] = ymParts(viewYM);
      ts = new Date(y, mo - 1, pd, 12, 0).getTime();
    }
    ensureMonth(viewYM).tx.push({
      id: uid(), amt,
      name: selectedCat.name, icon: selectedCat.icon, color: selectedCat.color,
      note, ts,
      ...(selectedAcct ? { acct: selectedAcct.id, acctName: selectedAcct.name } : {}),
    });
    lastUsedCat = { ...selectedCat };
    if (navigator.vibrate) navigator.vibrate(10);
    const rem = remainingOf(viewYM);
    toast(
      rem === null
        ? `${selectedCat.name} — ${fmt(amt)} ${state.currency} added`
        : `${fmt(amt)} ${state.currency} added · ${fmt(rem)} ${state.currency} left`
    );
  }

  persist();
  closeSheets();
  renderAll();
}

function resetDeleteBtn() {
  const b = $("#btn-delete");
  b.classList.remove("armed");
  b.textContent = "Delete";
  clearTimeout(deleteArmTimer);
}

function onDeleteTx() {
  const b = $("#btn-delete");
  if (!b.classList.contains("armed")) {
    b.classList.add("armed");
    b.textContent = "Sure? Tap again";
    deleteArmTimer = setTimeout(resetDeleteBtn, 2600);
    return;
  }
  const m = ensureMonth(viewYM);
  const idx = m.tx.findIndex((t) => t.id === editingTxId);
  if (idx !== -1) {
    lastDeleted = { tx: m.tx[idx], ym: viewYM };
    m.tx.splice(idx, 1);
    persist();
    toast("Spending deleted", {
      action: "UNDO",
      onAction() {
        ensureMonth(lastDeleted.ym).tx.push(lastDeleted.tx);
        lastDeleted = null;
        persist();
        renderAll();
      },
    });
  }
  resetDeleteBtn();
  closeSheets();
  renderAll();
}

$("#fab").addEventListener("click", () => openAddSheet({}));
$("#btn-save").addEventListener("click", saveTx);
$("#btn-delete").addEventListener("click", onDeleteTx);
