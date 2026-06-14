import { $ } from "../dom.js";
import { state, monthData } from "../state.js";
import { viewYM } from "../viewState.js";
import { esc, fmt } from "../utils/format.js";
import { icon } from "../icons.js";
import { persist } from "../persist.js";
import { toast } from "../ui/toast.js";

export let manageCats = false;

export function resetManageMode() {
  manageCats = false;
}

export function renderChips() {
  const m = monthData(viewYM);
  const totals = {};
  for (const t of m.tx) totals[t.name] = (totals[t.name] || 0) + t.amt;

  const manageBtn = $("#btn-manage-cats");
  if (state.categories.length === 0) manageCats = false;
  manageBtn.hidden = state.categories.length === 0;
  manageBtn.textContent = manageCats ? "done" : "manage";
  manageBtn.classList.toggle("active", manageCats);

  if (state.categories.length === 0) {
    $("#chips").innerHTML = `
      <button class="chip chip-new chip-wide" data-act="new-cat-home">
        <span class="chip-emoji">${icon("plus")}</span>
        <span class="chip-name">Create your first category</span>
      </button>`;
    return;
  }

  $("#chips").innerHTML =
    state.categories
      .map(
        (c, i) => `
      <button class="chip${manageCats ? " managing" : ""}" style="--c:${c.color}; animation-delay:${Math.min(i * 35, 280)}ms" data-chip-cat="${esc(c.name)}" aria-label="${manageCats ? `Remove ${esc(c.name)}` : esc(c.name)}">
        ${manageCats ? `<span class="chip-x">${icon("x")}</span>` : ""}
        <span class="chip-emoji">${icon(c.icon)}</span>
        <span class="chip-name">${esc(c.name)}</span>
        <span class="chip-amt">${totals[c.name] ? esc(fmt(totals[c.name])) + " " + esc(state.currency) : "·"}</span>
      </button>`
      )
      .join("") +
    (manageCats
      ? ""
      : `<button class="chip chip-new" data-act="new-cat-home">
          <span class="chip-emoji">${icon("plus")}</span>
          <span class="chip-name">new</span>
          <span class="chip-amt">category</span>
        </button>`);
}

export function removeCategory(name) {
  const idx = state.categories.findIndex((c) => c.name === name);
  if (idx === -1) return;
  const [cat] = state.categories.splice(idx, 1);
  persist();
  renderChips();
  toast(`Removed ${cat.name} — past spendings are kept`, {
    action: "UNDO",
    onAction() {
      state.categories.splice(Math.min(idx, state.categories.length), 0, cat);
      persist();
      renderChips();
    },
  });
}

$("#btn-manage-cats").addEventListener("click", () => {
  manageCats = !manageCats;
  renderChips();
});
