import { $ } from "../dom.js";
import { state } from "../state.js";
import { viewYM } from "../viewState.js";
import { monthLabel, dayKeyOf, dayMonth, periodRange } from "../utils/dates.js";
import { round2, esc, fmt } from "../utils/format.js";
import { periodStats, perDayTotals, categoryTotals, kfmt, dayDate } from "../utils/period.js";
import { icon } from "../icons.js";
import { t } from "../i18n.js";

const MAXSEG = 6;
const REST_COLOR = "var(--highest)";

function periodRangeLabel() {
  const pd = state.payDay || 1;
  if (pd === 1) return monthLabel(viewYM);
  return periodRange(viewYM, pd);
}

function paceCard(st, cats) {
  const cur = esc(state.currency);
  const { spent, m } = st;
  const top = cats[0];
  const topShare = Math.round((top.amt / spent) * 100);
  const todaySpent = m.tx.filter((t) => dayKeyOf(t.ts) === dayKeyOf(Date.now())).reduce((s, t) => s + t.amt, 0);
  const projEnd = st.hasStart ? Math.round(st.budget - st.avg * st.totalDays) : null;
  const gapPct = st.hasStart && st.idealSpent > 0 ? Math.round(Math.abs(1 - spent / st.idealSpent) * 100) : 0;

  const money = (v) => `${esc(fmt(v))} ${cur}`;
  const TONE = { over: " warn", overspent: " bad" };
  const ICON = { under: "thumb", on: "scale", over: "trend-up", overspent: "alert", closed: "check", none: "sparkles" };
  const key = ["under", "on", "over", "overspent", "closed"].includes(st.pace) ? st.pace : "none";
  let tone = TONE[key] || "";
  let body;
  switch (key) {
    case "under": body = t("an.body.under", { gap: gapPct, day: st.dayOfPeriod, a: money(projEnd) }); break;
    case "on":
      body = t("an.body.on", { avg: money(st.avg) }) + (projEnd < 0 ? t("an.body.onOver", { a: money(-projEnd) }) : t("an.body.onEnd", { a: money(projEnd) }));
      if (projEnd < 0) tone = " warn";
      break;
    case "over": body = t("an.body.over", { gap: gapPct, a: money(projEnd) }); break;
    case "overspent": body = t("an.body.overspent", { a: money(-st.rem) }); break;
    case "closed": body = t("an.body.closed", { s: money(spent), r: money(st.rem) }); break;
    default: body = t("an.body.none", { s: money(spent) });
  }
  if (st.isCurrent && todaySpent === 0 && new Date().getHours() >= 18) body += t("an.body.zeroToday");
  else if (topShare >= 30 && st.pace !== "overspent") body += t("an.body.top", { n: esc(top.name), p: topShare });

  return `
    <div class="pace${tone}">
      <div class="pace-body">
        <div class="pace-tags"><span class="label">${t("an.pace")}</span><span class="pace-chip"><span class="dot"></span>${t("an.chip." + key)}</span></div>
        <p class="pace-head">${t("an.head." + key)}</p>
        <p>${body}</p>
      </div>
      <span class="pace-ic">${icon(ICON[key])}</span>
    </div>`;
}

function chartPanel(st) {
  const cur = esc(state.currency);
  let bars = "", axis = "", pill = "";
  const title = t("an.daily");

  const perDay = perDayTotals(viewYM, st);
  const max = Math.max(...perDay, 1);
  const todayIdx = st.isCurrent ? st.dayOfPeriod - 1 : -1;
  const spikes = perDay
    .map((v, i) => ({ v, i }))
    .filter((d) => d.v > st.avg * 2 && d.i !== todayIdx)
    .sort((a, b) => b.v - a.v)
    .slice(0, 2)
    .map((d) => d.i);
  for (let i = 0; i < st.totalDays; i++) {
    const v = perDay[i];
    const h = v === 0 ? 2 : Math.max(5, (v / max) * 100);
    const cls = i === todayIdx ? "b-today" : st.isCurrent && i > todayIdx ? "b-future" : spikes.includes(i) ? "b-spike" : v === 0 ? "b-zero" : "";
    const d = dayDate(st.pStart, i);
    bars += `<button class="bar-col" data-bar-day="${i}" aria-label="${dayMonth(d)}: ${fmt(v)} ${cur}">
      ${spikes.includes(i) && !(spikes.some((j) => Math.abs(j - i) <= 2 && perDay[j] > v)) ? `<span class="bar-tag">${kfmt(v)}</span>` : ""}
      <span class="bar ${cls}" style="height:${h}%; animation-delay:${Math.min(i * 12, 320)}ms"></span>
      ${i === todayIdx ? `<span class="bar-today-dot"></span>` : ""}
    </button>`;
  }
  const ax = (i) => dayMonth(dayDate(st.pStart, i));
  const sp = [...spikes].sort((a, b) => a - b);
  const spikeTxt = sp.length ? `<span class="ax-spike">${t("an.spike", { d: sp.map((i) => dayDate(st.pStart, i).getDate()).join("-") })}</span>` : "";
  const mid = Math.floor(st.totalDays / 2);
  axis = `<span>${ax(0)}</span>${spikeTxt}<span>${ax(mid)}</span>${st.isCurrent ? `<span class="ax-today">${t("an.axToday", { d: dayDate(st.pStart, todayIdx).getDate() })}</span>` : `<span>${ax(st.totalDays - 1)}</span>`}`;
  if (st.isCurrent) pill = `<span class="today-pill"><span class="dot"></span>${t("an.dayPill", { n: st.dayOfPeriod })}</span>`;

  return `
    <div class="card panel">
      <div class="panel-h">
        <div><h2>${title}</h2><p>${esc(periodRangeLabel())}</p></div>
        ${pill}
      </div>
      <div class="chart">
        <div class="bars">${bars}</div>
        <div class="axis">${axis}</div>
      </div>
    </div>`;
}

