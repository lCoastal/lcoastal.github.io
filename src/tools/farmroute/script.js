const byId = (id) => document.getElementById(id);
let pageState = { txt: "", got: {} };
try {
  Object.assign(pageState, JSON.parse(localStorage.getItem("pfr-s") || "{}"));
} catch (e) {}
pageState.txt = String(pageState.txt || "");
if (!pageState.got || typeof pageState.got !== "object") pageState.got = {};
const save = () => {
  try {
    localStorage.setItem("pfr-s", JSON.stringify(pageState));
  } catch (e) {}
};
const looseMin = (n) => {
  const k = n.trim().toLowerCase();
  if (MINERAL_BY_NAME[k]) return MINERAL_BY_NAME[k];
  const s = k.replace(/[^a-z0-9]/g, "");
  return s ? gameData.mins.find((m) => m.n.toLowerCase().replace(/[^a-z0-9]/g, "") === s) || null : null;
};
function parse(txt) {
  const out = [],
    bad = [];
  let any = 0;
  txt.split(/\n+/).forEach((line) => {
    line = line.trim();
    if (!line || /^total\b/i.test(line)) return;
    let body = line;
    const m = line.match(/^([A-Za-z]+)\s*:\s*(.*)$/);
    if (m && routeKit.RARS.some((r) => r.toLowerCase() === m[1].toLowerCase())) body = m[2];
    body.split(/,(?![^(]*\))/).forEach((it) => {
      it = it.trim();
      if (!it || /^empty$/i.test(it) || it === "-" || it === "—") return;
      if (/^any\b/i.test(it)) {
        any++;
        return;
      }
      const mm = it.match(/^(.*?)\s*(?:\(([^)]+)\))?\s*$/);
      const mi = looseMin(mm[1]);
      let u = (mm[2] || "None").trim();
      if (/^any\b/i.test(u)) u = "None";
      u = routeKit.MODS.find((x) => x.toLowerCase() === u.toLowerCase()) || u;
      if (!mi) {
        bad.push(mm[1]);
        return;
      }
      if (!out.some((o) => o.m === mi)) out.push({ m: mi, u });
    });
  });
  return { items: out, bad, any };
}
function toast(t) {
  const d = document.createElement("div");
  d.className = "toast";
  d.setAttribute("role", "status");
  d.textContent = t;
  d.style.cssText =
    "position:fixed;left:50%;bottom:20px;transform:translateX(-50%);background:var(--fg);color:var(--bg);padding:8px 14px;border-radius:8px;font-size:13.5px;z-index:40";
  document.body.appendChild(d);
  setTimeout(() => d.remove(), 2200);
}
let LAST = null;
// lock: freeze the stops, their order and what goes where, so ticking items doesn't reshuffle the route
function drawLock() {
  const on = !!(pageState.mode === "custom" ? curList().lock : pageState.lock);
  const b = byId("lockBtn");
  b.setAttribute("aria-pressed", String(on));
  b.innerHTML = on ? "Route locked" : "Lock route";
  b.title = on
    ? "Click to unlock. The route will re-plan around what you still need."
    : "Keep the stops, their order and what you collect where exactly as they are now, even as you tick items off.";
  b.style.cssText = on ? "background:var(--accent);border-color:var(--accent);color:var(--bg)" : "";
  byId("lockNote").hidden = !on;
  byId("lockNote").textContent =
    "Locked: stops stay in place as you tick items off. Odds still update if you change your stats. Unlock to re-plan.";
}
function render() {
  const cm = pageState.mode === "custom";
  drawMode();
  let items;
  let got;
  let lock;
  if (cm) {
    const L = curList();
    items = customItems(L);
    got = L.got;
    lock = L.lock;
    drawCustom();
  } else {
    if (document.activeElement !== byId("paste")) byId("paste").value = pageState.txt;
    const p = parse(pageState.txt);
    items = p.items;
    got = pageState.got;
    lock = pageState.lock;
    byId("parseInfo").innerHTML = !pageState.txt.trim()
      ? ""
      : `Found ${items.length} mineral${items.length === 1 ? "" : "s"}.` +
        (p.bad.length
          ? ` <span data-lx="l-2067ae">Couldn't match: ${p.bad.map(escapeHtml).join(", ")}.</span>`
          : "") +
        (p.any
          ? ` ${p.any} display${p.any === 1 ? " takes" : "s take"} any mineral with the right modifier, so ${p.any === 1 ? "it isn't" : "they aren't"} on the route.`
          : "");
  }
  if (!items.length) {
    byId("specials").hidden = true;
    byId("sum").innerHTML = "";
    byId("stops").innerHTML = cm
      ? '<div class="empty">Tick some minerals above to build your custom route.</div>'
      : '<div class="empty">Paste your museum above, or press Use my Museum planner board.</div>';
    byId("issues").hidden = true;
    LAST = null;
    drawLock();
    return;
  }
  const R = routeKit.plan(
    items.map((it) => ({ ...it, c: got[it.key || it.m.n] ? 0 : 1 })),
    { lock },
  );
  LAST = R;
  drawLock();
  const done = R.T.filter((t) => !t.c).length;
  byId("sum").innerHTML = routeKit.sumHTML(
    R,
    `<div><span class="lab">Collected</span><b>${done} / ${R.T.length}</b><span class="hint">items on the route</span></div>`,
  );
  byId("stops").innerHTML = routeKit.stopsHTML(R, { tick: true, kg: true });
  if (!R.zones.length)
    byId("stops").innerHTML =
      '<div class="empty">Nothing on your list can be farmed with these settings yet. See below for where each item drops.</div>';
  byId("specials").hidden = !(R.special && R.special.length);
  byId("specialList").innerHTML = routeKit.specialHTML(R);
  byId("issues").hidden = !R.issues.length;
  byId("issueList").innerHTML = R.issues.map((x) => `<li>${x}</li>`).join("");
}
// ---- custom route: choose modifiers at the top, tick them per mineral ----
// S.cl: saved custom routes [{id,name,mods:[...],picks:{Mineral:[modifier,...]},got:{},lock}], S.cc: the open one
const CUSTOM_MODIFIERS = ["None", ...routeKit.MODS.filter((u) => u !== "None")];
const modName = (u) => (u === "None" ? "Any" : u);
const newCardId = () => "c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const customName = () => "";
const newList = () => ({ id: newCardId(), name: customName(), mods: ["None"], picks: {}, got: {} });
function curList() {
  if (!Array.isArray(pageState.cl) || !pageState.cl.length) {
    pageState.cl = [newList()];
    pageState.cc = pageState.cl[0].id;
  }
  let L = pageState.cl.find((x) => x.id === pageState.cc);
  if (!L) {
    L = pageState.cl[0];
    pageState.cc = L.id;
  }
  return L;
}
const RARITY_ORDER = routeKit.RARS;
function customItems(L) {
  const out = [];
  Object.entries(L.picks || {}).forEach(([n, us]) => {
    const m = MINERAL_BY_NAME[n.toLowerCase()];
    if (!m) return;
    (us || []).forEach((u) => {
      if (L.mods.includes(u)) out.push({ m, u, key: n + "|" + u });
    });
  });
  return out.sort(
    (a, b) =>
      RARITY_ORDER.indexOf(a.m.r) - RARITY_ORDER.indexOf(b.m.r) ||
      a.m.n.localeCompare(b.m.n) ||
      CUSTOM_MODIFIERS.indexOf(a.u) - CUSTOM_MODIFIERS.indexOf(b.u),
  );
}
let customRarity = "",
  customDeleteArmed = 0;
