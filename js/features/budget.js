import { $ } from "../dom.js";
import { state, monthData, incomeOf, setIncome, remainingOf, accounts, accountById, defaultAccount, accountBalance, accountsTotal } from "../state.js";
import { viewYM, setViewYM } from "../viewState.js";
import { currentPeriodYM, dayOrd, monthLabel, monthShort, shiftYM } from "../utils/dates.js";
import { round2, esc, fmt, uid } from "../utils/format.js";
import { icon } from "../icons.js";
import { persist } from "../persist.js";
import { toast } from "../ui/toast.js";
import { openSheet, closeSheets } from "../ui/sheets.js";
import { pads, padValue, renderPad, registerPad, fmtBuffer } from "../ui/keypad.js";
import { renderAll } from "../render/shell.js";
import { amountInWords } from "./addSheet.js";
import { openAccountSheet } from "./accountSheet.js";

const SUGGESTIONS = ["Salary", "Freelance", "Family", "Side gig", "Bonus", "Savings"];
const INCOME_TINTS = ["var(--secondary)", "var(--terra)", "var(--tint)", "#b08a3e", "#6b7f99", "#8a5a83"];

pads.inc = "";
let editingIncomeId = null;
let incAcct = null; // account id the income is deposited into, or null
let delArmTimer = null;

