import { NF, round2 } from "../utils/format.js";

export const pads = { add: "", bal: "" };

const renderers = {};

export function registerPad(which, renderFn) {
  renderers[which] = renderFn;
}

export function fmtBuffer(buf) {
  if (buf === "") return "0";
  const [int, dec] = buf.split(".");
  const intFmt = NF.format(Number(int || "0"));
  return dec !== undefined ? `${intFmt}.${dec}` : intFmt;
}

export const padValue = (which) => round2(parseFloat(pads[which]) || 0);

export function renderPad(which) {
  renderers[which] && renderers[which]();
}

export function padInput(which, key) {
  let buf = pads[which];
  if (key === "back") buf = buf.slice(0, -1);
  else if (key === ".") {
    if (!buf.includes(".")) buf = buf === "" ? "0." : buf + ".";
  } else {
    const [int, dec] = buf.split(".");
    if (dec !== undefined && dec.length >= 2) return;
    if (dec === undefined && int && int.length >= 7) return;
    buf = buf === "0" ? key : buf + key;
  }
  pads[which] = buf;
  renderPad(which);
}
