import { $ } from "../dom.js";
import { state, monthData, incomeOf, setIncome, remainingOf, accounts, accountById, defaultAccount, accountBalance, accountsTotal, transfers, createdAt, inBudget, budgetOf, budgetAcctIds, budgetTransfersOf } from "../state.js";
import { viewYM, setViewYM } from "../viewState.js";
import { currentPeriodYM, dayOrd, monthLabel, monthShort, shiftYM, dayMonth, periodYMOf } from "../utils/dates.js";
import { round2, esc, fmt, uid } from "../utils/format.js";
import { icon } from "../icons.js";
import { persist } from "../persist.js";
import { toast } from "../ui/toast.js";
import { openSheet, closeSheets } from "../ui/sheets.js";
import { pads, padValue, renderPad, registerPad, fmtBuffer } from "../ui/keypad.js";
import { renderAll } from "../render/shell.js";
import { amountInWords } from "./addSheet.js";
import { openAccountSheet } from "./accountSheet.js";
import { t } from "../i18n.js";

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
  // Only income into the spending (default) account makes up the budget.
  const total = budgetOf(viewYM) || 0;
  const pct = (a) => (total > 0 ? Math.round((a / total) * 100) : 0);
  const money = (v) => `${esc(fmt(v))} ${cur}`;

  // Income sources
  const segs = income.map((x, i) => (inBudget(x) ? `<i style="width:${total ? (x.amt / total) * 100 : 0}%; background:${INCOME_TINTS[i % INCOME_TINTS.length]}"></i>` : "")).join("");
  const rows = income.map((x, i) => `
    <button class="inc-row" data-income="${esc(x.id)}" style="--c:${INCOME_TINTS[i % INCOME_TINTS.length]}">
      <span class="ir-l"><span class="ir-ic">${icon("income")}</span>
        <span class="ir-mid"><span class="ir-name">${esc(x.source)}</span><span class="ir-sub">${inBudget(x) ? t("bud.pct", { p: pct(x.amt) }) : t("bud.outside")}${x.acct && accountById(x.acct) ? t("bud.into", { a: esc(accountById(x.acct).name) }) : ""}</span></span></span>
      <span class="ir-r"><span class="ir-amt">${esc(fmt(x.amt))} <small>${cur}</small></span>${icon("chevron")}</span>
    </button>`).join("");

  const prevYM = shiftYM(viewYM, -1);
  const prevRem = remainingOf(prevYM);
  const carried = income.some((x) => x.carry === prevYM);
  const carryBtn = prevRem !== null && prevRem > 0 && !carried
    ? `<button class="ghost-btn wide" data-carry-in="${prevRem}">${icon("savings")}${t("hero.carry", { a: money(prevRem), m: esc(monthShort(prevYM)) })}</button>`
    : "";

  const trNet = budgetTransfersOf(viewYM);
  const incomeCard = `
    <div class="card bcard">
      <div class="bc-h">
        <span class="t-label-md">${t("bud.sources")}</span>
        <span class="tag-pill"><span class="dot"></span>${t("bud.nSources", { n: income.length })}</span>
      </div>
      ${income.length ? `<div class="segbar">${segs}</div><div class="inc-list">${rows}</div>` : `<p class="bc-empty">${t("bud.empty", { m: esc(monthShort(viewYM)) })}</p>`}
      ${trNet ? `<p class="bc-hint">${t("bud.trNet", { a: `${trNet > 0 ? "+" : "−"}${money(Math.abs(trNet))}` })}</p>` : ""}
      <div class="bc-actions">
        <button class="ghost-btn wide" data-income="new">${icon("plus")}${t("bud.addIncome")}</button>
        ${carryBtn}
      </div>
    </div>`;

  // Which account funds the budget (the default account)
  const fundAccts = accounts();
  // Other accounts that count in the budget along with the default one.
  const budIds = budgetAcctIds() || [];
  const others = defaultAccount() ? fundAccts.filter((a) => a.id !== state.defaultAccount) : [];
  const alsoCount = others.length ? `
      <div class="bc-h bc-sub"><span class="t-label-md">${t("bud.alsoCount")}</span></div>
      <div class="cat-row">${others.map((a) => `<button class="cchip${budIds.includes(a.id) ? " active" : ""}" style="--c:${a.color}" data-bud-acct="${esc(a.id)}">${icon(a.icon)}<span>${esc(a.name)}</span></button>`).join("")}</div>
      <p class="bc-hint">${t("bud.alsoHint")}</p>` : "";
  const fundCard = fundAccts.length ? `
    <div class="card bcard">
      <div class="bc-h">
        <span class="t-label-md">${t("bud.fundFrom")}</span>
      </div>
      <div class="cat-row">${fundAccts.map((a) => `<button class="cchip${state.defaultAccount === a.id ? " active" : ""}" style="--c:${a.color}" data-fund-acct="${esc(a.id)}">${icon(a.icon)}<span>${esc(a.name)}</span></button>`).join("")}</div>
      <p class="bc-hint">${defaultAccount() ? t("bud.fundHint") : t("bud.fundNone")}</p>
      ${alsoCount}
    </div>` : "";

  // Payday
  const pd = state.payDay || 1;
  const days = Array.from({ length: 31 }, (_, i) => `<button class="pdr-day${i + 1 === pd ? " active" : ""}" data-pd="${i + 1}">${i + 1}</button>`).join("");
  const paydayCard = `
    <div class="card bcard">
      <div class="bc-h">
        <span class="t-label-md">${t("bud.payday")}</span>
        <span class="bc-note">${t("bud.paydayNote", { n: pd })}</span>
      </div>
      <div class="pdr-days" id="pay-day-sel">${days}</div>
      <p class="bc-hint">${t("bud.paydayHint")}</p>
    </div>`;

  // Accounts
  const accts = accounts();
  const spentBy = {};
  let unassigned = 0, unassignedN = 0;
  const defId = defaultAccount()?.id || null;
  for (const t of m.tx) {
    // No account picked means it came out of the default account.
    const id = t.acct || defId;
    if (id && accts.some((a) => a.id === id)) {
      spentBy[id] = spentBy[id] || { amt: 0, n: 0 };
      spentBy[id].amt += t.amt;
      spentBy[id].n++;
    } else if (!t.acct) { unassigned += t.amt; unassignedN++; }
  }
  const rem = remainingOf(viewYM);
  const acctRows = accts.map((a) => {
    const s = spentBy[a.id] || { amt: 0, n: 0 };
    const isDef = state.defaultAccount === a.id;
    const bal = accountBalance(a);
    return `
      <button class="card acct" data-account="${esc(a.id)}" style="--c:${a.color}">
        <span class="ac-row">
          <span class="ac-l"><span class="ac-ic">${icon(a.icon)}</span>
            <span class="ac-mid">
              <span class="ac-name">${esc(a.name)}${isDef ? `<span class="def-badge">${t("bud.default")}</span>` : ""}</span>
              <span class="ac-purpose">${a.purpose ? esc(a.purpose) : t("bud.noPurpose")}</span>
            </span></span>
          <span class="ac-r">${bal === null
            ? `<span class="ac-set">${t("bud.setBal")}</span>`
            : `<span class="ac-amt${bal < 0 ? " c-error" : ""}">${esc(fmt(bal))} <small>${cur}</small></span>`}
            <span class="ac-n">${s.amt ? t("bud.spent", { a: esc(fmt(s.amt)) }) : t("bud.nothing")}</span></span>
        </span>
      </button>`;
  }).join("");

  const acctTotal = accountsTotal();
  const tracked = accts.filter((a) => accountBalance(a) !== null).length;
  const totalCard = accts.length ? `
    <div class="card acct-total">
      <div><span class="label">${t("bud.totalAccts")}</span>
        <div class="at-val"><span class="t-display">${acctTotal === null ? "—" : esc(fmt(acctTotal))}</span><span class="cur">${cur}</span></div></div>
      <span class="at-note">${tracked === accts.length
        ? t("bud.nAccts", { n: accts.length })
        : t("bud.tracked", { t: tracked, n: accts.length })}</span>
    </div>` : "";

  const acctSection = `
    <section class="vault">
      <div class="sec-head">
        <div class="sh-l"><h2>${t("bud.accounts")}</h2></div>
        <span class="sh-links">
          ${accts.length > 1 ? `<button class="sh-link" data-move>${icon("move")}${t("bud.move")}</button>` : ""}
          <button class="sh-link" data-account="new">${icon("plus")}${t("bud.addShort")}</button>
        </span>
      </div>
      ${accts.length ? `${totalCard}<div class="acct-list">${acctRows}</div>` : `
        <button class="card acct acct-empty" data-account="new">
          <span class="ac-l"><span class="ac-ic">${icon("plus")}</span>
          <span class="ac-mid"><span class="ac-name">${t("bud.firstAcct")}</span>
          <span class="ac-purpose">${t("bud.firstAcctSub")}</span></span></span>
        </button>`}
      ${accts.length && unassignedN ? `<p class="bc-hint">${t("bud.unassigned", { n: unassignedN, a: money(unassigned) })}</p>` : ""}
      ${incomeCard}
      ${transferList(money)}
    </section>`;

  box.innerHTML = `
    <section class="lh">
      <div class="lh-row">
        <div>
          <span class="lh-kicker">${t("bud.kicker", { m: esc(monthLabel(viewYM)) })}</span>
          <h1 class="lh-title">${t("bud.title")}</h1>
        </div>
        <div class="lh-total">
          <span class="lbl">${t("bud.total")}</span>
          <span class="t-display">${esc(fmt(total))} <small>${cur}</small></span>
        </div>
      </div>
    </section>
    ${fundCard}
    ${paydayCard}
    ${acctSection}`;

  box.querySelector(".pdr-day.active")?.scrollIntoView({ inline: "center", block: "nearest" });
}

