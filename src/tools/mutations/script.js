const byId = (id) => document.getElementById(id);
const enchData = gameData.ench || { pan: [], shovel: [], muts: [], chances: {}, cat: {} };
const PERCENT_STATS = new Set(["Shake Speed", "Size Boost", "Modifier Boost", "Sell Boost"]);
const MUTATION_HEX = {
  Silver: "#a9b4be",
  Gold: "#d9a520",
  Diamond: "#5fc8e8",
  Granite: "#8d8d86",
  Overclocked: "#e0602f",
  Festive: "#d23c3c",
  Sunforged: "#e8a93a",
  Prismatic: "#c05bd8",
};
// tabs
const TABS = [
  ["mut", "p-mut"],
  ["pan", "p-pan"],
  ["sh", "p-sh"],
];
let activeTab = "mut";
try {
  activeTab = localStorage.getItem("pmu-tab") || "mut";
} catch (e) {}
// each part is its own tab in the site's top bar, so the heading changes with it
const PAGEINFO = {
  mut: [
    "Equipment Mutations",
    "Every equipment mutation, what it does and how likely you are to roll it at the Mutation Forge.",
  ],
  pan: [
    "Pan Enchants",
    "Every pan enchant and what it does.<br>Pick your pan to see what each enchant would give it.",
  ],
  sh: ["Shovel Enchants", "Every shovel enchant and what it does."],
};
function setTab(t) {
  if (!TABS.some((x) => x[0] === t)) t = "mut";
  activeTab = t;
  byId("ttl").textContent = PAGEINFO[t][0];
  document.querySelector(".lede").innerHTML = PAGEINFO[t][1];
  document.title = PAGEINFO[t][0];
  try {
    window.parent.ptSubChanged && window.parent.ptSubChanged("mutations", t);
  } catch (e) {}
  TABS.forEach(([k, p]) => {
    byId("tab-" + k).setAttribute("aria-selected", String(k === t));
    byId("tab-" + k).tabIndex = k === t ? 0 : -1;
    byId(p).hidden = k !== t;
  });
  try {
    localStorage.setItem("pmu-tab", t);
  } catch (e) {}
}
document.querySelector(".tabs").addEventListener("click", (e) => {
  const b = e.target.closest("[role=tab]");
  if (b) setTab(b.id.slice(4));
});
document.querySelector(".tabs").addEventListener("keydown", (e) => {
  const i = TABS.findIndex((t) => t[0] === activeTab);
  if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
    const n = TABS[(i + (e.key === "ArrowRight" ? 1 : TABS.length - 1)) % TABS.length][0];
    setTab(n);
    byId("tab-" + n).focus();
  }
});
window.ptOpenTab = (t) => setTab(t);
// gear mutations
byId("mcards").innerHTML = enchData.muts
  .map(
    (m) =>
      `<div class="mc" style="--mc:var(--pt-no-mutation,${MUTATION_HEX[m.n] || "var(--accent)"})"><b>${escapeHtml(m.n)}</b>${m.cat && window.ptIc ? `<span class="cat" title="${escapeHtml(m.cat)}">${ptIc(m.cat, "Relic")}</span>` : ""}<span class="x">×${m.x}</span><small>${
        Object.entries(m.a)
          .map(([k, v]) => `+${v}${PERCENT_STATS.has(k) ? "%" : ""} ${escapeHtml(k)}`)
          .join(", ") || "all stats"
      }${m.ev ? `, ${escapeHtml(m.ev)}` : ""}</small></div>`,
  )
  .join("");
