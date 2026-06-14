export const NF = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });
export const fmt = (n) => NF.format(Math.round((Number(n) + Number.EPSILON) * 100) / 100);

export const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

export const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
  );
