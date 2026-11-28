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
    note.textContent = "Zawed mafateeh Supabase fe config.js 3ashan el backup w el sync yeshta8alo.";
    return;
  }
  $("#sync-out").hidden = !!cloudUser;
  $("#sync-in").hidden = !cloudUser;
  note.textContent = cloudUser
    ? `Da5el be ${cloudUser.email}`
    : "Od5ol be code 3al email 3ashan te3mel backup w sync ben agheztak.";
}

export function schedulePush() {
  if (!sb || !cloudUser) return;
  clearTimeout(pushTimer);
  pushTimer = setTimeout(cloudPush, 1500);
}

async function cloudPush() {
  if (!sb || !cloudUser) return false;
  setSyncMsg("Ba3mel sync…");
  const { error } = await sb
    .from("app_state")
    .upsert({ user_id: cloudUser.id, data: state, updated_at: new Date().toISOString() });
  if (error) {
    setSyncMsg(navigator.onLine ? "El sync fesel — hay7awel tany ma3 awel ta8yeer" : "Mafeesh net — hay3mel sync lama yerga3");
  } else {
    setSyncMsg("Et3amal sync dlwa2ty");
  }
  return !error;
}

async function cloudPull() {
  if (!sb || !cloudUser) return;
  setSyncMsg("Ba3mel sync…");
  const { data, error } = await sb.from("app_state").select("data").eq("user_id", cloudUser.id).maybeSingle();
  if (error) {
    setSyncMsg("Ma3rafnash nousal lel cloud — shaghaleen bel data el ma7aleya");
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
    setSyncMsg("Tamam — gebna a5er nos5a mn el cloud");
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
    btn.textContent = "Bab3at…";
    const { error } = await sb.auth.signInWithOtp({ email });
    btn.disabled = false;
    btn.textContent = "Ab3at code el do5ool";
    if (error) {
      toast(`Ma3rafnash neb3at el code: ${error.message}`);
      return;
    }
    $("#sync-code-row").hidden = false;
    $("#sync-code").focus();
    toast("Ba3atna el code — shouf el email");
  });

  $("#btn-verify-code").addEventListener("click", async () => {
    const email = $("#sync-email").value.trim();
    const code = $("#sync-code").value.trim();
    if (!email || !code) return;
    const { error } = await sb.auth.verifyOtp({ email, token: code, type: "email" });
    if (error) {
      toast("El code da mesh shaghal — garrab tany");
      return;
    }
    $("#sync-code-row").hidden = true;
    $("#sync-code").value = "";
    toast("Da5alt — ba3mel sync");
  });

  $("#btn-signout").addEventListener("click", async () => {
    clearTimeout(pushTimer);
    const pushed = await cloudPush();
    if (!pushed) {
      toast("Ma3rafnash ne3mel backup l a5er ta8yeerat — shouf el net w garrab tany");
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
    toast("5aragt — el gehaz da etmasa7. El data bta3tak amaan fel cloud.");
  });

  $("#btn-sync-now").addEventListener("click", () => cloudPull());

  window.addEventListener("online", schedulePush);
}
