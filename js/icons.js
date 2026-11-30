export const PALETTE = ["#cd704f", "#546252", "#1b2421", "#57605d", "#b08a3e", "#6b7f99", "#8a5a83", "#3f7a6a", "#a3543b", "#737876"];

// Category icon ids (stored in user data) — kept stable for backwards compatibility.
export const ICONS = ["cookie", "sparkles", "utensils", "car", "coffee", "zap", "cart", "cup-soda", "pizza", "cigarette", "fuel", "gamepad", "film", "gift", "pill", "dumbbell", "shirt", "scissors", "smartphone", "laptop", "grad-cap", "home", "cat", "plane", "receipt", "banknote", "gem", "wallet"];

// Spending-account icon ids
export const ACCT_ICONS = ["banknote", "card", "bank", "zap", "smartphone", "wallet", "savings", "gem"];

// id -> Material Symbols Outlined ligature
const MS = {
  cookie: "cookie", sparkles: "auto_awesome", utensils: "restaurant", car: "local_taxi", coffee: "local_cafe",
  zap: "bolt", cart: "shopping_cart", "cup-soda": "local_drink", pizza: "local_pizza", cigarette: "smoking_rooms",
  fuel: "local_gas_station", gamepad: "sports_esports", film: "movie", gift: "redeem", pill: "medication",
  dumbbell: "fitness_center", shirt: "checkroom", scissors: "content_cut", smartphone: "smartphone", laptop: "laptop",
  "grad-cap": "school", home: "home", cat: "pets", plane: "flight", receipt: "receipt_long", banknote: "payments",
  gem: "diamond", wallet: "account_balance_wallet",
  // UI
  plus: "add", x: "close", sun: "wb_sunny", alert: "warning", "trend-up": "trending_up", "trend-down": "trending_down",
  scale: "balance", sprout: "eco", search: "search", tag: "sell", "chev-l": "chevron_left", "chev-r": "chevron_right",
  "arrow-r": "arrow_forward", check: "verified", user: "person", chart: "bar_chart", pie: "pie_chart", pen: "edit_note",
  backspace: "backspace", download: "file_download", upload: "upload", thumb: "thumb_up", more: "more_horiz",
  ledger: "history_edu", edit: "edit",
  card: "credit_card", bank: "account_balance", savings: "savings", income: "south_west", star: "star",
  chevron: "chevron_right", move: "swap_horiz",
};

// Arrows/chevrons that should point the other way in right-to-left layouts
const DIRECTIONAL = new Set(["arrow-r", "chevron", "chev-l", "chev-r"]);

export const icon = (id, cls = "") => {
  const c = ["ms", cls, DIRECTIONAL.has(id) ? "dir-icon" : ""].filter(Boolean).join(" ");
  return `<span class="${c}" aria-hidden="true">${MS[id] || id}</span>`;
};
