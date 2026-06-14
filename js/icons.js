export const PALETTE = ["#34d399", "#22d3ee", "#f472b6", "#facc15", "#94a3b8", "#2dd4bf", "#c084fc", "#fb923c", "#a3e635", "#38bdf8"];

export const ICONS = ["cookie", "sparkles", "utensils", "car", "coffee", "zap", "cart", "cup-soda", "pizza", "cigarette", "fuel", "gamepad", "film", "gift", "pill", "dumbbell", "shirt", "scissors", "smartphone", "laptop", "grad-cap", "home", "cat", "plane", "receipt", "banknote", "gem", "wallet"];

export const icon = (id, cls = "") => `<svg class="ic${cls ? " " + cls : ""}" aria-hidden="true"><use href="#i-${id}"/></svg>`;
