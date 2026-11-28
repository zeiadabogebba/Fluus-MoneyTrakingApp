import { $ } from "../dom.js";
import { state, monthData, txAccountName } from "../state.js";
import { viewYM } from "../viewState.js";
import { dayLabelOf, timeOf } from "../utils/dates.js";
import { esc, fmt } from "../utils/format.js";
import { icon } from "../icons.js";
import { t as tr } from "../i18n.js";

export function renderLatest() {
  const box = $("#latest");
  const m = monthData(viewYM);
  if (m.tx.length === 0) { box.innerHTML = ""; box.className = ""; return; }
  const t = m.tx.reduce((a, b) => (b.ts > a.ts ? b : a));
  const cur = esc(state.currency);
  box.className = "latest";
  box.innerHTML = `
    <div class="sec-head">
      <span class="label">${tr("latest.title")}</span>
      <button class="sh-link" data-tab="history">${tr("latest.view")} ${icon("arrow-r")}</button>
    </div>
    <button class="card log-card" style="--c:${t.color}" data-tx="${t.id}" aria-label="${tr("latest.edit", { n: esc(t.note || t.name) })}">
      <span class="log-l">
        <span class="log-ic">${icon(t.icon)}</span>
        <span class="log-mid">
          <span class="log-title">${esc(t.note || t.name)}</span>
          <span class="log-meta"><span>${txAccountName(t) ? esc(t.name) + " • " : ""}${dayLabelOf(t.ts)}, ${timeOf(t.ts)}</span></span>
        </span>
      </span>
      <span class="log-r">
        <span class="log-amt">-${esc(fmt(t.amt))} <small>${cur}</small></span>
        <span class="sub">${esc(txAccountName(t) || t.name)}</span>
      </span>
    </button>`;
}