const order = ["Prismatic", "Granite", "Overclocked", "Diamond", "Gold", "Silver", "None"];
// what the forge shows follows one rule: each catalyst has a 25% chance to roll a mutation (Silver 50, Gold 20, Diamond 9,
// Overclocked 4.5, Granite 4.5, Prismatic 2 out of 90) and you keep the best one rolled. That gives the custom column.
const CUSTOM_WEIGHTS = [
  ["Silver", 50],
  ["Gold", 20],
  ["Diamond", 9],
  ["Overclocked", 4.5],
  ["Granite", 4.5],
  ["Prismatic", 2],
];
function chanceAt(n) {
  const q = 0.25,
    out = {};
  let F = 0,
    prev = Math.pow(1 - q, n);
  out.None = prev * 100;
  CUSTOM_WEIGHTS.forEach(([k, w]) => {
    F += w / 90;
    const cur = Math.pow(1 - q + q * F, n);
    out[k] = (cur - prev) * 100;
    prev = cur;
  });
  return out;
}
// what rolls really give: one check for getting anything at all, and if it passes the best of all n catalysts counts
// (research/FINDINGS.md, Gear mutations)
function realChanceAt(n) {
  const none = Math.pow(0.75, n),
    out = { None: none * 100 };
  let F = 0,
    prev = 0;
  CUSTOM_WEIGHTS.forEach(([k, w]) => {
    F += w / 90;
    const cur = Math.pow(F, n);
    out[k] = (1 - none) * (cur - prev) * 100;
    prev = cur;
  });
  return out;
}
const formatPercent = (p) =>
  p >= 99.95
    ? "100%"
    : p < 0.005
      ? "0%"
      : p < 1
        ? +p.toFixed(2) + "%"
        : p < 10
          ? +p.toFixed(1) + "%"
          : Math.round(p) + "%";
let customRolls = 20;
try {
  customRolls = Math.max(1, Math.min(999, parseInt(localStorage.getItem("pmu-catn")) || 20));
} catch (e) {}
const FORGE_ROLLS = Array.from({ length: 15 }, (_, i) => i + 1);
const heat = (p) => Math.min(60, p * 1.6).toFixed(0) + "%";
// one odds table: rows holds the text for 1 to 15 catalysts, at(n) gives the custom column
function chanceTable(id, rows, at, customHead) {
  const c = at(customRolls);
  byId(id).innerHTML =
    `<tr><th>Catalysts</th>${FORGE_ROLLS.map((n) => `<th data-lx="l-13076d">${n}</th>`).join("")}<th class="cust">${customHead}</th></tr>` +
    order
      .filter((k) => enchData.chances[k])
      .map(
        (k) =>
          `<tr><td class="nm" style="color:${MUTATION_HEX[k] || "var(--muted)"}">${k === "None" ? "No mutation" : k}</td>${rows(k)
            .map((v) => `<td class="h" style="--p:${heat(parseFloat(v))}">${escapeHtml(v)}</td>`)
            .join("")}<td class="h cust" data-k="${k}" style="--p:${heat(c[k])}">${formatPercent(c[k])}</td></tr>`,
      )
      .join("");
}
const realRolls = FORGE_ROLLS.map(realChanceAt);
chanceTable(
  "chanceReal",
  (k) => realRolls.map((c) => formatPercent(c[k])),
  realChanceAt,
  `<label>Custom <input type="number" id="custN" min="1" max="999" step="1" value="${customRolls}" aria-label="Number of catalysts"></label>`,
);
chanceTable("chance", (k) => enchData.chances[k], chanceAt, `<span id="custShown">${customRolls}</span>`);
function updateCustom() {
  byId("custShown").textContent = customRolls;
  [
    ["chanceReal", realChanceAt],
    ["chance", chanceAt],
  ].forEach(([id, at]) => {
    const c = at(customRolls);
    byId(id)
      .querySelectorAll("td.cust")
      .forEach((td) => {
        td.textContent = formatPercent(c[td.dataset.k]);
        td.style.setProperty("--p", heat(c[td.dataset.k]));
      });
  });
}
byId("custN").oninput = (e) => {
  const v = parseInt(e.target.value);
  if (!(v >= 1)) return;
  customRolls = Math.min(999, v);
  try {
    localStorage.setItem("pmu-catn", String(customRolls));
  } catch (x) {}
  updateCustom();
};
byId("custN").onchange = (e) => (e.target.value = customRolls);
// best way to use a pile of catalysts. Real rolls don't follow the odds the forge shows: there is one check for getting
// anything at all (1 - 0.75^n), and if it passes the best of all n catalysts counts (research/FINDINGS.md, Gear mutations).
// Festive is only in the list while its event runs.
const PLAN_ORDER = [
  ["Silver", 50],
  ["Gold", 20],
  ["Diamond", 9],
  ["Festive", 7.5],
  ["Overclocked", 4.5],
  ["Granite", 4.5],
  ["Prismatic", 2],
];
const planTargets = () => ["Prismatic", "Granite", "Overclocked", ...(planEvent ? ["Festive"] : []), "Diamond"];
// chance that one roll with n catalysts gives the wanted mutation or a better one
function hitChance(n, want) {
  let below = 0;
  for (const [k, w] of PLAN_ORDER) {
    if (k === want) break;
    if (k !== "Festive" || planEvent) below += w / (planEvent ? 97.5 : 90);
  }
  return (1 - Math.pow(0.75, n)) * (1 - Math.pow(below, n));
}
// total catalysts split as evenly as possible over a number of rolls, bigger rolls first
const evenRolls = (total, rolls) =>
  Array.from({ length: rolls }, (_, i) => Math.floor(total / rolls) + (i < total % rolls ? 1 : 0));
