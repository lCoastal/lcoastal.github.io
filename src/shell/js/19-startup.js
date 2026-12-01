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
// the site always opens on My setup; old tool links (#odds) and shared links (?b=, ?comparison=) open it too
try {
  if (location.search || location.hash) history.replaceState(null, "", location.pathname);
} catch (e) {}
show("calc");
// a tool that sets location.hash to another tool's id opens that tool
window.addEventListener("hashchange", () => {
  const id = location.hash.slice(1);
  if (TOOLS[id]) show(id);
  try {
    history.replaceState(null, "", location.pathname);
  } catch (e) {}
});
