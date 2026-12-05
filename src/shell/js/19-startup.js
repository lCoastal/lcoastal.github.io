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
  const [id, sub] = decodeURIComponent((location.hash || "").slice(1)).split("/");
  return TOOLS[id] ? [id, sub || ""] : null;
};
const ptLink = ptHashTool();
try {
  if (location.search) history.replaceState(null, "", location.pathname + location.hash);
} catch (e) {}
// otherwise a refresh stays on the page you were on; opening the site fresh starts on My setup
let ptReload = false;
try {
  const nv = performance.getEntriesByType("navigation")[0];
  ptReload = nv ? nv.type === "reload" : performance.navigation && performance.navigation.type === 1;
} catch (e) {}
let ptLast = "";
try {
  ptLast = localStorage.getItem("pt-tool") || "";
} catch (e) {}
if (ptLink) ptLink[1] ? openHubTab(ptLink[0], ptLink[1]) : show(ptLink[0]);
else show(ptReload && TOOLS[ptLast] ? ptLast : "calc");
window.addEventListener("hashchange", () => {
  const t = ptHashTool();
  if (t) t[1] ? openHubTab(t[0], t[1]) : show(t[0]);
});