function rollPlan(total, want) {
  let best = null;
  for (let r = 1; r <= total; r++) {
    if (best && total / r < 3) break;
    const size = Math.floor(total / r),
      more = total % r,
      hits = more * hitChance(size + 1, want) + (r - more) * hitChance(size, want);
    if (!best || hits > best.hits + 1e-9) best = { rolls: r, hits };
  }
  best.sizes = evenRolls(total, best.rolls);
  let miss = 1,
    used = 0;
  best.sizes.forEach((n) => {
    used += miss * n;
    miss *= 1 - hitChance(n, want);
  });
  return { ...best, chance: 1 - miss, used };
}
let planTotal = 100,
  planWant = "Prismatic",
  planEvent = false;
try {
  planEvent = localStorage.getItem("pmu-planev") === "1";
  planTotal = Math.max(1, Math.min(9999, parseInt(localStorage.getItem("pmu-plann")) || 100));
  if (planTargets().includes(localStorage.getItem("pmu-plant"))) planWant = localStorage.getItem("pmu-plant");
} catch (e) {}
const planPercent = (c) => (c > 0.9995 ? "over 99.9%" : +(c * 100).toFixed(1) + "%");
const rollCount = (n) => `${n} roll${n === 1 ? "" : "s"}`;
function planView() {
  const p = rollPlan(planTotal, planWant),
    big = p.sizes[0],
    small = p.sizes[p.sizes.length - 1],
    bigs = p.sizes.filter((n) => n === big).length,
    one = p.sizes.length === 1;
  const split = one
    ? `1 roll with all ${planTotal}`
    : big === small
      ? `${rollCount(p.sizes.length)} of ${big}`
      : `${rollCount(bigs)} of ${big}, then ${p.sizes.length - bigs} of ${small}`;
  const name = planWant + (planWant === "Prismatic" ? "" : " or better");
  const row = (label, chance, used) =>
    `<tr><td class="nm">${label}</td><td class="r">${planPercent(chance)}</td><td class="r">${used}</td></tr>`;
  byId("planOut").innerHTML =
    `<p class="planbig"><b>${split}</b>${one ? "" : `<span>Stop as soon as you get ${name}. If a roll is worse, press Keep Previous.</span>`}</p>` +
    `<div class="tw"><table class="t"><thead><tr><th></th><th class="r">Chance</th><th class="r">Used on average</th></tr></thead><tbody>${
      one
        ? row("One roll", p.chance, formatNumber(planTotal, 0))
        : row("Split like this", p.chance, formatNumber(Math.round(p.used), 0)) +
          row("All in one roll", hitChance(planTotal, planWant), formatNumber(planTotal, 0))
    }</tbody></table></div>` +
    (one
      ? ""
      : `<p class="muted" data-lx="l-3e65a2">Doing several items? Use the same roll sizes and move on after each hit. ${formatNumber(planTotal, 0)} catalysts get you about ${formatNumber(p.hits, 1)} on average.</p>`);
}
function planOptions() {
  if (!planTargets().includes(planWant)) planWant = "Overclocked";
  byId("planT").innerHTML = planTargets()
    .map((t) => `<option value="${t}">${t}${t === "Prismatic" ? "" : " or better"}</option>`)
    .join("");
  byId("planT").value = planWant;
}
planOptions();
byId("planN").value = planTotal;
byId("planEv").checked = planEvent;
function planSave() {
  try {
    localStorage.setItem("pmu-plann", String(planTotal));
    localStorage.setItem("pmu-plant", planWant);
    localStorage.setItem("pmu-planev", planEvent ? "1" : "0");
  } catch (e) {}
  planView();
}
byId("planN").oninput = (e) => {
  const v = parseInt(e.target.value);
  if (!(v >= 1)) return;
  planTotal = Math.min(9999, v);
  planSave();
};
byId("planN").onchange = (e) => (e.target.value = planTotal);
byId("planT").onchange = (e) => {
  planWant = e.target.value;
  planSave();
};
byId("planEv").onchange = (e) => {
  planEvent = e.target.checked;
  planOptions();
  planSave();
};
planView();
// opened from the search
window.ptCatPlan = () => {
  window.ptOpenTab("mut");
  const go = () => byId("planCard").scrollIntoView({ block: "start" });
  requestAnimationFrame(go);
  setTimeout(go, 250);
};
// catalyst list: search + slot, item rarity, catalyst, catalyst rarity filters; kept per browser
const RARITY_ORDER = ["Common", "Uncommon", "Rare", "Epic", "Legendary", "Mythic", "Exotic", "Ascended"],
  RARITY_HEX = {
    Common: "#a3adb8",
    Uncommon: "#6cc46e",
    Rare: "#68a6f0",
    Epic: "#b880ee",
    Legendary: "#f2b53a",
    Mythic: "#f0687f",
    Exotic: "#f17ad6",
    Ascended: "#ffd36b",
  };
