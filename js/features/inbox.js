import { state, ensureMonth, incomeOf, setIncome, accountById, transfers } from "../state.js";
import { periodYMOf } from "../utils/dates.js";
import { uid, round2 } from "../utils/format.js";

// Turns inbox rows sent by the iPhone Shortcut (see supabase/phone-shortcut.sql)
// into spendings, income and transfers. Each entry keeps the row id in
// `inbox`, so a row is never applied twice even if marking it applied fails.
export function applyInbox(rows) {
  const seen = new Set();
  for (const m of Object.values(state.months)) {
    for (const t of m.tx) {
      if (t.inbox) seen.add(t.inbox);
      for (const b of t.backs || []) seen.add(b);
    }
    if (Array.isArray(m.income)) for (const x of m.income) if (x.inbox) seen.add(x.inbox);
  }
  for (const x of transfers()) if (x.inbox) seen.add(x.inbox);

  let added = 0;
  for (const r of rows) {
    if (seen.has(r.id)) continue;
    const amt = round2(Number(r.amount));
    if (!(amt > 0)) continue;
    const ts = Date.parse(r.created_at) || Date.now();
    const ym = periodYMOf(ts);
    const acct = accountById(r.acct);
    const note = r.note || "";

    if (r.kind === "spend") {
      const name = r.category || "Other";
      const cat = state.categories.find((c) => c.name.toLowerCase() === name.toLowerCase());
      ensureMonth(ym).tx.push({
        id: uid(), amt,
        name: cat ? cat.name : name, icon: cat ? cat.icon : "receipt", color: cat ? cat.color : "var(--on-variant)",
        note, ts,
        ...(acct ? { acct: acct.id, acctName: acct.name } : {}),
        inbox: r.id,
      });
    } else if (r.kind === "income") {
      const list = incomeOf(ym).map((x) => ({ ...x, id: x.id === "legacy" ? uid() : x.id }));
      list.push({ id: uid(), source: note || "InstaPay", amt, ...(acct ? { acct: acct.id } : {}), inbox: r.id });
      setIncome(ym, list);
    } else if (r.kind === "refund") {
      // Someone paid you back for a spending: take it off that spending. The
      // money arrived in r.acct, so if the spending came out of another
      // account, move the same amount across to keep both balances right.
      let found = null;
      for (const m of Object.values(state.months)) {
        found = m.tx.find((t) => t.id === r.ref_tx);
        if (found) break;
      }
      const back = found ? Math.min(amt, found.amt) : 0;
      if (back > 0) {
        if (typeof found.orig !== "number") found.orig = found.amt;
        found.amt = round2(found.amt - back);
        found.note = [found.note, `↩ ${back} ${note}`.trim()].filter(Boolean).join(" · ");
        found.backs = [...(found.backs || []), r.id];
        const paidFrom = found.acct || state.defaultAccount;
        if (acct && paidFrom && paidFrom !== acct.id && accountById(paidFrom)) {
          transfers().push({ id: uid(), from: paidFrom, to: acct.id, amt: back, inbox: r.id });
        }
      }
      // Anything beyond the spending (or a spending that's gone) is income.
      const extra = round2(amt - back);
      if (extra > 0) {
        const list = incomeOf(ym).map((x) => ({ ...x, id: x.id === "legacy" ? uid() : x.id }));
        list.push({ id: uid(), source: note || "InstaPay", amt: extra, ...(acct ? { acct: acct.id } : {}), inbox: r.id });
        setIncome(ym, list);
      }
    } else if (r.kind === "transfer") {
      if (!acct || !accountById(r.to_acct)) continue;
      transfers().push({ id: uid(), from: acct.id, to: r.to_acct, amt, inbox: r.id });
    } else continue;
    added++;
  }
  return added;
}
