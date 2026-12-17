// Treasure chests and Excavations: two pages that share this file; the toolkit's tab strip switches between them
const byId = (id) => document.getElementById(id);
const EXCAVATIONS = gameData.excav || { list: [], exp: [] };
const REGIONS = ptRegions();
const PAGE = {
  chest: {
    t: "Treasure chests",
    l: "What every treasure chest and tomb chest can give, and how likely each reward is.",
    ph: "Search a reward or place, e.g. Diamond Catalyst…",
    one: "chest",
    how: [
      "<b>Each reward</b> is the chance for one reward out of the chest: its weight divided by all the weights in that chest.",
      "<b>Per chest</b> is the chance to get at least one, using the chest's average number of rewards and counting every reward as its own roll.",
      "Minerals come from the same area as the chest. Which one you get follows that area's own drop rates, which the Locations page has.",
    ],
  },
  exc: {
    t: "Excavations",
    l: "Cost, time and rewards of every excavation, and how likely each reward is.",
    ph: "Search a reward or site, e.g. Diamond Catalyst or Site D…",
    one: "excavation",
    how: [
      "<b>Each reward</b> is the chance for one reward out of the excavation: its weight divided by all the weights in it.",
      "<b>Per run</b> is the chance to get at least one, using the average number of rewards and counting every reward as its own roll.",
      "The start cost is paid every time. The unlock cost is separate.",
    ],
  },
};
const money = (v) => {
  for (const [x, s] of [
    [1e12, "T"],
    [1e9, "B"],
    [1e6, "M"],
  ])
    if (v >= x) return "$" + formatNumber(v / x, 2) + s;
  return "$" + formatNumber(v, 0);
};
// small chances keep 2 significant digits, so 0.029% doesn't turn into 0%
const formatPercent = (p) => {
  const v = p * 100;
  return v >= 99.95
    ? "99.9%+"
    : (v >= 10 ? v.toFixed(1) : v >= 1 ? v.toFixed(2) : String(+v.toPrecision(2))) + "%";
};
const iconFor = (n) => {
  if (/ Blueprint$/.test(n)) return ptBkIC("Relic", "Blueprint");
  const m = MINERAL_BY_NAME[n.toLowerCase()];
  return m ? m.ic : ptBkIC("Relic", n) || ptBkIC("Consumable", n);
};
const locationLink = (n) => `<span class="lk" data-location="${escapeHtml(n)}">${escapeHtml(n)}</span>`;
const depName = (d) => (d === "Rubble Creek" ? "Rubble Creek Sands" : d);
const POOLS = {
  chest: (gameData.chests || [])
    .map((c) => ({
      n:
        c.chest === "Treasure"
          ? depName(c.place)
          : c.chest.startsWith("Cache") || c.chest === "Sarcophagus"
            ? c.chest
            : c.chest + " chest",
      g: c.place,
      dep: depName(c.dep),
      rw: c.rw,
      r: c.r,
      sf: c.sf,
      pn: c.pn,
      pity: c.pity,
      tomb: c.chest !== "Treasure",
    }))
    .map((c) => ({ ...c, i: (gameData.locs || []).findIndex((l) => l.n === c.dep) }))
    .sort((a, b) => a.i - b.i || a.rw[0] - b.rw[0]),
  exc: EXCAVATIONS.list.map((e) => ({ ...e, dep: e.geo, g: "Excavation Site " + e.site })),
};
Object.values(POOLS)
  .flat()
  .forEach((p) => {
    const tw = p.r.reduce((s, x) => s + x[1], 0),
      n = (p.rw[0] + p.rw[1]) / 2;
    p.rows = p.r
      .map(([k, w]) => ({ k, p: w / tw, pc: 1 - Math.pow(1 - w / tw, n) }))
      .sort((a, b) => b.p - a.p);
  });
const label = (p, k) =>
  k === "RandomOre" ? `Mineral from ${p.dep}` : k === "Geode" ? `Geode from ${p.dep}` : k;