const EQUIP_BY_NAME = Object.fromEntries(gameData.equip.map((x) => [x.n, x]));
const CATALYST_ROWS = Object.entries(enchData.cat).map(([e, c]) => {
  const x = EQUIP_BY_NAME[e] || {},
    m = MINERAL_BY_NAME[c.toLowerCase()] || {};
  return { e, c, er: x.r || "", slot: x.slot || "", cr: m.r || "", ic: m.ic || "" };
});
let filters = { q: "", m: "", s: "er", slot: "", er: [] };
try {
  Object.assign(filters, JSON.parse(localStorage.getItem("pmu-catf") || "{}"));
} catch (e) {}
delete filters.cr;
if (!["er", "en", "cn"].includes(filters.s)) filters.s = "er";
const rarityIndex = (r) => {
  const i = RARITY_ORDER.indexOf(r);
  return i < 0 ? 99 : i;
};
const uniq = (a) => [...new Set(a.filter(Boolean))];
const slots = uniq(CATALYST_ROWS.map((r) => r.slot)).sort(),
  equipRarities = uniq(CATALYST_ROWS.map((r) => r.er)).sort((a, b) => rarityIndex(a) - rarityIndex(b));
const catNames = uniq(CATALYST_ROWS.map((r) => r.c)).sort((a, b) => a.localeCompare(b));
byId("catM").innerHTML =
  '<option value="">Any catalyst</option>' +
  catNames
    .map(
      (c) =>
        `<option value="${escapeHtml(c)}">${escapeHtml(c)} (${CATALYST_ROWS.filter((r) => r.c === c).length})</option>`,
    )
    .join("");
