// ---- What I have: the progress and inventory profile (ptInv in shared/common.html), edited here ----
(function () {
  const box = document.getElementById("invBox");
  if (!box) return;
  const X2 = gameData.x2 || {};
  const TOTEMS = ["Luck Totem", "Strength Totem", "Luminant Totem", "Friendship Totem"];
  const RUNES = (X2.runes || []).map((r) => r.n);
  // one short line under each name: stats for pans and shovels, the effect for enchants, trinkets and runes
  const pct = (v) => (String(v).includes("%") ? v : Math.round((+v || 0) * 100) + "%");
  const panLine = (x) =>
    [
      `Luck ${x.luck}`,
      `Capacity ${x.capacity}`,
      x.strength && `Shake ${x.strength}`,
      x.speed && `Speed ${pct(x.speed)}`,
      x.passive,
    ]
      .filter(Boolean)
      .join(" · ");
  const shovelLine = (x) =>
    [`Strength ${x.strength}`, x.speed && `Speed ${pct(x.speed)}`, `Toughness ${x.toughness}`, x.passive]
      .filter(Boolean)
      .join(" · ");
  const enLine = (x) =>
    x.d ||
    [
      ...Object.entries(x.a || {}).map(([k, v]) => `+${v}${/Speed|Boost/.test(k) ? "%" : ""} ${k}`),
      ...Object.entries(x.m || {}).map(([k, v]) => `×${v} ${k}`),
    ].join(", ");
  // museum minerals: the full boost and the weight it needs (every mineral maxes at 200× its base weight, Sandsteel at 150×)
  const maxKg = (m) => (m.n === "Sandsteel" ? 150 : 200) * (m.bw || 0);
  const kgFmt = (v) => formatNumber(v, v < 10 ? 2 : v < 100 ? 1 : 0);
  const sgn = (v) => (v < 0 ? "−" + Math.abs(v) : "+" + v);
  const musTxt = (m) => m.mu.b.map(([st, v]) => `${sgn(v)}× ${st}`).join(", ") + `, ${kgFmt(maxKg(m))} kg`;
  const musLine = (m) =>
    `<span class="imus pt-noc">${m.mu.b.map(([st, v]) => `<b${v < 0 ? ' class="neg"' : ""}>${sgn(v)}×</b> <i style="color:${statVar(st)}">${escapeHtml(st)}</i>`).join(", ")}, <b>${kgFmt(maxKg(m))}</b> kg</span>`;
  const eqRow = (e) => ({
    k: "item",
    n: e.n,
    tag: e.r + " " + e.slot,
    col: rarityColor(e.r),
    eq: true,
    bp: false,
  });
  // the lists, shown one after another
  const TABS = [
    ["prog", "Progress", null],
    [
      "eq",
      "Blueprints",
      () => [
        [
          "Necklaces",
          EQUIPMENT.filter((e) => e.slot === "Necklace" && !e.ev && ptNeedsBp(e)).map((e) =>
            Object.assign(eqRow(e), { bpOnly: true }),
          ),
        ],
        [
          "Charms",
          EQUIPMENT.filter((e) => e.slot === "Charm" && !e.ev && ptNeedsBp(e)).map((e) =>
            Object.assign(eqRow(e), { bpOnly: true }),
          ),
        ],
        [
          "Rings",
          EQUIPMENT.filter((e) => e.slot === "Ring" && !e.ev && ptNeedsBp(e)).map((e) =>
            Object.assign(eqRow(e), { bpOnly: true }),
          ),
        ],
      ],
    ],
    ["lim", "Limited-time", () => [["Limited-time equipment", EQUIPMENT.filter((e) => e.ev).map(eqRow)]]],
    [
      "tools",
      "Pans & shovels",
      () => [
        ["Pans", GEAR.pans.map((x) => ({ k: "item", n: x.name, tag: panLine(x) }))],
        ["Shovels", GEAR.shovels.map((x) => ({ k: "item", n: x.name, tag: shovelLine(x) }))],
      ],
    ],
    [
      "rt",
      "Runes & trinkets",
      () => [
        ["Runes", (X2.runes || []).map((r) => ({ k: "item", n: r.n, tag: r.d || "" }))],
        ["Trinkets", (X2.trinkets || []).map((t) => ({ k: "item", n: t.n, tag: t.fx || t.d || "" }))],
      ],
    ],
    [
      "cons",
      "Potions & relics",
      () => [
        ["Totems", TOTEMS.map((n) => ({ k: "item", n, tag: "Totem" }))],
        [
          "Money potions (bought with $ from an Alchemist)",
          (X2.potions || [])
            .filter(ptMoneyPot)
            .map((p) => ({ k: "item", n: p.n, tag: p.fx + ", " + p.cost })),
        ],
        [
          "Other potions",
          (X2.potions || [])
            .filter((p) => !ptMoneyPot(p))
            .map((p) => ({
              k: "item",
              n: p.n,
              tag: p.fx + ", " + p.cost + (/travel/i.test(p.where || "") ? ", Traveling Merchant" : ""),
            })),
        ],
        ["Relics and other consumables", LIMITED_CONSUMABLES.map((c) => ({ k: "item", n: c.n, tag: c.fx }))],
      ],
    ],
    [
      "mus",
      "Museum minerals",
      () =>
        MUSEUM_ORDER.map((r) => [
          r,
          gameData.mins
            .filter((m) => m.r === r && m.mu && m.mu.b && m.mu.b.length)
            .map((m) => ({ k: "min", n: m.n, tag: musTxt(m), html: musLine(m), col: rarityColor(r), mn: m })),
        ]),
    ],
  ];
  const SEG = [
    ["own", "Have"],
    ["want", "Want"],
    ["skip", "Skip"],
  ];
  const segHTML = (k, n, s) =>
    `<span class="iseg" role="group" aria-label="${escapeHtml(n)}">${SEG.map(([v, l]) => `<button type="button" data-ik="${k}" data-in="${escapeHtml(n)}" data-is="${v}" aria-pressed="${s === v}">${l}</button>`).join("")}</span>`;
  const muts = () => MUTS.map((m) => m[0]);
  // rows whose Want / Skip menu is open, and whether the short stats line shows under each name
  const more = new Set();
  let det = false;
  try {
    det = localStorage.getItem("pt-inv-det") === "1";
  } catch (e) {}
  // quick start: mark what comes from your furthest area and before as Have (only things not marked yet)
  const REGS = ptRegions().filter((r) => !/limited/i.test(r));
  function areaItems(top) {
    const ti = REGS.indexOf(top);
    if (ti < 0) return [];
    const ok = (rg) => {
      const i = REGS.indexOf(rg);
      return i >= 0 && i <= ti;
    };
    const gear = [...GEAR.pans, ...GEAR.shovels]
      .filter((g) => g.location !== "The Void" && ptGearReach(g, ti))
      .map((g) => ["item", g.name]);
    const mins = gameData.mins
      .filter((m) => m.mu && m.mu.b && m.mu.b.length && (m.ch || []).some((c) => ok(ptAreaOf(c[0]))))
      .map((m) => ["min", m.n]);
    return gear.concat(mins);
  }
  function quickHTML() {
    const p = ptInv.prog();
    return `<div class="iquick"><b>Quick start</b><label class="fld"><span class="lab">My last zone</span><select data-ip="top"><option value="">Not set</option>${REGS.map((r) => `<option value="${escapeHtml(r)}"${p.top === r ? " selected" : ""}>${escapeHtml(r)}${ptAreaList(r) ? `: ${escapeHtml(ptAreaList(r))}` : ""}</option>`).join("")}</select></label><button type="button" class="btn" data-iarea${p.top ? "" : " disabled"}>Mark everything up to here as Have</button><small class="hint">Marks the pans, shovels and museum minerals from this area and the ones before it. Things you already marked stay as they are. Then fix what's different below.</small></div>`;
  }
  function rowHTML(x, o) {
    if (x.bpOnly) {
      const bp = ptInv.bp(x.n, o);
      return `<label class="irow ibprow">${window.ptIc ? ptIc("Blueprint", "Relic") : ""}<span class="inm"><b${x.col ? ` style="color:${x.col}"` : ""}>${escapeHtml(x.n)}</b>${det ? `<small>${escapeHtml(x.tag || "")}</small>` : ""}</span><span class="ck"><input type="checkbox" data-ibp="${escapeHtml(x.n)}"${bp ? " checked" : ""} aria-label="I have the ${escapeHtml(x.n)} blueprint"> I have the blueprint</span></label>`;
    }
    const s = ptInv.status(x.k, x.n, o);
    const key = x.k + "|" + x.n,
      mo = more.has(key);
    const tag =
      s === "want"
        ? '<span class="itag">Want</span>'
        : s === "skip"
          ? '<span class="itag">Skipped</span>'
          : "";
    return `<div class="irow" data-st="${s}"><button type="button" class="itap" data-itk="${x.k}" data-itn="${escapeHtml(x.n)}" aria-pressed="${s === "own"}"><span class="ibox" aria-hidden="true">${s === "own" ? "✓" : ""}</span><span class="inm"><b${x.col ? ` style="color:${x.col}"` : ""}>${window.ptIc ? ptIc(x.n, "Consumable") : ""}${escapeHtml(x.n)}</b>${det ? `<small title="${escapeHtml(x.tag || "")}">${x.html || escapeHtml(x.tag || "")}</small>` : ""}</span>${tag}</button><button type="button" class="imore" data-imore="${escapeHtml(key)}" aria-expanded="${mo}" aria-label="More for ${escapeHtml(x.n)}" title="Want or skip">⋯</button>${mo ? `<span class="imenu">${segHTML(x.k, x.n, s)}</span>` : ""}</div>`;
  }
  function progHTML() {
    const p = ptInv.prog();
    const R = ptRegions();
    const Z = (gameData.locs || []).map((l) => l.n);
    return `<div class="iprog">
      <label class="fld"><span class="lab">Where you farm</span><select data-ip="farm"><option value="">Not set</option>${Z.map((z) => `<option${p.farm === z ? " selected" : ""}>${escapeHtml(z)}</option>`).join("")}</select><small class="hint">Sets the Toughness your shovel needs.</small></label>
      <label class="fld"><span class="lab">Ring slots</span><select data-ip="rings">${ptInv.ringOpts()}</select></label>
      <label class="fld"><span class="lab">Rune slots</span><select data-ip="runes">${[0, 1, 2, 3, 4, 5].map((n) => `<option${+p.runes === n ? " selected" : ""}>${n}</option>`).join("")}</select><small class="hint">1 at level 1, then one more at 10, 20, 30 and 40.</small></label>
      <label class="fld"><span class="lab">How you pan</span><select data-ip="play"><option value="manual"${p.play !== "auto" ? " selected" : ""}>By hand</option><option value="auto"${p.play === "auto" ? " selected" : ""}>Auto-pan</option></select></label>
    </div>`;
  }
  function draw() {
    const o = ptInv.load();
    const c = ptInv.counts();
    document.getElementById("invSum").textContent =
      c.own || c.want || c.skip ? `${c.own} have, ${c.want} want, ${c.skip} skipped` : "Nothing marked yet";
    if (!box.open) return;
    document.getElementById("invQuick").innerHTML = quickHTML();
    document.getElementById("invDet").checked = det;
    // every list one after another (no tabs), with a jump bar to each part
    const q = document.getElementById("invQ").value.trim().toLowerCase();
    document.getElementById("invTabs").innerHTML =
      '<span class="lab">Jump to</span>' +
      TABS.map(([k, l]) => `<button type="button" class="chip" data-ijump="${k}">${l}</button>`).join("");
    const part = ([tk, label, fn]) => {
      if (!fn)
        return q ? "" : `<section class="ipart" id="ip-${tk}"><h3>${label}</h3>${progHTML()}</section>`;
      const note =
        tk === "eq" && !q
          ? '<p class="hint">Only equipment that needs a blueprint is listed. Everything else can always be crafted.</p>'
          : "";
      const groups = fn()
        .map(([g, list], gi) => {
          const shown = list.filter((x) => !q || x.n.toLowerCase().includes(q));
          if (!shown.length) return "";
          const bpg = list.some((x) => x.bpOnly);
          if (bpg) {
            const got = list.filter((x) => ptInv.bp(x.n, o)).length;
            return `<div class="igrp"><div class="igh"><b>${escapeHtml(g)}</b><span class="hint">${got} of ${list.length} blueprints</span><span class="iall"><button type="button" class="lnk" data-ibpall="${tk}:${gi}" data-v="1">Select all</button> <button type="button" class="lnk" data-ibpall="${tk}:${gi}" data-v="">None</button></span></div>${shown.map((x) => rowHTML(x, o)).join("")}</div>`;
          }
          const have = list.filter((x) => ptInv.status(x.k, x.n, o) === "own").length;
          return `<div class="igrp"><div class="igh"><b>${escapeHtml(g)}</b><span class="hint">${have} of ${list.length} owned</span><span class="iall">Mark all: <button type="button" class="lnk" data-iall="${tk}:${gi}" data-v="own">Have</button> <button type="button" class="lnk" data-iall="${tk}:${gi}" data-v="want">Want</button> <button type="button" class="lnk" data-iall="${tk}:${gi}" data-v="skip">Skip</button> <button type="button" class="lnk" data-iall="${tk}:${gi}" data-v="">Unmark</button></span></div>${shown.map((x) => rowHTML(x, o)).join("")}</div>`;
        })
        .join("");
      return groups ? `<section class="ipart" id="ip-${tk}"><h3>${label}</h3>${note}${groups}</section>` : "";
    };
    document.getElementById("invBody").innerHTML =
      TABS.map(part).join("") || '<p class="hint">Nothing matches.</p>';
  }
  const listOf = (ref) => {
    const [tk, gi] = String(ref).split(":");
    const t = TABS.find((x) => x[0] === tk);
    const g = t && t[2] ? t[2]()[+gi] : null;
    const q = document.getElementById("invQ").value.trim().toLowerCase();
    return g ? g[1].filter((x) => !q || x.n.toLowerCase().includes(q)) : [];
  };
  // What I have is a page of its own: opening it hides the rest of My setup, Back shows it again
  const setMode = (on) => {
    document.body.classList.toggle("invonly", on);
    if (box.open !== on) box.open = on;
    draw();
    window.scrollTo(0, 0);
    try {
      window.parent.ptSubChanged("calc", on ? "inv" : "");
    } catch (e) {}
  };
  box.querySelector("summary").addEventListener("click", (e) => {
    e.preventDefault();
    setMode(!document.body.classList.contains("invonly"));
  });
  document.getElementById("invBack").addEventListener("click", () => setMode(false));
  document.getElementById("invQ").addEventListener("input", draw);
  box.addEventListener("click", (e) => {
    const tp = e.target.closest("[data-itk]");
    if (tp) {
      const cur = ptInv.status(tp.dataset.itk, tp.dataset.itn);
      ptInv.set(tp.dataset.itk, tp.dataset.itn, cur === "own" ? "" : "own");
      return;
    }
    const mb = e.target.closest("[data-imore]");
    if (mb) {
      const k = mb.dataset.imore;
      if (more.has(k)) more.delete(k);
      else more.add(k);
      draw();
      return;
    }
    const ar = e.target.closest("[data-iarea]");
    if (ar) {
      const list = areaItems(ptInv.prog().top).filter(([k, n]) => !ptInv.status(k, n));
      if (list.length) ptInv.setMany(list, "own");
      try {
        window.parent.ptToast(
          list.length ? `Marked ${list.length} as Have` : "Everything up to here is already marked",
        );
      } catch (err) {}
      return;
    }
    const jb = e.target.closest("[data-ijump]");
    if (jb) {
      const el = document.getElementById("ip-" + jb.dataset.ijump);
      if (el) el.scrollIntoView({ block: "start", behavior: "smooth" });
      return;
    }
    const sg = e.target.closest("[data-is]");
    if (sg) {
      more.delete(sg.dataset.ik + "|" + sg.dataset.in);
      const cur = ptInv.status(sg.dataset.ik, sg.dataset.in);
      ptInv.set(sg.dataset.ik, sg.dataset.in, cur === sg.dataset.is ? "" : sg.dataset.is);
      return;
    }
    const al = e.target.closest("[data-iall]");
    if (al) {
      ptInv.setMany(
        listOf(al.dataset.iall).map((x) => [x.k, x.n]),
        al.dataset.v,
      );
      return;
    }
    const bpa = e.target.closest("[data-ibpall]");
    if (bpa) {
      ptInv.setBp(
        listOf(bpa.dataset.ibpall)
          .filter((x) => x.bpOnly)
          .map((x) => x.n),
        !!bpa.dataset.v,
      );
      return;
    }
  });
  box.addEventListener("change", (e) => {
    const t = e.target;
    if (t.id === "invDet") {
      det = t.checked;
      try {
        localStorage.setItem("pt-inv-det", det ? "1" : "0");
      } catch (err) {}
      draw();
      return;
    }
    if (t.dataset.ibp) {
      ptInv.setBp([t.dataset.ibp], t.checked);
      return;
    }
    if (t.dataset.ip) {
      ptInv.setProg({
        [t.dataset.ip]: t.dataset.ip === "rings" || t.dataset.ip === "runes" ? +t.value : t.value,
      });
      return;
    }
    const dn = t.dataset.idl || t.dataset.idm || t.dataset.idq || t.dataset.idc;
    if (dn) {
      const d = Object.assign({ l: "6", m: "None", q: 100 }, ptInv.detail(dn) || {});
      if (t.dataset.idl) d.l = t.value;
      if (t.dataset.idm) d.m = t.value;
      if (t.dataset.idq) d.q = Math.min(100, Math.max(0, +t.value || 0));
      if (t.dataset.idc) d.c = Math.min(8, Math.max(1, +t.value || 1));
      ptInv.setDetail(dn, d);
      return;
    }
    const mn = t.dataset.imu || t.dataset.imk;
    if (mn) {
      const d = Object.assign({}, ptInv.min(mn) || {});
      if (t.dataset.imu) d.u = t.value;
      if (t.dataset.imk) d.kg = t.value === "" ? null : +t.value;
      ptInv.setMin(mn, d);
      return;
    }
  });
  // other tools open this box (Build advisor › Edit what I have)
  window.ptOpenTab = (t) => {
    const on = t === "inv";
    if (on || document.body.classList.contains("invonly")) setMode(on);
  };
  window.ptOpenInventory = () => setMode(true);
  window.ptPickBuildSheet = () => {
    const b = document.getElementById("fromBuild");
    if (b) {
      const d = b.closest("details");
      if (d) d.open = true;
      b.click();
    }
  };
  window.ptInvChanged = () => {
    const y = window.scrollY;
    draw();
    window.scrollTo(0, y);
  };
  draw();
})();
