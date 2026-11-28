export const PALETTE = ["#e26f54", "#45dfa4", "#f9bd22", "#7cc4ff", "#ff9b7c", "#c9a7ff", "#68fcbf", "#ffb4a3", "#d4e157", "#94a3b8"];

export const ICONS = ["cookie", "sparkles", "utensils", "car", "coffee", "zap", "cart", "cup-soda", "pizza", "cigarette", "fuel", "gamepad", "film", "gift", "pill", "dumbbell", "shirt", "scissors", "smartphone", "laptop", "grad-cap", "home", "cat", "plane", "receipt", "banknote", "gem", "wallet"];

export const icon = (id, cls = "") => `<svg class="ic${cls ? " " + cls : ""}" aria-hidden="true"><use href="#i-${id}"/></svg>`;
