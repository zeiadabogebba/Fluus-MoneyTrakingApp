import { $ } from "../dom.js";
import { state, accountById } from "../state.js";
import { esc, fmt, round2 } from "../utils/format.js";
import { dayLabelOf, timeOf } from "../utils/dates.js";
import { icon } from "../icons.js";
import { toast } from "../ui/toast.js";
import { openSheet, closeSheets } from "../ui/sheets.js";
import { t as tr } from "../i18n.js";

// Transactions the iPhone Shortcut saved but never got an answer for, because
// its pop-up was closed, replaced by another one, or the phone was locked.
// They wait here as a stack, in the order they arrived, until answered.
let queue = [];
let answer = null; // async (row, change) => "ok" | "gone" | "error"
let shownId = null;
let picked = null;
let busy = false;

const TWIN_MS = 30 * 60000;
const sheet = $("#sheet-pending");

function choices(r) {
  const list = [];
  if (r.dir === "in") {
    list.push({ label: tr("pend.income"), icon: "income", change: { kind: "income" } });
    for (const c of Array.isArray(r.cands) ? r.cands : []) list.push({ label: c.label, change: { kind: "refund", ref_tx: c.id } });
  } else {
    for (const c of state.categories) list.push({ label: c.name, icon: c.icon, color: c.color, change: { kind: "spend", category: c.name } });
  }
  const other = accountById(r.to_acct);
  if (other && accountById(r.acct)) {
    list.push({
      label: tr(r.dir === "in" ? "pend.from" : "pend.to", { a: other.name }),
      icon: "move",
      // Money arriving here came from the other account: swap the sides.
      change: { kind: "transfer", ...(r.dir === "in" ? { acct: r.to_acct, to_acct: r.acct } : {}) },
    });
  }
  return list;
}

const amount = () => {
  const n = Number($("#pend-amt").value.replace(/[,\s]/g, ""));
  return Number.isFinite(n) && n > 0 ? round2(n) : 0;
};

function renderChoices() {
  $("#pend-choices").innerHTML = choices(queue[0]).map((c, i) =>
    `<button class="cchip${picked === i ? " active" : ""}" style="--c:${esc(c.color || "var(--tint)")}" data-pend="${i}">${c.icon ? icon(c.icon) : ""}<span>${esc(c.label)}</span></button>`).join("");
  updateSave();
}

function updateSave() {
  $("#btn-save-pend").disabled = busy || picked === null || !amount();
  $("#btn-skip-pend").disabled = busy;
}

function render() {
  const r = queue[0];
  const ts = Date.parse(r.created_at);
  const a = accountById(r.acct);
  const card = $("#pend-card");
  card.dataset.behind = String(Math.min(2, queue.length - 1));
  $("#pend-count").textContent = queue.length > 1 ? tr("pend.more", { n: queue.length }) : "";
  // Same transaction still on top: keep what's been typed or picked so far.
  if (shownId === r.id) return;
  shownId = r.id;
  picked = null;
  card.innerHTML = `
    <span class="pc-top"><b>${esc(a ? a.name : "")} ${r.dir === "in" ? "←" : "→"} ${esc(r.note || "")}</b>
      <span class="label">${dayLabelOf(ts)}, ${timeOf(ts)}</span></span>
    <span class="pc-amt">${r.dir === "in" ? "+" : "-"}${esc(fmt(r.amount))} <small>${esc(state.currency)}</small></span>`;
  $("#pend-amt").value = String(Number(r.amount));
  $("#pend-note").value = r.note || "";
  renderChoices();
  $("#pend-choices").scrollLeft = 0;
}

// Called after every sync with the unanswered rows, oldest first.
export function showPending(rows, onAnswer) {
  if (busy) return;
  queue = rows;
  answer = onAnswer;
  const mine = sheet.classList.contains("open");
  if (!queue.length) {
    shownId = null;
    if (mine) closeSheets();
    return;
  }
  render();
  // Don't take over another sheet that's in use; the next sync asks again.
  if (!mine && !document.querySelector(".sheet.open")) openSheet("#sheet-pending");
}

async function submit(change) {
  const r = queue[0];
  if (!r || busy) return;
  busy = true;
  updateSave();
  let res = "error";
  try {
    res = await answer(r, change);
    if (res === "ok" && change.kind === "transfer") {
      // A transfer between your own accounts sends two messages; drop the twin.
      const twin = queue.find((x) => x.id !== r.id && x.dir !== r.dir && x.acct === r.to_acct &&
        Number(x.amount) === Number(r.amount) && Math.abs(Date.parse(x.created_at) - Date.parse(r.created_at)) < TWIN_MS);
      if (twin && (await answer(twin, { status: "skipped" })) !== "error") queue = queue.filter((x) => x.id !== twin.id);
    }
  } catch {}
  busy = false;
  if (res === "error") {
    toast(tr("pend.err"));
    updateSave();
    return;
  }
  queue = queue.filter((x) => x.id !== r.id);
  if (queue.length) render();
  else {
    shownId = null;
    if (sheet.classList.contains("open")) closeSheets();
  }
}

$("#pend-choices").addEventListener("click", (e) => {
  const el = e.target.closest("[data-pend]");
  if (!el || busy) return;
  picked = Number(el.dataset.pend);
  $("#pend-choices").querySelectorAll("[data-pend]").forEach((b) => b.classList.toggle("active", b === el));
  updateSave();
});
$("#pend-amt").addEventListener("input", updateSave);
$("#btn-skip-pend").addEventListener("click", () => submit({ status: "skipped" }));
$("#btn-save-pend").addEventListener("click", () => {
  const c = queue[0] && choices(queue[0])[picked];
  if (!c || !amount()) return;
  submit({ status: "ready", ...c.change, amount: amount(), note: $("#pend-note").value.trim() || queue[0].note });
});
