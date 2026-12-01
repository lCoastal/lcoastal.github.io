// ---- What I have: the progress and inventory profile (ptInv in shared/common.html), edited here ----
(function () {
  const box = document.getElementById("invBox");
  if (!box) return;
  const X2 = P.x2 || {};
  const TOTEMS = ["Luck Totem", "Strength Totem", "Luminant Totem", "Friendship Totem"];
  const RUNES = (X2.runes || []).map((r) => r.n);
  // one short line under each name: stats for pans and shovels, the effect for enchants, trinkets and runes
  const pct = (v) => (String(v).includes("%") ? v : Math.round((+v || 0) * 100) + "%");
  const panLine = (x) => [`Luck ${x.luck}`, `Capacity ${x.capacity}`, x.strength && `Shake ${x.strength}`, x.speed && `Speed ${pct(x.speed)}`, x.passive].filter(Boolean).join(" · ");
  const shovelLine = (x) => [`Strength ${x.strength}`, x.speed && `Speed ${pct(x.speed)}`, `Toughness ${x.toughness}`, x.passive].filter(Boolean).join(" · ");
  const enLine = (x) => x.d || [...Object.entries(x.a || {}).map(([k, v]) => `+${v}${/Speed|Boost/.test(k) ? "%" : ""} ${k}`), ...Object.entries(x.m || {}).map(([k, v]) => `×${v} ${k}`)].join(", ");
  // museum minerals: the full boost and the weight it needs (every mineral maxes at 200× its base weight, Sandsteel at 150×)
  const maxKg = (m) => (m.n === "Sandsteel" ? 150 : 200) * (m.bw || 0);
  const kgFmt = (v) => fmt(v, v < 10 ? 2 : v < 100 ? 1 : 0);
  const sgn = (v) => (v < 0 ? "−" + Math.abs(v) : "+" + v);
  const musTxt = (m) => m.mu.b.map(([st, v]) => `${sgn(v)}× ${st}`).join(", ") + `, ${kgFmt(maxKg(m))} kg`;
  const musLine = (m) => `<span class="imus pt-noc">${m.mu.b.map(([st, v]) => `<b${v < 0 ? ' class="neg"' : ""}>${sgn(v)}×</b> <i style="color:${statVar(st)}">${esc(st)}</i>`).join(", ")}, <b>${kgFmt(maxKg(m))}</b> kg</span>`;
  const eqRow = (e) => ({ k: "item", n: e.n, tag: e.r + " " + e.slot, col: rc(e.r), eq: true, bp: false });
  // the lists, one tab each
  const TABS = [
    ["prog", "Progress", null],
    ["eq", "Blueprints", () => [
      ["Necklaces", EQ.filter((e) => e.slot === "Necklace" && !e.ev && ptNeedsBp(e)).map((e) => Object.assign(eqRow(e), { bpOnly: true }))],
      ["Charms", EQ.filter((e) => e.slot === "Charm" && !e.ev && ptNeedsBp(e)).map((e) => Object.assign(eqRow(e), { bpOnly: true }))],
      ["Rings", EQ.filter((e) => e.slot === "Ring" && !e.ev && ptNeedsBp(e)).map((e) => Object.assign(eqRow(e), { bpOnly: true }))],
    ]],
    ["lim", "Limited-time", () => [["Limited-time equipment", EQ.filter((e) => e.ev).map(eqRow)]]],
    ["tools", "Pans & shovels", () => [
      ["Pans", G.pans.map((x) => ({ k: "item", n: x.name, tag: panLine(x) }))],
      ["Shovels", G.shovels.map((x) => ({ k: "item", n: x.name, tag: shovelLine(x) }))],
    ]],
    ["en", "Enchants", () => [
      ["Pan enchants", ((P.ench || {}).pan || []).map((x) => ({ k: "en", n: x.n, tag: enLine(x) }))],
      ["Shovel enchants", ((P.ench || {}).shovel || []).map((x) => ({ k: "en", n: x.n, tag: enLine(x) }))],
    ]],
    ["rt", "Runes & trinkets", () => [
      ["Runes", (X2.runes || []).map((r) => ({ k: "item", n: r.n, tag: r.d || "" }))],
      ["Trinkets", (X2.trinkets || []).map((t) => ({ k: "item", n: t.n, tag: t.fx || t.d || "" }))],
    ]],
    ["cons", "Potions & relics", () => [
      ["Totems", TOTEMS.map((n) => ({ k: "item", n, tag: "Totem" }))],
      ["Money potions (bought with $)", (X2.potions || []).filter((p) => /^\$/.test(String(p.cost || "").trim())).map((p) => ({ k: "item", n: p.n, tag: p.fx + ", " + p.cost }))],
      ["Other potions", (X2.potions || []).filter((p) => !/^\$/.test(String(p.cost || "").trim())).map((p) => ({ k: "item", n: p.n, tag: p.fx + ", " + p.cost }))],
      ["Relics and other consumables", CONS.map((c) => ({ k: "item", n: c.n, tag: c.fx }))],
    ]],
    ["mus", "Museum minerals", () => MORDER.map((r) => [r, P.mins.filter((m) => m.r === r && m.mu && m.mu.b && m.mu.b.length).map((m) => ({ k: "min", n: m.n, tag: musTxt(m), html: musLine(m), col: rc(r), mn: m }))])],
  ];
  let tab = "eq";
  try { tab = localStorage.getItem("pt-inv-tab") || "eq"; } catch (e) {}
  const SEG = [["own", "Have"], ["want", "Want"], ["skip", "Skip"]];
  const segHTML = (k, n, s) => `<span class="iseg" role="group" aria-label="${esc(n)}">${SEG.map(([v, l]) => `<button type="button" data-ik="${k}" data-in="${esc(n)}" data-is="${v}" aria-pressed="${s === v}">${l}</button>`).join("")}</span>`;
  const muts = () => MUTS.map((m) => m[0]);
  function rowHTML(x, o) {
    if (x.bpOnly) {
      const bp = ptInv.bp(x.n, o);
      return `<label class="irow ibprow"><span class="inm"><b${x.col ? ` style="color:${x.col}"` : ""}>${esc(x.n)}</b><small>${esc(x.tag || "")}</small></span><span class="ck"><input type="checkbox" data-ibp="${esc(x.n)}"${bp ? " checked" : ""} aria-label="I have the ${esc(x.n)} blueprint"> I have the blueprint</span></label>`;
    }
    const s = ptInv.status(x.k, x.n, o);
    let extra = "";
    if (x.mn && s === "own") {
      const d = ptInv.min(x.n, o) || {};
      extra += `<span class="idet"><select data-imu="${esc(x.n)}" aria-label="${esc(x.n)} modifier"><option value="">Modifier?</option>${Object.keys(MODS).map((u) => `<option${d.u === u ? " selected" : ""}>${u}</option>`).join("")}</select><input type="number" min="0" step="0.01" data-imk="${esc(x.n)}" value="${d.kg ?? ""}" placeholder="kg" aria-label="${esc(x.n)} weight in kg" title="Weight in kg, if you know it"></span>`;
    }
    return `<div class="irow" data-st="${s}"><span class="inm"><b${x.col ? ` style="color:${x.col}"` : ""}>${esc(x.n)}</b><small title="${esc(x.tag || "")}">${x.html || esc(x.tag || "")}</small></span>${segHTML(x.k, x.n, s)}${extra}</div>`;
  }
  function progHTML() {
    const p = ptInv.prog();
    const R = ptRegions();
    const Z = (P.locs || []).map((l) => l.n);
    return `<div class="iprog">
      <label class="fld"><span class="lab">Furthest area unlocked</span><select data-ip="top"><option value="">Not set (first area only)</option>${R.map((r) => `<option${p.top === r ? " selected" : ""}>${esc(r)}</option>`).join("")}</select><small class="hint">Gear from areas past this counts as not available yet, unless you own it.</small></label>
      <label class="fld"><span class="lab">Where you farm</span><select data-ip="farm"><option value="">Not set</option>${Z.map((z) => `<option${p.farm === z ? " selected" : ""}>${esc(z)}</option>`).join("")}</select><small class="hint">Sets the Toughness your shovel needs.</small></label>
      <label class="fld"><span class="lab">Ring slots</span><select data-ip="rings">${[1, 2, 3, 4, 5, 6, 7, 8].map((n) => `<option${+p.rings === n ? " selected" : ""}>${n}</option>`).join("")}</select></label>
      <label class="fld"><span class="lab">Rune slots</span><select data-ip="runes">${[0, 1, 2, 3, 4, 5].map((n) => `<option${+p.runes === n ? " selected" : ""}>${n}</option>`).join("")}</select><small class="hint">1 at level 1, then one more at 10, 20, 30 and 40.</small></label>
      <label class="fld"><span class="lab">How you pan</span><select data-ip="play"><option value="manual"${p.play !== "auto" ? " selected" : ""}>By hand</option><option value="auto"${p.play === "auto" ? " selected" : ""}>Auto-pan</option></select></label>
    </div>`;
  }
  function draw() {
    const o = ptInv.load();
    const c = ptInv.counts();
    document.getElementById("invSum").textContent = c.own || c.want || c.skip ? `${c.own} have, ${c.want} want, ${c.skip} skipped` : "Nothing marked yet";
    if (!box.open) return;
    document.getElementById("invTabs").innerHTML = TABS.map(([k, l]) => `<button type="button" class="chip" role="tab" data-itab="${k}" aria-selected="${tab === k}" aria-pressed="${tab === k}">${l}</button>`).join("");
    const t = TABS.find((x) => x[0] === tab) || TABS[1];
    document.getElementById("invQ").hidden = !t[2];
    if (!t[2]) { document.getElementById("invBody").innerHTML = progHTML(); return; }
    const q = document.getElementById("invQ").value.trim().toLowerCase();
    const note = tab === "eq" ? '<p class="hint">Only equipment that needs a blueprint is listed. Everything else can always be crafted. Limited-time equipment is in its own tab.</p>' : "";
    document.getElementById("invBody").innerHTML = note + t[2]().map(([g, list], gi) => {
      const shown = list.filter((x) => !q || x.n.toLowerCase().includes(q));
      if (!shown.length) return "";
      const bpg = list.some((x) => x.bpOnly);
      if (bpg) { const got = list.filter((x) => ptInv.bp(x.n, o)).length; return `<div class="igrp"><div class="igh"><b>${esc(g)}</b><span class="hint">${got} of ${list.length} blueprints</span><span class="iall"><button type="button" class="lnk" data-ibpall="${gi}" data-v="1">Select all</button> <button type="button" class="lnk" data-ibpall="${gi}" data-v="">None</button></span></div>${shown.map((x) => rowHTML(x, o)).join("")}</div>`; }
      const have = list.filter((x) => ptInv.status(x.k, x.n, o) === "own").length;
      const eq = false;
      return `<div class="igrp"><div class="igh"><b>${esc(g)}</b><span class="hint">${have} of ${list.length} owned</span><span class="iall">Mark all: <button type="button" class="lnk" data-iall="${gi}" data-v="own">Have</button> <button type="button" class="lnk" data-iall="${gi}" data-v="want">Want</button> <button type="button" class="lnk" data-iall="${gi}" data-v="skip">Skip</button> <button type="button" class="lnk" data-iall="${gi}" data-v="">Unmark</button>${eq ? ` · Blueprints: <button type="button" class="lnk" data-ibpall="${gi}" data-v="1">Select all</button> <button type="button" class="lnk" data-ibpall="${gi}" data-v="">None</button>` : ""}</span></div>${shown.map((x) => rowHTML(x, o)).join("")}</div>`;
    }).join("") || note + '<p class="hint">Nothing matches.</p>';
  }
  const listOf = (gi) => { const t = TABS.find((x) => x[0] === tab); const g = t && t[2] ? t[2]()[+gi] : null; const q = document.getElementById("invQ").value.trim().toLowerCase(); return g ? g[1].filter((x) => !q || x.n.toLowerCase().includes(q)) : []; };
  box.addEventListener("toggle", draw);
  document.getElementById("invQ").addEventListener("input", draw);
  box.addEventListener("click", (e) => {
    const tb = e.target.closest("[data-itab]");
    if (tb) { tab = tb.dataset.itab; try { localStorage.setItem("pt-inv-tab", tab); } catch (err) {} draw(); return; }
    const sg = e.target.closest("[data-is]");
    if (sg) { const cur = ptInv.status(sg.dataset.ik, sg.dataset.in); ptInv.set(sg.dataset.ik, sg.dataset.in, cur === sg.dataset.is ? "" : sg.dataset.is); return; }
    const al = e.target.closest("[data-iall]");
    if (al) { ptInv.setMany(listOf(al.dataset.iall).map((x) => [x.k, x.n]), al.dataset.v); return; }
    const bpa = e.target.closest("[data-ibpall]");
    if (bpa) { ptInv.setBp(listOf(bpa.dataset.ibpall).filter((x) => x.bpOnly).map((x) => x.n), !!bpa.dataset.v); return; }
  });
  box.addEventListener("change", (e) => {
    const t = e.target;
    if (t.dataset.ibp) { ptInv.setBp([t.dataset.ibp], t.checked); return; }
    if (t.dataset.ip) { ptInv.setProg({ [t.dataset.ip]: t.dataset.ip === "rings" || t.dataset.ip === "runes" ? +t.value : t.value }); return; }
    const dn = t.dataset.idl || t.dataset.idm || t.dataset.idq || t.dataset.idc;
    if (dn) { const d = Object.assign({ l: "6", m: "None", q: 100 }, ptInv.detail(dn) || {}); if (t.dataset.idl) d.l = t.value; if (t.dataset.idm) d.m = t.value; if (t.dataset.idq) d.q = Math.min(100, Math.max(0, +t.value || 0)); if (t.dataset.idc) d.c = Math.min(8, Math.max(1, +t.value || 1)); ptInv.setDetail(dn, d); return; }
    const mn = t.dataset.imu || t.dataset.imk;
    if (mn) { const d = Object.assign({}, ptInv.min(mn) || {}); if (t.dataset.imu) d.u = t.value; if (t.dataset.imk) d.kg = t.value === "" ? null : +t.value; ptInv.setMin(mn, d); return; }
  });
  // other tools open this box (Build advisor › Edit what I have)
  window.ptOpenInventory = () => { box.open = true; draw(); box.scrollIntoView({ block: "start" }); };
  window.ptPickBuildSheet = () => { const b = document.getElementById("fromBuild"); if (b) { const d = b.closest("details"); if (d) d.open = true; b.click(); } };
  window.ptInvChanged = () => { const y = window.scrollY; draw(); window.scrollTo(0, y); };
  draw();
})();