// Transfers made in the viewed period, newest first, each with a delete.
function transferList(money) {
  const list = transfers()
    .filter((x) => periodYMOf(createdAt(x)) === viewYM)
    .sort((a, b) => createdAt(b) - createdAt(a));
  if (!list.length) return "";
  const name = (id) => esc(accountById(id)?.name || t("add.deletedAcct"));
  const rows = list.map((x) => `
    <div class="inc-row tr-row" style="--c:var(--tint)">
      <span class="ir-l"><span class="ir-ic">${icon("move")}</span>
        <span class="ir-mid"><span class="ir-name">${name(x.from)} → ${name(x.to)}</span>
          <span class="ir-sub">${esc(dayMonth(createdAt(x)))}${x.inbox ? ` · ${t("bud.trPhone")}` : ""}</span></span></span>
      <span class="ir-r"><span class="ir-amt">${money(x.amt)}</span>
        <button class="tr-del" data-tr-del="${esc(x.id)}">${t("c.delete")}</button></span>
    </div>`).join("");
  return `
    <div class="card bcard tr-card">
      <div class="bc-h"><span class="t-label-md">${t("bud.transfers")}</span>
        <span class="tag-pill"><span class="dot"></span>${list.length}</span></div>
      <div class="inc-list">${rows}</div>
    </div>`;
}

