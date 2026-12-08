import { $ } from "./dom.js";
import { state, setState, freshState, LS_KEY } from "./state.js";
import { toast } from "./ui/toast.js";
import { closeSheets } from "./ui/sheets.js";
import { renderAll } from "./render/shell.js";
import { setFilterCat } from "./render/history.js";
import { resetRemainingAnimation } from "./render/hero.js";
import { resetManageMode } from "./render/chips.js";
import { t as tr } from "./i18n.js";
import { applyInbox } from "./features/inbox.js";
import { showPending } from "./features/pending.js";
import { saveLocal } from "./state.js";
import { persist } from "./persist.js";

const SUPA = window.FLUUS_SUPABASE || {};
const sb =
  window.supabase && typeof SUPA.url === "string" && SUPA.url.startsWith("https://") && !SUPA.url.includes("YOUR-")
    ? window.supabase.createClient(SUPA.url, SUPA.anonKey)
    : null;

let cloudUser = null;
let pushTimer = null;

function setSyncMsg(msg) {
  const el = $("#sync-status");
  if (el) el.textContent = msg;
}

// iPhone Shortcut switches. Off unless the user turns it on; the setting
// syncs with the rest of the data, and Supabase checks it too, so a Shortcut
// sending messages while it's off is ignored.
export const phone = () => state.phone || { on: false, cib: false, telda: false };

function renderShortcutUI() {
  const p = phone();
  const set = (id, on) => {
    const el = $(id);
    el.classList.toggle("on", on);
    el.setAttribute("aria-checked", String(on));
  };
  set("#short-on", p.on);
  set("#short-cib", p.on && p.cib);
  set("#short-telda", p.on && p.telda);
  $("#short-box").hidden = !p.on;
  if (!p.on) $("#short-key-row").hidden = true;
}

function setPhone(change) {
  state.phone = { ...phone(), ...change };
  persist();
  renderShortcutUI();
}

export function renderSyncUI() {
  renderShortcutUI();
  const note = $("#sync-note");
  if (!sb) {
    $("#sync-out").hidden = true;
    $("#sync-in").hidden = true;
    note.textContent = tr("sync.noKeys");
    return;
  }
  $("#sync-out").hidden = !!cloudUser;
  $("#sync-in").hidden = !cloudUser;
  note.textContent = cloudUser
    ? tr("sync.signedInAs", { e: cloudUser.email })
    : tr("sync.hint");
}

export function schedulePush() {
  if (!sb || !cloudUser) return;
  clearTimeout(pushTimer);
  pushTimer = setTimeout(cloudPush, 1500);
}

async function cloudPush() {
  if (!sb || !cloudUser) return false;
  setSyncMsg(tr("sync.syncing"));
  const { error } = await sb
    .from("app_state")
    .upsert({ user_id: cloudUser.id, data: state, updated_at: new Date().toISOString() });
  if (error) {
    setSyncMsg(navigator.onLine ? tr("sync.failed") : tr("sync.offline"));
  } else {
    setSyncMsg(tr("sync.done"));
  }
  return !error;
}

// Spendings, income and transfers the iPhone Shortcut left in the inbox.
// Runs after the cloud copy is loaded so they land on the latest data.
async function pullInbox() {
  if (!sb || !cloudUser || !phone().on) return;
  const { data, error } = await sb.from("inbox").select("*").eq("status", "ready").order("created_at");
  if (error || !data || !data.length) return;
  const added = applyInbox(data);
  saveLocal();
  await cloudPush();
  await sb.from("inbox").update({ status: "applied", applied_at: new Date().toISOString() }).in("id", data.map((r) => r.id));
  // Old rows are only kept to spot repeats and transfer twins.
  const old = new Date(Date.now() - 14 * 86400000).toISOString();
  await sb.from("inbox").delete().in("status", ["applied", "skipped"]).lt("created_at", old);
  if (added) {
    renderAll();
    toast(tr("inbox.added", { n: added }));
  }
}

async function cloudPull() {
  if (!sb || !cloudUser) return;
  await cloudPullState();
  await pullInbox();
  await pullPending();
}

// Rows whose pop-up on the phone was never answered, oldest first.
async function pullPending() {
  if (!sb || !cloudUser) return;
  if (!phone().on) return showPending([], answerPending);
  const { data, error } = await sb.from("inbox").select("*").eq("status", "pending").order("created_at");
  if (!error && data) showPending(data, answerPending);
}

