import { state, monthData } from "./state.js";
import { viewYM } from "./viewState.js";
import { renderGreeting, renderAll } from "./render/shell.js";
import { toast } from "./ui/toast.js";
import { t as tr, applyLang } from "./i18n.js";

import "./ui/theme.js";
import "./sync.js";
import "./features/addSheet.js";
import "./features/budget.js";
import "./features/accountSheet.js";
import "./features/moveSheet.js";
import "./features/categorySheet.js";
import "./features/settings.js";
import "./events.js";

applyLang();
renderGreeting();
renderAll();

function firstRunNudge() {
  const m = monthData(viewYM);
  if (m.start === null && m.tx.length === 0 && Object.keys(state.months).length === 0) {
    setTimeout(() => toast(tr("nudge")), 900);
  }
}
firstRunNudge();

if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
  // A new version takes over as soon as it's installed. Reload once when that
  // happens so the new files run now, not on the next open.
  const hadController = !!navigator.serviceWorker.controller;
  let reloaded = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!hadController || reloaded) return;
    reloaded = true;
    location.reload();
  });
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").then((r) => r.update()).catch(() => {});
  });
  // Check for a new version whenever the app comes back to the front.
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") navigator.serviceWorker.getRegistration().then((r) => r && r.update()).catch(() => {});
  });
}
