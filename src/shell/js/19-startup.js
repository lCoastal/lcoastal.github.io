function openMenu() {
  Object.values(pops).forEach((p) => (p.hidden = true));
  drawer.hidden = false;
  scrim.hidden = false;
  menuBtn.setAttribute("aria-expanded", "true");
  const c = drawer.querySelector('[aria-current="page"]') || drawer.querySelector(".nav");
  c && c.focus();
}
function closeMenu() {
  drawer.hidden = true;
  scrim.hidden = true;
  menuBtn.setAttribute("aria-expanded", "false");
  menuBtn.focus();
}
menuBtn.onclick = () => (drawer.hidden ? openMenu() : closeMenu());
document.getElementById("closeBtn").onclick = closeMenu;
scrim.onclick = closeMenu;
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !drawer.hidden) closeMenu();
});
drawRecent();
// a link to a tool (#odds, or #items/pot for a list's tab) opens that tool; shared build links (?b=, ?comparison=) aren't used any more
const ptHashTool = () => {
  let [id, sub] = decodeURIComponent((location.hash || "").slice(1)).split("/");
  if (PT_MOVED[id]) [id, sub] = PT_MOVED[id].split(":");
  return TOOLS[id] ? [id, sub || ""] : null;
};
const ptLink = ptHashTool();
try {
  if (location.search) history.replaceState(null, "", location.pathname + location.hash);
} catch (e) {}
// otherwise a refresh stays on the page you were on; opening the site fresh starts on the Build advisor
let ptReload = false;
try {
  const nv = performance.getEntriesByType("navigation")[0];
  ptReload = nv ? nv.type === "reload" : performance.navigation && performance.navigation.type === 1;
} catch (e) {}
let ptLast = "";
try {
  ptLast = localStorage.getItem("pt-tool") || "";
} catch (e) {}
if (PT_MOVED[ptLast]) ptLast = PT_MOVED[ptLast].split(":")[0];
if (ptLink) openHubTab(ptLink[0], ptLink[1]);
else show(ptReload && TOOLS[ptLast] ? ptLast : "bestbuild");
// keep a copy for offline use (sw.js, next to index.html). Only on the real site or a local test server:
// service workers need https (or localhost), and other hosts showing this page have their own rules.
try {
  if (
    "serviceWorker" in navigator &&
    (location.protocol === "https:" ||
      location.hostname === "localhost" ||
      location.hostname === "127.0.0.1") &&
    !window.hostBridge
  )
    window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
} catch (e) {}
window.addEventListener("hashchange", () => {
  const t = ptHashTool();
  if (t) openHubTab(t[0], t[1]);
});
