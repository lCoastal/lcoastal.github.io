if (false)
  LIST.forEach((t) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "nav";
    b.id = "nav-" + t.id;
    b.innerHTML = `<b>${t.name}</b><span>${t.desc}</span>`;
    b.onclick = () => {
      show(t.id);
      closeMenu();
    };
    drawer.appendChild(b);
  });
function show(id) {
  if (!TOOLS[id]) id = "start";
  Object.values(pops).forEach((p) => (p.hidden = true));
  const f = frameFor(id);
  Object.entries(frames).forEach(([k, fr]) => (fr.hidden = k !== id));
  document.getElementById("skel").hidden = !!f.dataset.ok;
  const hub = hubOf(id);
  const curSub = (tid) => {
    const h = hubOf(tid);
    const e = h && h[3].find((x) => x[0] === tid && x[2]);
    return e ? HUBSUB[tid] || e[2] : "";
  };
  const ent = GROUPS.flatMap((g) => g[4]).find((x) => x[0] === id && (!x[2] || x[2] === curSub(id)));
  document.getElementById("curName").textContent = ptPageTitle(id, ent);
  ptMarkNav(id, curSub(id));
  window.ptToolSeen && ptToolSeen(id, curSub(id));
  const gb = document.getElementById("gBtn");
  if (gb) gb.toggleAttribute("aria-current", id === "settings");
  if (gb && id === "settings") gb.setAttribute("aria-current", "page");
  // the tab strip for grouped tools
  const hb = document.getElementById("hubbar");
  if (hub) {
    const col = (GROUPS.find((g) => g[0] === hub[0]) || [])[2] || "";
    hb.style.setProperty("--hc", col);
    hb.innerHTML = hub[3]
      .filter((x) => !x[3] || SET.adv || x[0] === id)
      .map(
        ([tid, lab, sub]) =>
          `<button type="button" role="tab" data-hub="${tid}"${sub ? ` data-sub="${sub}"` : ""} aria-selected="${tid === id && (!sub || (HUBSUB[tid] || hub[3].find((x) => x[0] === tid)[2]) === sub)}">${lab}</button>`,
      )
      .join("");
    hb.hidden = false;
    const on = hb.querySelector('[aria-selected="true"]');
    if (on) on.scrollIntoView({ block: "nearest", inline: "nearest" });
  } else {
    hb.hidden = true;
    hb.innerHTML = "";
  }
  try {
    localStorage.setItem("pt-tool", id);
  } catch (e) {}
  // the Minerals page keeps one mineral across its tabs (set from Home's "Find a mineral")
  if (window.ptCurMin && ["odds", "weightrange", "mododds", "bestcap", "sizefinder"].includes(id) && f.dataset.minFor !== window.ptCurMin) {
    f.dataset.minFor = window.ptCurMin;
    callTool(id, "ptOpenFor", "mineral", window.ptCurMin);
  }
  try {
    f.contentWindow && f.contentWindow.ptRefresh && f.contentWindow.ptRefresh();
  } catch (e) {}
}
// some tabs open one part of a page (e.g. Potions and Totems are two parts of one page)
let HUBSUB = {};
// marks the current tool in the menu
function ptMarkNav(id, sub) {
  const pg = id === "settings" ? "settings" : pageOf(id, sub);
  document.querySelectorAll(".nav[data-page]").forEach((n) => {
    if (n.dataset.page === pg) n.setAttribute("aria-current", "page");
    else n.removeAttribute("aria-current");
  });
  document.querySelectorAll("[data-pnav]").forEach((n) => {
    if (n.dataset.pnav === pg) n.setAttribute("aria-current", "page");
    else n.removeAttribute("aria-current");
  });
  document.querySelectorAll(".nav[data-tool]").forEach((n) => {
    if (n.dataset.tool === id && (!n.dataset.sub || n.dataset.sub === sub)) n.setAttribute("aria-current", "page");
    else n.removeAttribute("aria-current");
  });
}
window.ptSubChanged = (tid, sub) => {
  HUBSUB[tid] = sub;
  ptMarkNav(tid, sub);
  if (frames[tid] && !frames[tid].hidden && window.ptToolSeen) ptToolSeen(tid, sub);
  const ent = GROUPS.flatMap((g) => g[4]).find((x) => x[0] === tid && x[2] === sub);
  if (ent && frames[tid] && !frames[tid].hidden) document.getElementById("curName").textContent = ptPageTitle(tid, ent);
  document
    .querySelectorAll(`#hubbar [data-hub="${tid}"][data-sub]`)
    .forEach((b) => b.setAttribute("aria-selected", String(b.dataset.sub === sub)));
};
function openHubTab(tid, sub) {
  if (sub) {
    HUBSUB[tid] = sub;
    callTool(tid, "ptOpenTab", sub);
  } else show(tid);
}
document.getElementById("hubbar").addEventListener("click", (e) => {
  const b = e.target.closest("[data-hub]");
  if (b) openHubTab(b.dataset.hub, b.dataset.sub);
});
document.getElementById("hubbar").addEventListener("keydown", (e) => {
  if (!/Arrow(Left|Right)/.test(e.key)) return;
  const bs = [...e.currentTarget.querySelectorAll("[data-hub]")];
  const i = bs.findIndex((b) => b.getAttribute("aria-selected") === "true");
  const n = bs[(i + (e.key === "ArrowRight" ? 1 : bs.length - 1)) % bs.length];
  if (n) {
    const k = n.dataset.hub,
      sb = n.dataset.sub;
    openHubTab(k, sb);
    const nb = document.querySelector(`#hubbar [data-hub="${k}"]${sb ? `[data-sub="${sb}"]` : ""}`);
    nb && nb.focus();
  }
});
document.getElementById("gBtn").onclick = () => show("settings");
// the toolkit title opens the default tool
{
  const br = document.querySelector(".brand small");
  if (br) {
    br.style.cursor = "pointer";
    br.title = "Every page";
    br.onclick = () => show("start");
    const bb = document.querySelector(".brand b");
    if (bb) { bb.style.cursor = "pointer"; bb.onclick = () => show("start"); }
  }
}
// the top bar names the page (My build, Museum…); the tab strip and the tool's title name the tool
function ptPageTitle(id, ent) {
  const pg = pageOf(id, ent && ent[2]);
  const g = GROUPS.find((x) => x[0] === pg);
  if (g && g[3]) return g[1];
  return ent ? entryName(ent) : (LIST.find((x) => x.id === id) || {}).name || "";
}
