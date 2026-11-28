import { $ } from "../dom.js";
import { state } from "../state.js";
import { uid } from "../utils/format.js";
import { ICONS, PALETTE, icon } from "../icons.js";
import { persist } from "../persist.js";
import { toast } from "../ui/toast.js";
import { openSheet, closeSheets } from "../ui/sheets.js";
import { renderAll } from "../render/shell.js";
import { openAddSheet, selectCategory } from "./addSheet.js";
import { t as tr } from "../i18n.js";

let catSheetReturnsToAdd = false;
let pickedIcon = null;

export function pickIcon(id) {
  pickedIcon = id;
  renderIconGrid();
  updateCatPreview();
}

export function openCatSheet(fromAdd) {
  catSheetReturnsToAdd = !!fromAdd;
  pickedIcon = null;
  $("#cat-name").value = "";
  renderIconGrid();
  updateCatPreview();
  openSheet("#sheet-cat");
  setTimeout(() => $("#cat-name").focus(), 380);
}

function renderIconGrid() {
  $("#emoji-grid").innerHTML = ICONS.map(
    (id) => `<button class="eg${pickedIcon === id ? " active" : ""}" data-icon-pick="${id}" aria-label="${id}">${icon(id)}</button>`
  ).join("");
}

function updateCatPreview() {
  const name = $("#cat-name").value.trim();
  const color = PALETTE[state.categories.length % PALETTE.length];
  const pv = $("#cat-preview");
  pv.style.setProperty("--c", color);
  pv.querySelector(".cp-emoji").innerHTML = icon(pickedIcon || "tag");
  pv.querySelector(".cp-name").textContent = name || tr("cat.preview");
  $("#btn-save-cat").disabled = !(name && pickedIcon);
}

function saveCat() {
  const name = $("#cat-name").value.trim();
  if (!name || !pickedIcon) return;
  if (state.categories.some((c) => c.name.toLowerCase() === name.toLowerCase())) {
    toast(tr("cat.exists"));
    return;
  }
  const cat = { id: uid(), name, icon: pickedIcon, color: PALETTE[state.categories.length % PALETTE.length] };
  state.categories.push(cat);
  persist();
  if (catSheetReturnsToAdd) {
    selectCategory(cat);
    openAddSheet({ preserve: true });
  } else {
    closeSheets();
  }
  renderAll();
  toast(tr("cat.created", { n: cat.name }));
}

$("#cat-name").addEventListener("input", updateCatPreview);
$("#btn-save-cat").addEventListener("click", saveCat);
