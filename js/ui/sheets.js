import { $ } from "../dom.js";

const backdrop = $("#backdrop");
backdrop.hidden = false;

export function openSheet(id) {
  closeSheets(true);
  backdrop.classList.add("show");
  $(id).classList.add("open");
}

export function closeSheets(keepBackdrop = false) {
  document.querySelectorAll(".sheet.open").forEach((s) => s.classList.remove("open"));
  if (!keepBackdrop) backdrop.classList.remove("show");
}

backdrop.addEventListener("click", () => closeSheets());
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeSheets(); });
