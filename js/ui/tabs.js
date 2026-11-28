import { $ } from "../dom.js";

const TABS = ["overview", "history", "analytics"];
const TITLES = { overview: "Overview", history: "History", analytics: "Analytics" };
const desktop = matchMedia("(min-width: 1080px)");

export let activeTab = "overview";

// On phones the three views are tabs; on desktop they sit side by side, so
// "switching" just scrolls the view into sight.
export function showTab(name, { scroll = true } = {}) {
  if (!TABS.includes(name)) return;
  activeTab = name;
  document.querySelectorAll(".view").forEach((v) => v.classList.toggle("active", v.dataset.view === name));
  document.querySelectorAll(".dock-tab[data-tab]").forEach((b) => {
    if (b.dataset.tab === name) b.setAttribute("aria-current", "page");
    else b.removeAttribute("aria-current");
  });
  $("#crumb").textContent = `// ${TITLES[name]}`;
  if (!scroll) return;
  if (desktop.matches) $(`#view-${name}`).scrollIntoView({ behavior: "smooth", block: "start" });
  else window.scrollTo(0, 0);
}

showTab("overview", { scroll: false });
