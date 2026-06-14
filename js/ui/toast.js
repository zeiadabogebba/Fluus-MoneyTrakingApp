import { $ } from "../dom.js";

let toastTimer = null;

export function toast(msg, opts = {}) {
  const t = $("#toast");
  $("#toast-msg").textContent = msg;
  const act = $("#toast-action");
  if (opts.action) {
    act.hidden = false;
    act.textContent = opts.action;
    act.onclick = () => { t.hidden = true; opts.onAction && opts.onAction(); };
  } else {
    act.hidden = true;
    act.onclick = null;
  }
  t.hidden = false;
  t.style.animation = "none";
  void t.offsetHeight;
  t.style.animation = "";
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, opts.ms || 4200);
}