let trArmed = null, trArmTimer = null;
function deleteTransfer(btn) {
  const id = btn.dataset.trDel;
  if (trArmed !== id) {
    // First tap arms it; a second tap within a few seconds deletes.
    document.querySelectorAll(".tr-del.armed").forEach((b) => { b.classList.remove("armed"); b.textContent = t("c.delete"); });
    trArmed = id;
    btn.classList.add("armed");
    btn.textContent = t("c.sure");
    clearTimeout(trArmTimer);
    trArmTimer = setTimeout(() => { trArmed = null; btn.classList.remove("armed"); btn.textContent = t("c.delete"); }, 2600);
    return;
  }
  trArmed = null;
  clearTimeout(trArmTimer);
  const list = transfers();
  const idx = list.findIndex((x) => x.id === id);
  if (idx === -1) return;
  const [gone] = list.splice(idx, 1);
  persist();
  renderAll();
  toast(t("bud.trRemoved"), {
    action: t("c.undo"),
    onAction() { transfers().splice(Math.min(idx, transfers().length), 0, gone); persist(); renderAll(); },
  });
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
  if (!accountById(incAcct)) incAcct = (defaultAccount() || list[0]).id;
  $("#inc-accts").innerHTML = list.map((a) => chip(a.id, a.name, a.icon, a.color, incAcct === a.id)).join("");
  const a = incAcct && accountById(incAcct);
  $("#inc-acct-label").textContent = a ? t("inc.adds", { a: a.name }) : t("inc.noChange");
}

function renderSuggestions() {
  const taken = new Set(incomeOf(viewYM).map((x) => x.source.toLowerCase()));
  const cur = $("#inc-source").value.trim().toLowerCase();
  $("#inc-suggest").innerHTML = t("inc.suggest").filter((s) => !taken.has(s.toLowerCase()) || s.toLowerCase() === cur)
    .map((s) => `<button class="cchip${s.toLowerCase() === cur ? " active" : ""}" data-sugg="${s}">${s}</button>`).join("");
}

export function openIncomeSheet(id = null) {
  const income = incomeOf(viewYM);
  const x = id ? income.find((i) => i.id === id) : null;
  editingIncomeId = x ? x.id : null;
  $("#inc-source").value = x ? x.source : "";
  incAcct = x ? x.acct || null : defaultAccount()?.id || null;
  pads.inc = x ? String(x.amt % 1 === 0 ? x.amt : x.amt.toFixed(2)) : "";
  $("#inc-title").textContent = t(x ? "inc.edit" : "inc.title");
  $("#inc-save-label").textContent = t(x ? "c.save" : "inc.add");
  $("#inc-sub").textContent = t("inc.sub", { m: monthLabel(viewYM) });
  const del = $("#btn-del-income");
  del.hidden = !x;
  del.classList.remove("armed");
  del.textContent = t("c.delete");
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
  const edited = editingIncomeId && list.find((i) => i.id === editingIncomeId);
  if (edited && edited.carry) fundCarry(edited);
  persist();
  closeSheets();
  renderAll();
  const into = incAcct && accountById(incAcct);
  const intoBal = into ? accountBalance(into) : null;
  toast(t("inc.saved", { s: source, edited: !!editingIncomeId, a: `${fmt(budgetOf(viewYM) || 0)} ${state.currency}` }) +
    (intoBal !== null ? t("inc.nowIn", { n: into.name, a: `${fmt(intoBal)} ${state.currency}` }) : ""));
}