const chip = (k, v, on, col) =>
  `<button type="button" class="chip" data-cf="${k}" data-v="${escapeHtml(v)}" aria-pressed="${on}"${col ? ` style="${on ? "" : `color:${col}`}"` : ""}>${escapeHtml(v || "All")}</button>`;
function catRows() {
  const q = filters.q.trim().toLowerCase();
  let r = CATALYST_ROWS.filter(
    (x) =>
      (!q || (x.e + " " + x.c).toLowerCase().includes(q)) &&
      (!filters.m || x.c === filters.m) &&
      (!filters.slot || x.slot === filters.slot) &&
      (!filters.er.length || filters.er.includes(x.er)),
  );
  const by =
    {
      er: (a, b) => rarityIndex(a.er) - rarityIndex(b.er) || a.e.localeCompare(b.e),
      en: (a, b) => a.e.localeCompare(b.e),
      cn: (a, b) => a.c.localeCompare(b.c) || rarityIndex(a.er) - rarityIndex(b.er),
    }[filters.s] || (() => 0);
  return r.sort(by);
}
function cats() {
  try {
    localStorage.setItem("pmu-catf", JSON.stringify(filters));
  } catch (e) {}
  byId("catQ").value = filters.q;
  byId("catM").value = filters.m;
  byId("catS").value = filters.s;
  byId("catSlot").innerHTML =
    chip("slot", "", !filters.slot) + slots.map((v) => chip("slot", v, filters.slot === v)).join("");
  byId("catER").innerHTML =
    `<button type="button" class="chip" data-cf="erall" data-v="" aria-pressed="${!filters.er.length}">All</button>` +
    [...equipRarities]
      .reverse()
      .map(
        (v) =>
          `<button type="button" class="chip r" data-cf="er" data-v="${escapeHtml(v)}" style="--rc:${rarityColor(v)}" aria-pressed="${filters.er.includes(v)}">${escapeHtml(v)}</button>`,
      )
      .join("");
  const rows = catRows();
  const busy = filters.q || filters.m || filters.slot || filters.er.length;
  byId("catN").textContent = busy
    ? `${rows.length} of ${CATALYST_ROWS.length} items`
    : `${CATALYST_ROWS.length} items`;
  byId("catClr").disabled = !busy;
  byId("cats").innerHTML =
    `<thead><tr><th>Equipment</th><th>Rarity</th><th>Catalyst</th></tr></thead><tbody>${
      rows
        .map(
          (x) =>
            `<tr><td class="nm">${window.ptIc ? ptIc(x.e, "Equipment") : ""}${escapeHtml(x.e)}</td><td><span class="rr" style="--rc:${x.er ? rarityColor(x.er) : "var(--muted)"}">${escapeHtml((x.er + " " + x.slot).trim())}</span></td><td><span class="mat lk" data-mineral="${escapeHtml(x.c)}" title="Ctrl+click to open ${escapeHtml(x.c)}">${x.ic ? `<img src="${x.ic}" alt="" width="22" height="22" loading="lazy">` : ""}${escapeHtml(x.c)}</span></td></tr>`,
        )
        .join("") || '<tr><td colspan="3" class="muted">Nothing matches.</td></tr>'
    }</tbody>`;
}
byId("catQ").oninput = (e) => {
  filters.q = e.target.value;
  cats();
};
byId("catM").onchange = (e) => {
  filters.m = e.target.value;
  cats();
};
byId("catS").onchange = (e) => {
  filters.s = e.target.value;
  cats();
};
byId("catClr").onclick = () => {
  Object.assign(filters, { q: "", m: "", slot: "", er: [] });
  cats();
};
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-cf]");
  if (!b) return;
  const k = b.dataset.cf,
    v = b.dataset.v;
  if (k === "slot") filters.slot = v;
  else if (k === "erall") filters.er = [];
  else filters[k] = filters[k].includes(v) ? filters[k].filter((x) => x !== v) : filters[k].concat(v);
  if (filters.er.length === equipRarities.length) filters.er = [];
  cats();
});
cats();
// opened from the search: the whole catalyst list, at the top of the screen
window.ptCatalysts = () => {
  window.ptOpenTab("mut");
  byId("catClr").click();
  const go = () => byId("catCard").scrollIntoView({ block: "start" });
  requestAnimationFrame(go);
  setTimeout(go, 250);
};
byId("imgCat").onclick = () => {
  if (!catRows().length) {
    ptToast("Nothing to save, no items match");
    return;
  }
  ptExportSave("Equipment catalysts", { els: byId("cats") });
};
// odds shown as % (as in game) or "1 in N"; one setting for both enchant tabs, kept per browser
let oddsFormat = "pct";
try {
  oddsFormat = localStorage.getItem("pmu-ofmt") || "pct";
} catch (e) {}
const formatOdds = (v) => {
  const p = parseFloat(v);
  if (!(p > 0)) return "-";
  if (oddsFormat === "pct") return v;
  const n = 100 / p;
  return "1 in " + (n < 10 ? formatNumber(n, 1) : formatNumber(Math.round(n), 0));
};
const syncOddsButtons = () =>
  document
    .querySelectorAll("[data-ofmt]")
    .forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.ofmt === oddsFormat)));