export function renderInsights() {
  const box = $("#insights");
  const st = periodStats(viewYM);
  const { m, spent } = st;
  const cur = esc(state.currency);

  const header = `
    <div class="an-bar">
      <button class="export-btn" data-act="export">${icon("download")}${t("an.export")}</button>
    </div>`;

  const footer = `
    <div class="note-card">
      <div class="nc-l">
        <span class="nc-ic">${icon("ledger")}</span>
        <div><p>${t("an.ledger")}</p><p>${t("an.ledgerSub")}</p></div>
      </div>
      ${icon("check")}
    </div>`;

  if (m.tx.length === 0) {
    box.innerHTML = header + `
      <div class="card empty">
        <span class="e-icon">${icon("chart")}</span>
        <div class="e-title">${t("an.noData")}</div>
        <div class="e-sub">${st.hasStart ? t("an.fresh", { a: `${esc(fmt(st.budget))} ${cur}` }) : t("an.logFew")}</div>
      </div>` + footer;
    return;
  }

  const cats = categoryTotals(m);
  const top = cats[0];

  let fourth;
  if (st.isCurrent && st.hasStart && st.dayOfPeriod >= 3) {
    const proj = Math.round(st.avg * st.totalDays);
    const under = proj <= st.budget;
    fourth = `<div class="card metric"><span class="label">${t("an.projected")}</span>
      <div><div class="m-val"><span class="t-num">${esc(fmt(proj))}</span><small>${cur}</small></div>
      <p class="m-sub ${under ? "good" : "bad"}">${t(under ? "an.underCap" : "an.overCap", { a: esc(fmt(st.budget)) })}</p></div></div>`;
  } else if (!st.isCurrent && st.rem !== null) {
    fourth = `<div class="card metric"><span class="label">${t("an.ended")}</span>
      <div><div class="m-val"><span class="t-num">${esc(fmt(st.rem))}</span><small>${cur}</small></div>
      <p class="m-sub ${st.rem >= 0 ? "good" : "bad"}">${t("an.final")}</p></div></div>`;
  } else {
    fourth = `<div class="card metric"><span class="label">${t("an.cats")}</span>
      <div><div class="m-val"><span class="t-num">${cats.length}</span></div>
      <p class="m-sub">${t("an.inUse")}</p></div></div>`;
  }

  const metrics = `
    <div class="metrics">
      <div class="card metric"><span class="label">${t("an.total")}</span>
        <div><div class="m-val"><span class="t-num">${esc(fmt(spent))}</span><small>${cur}</small></div>
        <p class="m-sub">${t("an.nTx", { n: m.tx.length })}</p></div></div>
      <div class="card metric"><span class="label">${t("an.avg")}</span>
        <div><div class="m-val"><span class="t-num">${esc(fmt(st.avg))}</span><small>${cur}</small></div>
        <p class="m-sub">${t("an.overDays", { n: st.dayOfPeriod })}</p></div></div>
      <div class="card metric"><span class="label">${t("an.top")}</span>
        <div><div class="m-val"><span class="t-num">${esc(fmt(top.amt))}</span><small>${cur}</small></div>
        <p class="m-sub">${t("an.share", { n: esc(top.name), p: Math.round((top.amt / spent) * 100) })}</p></div></div>
      ${fourth}
    </div>`;

  const segs = cats.slice(0, MAXSEG);
  const restAmt = cats.slice(MAXSEG).reduce((s, c) => s + c.amt, 0);
  const restN = cats.slice(MAXSEG).reduce((s, c) => s + c.n, 0);
  const strip = segs.map((c, i) => `<i style="width:${(c.amt / spent) * 100}%; background:${c.color}; animation-delay:${i * 50}ms"></i>`).join("")
    + (restAmt > 0 ? `<i style="width:${(restAmt / spent) * 100}%; background:${REST_COLOR}"></i>` : "");
  if (restAmt > 0) segs.push({ name: t("an.restName"), icon: "more", color: "var(--on-variant)", amt: restAmt, n: restN, rest: true });
  const rows = segs.map((c, i) => `
    <button class="rank-row" style="--c:${c.color}" data-leg="${c.rest ? "__rest__" : esc(c.name)}">
      <span class="rr-top">
        <span class="rr-l"><span class="rr-ic">${icon(c.icon)}</span>
          <span style="min-width:0"><span class="rr-name" style="display:block">${esc(c.name)}</span><span class="rr-sub">${t("an.nTx", { n: c.n })}</span></span></span>
        <span class="rr-r"><span class="rr-amt" style="display:block">${esc(fmt(c.amt))} <small>${cur}</small></span><span class="rr-sub">${Math.round((c.amt / spent) * 100)}%</span></span>
      </span>
      <span class="rr-track"><i style="width:${Math.round((c.amt / spent) * 100)}%; animation-delay:${i * 50}ms"></i></span>
    </button>`).join("");

  const ranked = `
    <div class="card panel">
      <div class="panel-h">
        <div><h2>${t("an.where")}</h2><p>${t("an.whereSub")}</p></div>
        <span class="cat-count">${t("an.catCount", { n: cats.length })}</span>
      </div>
      <div class="segbar solid">${strip}</div>
      <div class="rank">${rows}</div>
    </div>`;

  box.innerHTML = header + paceCard(st, cats) + metrics + chartPanel(st) + ranked + footer;
}