function deleteIncome() {
  const b = $("#btn-del-income");
  if (!b.classList.contains("armed")) {
    b.classList.add("armed");
    b.textContent = t("c.sure");
    clearTimeout(delArmTimer);
    delArmTimer = setTimeout(() => { b.classList.remove("armed"); b.textContent = t("c.delete"); }, 2600);
    return;
  }
  const before = incomeOf(viewYM).map((x) => ({ ...x }));
  const ym = viewYM;
  setIncome(ym, before.filter((x) => x.id !== editingIncomeId));
  persist();
  closeSheets();
  renderAll();
  toast(t("inc.removed"), {
    action: t("c.undo"),
    onAction() { setIncome(ym, before); persist(); renderAll(); },
  });
}

// A carried-over entry lands in its account, but the leftover is normally
// already in there, so it only adds what's missing: just enough for the
// account to hold the carried amount. Returns the amount added.
function fundCarry(entry) {
  const a = accountById(entry.acct);
  if (!a) { delete entry.dep; return 0; }
  entry.dep = 0;
  const bal = accountBalance(a);
  if (bal === null) {
    // Untracked account: start tracking it with the carried amount.
    a.opening = entry.amt;
    a.openingTs = Date.now();
    return entry.amt;
  }
  entry.dep = Math.max(0, round2(entry.amt - bal));
  return entry.dep;
}

function carryOver(amount) {
  const prevYM = shiftYM(viewYM, -1);
  const def = defaultAccount();
  const list = incomeOf(viewYM).map((x) => ({ ...x, id: x.id === "legacy" ? uid() : x.id }));
  const entry = { id: uid(), source: t("inc.carrySource", { m: monthShort(prevYM) }), amt: round2(amount), carry: prevYM, ...(def ? { acct: def.id } : {}) };
  list.push(entry);
  setIncome(viewYM, list);
  const added = def ? fundCarry(entry) : 0;
  persist();
  renderAll();
  const a = `${fmt(amount)} ${state.currency}`;
  toast(added > 0
    ? t("inc.carriedTop", { a, n: def.name, t: `${fmt(added)} ${state.currency}` })
    : t("inc.carried", { a }));
}
export { carryOver };

// ---------------------------------------------------------------------------
// Wiring
// ---------------------------------------------------------------------------
document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-income],[data-account],[data-pd],[data-sugg],[data-carry-in],[data-inc-acct],[data-fund-acct],[data-tr-del],[data-bud-acct]");
  if (!el) return;
  if (el.dataset.trDel) return deleteTransfer(el);
  if (el.dataset.budAcct) {
    const a = accountById(el.dataset.budAcct);
    if (!a) return;
    const list = Array.isArray(state.budgetAccts) ? state.budgetAccts : [];
    const on = !list.includes(a.id);
    state.budgetAccts = on ? [...list, a.id] : list.filter((id) => id !== a.id);
    persist();
    renderAll();
    toast(t(on ? "bud.alsoOn" : "bud.alsoOff", { a: a.name }));
    return;
  }
  if (el.dataset.fundAcct) {
    const a = accountById(el.dataset.fundAcct);
    if (!a) return;
    const clear = state.defaultAccount === a.id; // tap the active one again to unlink
    state.defaultAccount = clear ? null : a.id;
    persist();
    renderAll();
    toast(clear ? t("bud.fundCleared") : t("bud.fundSet", { a: a.name }));
    return;
  }
  if (el.dataset.incAcct) { incAcct = el.dataset.incAcct; renderIncomeAccts(); }
  else if (el.dataset.income) openIncomeSheet(el.dataset.income === "new" ? null : el.dataset.income);
  else if (el.dataset.account) openAccountSheet(el.dataset.account === "new" ? null : el.dataset.account);
  else if (el.dataset.carryIn) carryOver(Number(el.dataset.carryIn));
  else if (el.dataset.sugg) {
    $("#inc-source").value = el.dataset.sugg;
    renderSuggestions();
    updateIncomeSave();
  } else if (el.dataset.pd) {
    const n = parseInt(el.dataset.pd);
    if (n === (state.payDay || 1)) return;
    state.payDay = n;
    persist();
    setViewYM(currentPeriodYM());
    renderAll();
    toast(t("bud.paydaySet", { n }));
  }
});

$("#inc-source").addEventListener("input", () => { renderSuggestions(); updateIncomeSave(); });
$("#btn-save-income").addEventListener("click", saveIncome);
$("#btn-del-income").addEventListener("click", deleteIncome);