// pan enchants
const pans = gameData.gear.pans;
let panName = "";
try {
  panName = localStorage.getItem("pmu-pan") || "";
} catch (e) {}
byId("panSel").innerHTML =
  `<option value="">No pan (just show effects)</option>` +
  pans.map((p) => `<option${p.name === panName ? " selected" : ""}>${escapeHtml(p.name)}</option>`).join("");
const panBase = (p) => ({
  "Luck": parseNum(p.luck) || 0,
  "Capacity": parseNum(p.capacity) || 0,
  "Shake Strength": parseNum(p.strength) || 0,
  "Shake Speed": String(p.speed).includes("%") ? parseNum(p.speed) : (parseNum(p.speed) || 0) * 100,
});
// the stat name in each chip is in that stat's colour (Luck green and so on); "Pan Luck" style multipliers stay white
const statChip = (k) => `<b class="sk" style="color:${statVar(k)}">${escapeHtml(k)}</b>`;
function fxChips(e) {
  const out = [];
  Object.entries(e.m).forEach(([k, v]) =>
    out.push([`${v}× <b class="sk">Pan ${escapeHtml(k)}</b>`, v >= 1, k]),
  );
  Object.entries(e.a).forEach(([k, v]) =>
    out.push([
      `${v > 0 ? "+" : "−"}${Math.abs(v)}${PERCENT_STATS.has(k) ? "%" : ""} ${statChip(k)}`,
      v > 0,
      k,
    ]),
  );
  return `<div class="fx">${out.map(([t, u, k]) => `<span class="${u ? "up" : "dn"}" style="--sc:${statVar(k)}">${t}</span>`).join("")}</div>`;
}
// enchants you hide yourself (Hide button on each row); kept per browser
let hiddenEnchants = { pan: [], sh: [] };
try {
  Object.assign(hiddenEnchants, JSON.parse(localStorage.getItem("pmu-hide") || "{}"));
} catch (e) {}
const saveHidden = () => {
  try {
    localStorage.setItem("pmu-hide", JSON.stringify(hiddenEnchants));
  } catch (e) {}
};
const hiddenBar = (k) =>
  hiddenEnchants[k].length
    ? `<span>Hidden:</span>${hiddenEnchants[k].map((n) => `<button type="button" class="hb" data-show="${k}|${escapeHtml(n)}" title="Show ${escapeHtml(n)} again">${escapeHtml(n)} ✕</button>`).join("")}<button type="button" class="hb" data-showall="${k}">Show all</button>`
    : "";