let activeTab = "chest";
try {
  activeTab = localStorage.getItem("pl-loottab") === "exc" ? "exc" : "chest";
} catch (e) {}
const card = (p, q) => {
  const facts =
    activeTab === "exc"
      ? [
          ["Takes", p.secs / 3600 + " hours"],
          ["Unlock", money(p.unlock)],
          ["Start", money(p.start)],
          ["Rewards", p.rw.join("–")],
          ["Geodes from", locationLink(p.geo), 1],
        ]
      : [
          ["Rewards", p.rw.join("–")],
          p.tomb ? ["Minerals from", locationLink(p.dep), 1] : null,
          p.sf ? ["Scarab Fragment", String(+(p.sf * 100).toFixed(2)) + "%, rolled separately"] : null,
        ].filter(Boolean);
  const pic = activeTab === "chest" && !p.tomb ? ptBkIC("Relic", "Treasure Chest") : "";
  return `<section class="card pool"><h2>${pic ? `<img src="${pic}" alt="" width="40" height="40">` : ""}${activeTab === "exc" ? escapeHtml(p.g) + ": " : ""}${escapeHtml(p.n)}</h2>
  <dl class="pf">${facts.map(([k, v, h]) => `<div><dt>${k}</dt><dd>${h ? v : escapeHtml(v)}</dd></div>`).join("")}</dl>
  <table><thead><tr><th>Reward</th><th>Each reward</th><th>Per ${activeTab === "exc" ? "run" : "chest"}</th></tr></thead><tbody>${p.rows
    .map((x) => {
      const s = iconFor(x.k),
        t = label(p, x.k);
      return `<tr${q && t.toLowerCase().includes(q) ? ' class="hit"' : ""}><td><span class="nm">${s ? `<img src="${s}" alt="" width="24" height="24" loading="lazy">` : '<i class="no"></i>'}<span>${escapeHtml(t)}</span></span></td><td>${formatPercent(x.p)}</td><td>${formatPercent(x.pc)}</td></tr>`;
    })
    .join("")}</tbody></table>
  ${p.pity ? `<p class="hint">After ${p.pity} opens without one, you're guaranteed one of these: ${p.pn.map(escapeHtml).join(", ")}.</p>` : ""}${p.pn ? `<p class="hint">Prefers tomb blueprints you don't have yet.</p>` : ""}</section>`;
};
function draw() {
  const q = byId("q").value.trim().toLowerCase(),
    A = POOLS[activeTab];
  const hits = (p) => [
    ...p.rows.filter((x) => label(p, x.k).toLowerCase().includes(q)),
    ...(p.sf && "scarab fragment".includes(q) ? [{ pc: p.sf }] : []),
  ];
  let L = A;
  if (q) {
    const top = (p) => Math.max(0, ...hits(p).map((x) => x.pc));
    L = A.filter((p) => hits(p).length || (p.n + " " + (p.g || "") + " " + p.dep).toLowerCase().includes(q));
    if (L.some((p) => hits(p).length)) L = [...L].sort((a, b) => top(b) - top(a));
  }
  byId("cnt").hidden = !q || !L.length;
  byId("cnt").textContent = q
    ? L.length
      ? `${L.length} ${PAGE[activeTab].one}${L.length === 1 ? "" : "s"}${L.length > 1 && L.some((p) => hits(p).length) ? ", best chance first" : ""}`
      : ""
    : "";
  byId("pools").innerHTML = L.map((p) => card(p, q)).join("") || '<div class="empty">Nothing matches.</div>';
}
function setTab(t) {
  activeTab = t === "exc" ? "exc" : "chest";
  const g = PAGE[activeTab];
  byId("ttl").textContent = document.title = g.t;
  byId("lede").textContent = g.l;
  byId("q").placeholder = g.ph;
  byId("how").innerHTML = g.how.map((x) => `<li>${x}</li>`).join("");
  byId("xpCard").hidden = activeTab !== "exc";
  try {
    localStorage.setItem("pl-loottab", activeTab);
  } catch (e) {}
  try {
    window.parent.ptSubChanged && window.parent.ptSubChanged("loot", activeTab);
  } catch (e) {}
  draw();
}
window.ptOpenTab = (t) => {
  byId("q").value = "";
  setTab(t);
};
// "exc|Lost City": open that page with the search filled in
window.ptFind = (k) => {
  const i = k.indexOf("|");
  byId("q").value = k.slice(i + 1);
  setTab(k.slice(0, i));
};
byId("q").oninput = draw;
byId("xp").textContent = EXCAVATIONS.exp.map((x) => formatNumber(x, 0)).join(", ");
setTab(activeTab);
