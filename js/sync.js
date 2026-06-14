import { $ } from "./dom.js";
import { state, setState, freshState, LS_KEY } from "./state.js";
import { toast } from "./ui/toast.js";
import { closeSheets } from "./ui/sheets.js";
import { renderAll } from "./render/shell.js";
import { setFilterCat } from "./render/history.js";
import { resetRemainingAnimation } from "./render/hero.js";
import { resetManageMode } from "./render/chips.js";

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

export function renderSyncUI() {
  const note = $("#sync-note");
  if (!sb) {
    $("#sync-out").hidden = true;
    $("#sync-in").hidden = true;
    note.textContent = "Add your Supabase keys in config.js to enable backup & multi-device sync.";
    return;
  }
  $("#sync-out").hidden = !!cloudUser;
  $("#sync-in").hidden = !cloudUser;
  note.textContent = cloudUser
    ? `Signed in as ${cloudUser.email}`
    : "Sign in with an email code to back up & sync across devices.";
}

export function schedulePush() {
  if (!sb || !cloudUser) return;
  clearTimeout(pushTimer);
  pushTimer = setTimeout(cloudPush, 1500);
}

async function cloudPush() {
  if (!sb || !cloudUser) return false;
  setSyncMsg("Syncing…");
  const { error } = await sb
    .from("app_state")
    .upsert({ user_id: cloudUser.id, data: state, updated_at: new Date().toISOString() });
  if (error) {
    setSyncMsg(navigator.onLine ? "Sync failed — will retry on next change" : "Offline — will sync when back online");
  } else {
    setSyncMsg("Synced just now");
  }
  return !error;
}

async function cloudPull() {
  if (!sb || !cloudUser) return;
  setSyncMsg("Syncing…");
  const { data, error } = await sb.from("app_state").select("data").eq("user_id", cloudUser.id).maybeSingle();
  if (error) {
    setSyncMsg("Couldn't reach the cloud — using local data");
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
    setSyncMsg("Synced — loaded latest from cloud");
  } else {
    cloudPush();
  }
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
    btn.textContent = "Sending…";
    const { error } = await sb.auth.signInWithOtp({ email });
    btn.disabled = false;
    btn.textContent = "Send sign-in code";
    if (error) {
      toast(`Couldn't send code: ${error.message}`);
      return;
    }
    $("#sync-code-row").hidden = false;
    $("#sync-code").focus();
    toast("Code sent — check your email");
  });

  $("#btn-verify-code").addEventListener("click", async () => {
    const email = $("#sync-email").value.trim();
    const code = $("#sync-code").value.trim();
    if (!email || !code) return;
    const { error } = await sb.auth.verifyOtp({ email, token: code, type: "email" });
    if (error) {
      toast("That code didn't work — try again");
      return;
    }
    $("#sync-code-row").hidden = true;
    $("#sync-code").value = "";
    toast("Signed in — syncing");
  });

  $("#btn-signout").addEventListener("click", async () => {
    clearTimeout(pushTimer);
    const pushed = await cloudPush();
    if (!pushed) {
      toast("Couldn't back up your latest changes — check your connection and try again");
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
    toast("Signed out — this device was wiped. Your data is safe in the cloud.");
  });

  $("#btn-sync-now").addEventListener("click", () => cloudPull());

  window.addEventListener("online", schedulePush);
}
