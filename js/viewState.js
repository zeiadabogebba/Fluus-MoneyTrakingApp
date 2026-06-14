import { currentPeriodYM } from "./utils/dates.js";

export let viewYM = currentPeriodYM();

export function setViewYM(ym) {
  viewYM = ym;
}
