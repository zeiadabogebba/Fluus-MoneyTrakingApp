import { saveLocal } from "./state.js";
import { schedulePush } from "./sync.js";

export function persist() {
  saveLocal();
  schedulePush();
}