// ---------------------------------------------------------------------------
// Screen
// ---------------------------------------------------------------------------
export function renderBudget() {
  const box = $("#budget");
  const cur = esc(state.currency);
  const m = monthData(viewYM);
  const income = incomeOf(viewYM);
  const total = income.reduce((s, x) => s + x.amt, 0);
  const pct = (a) => (total > 0 ? Math.round((a / total) * 100) : 0);

  // Income sources
  const segs = income.map((x, i) => `<i style="width:${total ? (x.amt / total) * 100 : 0}%; background:${INCOME_TINTS[i % INCOME_TINTS.length]}"></i>`).join("");
  const rows = income.map((x, i) => `
    <button class="inc-row" data-income="${esc(x.id)}" style="--c:${INCOME_TINTS[i % INCOME_TINTS.length]}">
      <span class="ir-l"><span class="ir-ic">${icon("income")}</span>
        <span class="ir-mid"><span class="ir-name">${esc(x.source)}</span><span class="ir-sub">${pct(x.amt)}% of budget${x.acct && accountById(x.acct) ? ` · into ${esc(accountById(x.acct).name)}` : ""}</span></span></span>
      <span class="ir-r"><span class="ir-amt">${esc(fmt(x.amt))} <small>${cur}</small></span>${icon("chevron")}</span>
    </button>`).join("");

  const prevYM = shiftYM(viewYM, -1);
  const prevRem = remainingOf(prevYM);
  const carried = income.some((x) => x.carry === prevYM);
  const carryBtn = prevRem !== null && prevRem > 0 && !carried
    ? `<button class="ghost-btn wide" data-carry-in="${prevRem}">${icon("savings")}Carry over ${esc(fmt(prevRem))} ${cur} from ${esc(monthShort(prevYM))}</button>`
    : "";

  const incomeCard = `
    <div class="card bcard">
      <div class="bc-h">
        <span class="t-label-md">Income Sources</span>
        <span class="tag-pill"><span class="dot"></span>${income.length} ${income.length === 1 ? "Source" : "Sources"}</span>
      </div>
      ${income.length ? `<div class="segbar">${segs}</div><div class="inc-list">${rows}</div>` : `<p class="bc-empty">No income logged for ${esc(monthShort(viewYM))} yet. Add where this period's money comes from — salary, freelance, family… they add up to your budget.</p>`}
      <div class="bc-actions">
        <button class="ghost-btn wide" data-income="new">${icon("plus")}Add income source</button>
        ${carryBtn}
      </div>
    </div>`;

  // Payday
  const pd = state.payDay || 1;
  const days = Array.from({ length: 31 }, (_, i) => `<button class="pdr-day${i + 1 === pd ? " active" : ""}" data-pd="${i + 1}">${i + 1}</button>`).join("");
  const paydayCard = `
    <div class="card bcard">
      <div class="bc-h">
        <span class="t-label-md">Payday</span>
        <span class="bc-note">Money arrives on the <strong>${dayOrd(pd)}</strong></span>
      </div>
      <div class="pdr-days" id="pay-day-sel">${days}</div>
      <p class="bc-hint">Periods run from this day to the day before it next month.</p>
    </div>`;

  // Accounts
  const accts = accounts();
  const spentBy = {};
  let unassigned = 0, unassignedN = 0;
  for (const t of m.tx) {
    if (t.acct && accts.some((a) => a.id === t.acct)) {
      spentBy[t.acct] = spentBy[t.acct] || { amt: 0, n: 0 };
      spentBy[t.acct].amt += t.amt;
      spentBy[t.acct].n++;
    } else { unassigned += t.amt; unassignedN++; }
  }
  const rem = remainingOf(viewYM);
  const acctRows = accts.map((a) => {
    const s = spentBy[a.id] || { amt: 0, n: 0 };
    const isDef = state.defaultAccount === a.id;
    const bal = accountBalance(a);
    const fund = isDef && m.start !== null
      ? `<span class="ac-fund">${icon("wallet")}<span>Funds ${esc(monthShort(viewYM))} budget · <b>${esc(fmt(m.start))} ${cur}</b></span><span class="${rem < 0 ? "c-error" : "c-secondary"}">${esc(fmt(rem))} ${cur} left</span></span>`
      : "";
    return `
      <button class="card acct${fund ? " acct-fund" : ""}" data-account="${esc(a.id)}" style="--c:${a.color}">
        <span class="ac-row">
          <span class="ac-l"><span class="ac-ic">${icon(a.icon)}</span>
            <span class="ac-mid">
              <span class="ac-name">${esc(a.name)}${isDef ? `<span class="def-badge">Default</span>` : ""}</span>
              <span class="ac-purpose">${a.purpose ? esc(a.purpose) : "No purpose set"}</span>
            </span></span>
          <span class="ac-r">${bal === null
            ? `<span class="ac-set">Set balance</span>`
            : `<span class="ac-amt${bal < 0 ? " c-error" : ""}">${esc(fmt(bal))} <small>${cur}</small></span>`}
            <span class="ac-n">${s.amt ? `−${esc(fmt(s.amt))} this period` : "Nothing spent yet"}</span></span>
        </span>
        ${fund}
      </button>`;
  }).join("");

  const acctTotal = accountsTotal();
  const tracked = accts.filter((a) => accountBalance(a) !== null).length;
  const totalCard = accts.length ? `
    <div class="card acct-total">
      <div><span class="label">Total All Accounts</span>
        <div class="at-val"><span class="t-display">${acctTotal === null ? "—" : esc(fmt(acctTotal))}</span><span class="cur">${cur}</span></div></div>
      <span class="at-note">${tracked === accts.length
        ? `${accts.length} account${accts.length === 1 ? "" : "s"} combined`
        : `${tracked} of ${accts.length} accounts have a balance set`}</span>
    </div>` : "";

  const acctSection = `
    <section class="vault">
      <div class="sec-head">
        <div class="sh-l"><h2>Spending Accounts</h2><span class="label">حسابات</span></div>
        <button class="sh-link" data-account="new">${icon("plus")}Add</button>
      </div>
      ${accts.length ? `${totalCard}<div class="acct-list">${acctRows}</div>` : `
        <button class="card acct acct-empty" data-account="new">
          <span class="ac-l"><span class="ac-ic">${icon("plus")}</span>
          <span class="ac-mid"><span class="ac-name">Add your first account</span>
          <span class="ac-purpose">Cash, InstaPay, a bank card… tag each spending with where it was paid from.</span></span></span>
        </button>`}
      ${accts.length && unassignedN ? `<p class="bc-hint">${unassignedN} spending${unassignedN === 1 ? "" : "s"} (${esc(fmt(unassigned))} ${cur}) this period have no account — open one to assign it.</p>` : ""}
    </section>`;

  box.innerHTML = `
    <section class="lh">
      <div class="lh-row">
        <div>
          <span class="lh-kicker">Budget • ${esc(monthLabel(viewYM))}</span>
          <h1 class="lh-title">El Mizaneya <span class="ar">الميزانية</span></h1>
        </div>
        <div class="lh-total">
          <span class="lbl">Total Budget</span>
          <span class="t-display">${esc(fmt(total))} <small>${cur}</small></span>
        </div>
      </div>
    </section>
    ${incomeCard}
    ${paydayCard}
    ${acctSection}`;

  box.querySelector(".pdr-day.active")?.scrollIntoView({ inline: "center", block: "nearest" });
}

// ---------------------------------------------------------------------------
// Income sheet
// ---------------------------------------------------------------------------
registerPad("inc", () => {
  $("#inc-val").textContent = fmtBuffer(pads.inc);
  $("#inc-words").textContent = amountInWords(padValue("inc"), state.currency);
  updateIncomeSave();
});

function updateIncomeSave() {
  $("#btn-save-income").disabled = !(padValue("inc") > 0 && $("#inc-source").value.trim());
}

function renderIncomeAccts() {
  const list = accounts();
  const block = $("#inc-acct-block");
  block.hidden = list.length === 0;
  if (block.hidden) return;
  const chip = (id, name, iconId, color, active) =>
    `<button class="cchip${active ? " active" : ""}" style="--c:${color}" data-inc-acct="${esc(id)}">${icon(iconId)}<span>${esc(name)}</span></button>`;
  $("#inc-accts").innerHTML =
    list.map((a) => chip(a.id, a.name, a.icon, a.color, incAcct === a.id)).join("") +
    chip("", "Not a deposit", "x", "var(--on-variant)", incAcct === null);
  const a = incAcct && accountById(incAcct);
  $("#inc-acct-label").textContent = a ? `adds to ${a.name}` : "doesn't change any balance";
}

function renderSuggestions() {
  const taken = new Set(incomeOf(viewYM).map((x) => x.source.toLowerCase()));
  const cur = $("#inc-source").value.trim().toLowerCase();
  $("#inc-suggest").innerHTML = SUGGESTIONS.filter((s) => !taken.has(s.toLowerCase()) || s.toLowerCase() === cur)
    .map((s) => `<button class="cchip${s.toLowerCase() === cur ? " active" : ""}" data-sugg="${s}">${s}</button>`).join("");
}

export function openIncomeSheet(id = null) {
  const income = incomeOf(viewYM);
  const x = id ? income.find((i) => i.id === id) : null;
  editingIncomeId = x ? x.id : null;
  $("#inc-source").value = x ? x.source : "";
  incAcct = x ? x.acct || null : defaultAccount()?.id || null;
  pads.inc = x ? String(x.amt % 1 === 0 ? x.amt : x.amt.toFixed(2)) : "";
  $("#inc-title").textContent = x ? "Edit Income" : "Income Source";
  $("#inc-save-label").textContent = x ? "Save Changes" : "Add Income";
  $("#inc-sub").textContent = `Part of the ${monthLabel(viewYM)} budget.`;
  const del = $("#btn-del-income");
  del.hidden = !x;
  del.classList.remove("armed");
  del.textContent = "Delete";
  renderSuggestions();
  renderIncomeAccts();
  renderPad("inc");
  openSheet("#sheet-income");
  if (!x) setTimeout(() => $("#inc-source").focus(), 380);
}

function saveIncome() {
  const source = $("#inc-source").value.trim();
  const amt = padValue("inc");
  if (!source || !(amt > 0)) return;
  const list = incomeOf(viewYM).map((x) => ({ ...x }));
  if (editingIncomeId) {
    const x = list.find((i) => i.id === editingIncomeId);
    if (x) {
      x.source = source; x.amt = amt;
      if (x.id === "legacy") x.id = uid();
      if (incAcct) x.acct = incAcct; else delete x.acct;
    }
  } else {
    list.forEach((x) => { if (x.id === "legacy") x.id = uid(); });
    list.push({ id: uid(), source, amt, ...(incAcct ? { acct: incAcct } : {}) });
  }
  setIncome(viewYM, list);
  persist();
  closeSheets();
  renderAll();
  toast(`${source} ${editingIncomeId ? "updated" : "added"} · budget ${fmt(monthData(viewYM).start)} ${state.currency}`);
}

function deleteIncome() {
  const b = $("#btn-del-income");
  if (!b.classList.contains("armed")) {
    b.classList.add("armed");
    b.textContent = "Sure?";
    clearTimeout(delArmTimer);
    delArmTimer = setTimeout(() => { b.classList.remove("armed"); b.textContent = "Delete"; }, 2600);
    return;
  }
  const before = incomeOf(viewYM).map((x) => ({ ...x }));
  const ym = viewYM;
  setIncome(ym, before.filter((x) => x.id !== editingIncomeId));
  persist();
  closeSheets();
  renderAll();
  toast("Income source removed", {
    action: "UNDO",
    onAction() { setIncome(ym, before); persist(); renderAll(); },
  });
}

function carryOver(amount) {
  const prevYM = shiftYM(viewYM, -1);
  const list = incomeOf(viewYM).map((x) => ({ ...x, id: x.id === "legacy" ? uid() : x.id }));
  list.push({ id: uid(), source: `Carried over from ${monthShort(prevYM)}`, amt: round2(amount), carry: prevYM });
  setIncome(viewYM, list);
  persist();
  renderAll();
  toast(`Carried over ${fmt(amount)} ${state.currency}`);
}
export { carryOver };

// ---------------------------------------------------------------------------
// Wiring
// ---------------------------------------------------------------------------
document.addEventListener("click", (e) => {
  const t = e.target.closest("[data-income],[data-account],[data-pd],[data-sugg],[data-carry-in],[data-inc-acct]");
  if (!t) return;
  if (t.dataset.incAcct !== undefined) { incAcct = t.dataset.incAcct || null; renderIncomeAccts(); }
  else if (t.dataset.income) openIncomeSheet(t.dataset.income === "new" ? null : t.dataset.income);
  else if (t.dataset.account) openAccountSheet(t.dataset.account === "new" ? null : t.dataset.account);
  else if (t.dataset.carryIn) carryOver(Number(t.dataset.carryIn));
  else if (t.dataset.sugg) {
    $("#inc-source").value = t.dataset.sugg;
    renderSuggestions();
    updateIncomeSave();
  } else if (t.dataset.pd) {
    const n = parseInt(t.dataset.pd);
    if (n === (state.payDay || 1)) return;
    state.payDay = n;
    persist();
    setViewYM(currentPeriodYM());
    renderAll();
    toast(`Payday set to the ${dayOrd(n)}`);
  }
});

$("#inc-source").addEventListener("input", () => { renderSuggestions(); updateIncomeSave(); });
$("#btn-save-income").addEventListener("click", saveIncome);
$("#btn-del-income").addEventListener("click", deleteIncome);