function drawMode() {
  const cm = pageState.mode === "custom";
  document
    .querySelectorAll("[data-mode]")
    .forEach((b) => b.setAttribute("aria-pressed", String((b.dataset.mode === "custom") === cm)));
  byId("modeMuseum").hidden = cm;
  byId("modeCustom").hidden = !cm;
}
function shownMins(L) {
  const q = byId("cQ").value.trim().toLowerCase();
  const only = byId("cOnly").checked;
  const nameQ = !!q && gameData.mins.some((m) => m.n.toLowerCase().includes(q));
  const exactQ = !!q && gameData.mins.some((m) => m.n.toLowerCase() === q);
  return gameData.mins
    .filter(
      (m) =>
        (!customRarity || m.r === customRarity) &&
        (!exactQ || m.n.toLowerCase() === q) &&
        (!q ||
          m.n.toLowerCase().includes(q) ||
          (!nameQ && (m.ch || []).some((c) => String(c[0]).toLowerCase().includes(q)))) &&
        (!only || (L.picks[m.n] || []).some((u) => L.mods.includes(u))),
    )
    .sort((a, b) => RARITY_ORDER.indexOf(a.r) - RARITY_ORDER.indexOf(b.r) || a.n.localeCompare(b.n));
}
function drawCustom() {
  const L = curList();
  byId("cList").innerHTML = pageState.cl
    .map(
      (x) =>
        `<option value="${escapeHtml(x.id)}"${x.id === L.id ? " selected" : ""}>${escapeHtml(x.name || "Untitled route")}</option>`,
    )
    .join("");
  if (document.activeElement !== byId("cName")) byId("cName").value = L.name || "";
  byId("cDel").textContent = customDeleteArmed ? "Click again to delete" : "Delete";
  byId("cMods").innerHTML = CUSTOM_MODIFIERS.map(
    (u) =>
      `<button type="button" class="chip" data-cmod="${escapeHtml(u)}" aria-pressed="${L.mods.includes(u)}">${escapeHtml(modName(u))}</button>`,
  ).join("");
  byId("cRar").innerHTML = ["", ...RARITY_ORDER]
    .map(
      (r) =>
        `<button type="button" class="chip" data-crar="${r}" aria-pressed="${customRarity === r}"${r ? ` style="color:${customRarity === r ? "var(--bg)" : rarityColor(r)}"` : ""}>${r || "All"}</button>`,
    )
    .join("");
  const mods = CUSTOM_MODIFIERS.filter((u) => L.mods.includes(u));
  const list = shownMins(L);
  if (!mods.length) {
    byId("cGrid").innerHTML = '<div class="none">Pick at least one modifier above.</div>';
    byId("cInfo").textContent = "";
    return;
  }
  const on = (n, u) => (L.picks[n] || []).includes(u);
  let body = "",
    last = "";
  list.forEach((m) => {
    if (m.r !== last) {
      last = m.r;
      body += `<tr class="rg" style="--rc:${rarityColor(m.r)}"><td colspan="${mods.length + 1}">${m.r}</td></tr>`;
    }
    const any = mods.some((u) => on(m.n, u));
    body += `<tr${any ? ' class="on"' : ""}><td><span class="mn">${m.ic ? `<img src="${m.ic}" alt="">` : ""}<b class="mlink" data-mineral="${escapeHtml(m.n)}" title="Open ${escapeHtml(m.n)}">${escapeHtml(m.n)}</b></span></td>${mods.map((u) => `<td><input type="checkbox" data-pick="${escapeHtml(m.n)}" data-u="${escapeHtml(u)}" aria-label="${escapeHtml(m.n)}: ${escapeHtml(modName(u))}"${on(m.n, u) ? " checked" : ""}></td>`).join("")}</tr>`;
  });
  const head = `<tr><th>Mineral</th>${mods
    .map((u) => {
      const all = list.length && list.every((m) => on(m.n, u));
      return `<th><label title="Tick ${escapeHtml(modName(u))} for every mineral shown"><span>${escapeHtml(modName(u))}</span><input type="checkbox" data-colall="${escapeHtml(u)}"${all ? " checked" : ""} aria-label="${escapeHtml(modName(u))} for every mineral shown"></label></th>`;
    })
    .join("")}</tr>`;
  byId("cGrid").innerHTML = list.length
    ? `<table class="fr-grid"><thead>${head}</thead><tbody>${body}</tbody></table>`
    : '<div class="none">No minerals match.</div>';
  const n = customItems(L).length;
  byId("cInfo").textContent = n ? `${n} item${n === 1 ? "" : "s"} on this route.` : "";
}
document.addEventListener("click", (e) => {
  const t = e.target;
  const md = t.closest("[data-mode]");
  if (md) {
    pageState.mode = md.dataset.mode;
    customDeleteArmed = 0;
    save();
    render();
    return;
  }
  const cm = t.closest("[data-cmod]");
  if (cm) {
    const L = curList(),
      u = cm.dataset.cmod;
    L.mods = L.mods.includes(u) ? L.mods.filter((x) => x !== u) : [...L.mods, u];
    delete L.lock;
    save();
    render();
    return;
  }
  const cr = t.closest("[data-crar]");
  if (cr) {
    customRarity = cr.dataset.crar;
    drawCustom();
    return;
  }
});
byId("modeCustom").addEventListener("change", (e) => {
  const t = e.target,
    L = curList();
  if (t.dataset.pick) {
    const n = t.dataset.pick,
      u = t.dataset.u;
    const a = new Set(L.picks[n] || []);
    if (t.checked) a.add(u);
    else {
      a.delete(u);
      delete L.got[n + "|" + u];
    }
    if (a.size) L.picks[n] = [...a];
    else delete L.picks[n];
    save();
    render();
    return;
  }
  if (t.dataset.colall) {
    const u = t.dataset.colall;
    shownMins(L).forEach((m) => {
      const a = new Set(L.picks[m.n] || []);
      if (t.checked) a.add(u);
      else {
        a.delete(u);
        delete L.got[m.n + "|" + u];
      }
      if (a.size) L.picks[m.n] = [...a];
      else delete L.picks[m.n];
    });
    save();
    render();
    return;
  }
  if (t.id === "cList") {
    pageState.cc = t.value;
    customDeleteArmed = 0;
    save();
    render();
    return;
  }
  if (t.id === "cOnly") {
    drawCustom();
    return;
  }
});
byId("cQ").addEventListener("input", () => drawCustom());
byId("cName").addEventListener("input", () => {
  curList().name = byId("cName").value;
  save();
  const o = byId("cList").selectedOptions[0];
  if (o) o.textContent = byId("cName").value || "Untitled route";
});
byId("cNew").onclick = () => {
  const L = newList();
  curList();
  pageState.cl.push(L);
  pageState.cc = L.id;
  customDeleteArmed = 0;
  save();
  render();
  byId("cName").focus();
  byId("cName").select();
};
byId("cDel").onclick = () => {
  if (!customDeleteArmed) {
    customDeleteArmed = 1;
    drawCustom();
    setTimeout(() => {
      if (customDeleteArmed) {
        customDeleteArmed = 0;
        if (pageState.mode === "custom") drawCustom();
      }
    }, 4000);
    return;
  }
  customDeleteArmed = 0;
  const L = curList();
  pageState.cl = pageState.cl.filter((x) => x.id !== L.id);
  if (!pageState.cl.length) pageState.cl = [newList()];
  pageState.cc = pageState.cl[0].id;
  save();
  render();
  toast(`Deleted “${L.name || "Untitled route"}”`);
};
byId("rtSet").insertAdjacentHTML("beforeend", routeKit.settingsHTML(true));
routeKit.bind(byId("rtSet"), render);
let pendingTimer = null;
byId("paste").addEventListener("input", () => {
  pageState.txt = byId("paste").value;
  clearTimeout(pendingTimer);
  pendingTimer = setTimeout(() => {
    save();
    render();
  }, 250);
});
document.addEventListener("change", (e) => {
  const c = e.target.closest("[data-got]");
  if (!c) return;
  const g = pageState.mode === "custom" ? curList().got : pageState.got;
  if (c.checked) g[c.dataset.got] = 1;
  else delete g[c.dataset.got];
  save();
  render();
});
byId("example").onclick = () => {
  pageState.txt =
    "Exotic: Vineheart (Iridescent)\nMythic: Inferlume (Iridescent), Chrysoberyl (Iridescent)\nLegendary: Diamond (Iridescent), Catseye (Iridescent), Firefly Stone (Iridescent)\nEpic: Emerald (Iridescent), Osmium (Iridescent), Ammonite Fossil (Iridescent)\nRare: Peridot (Iridescent), Jade (Iridescent), Diopside (Iridescent)\nUncommon: Coral (Iridescent), Malachite (Iridescent), Nickel (Iridescent)\nCommon: Copper (Iridescent), Obsidian (Iridescent), Pyrite (Iridescent)";
  pageState.got = {};
  delete pageState.lock;
  save();
  render();
};
byId("fromPlanner").onclick = () => {
  let bd = null;
  try {
    bd = JSON.parse(localStorage.getItem("mp-board") || "null");
  } catch (e) {}
  if (!bd) {
    byId("parseInfo").textContent =
      "Your Museum planner board is empty. Fill it in on the Museum planner first.";
    return;
  }
  pageState.txt = window.parent.ptMuseumText(bd);
  pageState.got = {};
  delete pageState.lock;
  save();
  render();
};
byId("lockBtn").onclick = () => {
  const o = pageState.mode === "custom" ? curList() : pageState;
  if (o.lock) delete o.lock;
  else if (LAST) o.lock = routeKit.lockOf(LAST);
  save();
  render();
};
// ---- save the route as an image (same dark style as the museum images) ----
byId("imgRoute").onclick = () => {
  if (!LAST || !LAST.zones.length) {
    toast("Paste your museum first");
    return;
  }
  ptExportSave("My route", { toast });
};
byId("copyRoute").onclick = async () => {
  if (!LAST) return;
  const txt = "Museum farm route\n" + routeKit.routeText(LAST);
  let ok = false;
  ok = await ptCopyText(txt);
  const b = byId("copyRoute");
  const o = b.textContent;
  b.textContent = ok ? "Copied!" : "Couldn't copy";
  setTimeout(() => (b.textContent = o), 1500);
};
window.ptLoadRoute = (txt) => {
  pageState.mode = "museum";
  pageState.txt = txt;
  pageState.got = {};
  delete pageState.lock;
  save();
  render();
};
render();
