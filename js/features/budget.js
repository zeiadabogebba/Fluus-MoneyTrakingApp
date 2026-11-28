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

const SUGGESTIONS = ["Mortab", "Freelance", "El 3eila", "Shoghl Ganby", "Bonus", "Tawfeer"];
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
        <span class="ir-mid"><span class="ir-name">${esc(x.source)}</span><span class="ir-sub">${pct(x.amt)}% mn el mizaneya${x.acct && accountById(x.acct) ? ` · fe ${esc(accountById(x.acct).name)}` : ""}</span></span></span>
      <span class="ir-r"><span class="ir-amt">${esc(fmt(x.amt))} <small>${cur}</small></span>${icon("chevron")}</span>
    </button>`).join("");

  const prevYM = shiftYM(viewYM, -1);
  const prevRem = remainingOf(prevYM);
  const carried = income.some((x) => x.carry === prevYM);
  const carryBtn = prevRem !== null && prevRem > 0 && !carried
    ? `<button class="ghost-btn wide" data-carry-in="${prevRem}">${icon("savings")}Ra7el ${esc(fmt(prevRem))} ${cur} mn ${esc(monthShort(prevYM))}</button>`
    : "";

  const incomeCard = `
    <div class="card bcard">
      <div class="bc-h">
        <span class="t-label-md">Masader el Da5l</span>
        <span class="tag-pill"><span class="dot"></span>${income.length} ${income.length === 1 ? "Masdar" : "Masader"}</span>
      </div>
      ${income.length ? `<div class="segbar">${segs}</div><div class="inc-list">${rows}</div>` : `<p class="bc-empty">Lessa mafeesh da5l l ${esc(monthShort(viewYM))}. Zawed el felous gaya mnein — mortab, freelance, el 3eila… w hayetgamma3o fel mizaneya.</p>`}
      <div class="bc-actions">
        <button class="ghost-btn wide" data-income="new">${icon("plus")}Zawed masdar da5l</button>
        ${carryBtn}
      </div>
    </div>`;

  // Payday
  const pd = state.payDay || 1;
  const days = Array.from({ length: 31 }, (_, i) => `<button class="pdr-day${i + 1 === pd ? " active" : ""}" data-pd="${i + 1}">${i + 1}</button>`).join("");
  const paydayCard = `
    <div class="card bcard">
      <div class="bc-h">
        <span class="t-label-md">Yom el Mortab</span>
        <span class="bc-note">El felous betenzel yom <strong>${pd}</strong></span>
      </div>
      <div class="pdr-days" id="pay-day-sel">${days}</div>
      <p class="bc-hint">El shahr byebda2 mn el yom da l7ad el yom elly 2ablo fel shahr el gay.</p>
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
      ? `<span class="ac-fund">${icon("wallet")}<span>Momawel mizaneyet ${esc(monthShort(viewYM))} · <b>${esc(fmt(m.start))} ${cur}</b></span><span class="${rem < 0 ? "c-error" : "c-secondary"}">fadel ${esc(fmt(rem))} ${cur}</span></span>`
      : "";
    return `
      <button class="card acct${fund ? " acct-fund" : ""}" data-account="${esc(a.id)}" style="--c:${a.color}">
        <span class="ac-row">
          <span class="ac-l"><span class="ac-ic">${icon(a.icon)}</span>
            <span class="ac-mid">
              <span class="ac-name">${esc(a.name)}${isDef ? `<span class="def-badge">Asasy</span>` : ""}</span>
              <span class="ac-purpose">${a.purpose ? esc(a.purpose) : "Mafeesh hadaf"}</span>
            </span></span>
          <span class="ac-r">${bal === null
            ? `<span class="ac-set">7ot rased</span>`
            : `<span class="ac-amt${bal < 0 ? " c-error" : ""}">${esc(fmt(bal))} <small>${cur}</small></span>`}
            <span class="ac-n">${s.amt ? `−${esc(fmt(s.amt))} el shahr da` : "Lessa mafeesh saraf"}</span></span>
        </span>
        ${fund}
      </button>`;
  }).join("");

  const acctTotal = accountsTotal();
  const tracked = accts.filter((a) => accountBalance(a) !== null).length;
  const totalCard = accts.length ? `
    <div class="card acct-total">
      <div><span class="label">Egmaly kol el 7esabat</span>
        <div class="at-val"><span class="t-display">${acctTotal === null ? "—" : esc(fmt(acctTotal))}</span><span class="cur">${cur}</span></div></div>
      <span class="at-note">${tracked === accts.length
        ? `${accts.length} ${accts.length === 1 ? "7esab" : "7esabat"} ma3 ba3d`
        : `${tracked} mn ${accts.length} 7esabat leeha rased`}</span>
    </div>` : "";

  const acctSection = `
    <section class="vault">
      <div class="sec-head">
        <div class="sh-l"><h2>7esabat el Saraf</h2><span class="label">حسابات</span></div>
        <button class="sh-link" data-account="new">${icon("plus")}Zawed</button>
      </div>
      ${accts.length ? `${totalCard}<div class="acct-list">${acctRows}</div>` : `
        <button class="card acct acct-empty" data-account="new">
          <span class="ac-l"><span class="ac-ic">${icon("plus")}</span>
          <span class="ac-mid"><span class="ac-name">Zawed awel 7esab</span>
          <span class="ac-purpose">Cash, InstaPay, card… 3ala kol masrouf 7aded dafa3to mnein.</span></span></span>
        </button>`}
      ${accts.length && unassignedN ? `<p class="bc-hint">${unassignedN} masrouf (${esc(fmt(unassigned))} ${cur}) el shahr da mlhomsh 7esab — eftah wa7ed 3ashan t7addedlo.</p>` : ""}
    </section>`;

  box.innerHTML = `
    <section class="lh">
      <div class="lh-row">
        <div>
          <span class="lh-kicker">Mizaneya • ${esc(monthLabel(viewYM))}</span>
          <h1 class="lh-title">El Mizaneya <span class="ar">الميزانية</span></h1>
        </div>
        <div class="lh-total">
          <span class="lbl">Egmaly el Mizaneya</span>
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
    chip("", "Mesh eda3", "x", "var(--on-variant)", incAcct === null);
  const a = incAcct && accountById(incAcct);
  $("#inc-acct-label").textContent = a ? `beyzawed ${a.name}` : "mesh beyghayar ay rased";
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
  $("#inc-title").textContent = x ? "3adel el Da5l" : "Masdar Da5l";
  $("#inc-save-label").textContent = x ? "E7faz" : "Zawed Da5l";
  $("#inc-sub").textContent = `Goz2 mn mizaneyet ${monthLabel(viewYM)}.`;
  const del = $("#btn-del-income");
  del.hidden = !x;
  del.classList.remove("armed");
  del.textContent = "Emsa7";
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
  toast(`${source} ${editingIncomeId ? "et3adel" : "etdaf"} · el mizaneya ${fmt(monthData(viewYM).start)} ${state.currency}`);
}

function deleteIncome() {
  const b = $("#btn-del-income");
  if (!b.classList.contains("armed")) {
    b.classList.add("armed");
    b.textContent = "Akeed?";
    clearTimeout(delArmTimer);
    delArmTimer = setTimeout(() => { b.classList.remove("armed"); b.textContent = "Emsa7"; }, 2600);
    return;
  }
  const before = incomeOf(viewYM).map((x) => ({ ...x }));
  const ym = viewYM;
  setIncome(ym, before.filter((x) => x.id !== editingIncomeId));
  persist();
  closeSheets();
  renderAll();
  toast("Etshal masdar el da5l", {
    action: "RAGGA3",
    onAction() { setIncome(ym, before); persist(); renderAll(); },
  });
}

function carryOver(amount) {
  const prevYM = shiftYM(viewYM, -1);
  const list = incomeOf(viewYM).map((x) => ({ ...x, id: x.id === "legacy" ? uid() : x.id }));
  list.push({ id: uid(), source: `Ra7el mn ${monthShort(prevYM)}`, amt: round2(amount), carry: prevYM });
  setIncome(viewYM, list);
  persist();
  renderAll();
  toast(`Etra7al ${fmt(amount)} ${state.currency}`);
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
    toast(`Yom el mortab ba2a ${n}`);
  }
});

$("#inc-source").addEventListener("input", () => { renderSuggestions(); updateIncomeSave(); });
$("#btn-save-income").addEventListener("click", saveIncome);
$("#btn-del-income").addEventListener("click", deleteIncome);