const hideBtn = (k, n) =>
  `<td class="hc phx" data-noexport><button type="button" class="hb" data-hide="${k}|${escapeHtml(n)}" aria-label="Hide ${escapeHtml(n)}" title="Hide"><span class="hl">Hide</span><span class="hs">✕</span></button></td>`;
const hideButton = (k, n) =>
  `<button type="button" class="phb pho" data-hide="${k}|${escapeHtml(n)}" aria-label="Hide ${escapeHtml(n)}" title="Hide">✕</button>`;
// a header with a shorter label for phones
const headerHtml = (l, s2) => `<span class="hl">${l}</span><span class="hs">${s2}</span>`;
function panRows() {
  const p = pans.find((x) => x.name === byId("panSel").value);
  const only = byId("onlyAeth").checked;
  const base = p ? panBase(p) : null;
  const rows = enchData.pan
    .filter((e) => (!only || parseFloat(e.ch[2]) > 0) && !hiddenEnchants.pan.includes(e.n))
    .map((e) => {
      let res = null;
      if (base) {
        res = {};
        ["Luck", "Capacity", "Shake Strength"].forEach(
          (k) => (res[k] = base[k] * (e.m[k] || 1) + (e.a[k] || 0)),
        );
      }
      return { e, res };
    });
  return {
    p,
    base,
    only,
    rows,
    bestLuck: base && rows.length ? Math.max(...rows.map((r) => r.res.Luck)) : null,
  };
}
function panTable() {
  const { base, rows, bestLuck } = panRows();
  byId("pans").innerHTML =
    `<thead><tr><th>Enchant</th><th>Effect</th>${base ? `<th class="r">${headerHtml("Pan Luck", "Luck")}</th><th class="r">${headerHtml("Pan Capacity", "Cap.")}</th>` : ""}<th class="r">${headerHtml("Aurorite", "Aur.")}</th><th class="r">${headerHtml("Aetherite", "Aeth.")}</th><th class="r">${headerHtml("Aetherium", "Aethm.")}</th><th class="phx">Book</th><th class="phx" data-noexport></th></tr></thead><tbody>${
      rows
        .map(
          ({
            e,
            res,
          }) => `<tr class="${res && res.Luck === bestLuck ? "best" : ""}"><td class="nm"><span class="nmw">${escapeHtml(e.n)}${hideButton("pan", e.n)}</span>${e.src ? `<small class="pho">${escapeHtml(e.src)}</small>` : ""}</td><td class="full">${fxChips(e)}</td>
    ${res ? `<td class="r" data-l="Luck"><span class="frm">${formatNumber(base.Luck, 2)} → </span><b>${formatNumber(res.Luck, 1)}</b></td><td class="r" data-l="Capacity"><span class="frm">${formatNumber(base.Capacity, 2)} → </span><b>${formatNumber(res.Capacity, 1)}</b></td>` : ""}
    <td class="r" data-l="Aurorite">${formatOdds(e.ch[0])}</td><td class="r" data-l="Aetherite">${formatOdds(e.ch[1])}</td><td class="r" data-l="Aetherium">${formatOdds(e.ch[2])}</td><td class="muted phx" data-lx="l-ea8bbc">${e.src ? (window.ptIc ? ptIc(e.src, "Relic") : "") + escapeHtml(e.src) : "-"}</td>${hideBtn("pan", e.n)}</tr>`,
        )
        .join("") || `<tr><td colspan="10" class="muted">Every enchant here is hidden.</td></tr>`
    }</tbody>`;
  byId("panHid").innerHTML = hiddenBar("pan");
  try {
    localStorage.setItem("pmu-pan", byId("panSel").value);
  } catch (e) {}
}
byId("panSel").onchange = panTable;
byId("onlyAeth").onchange = panTable;
panTable();
// shovel enchants
function shTable() {
  const rows = enchData.shovel.filter((e) => !hiddenEnchants.sh.includes(e.n));
  byId("shovels").innerHTML =
    `<thead><tr><th>Enchant</th><th>Effect</th><th class="r">${headerHtml("Aetherite", "Aeth.")}</th><th class="r">${headerHtml("Aetherium", "Aethm.")}</th><th class="phx">Unlock</th><th class="phx" data-noexport></th></tr></thead><tbody>${rows.map((e) => `<tr><td class="nm"><span class="nmw">${escapeHtml(e.n)}${hideButton("sh", e.n)}</span><small class="pho lockt ${e.lock ? "l" : "u"}">${e.lock ? "Seed of Light quest" : "Always available"}</small></td><td class="full">${escapeHtml(e.d)}</td><td class="r" data-l="Aetherite">${formatOdds(e.ch[0])}</td><td class="r" data-l="Aetherium">${formatOdds(e.ch[1])}</td><td class="phx"><span class="lockt ${e.lock ? "l" : "u"}">${e.lock ? "Seed of Light quest" : "Always available"}</span></td>${hideBtn("sh", e.n)}</tr>`).join("") || `<tr><td colspan="6" class="muted">Every enchant here is hidden.</td></tr>`}</tbody>`;
  byId("shHid").innerHTML = hiddenBar("sh");
}
shTable();
document.addEventListener("click", (e) => {
  const o = e.target.closest("[data-ofmt]");
  if (o) {
    oddsFormat = o.dataset.ofmt;
    try {
      localStorage.setItem("pmu-ofmt", oddsFormat);
    } catch (x) {}
    syncOddsButtons();
    panTable();
    shTable();
    return;
  }
  const h = e.target.closest("[data-hide],[data-show],[data-showall]");
  if (!h) return;
  if (h.dataset.showall) {
    hiddenEnchants[h.dataset.showall] = [];
  } else {
    const [k, n] = (h.dataset.hide || h.dataset.show).split("|");
    hiddenEnchants[k] = h.dataset.hide
      ? [...new Set([...hiddenEnchants[k], n])]
      : hiddenEnchants[k].filter((x) => x !== n);
  }
  saveHidden();
  panTable();
  shTable();
});
// ---- save each tab as an image ----
const MUTATION_HEX_ALL = { ...MUTATION_HEX, None: "#98a2ad" };
const chipsOf = (e) => {
  const out = [];
  Object.entries(e.m).forEach(([k, v]) => out.push({ t: `${v}× Pan ${k}`, col: "#e6e9ec" }));
  Object.entries(e.a).forEach(([k, v]) =>
    out.push({
      t: `${v > 0 ? "+" : "−"}${Math.abs(v)}${PERCENT_STATS.has(k) ? "%" : ""} ${k}`,
      col: v > 0 ? statHex(k) : "#ef7a66",
    }),
  );
  return out;
};
byId("imgMut").onclick = () => ptExportSave("Equipment mutations", { els: byId("mcards") });
byId("imgPan").onclick = () => {
  const { p, rows } = panRows();
  if (!rows.length) {
    ptToast("Nothing to save, every enchant is hidden");
    return;
  }
  ptExportSave(p ? `Pan enchants on ${p.name}` : "Pan enchants", { els: byId("pans") });
};
byId("imgSh").onclick = () => {
  if (!enchData.shovel.some((e) => !hiddenEnchants.sh.includes(e.n))) {
    ptToast("Nothing to save, every enchant is hidden");
    return;
  }
  ptExportSave("Shovel enchants", { els: byId("shovels") });
};
syncOddsButtons();
setTab(TABS.some((t) => t[0] === activeTab) ? activeTab : "mut");
