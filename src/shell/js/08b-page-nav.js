// the pages along the top bar (the menu button shows the same list on small screens)
function ptDrawPageNav() {
  const nav = document.getElementById("pnav");
  if (!nav) return;
  const pages = GROUPS.filter((g) => g[5] && g[0] !== "g-more");
  nav.innerHTML = pages.map(([gid, title]) => `<button type="button" data-pnav="${gid}">${title}</button>`).join("");
  if (CURNAV[0] && typeof ptMarkNav === "function") ptMarkNav(CURNAV[0], CURNAV[1]);
}
document.getElementById("pnav").addEventListener("click", (e) => {
  const b = e.target.closest("[data-pnav]");
  if (b) pageGo(b.dataset.pnav);
});
document.getElementById("advBtn").addEventListener("click", () => ptSetSetting("adv", !SET.adv));
ptDrawPageNav();