async function answerPending(row, change) {
  // Only while still pending, in case the phone's own pop-up was answered too.
  const { data, error } = await sb.from("inbox").update(change).eq("id", row.id).eq("status", "pending").select("id");
  if (error) return "error";
  if (!data.length) return "gone";
  if (change.status === "ready") await pullInbox();
  return "ok";
}

async function cloudPullState() {
  setSyncMsg(tr("sync.syncing"));
  const { data, error } = await sb.from("app_state").select("data").eq("user_id", cloudUser.id).maybeSingle();
  if (error) {
    setSyncMsg(tr("sync.cloudErr"));
    return;
  }
  const remote = data && data.data;
  const localHasData = Object.keys(state.months).length > 0 || state.categories.length > 0;
  if (remote && (!localHasData || (remote.updatedAt || 0) > (state.updatedAt || 0))) {
    setState(remote);
    localStorage.setItem(LS_KEY, JSON.stringify(state));
    setFilterCat(null);
    resetRemainingAnimation();
    renderAll();
    setSyncMsg(tr("sync.loaded"));
  } else {
    await cloudPush();
  }
}

// ---- Phone shortcut key -----------------------------------------------------
async function showShortcutKey(renew = false) {
  if (!sb || !cloudUser) return;
  const { data, error } = await sb.rpc("fluus_key", { renew });
  if (error) {
    toast(tr("short.err"));
    return;
  }
  $("#short-key").value = data;
  $("#short-key-row").hidden = false;
}

if (sb) {
  sb.auth.getSession().then(({ data }) => {
    cloudUser = data.session ? data.session.user : null;
    renderSyncUI();
    if (cloudUser) cloudPull();
  });
  sb.auth.onAuthStateChange((_event, session) => {
    const wasId = cloudUser && cloudUser.id;
    cloudUser = session ? session.user : null;
    renderSyncUI();
    if (cloudUser && cloudUser.id !== wasId) cloudPull();
  });

  $("#btn-send-code").addEventListener("click", async () => {
    const email = $("#sync-email").value.trim();
    if (!email) return;
    const btn = $("#btn-send-code");
    btn.disabled = true;
    btn.textContent = tr("set.sending");
    const { error } = await sb.auth.signInWithOtp({ email });
    btn.disabled = false;
    btn.textContent = tr("set.sendCode");
    if (error) {
      toast(tr("sync.codeErr", { m: error.message }));
      return;
    }
    $("#sync-code-row").hidden = false;
    $("#sync-code").focus();
    toast(tr("sync.codeSent"));
  });

  $("#btn-verify-code").addEventListener("click", async () => {
    const email = $("#sync-email").value.trim();
    const code = $("#sync-code").value.trim();
    if (!email || !code) return;
    const { error } = await sb.auth.verifyOtp({ email, token: code, type: "email" });
    if (error) {
      toast(tr("sync.badCode"));
      return;
    }
    $("#sync-code-row").hidden = true;
    $("#sync-code").value = "";
    toast(tr("sync.signedIn"));
  });

  $("#btn-signout").addEventListener("click", async () => {
    clearTimeout(pushTimer);
    const pushed = await cloudPush();
    if (!pushed) {
      toast(tr("sync.backupFail"));
      return;
    }
    await sb.auth.signOut();
    setState(freshState());
    localStorage.removeItem(LS_KEY);
    setFilterCat(null);
    resetRemainingAnimation();
    resetManageMode();
    closeSheets();
    renderAll();
    toast(tr("sync.signedOut"));
  });

  $("#btn-sync-now").addEventListener("click", () => cloudPull());
  $("#short-on").addEventListener("click", () => {
    // Turning it on for the first time switches both banks on with it.
    const p = phone();
    setPhone(p.on ? { on: false } : { on: true, ...(p.cib || p.telda ? {} : { cib: true, telda: true }) });
  });
  $("#short-cib").addEventListener("click", () => setPhone({ cib: !phone().cib }));
  $("#short-telda").addEventListener("click", () => setPhone({ telda: !phone().telda }));
  $("#btn-short-key").addEventListener("click", () => showShortcutKey(false));
  $("#btn-short-renew").addEventListener("click", () => showShortcutKey(true));
  $("#btn-short-copy").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText($("#short-key").value);
      toast(tr("short.copied"));
    } catch {
      $("#short-key").select();
    }
  });

  // Coming back to the app picks up anything the phone added meanwhile.
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && cloudUser) cloudPull();
  });

  window.addEventListener("online", schedulePush);
}
