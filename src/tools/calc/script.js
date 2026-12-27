const byId = (id) => document.getElementById(id);
const GEAR = gameData.gear;
const EQUIPMENT = gameData.equip;
const EQUIP_BY_NAME = Object.fromEntries(EQUIPMENT.map((x) => [x.n, x]));
const STATS = [
  "Luck",
  "Capacity",
  "Shake Strength",
  "Shake Speed",
  "Dig Strength",
  "Dig Speed",
  "Size Boost",
  "Modifier Boost",
  "Sell Boost",
  "Inventory Size",
  "Walk Speed",
  "Jump Power",
  "Toughness",
  "Duplicate Chance",
];
const PERCENT_STATS = new Set(["Shake Speed", "Dig Speed", "Size Boost", "Modifier Boost", "Sell Boost", "Duplicate Chance"]);
// stats that are only added up: no boost multiplies them
const ADDED_ONLY = new Set(["Toughness", "Inventory Size", "Duplicate Chance"]);
const EQUIP_SLOTS = [
  ["neck", "Necklace", "Necklace"],
  ["charm", "Charm", "Charm"],
  ...Array.from({ length: 8 }, (_, i) => ["r" + i, "Ring " + (i + 1), "Ring"]),
];
// equipment mutations come from the shared data (src/data/ench.js), with "None" first
const MUTS = [["None", 1, {}], ...gameData.ench.muts.map((x) => [x.n, x.x, x.a])];
const MUTATION_BY_NAME = Object.fromEntries(MUTS.map((m) => [m[0], m]));
const mutLabel = (m) =>
  m[0] === "None" ? "No mutation" : `${m[0]} ×${m[1]}${Object.keys(m[2]).length ? " +" : ""}`;
const MUSEUM_RARITY_BONUS = {
  Common: 0.0051,
  Uncommon: 0.0075,
  Rare: 0.0125,
  Epic: 0.02,
  Legendary: 0.03,
  Mythic: 0.05,
  Exotic: 0.08,
};
const MODS = Object.fromEntries(gameData.mods.map((m) => [m[0], m]));
window.setupState = null;
let setup = {
  pan: "Rusty Pan",
  shovel: "Rusty Shovel",
  slots: {},
  mus: "board",
  b: {},
  n: { friendTotem: -1, friends: 0, mastery: 0, flatLuck: 0, flatDig: 0 },
  owned: false,
};
window.setupState = setup;
try {
  const s = JSON.parse(localStorage.getItem("pcalc") || "null");
  if (s) setup = Object.assign(setup, s, { b: Object.assign({}, s.b), n: Object.assign(setup.n, s.n) });
} catch (e) {}
// a potion or consumable is on or off: drop copies an older version could add twice
["pots", "cons"].forEach((k) => {
  if (Array.isArray(setup[k])) setup[k] = [...new Set(setup[k])];
});
// rings you can wear only one of: their description says so (src/data/equip.js), and every tool reads it from there
const ONE_ONLY = new Set(
  gameData.equip.filter((x) => /only one can be worn/i.test(x.d || "")).map((x) => x.n),
);
{
  const seen = new Set();
  Object.keys(setup.slots)
    .sort()
    .forEach((k) => {
      const v = setup.slots[k];
      if (v && ONE_ONLY.has(v.n)) {
        if (seen.has(v.n)) v.n = "";
        else seen.add(v.n);
      }
    });
}
window.setupState = setup;
Object.values(setup.slots).forEach((v) => {
  if (v && v.l === "p") {
    v.l = "6";
    v.m = "Prismatic";
  }
});
const save = () => {
  try {
    localStorage.setItem("pcalc", JSON.stringify(setup, ptSkipDraftRoll));
  } catch (e) {}
};
const isOwned = (n) => !!(Store.get(n) || {}).own;
// tool selects
function fillSel(el, items, cur, blank) {
  const list = items.filter((x) => !setup.owned || isOwned(x.name || x.n) || (x.name || x.n) === cur);
  el.innerHTML =
    (blank ? `<option value="">${blank}</option>` : "") +
    list
      .map((x) => {
        const n = x.name || x.n;
        return `<option value="${escapeHtml(n)}"${n === cur ? " selected" : ""}>${escapeHtml(n)}${x.r ? ", " + x.r : ""}</option>`;
      })
      .join("");
}
function buildSlots() {
  byId("slots").innerHTML = EQUIP_SLOTS.map(([k, l, slot]) => {
    const v = setup.slots[k] || {};
    return `<div class="slot"><span class="sl">${l}<small data-source="${k}"></small></span>
    <button type="button" class="pick it" data-pick="${k}" aria-haspopup="listbox" aria-label="${l}"></button>
    <select data-lvl="${k}" aria-label="${l} stars"><option value="0">0★</option><option value="1">1★</option><option value="5">5★</option><option value="6">6★</option></select>
    <select data-mut="${k}" data-ptmut aria-label="${l} mutation">${MUTS.map((m) => `<option value="${m[0]}">${mutLabel(m)}</option>`).join("")}</select>
    <span class="qw"><button type="button" class="qbtn" data-qopen="${k}" title="Quality: where the roll lands (100% = best). Click to change"${(v.q ?? 100) !== 100 || ["0", "1", "5"].includes(v.l) ? " hidden" : ""}>${ptEnteredStats(v) ? "Entered stats" : "100%"}</button><input type="number" min="0" max="100" data-q="${k}" value="${v.q ?? 100}" aria-label="${l} quality %" title="Quality %"${(v.q ?? 100) !== 100 || ["0", "1", "5"].includes(v.l) ? "" : " hidden"}></span><button type="button" class="eds" data-edit-slot="${k}" title="Edit stats" aria-label="Edit stats for ${l}">✎</button></div>`;
  }).join("");
  EQUIP_SLOTS.forEach(([k, , slot]) => {
    const v = setup.slots[k] || {};
    document.querySelector(`[data-lvl="${k}"]`).value = ["0", "1", "5"].includes(v.l) ? v.l : "6";
    document.querySelector(`[data-mut="${k}"]`).value = v.m || "None";
  });
}
function fillTools() {}
// museum sources: the planner's current board plus every saved loadout
function musSources() {
  const src = [
    ["none", "No museum"],
    ["custom", "Custom museum (edit below)"],
    ["board", "Museum planner (current board)"],
  ];
  try {
    (JSON.parse(localStorage.getItem("mp-loadouts") || "[]") || []).forEach(
      (o) => o && o.name && src.push(["lo:" + o.name, "Saved loadout: " + o.name]),
    );
  } catch (e) {}
  return src;
}
function musBoard(st) {
  st = st || setup;
  try {
    if (st.mus === "custom") return st.museumBoard || null;
    if (st.mus === "board") return JSON.parse(localStorage.getItem("mp-board") || "null");
    if (st.mus.startsWith("lo:")) {
      const o = (JSON.parse(localStorage.getItem("mp-loadouts") || "[]") || []).find(
        (o) => o && o.name === st.mus.slice(3),
      );
      return o && o.board;
    }
  } catch (e) {}
  return null;
}
function musTotals(st) {
  const t = {};
  const b = musBoard(st);
  if (!b) return { t, n: 0 };
  let n = 0;
  Object.entries(b).forEach(([r, arr]) =>
    (arr || []).forEach((sl) => {
      if (!sl || !sl.m) return;
      n++;
      const m = MINERAL_BY_NAME[String(sl.m).toLowerCase()];
      (m && m.mu ? m.mu.b : []).forEach(([s, v]) => (t[s] = (t[s] || 0) + v));
      let md = MODS[sl.u || "None"];
      if (!md && String(sl.u || "").startsWith("Any of: ")) {
        const l = String(sl.u)
          .slice(8)
          .split("/")
          .map((x) => MODS[x.trim()])
          .filter(Boolean);
        if (l.length) md = l.reduce((a, b) => (b[1].length * b[2] < a[1].length * a[2] ? b : a));
      }
      if (md) md[1].forEach((s) => (t[s] = (t[s] || 0) + (MUSEUM_RARITY_BONUS[r] || 0) * md[2]));
    }),
  );
  return { t, n };
}
function fillMus() {
  const src = musSources();
  if (!src.some((s) => s[0] === setup.mus)) setup.mus = "board";
  byId("mus").innerHTML = src
    .map(
      ([v, l]) =>
        `<option value="${escapeHtml(v)}"${v === setup.mus ? " selected" : ""}>${escapeHtml(l)}</option>`,
    )
    .join("");
}
// parse "+25% Size Boost, 1.1× additional Luck"
function passive(p) {
  const o = {};
  let lm = 1;
  String(p || "")
    .split(/,\s*/)
    .forEach((t) => {
      let m = t.match(/^([+\-−]?\d+(?:\.\d+)?)%\s*(Size Boost|Modifier Boost|Sell Boost)/i);
      if (m) {
        const k = m[2].toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
        o[k] = (o[k] || 0) + parseFloat(m[1].replace("−", "-"));
      }
      m = t.match(/(\d+(?:\.\d+)?)\s*×\s*additional Luck/i);
      if (m) lm *= parseFloat(m[1]);
    });
  return { o, lm };
}
const equipValue = (s, l, q, mult) => {
  const [lo, hi] = ptStarRange(s, l);
  return (lo + ((hi - lo) * q) / 100) * ptMutMul(s[0], mult);
};
// Beach Umbrella and Mass Reactor add base luck for the next pan, from how many minerals a pan holds.
// Minerals per pan: average panItems (the game's formula, shared), most ≈ 2.5 × √capacity.
// Umbrella: +25 per modified mineral (chance: ptAnyMod). Reactor: +25 per mineral over 20.
const ROLLING_TRINKETS = { "Beach Umbrella": 1, "Mass Reactor": 1 };
function trinketLuck(n, cap, mb, max) {
  const c = Math.max(0, cap),
    k = max ? Math.floor(2.5 * Math.sqrt(c)) : panItems(c),
    pm = ptAnyMod(mb);
  return { n: k, pm, luck: n === "Beach Umbrella" ? 25 * k * pm : Math.max(0, 25 * (k - 20)) };
}
const trinketLabel = (n, max) => (ROLLING_TRINKETS[n] ? `${n} (${max ? "max" : "average"} roll)` : n);
// permanent quest buffs: kept when boosts are reset
const PERMANENT_BUFFS = ["trader", "lighthouse", "ancient", "spirits"];
// Tomb Mastery levels 1–5: flat luck (in-game panel; each level also adds 3s of tomb time)
const TOMB_MASTERY_LUCK = [0, 50, 100, 200, 350, 500];
// limited-time consumables: kept apart from potions. Values from the Relics list.
const LIMITED_CONSUMABLES = [
  { n: "Luck Booster", fx: "2× Luck, 15 min", p: { Luck: 1 } },
  { n: "Candy Corn", fx: "+0.5× Luck, 10 min", p: { Luck: 0.5 } },
  { n: "Gingerbread Cookie", fx: "+0.5× Luck, 10 min", p: { Luck: 0.5 } },
  {
    n: "Ghost Gummy",
    fx: "+0.5× Dig and Shake Strength, 10 min",
    p: { "Dig Strength": 0.5, "Shake Strength": 0.5 },
  },
];
// Sun Blessing, the Pharaoh Set passive (Pharaoh's Pan and Shovel): one charge bar, filled in the sun or by Luminant Totems, counted once; luck and capacity need both pieces, one piece alone gives half the speed
const sunGear = (S) => {
  const pan = GEAR.pans.find((x) => x.name === S.pan),
    sh = GEAR.shovels.find((x) => x.name === S.shovel);
  const has = (x) => x && /Sun Blessing/i.test((x.passive || "") + " " + (x.description || ""));
  return [has(pan) ? S.pan : "", has(sh) ? S.shovel : ""].filter(Boolean);
};
// the bar only fills with both Pharaoh pieces on (pan and shovel)
const sunOn = (S) => !S.noSun && (sunGear(S).length > 1 || !!S.sunKeep);
// streak enchants, counted at a full perfect-dig streak while the tick is on: Rhythmic up to 1.3× luck, Non Euclidean up to 2× capacity
const STREAK = { "Rhythmic": ["Luck", 0.3], "Non Euclidean": ["Capacity", 1] };
// Sun Blessing charge, 0 to 1 (full unless set). Capacity only starts at 50% charge and reaches +0.4× when full
const sunCharge = (S) => Math.min(1, Math.max(0, S.sunCh == null ? 1 : +S.sunCh / 100));
const rhythmOn = (S) => !!STREAK[S.shEn] && S.rhy !== false;
function compute(S0) {
  const S = S0 || window.setupState;
  const base = Object.fromEntries(STATS.map((s) => [s, 0]));
  let luckMult = 1,
    totemMult = 1,
    toolLuck = 0;
  const notes = [];
  // the Candy Cane Trinket empowers the Christmas tools: their `emp` stats replace the normal ones
  const emp = (x) => (x && x.emp && S.trinket === "Candy Cane Trinket" ? { ...x, ...x.emp } : x);
  const pan = emp(GEAR.pans.find((x) => x.name === S.pan)),
    sh = emp(GEAR.shovels.find((x) => x.name === S.shovel));
  const EN = gameData.ench || { pan: [], shovel: [] };
  const pe = EN.pan.find((e) => e.n === S.panEn),
    se = EN.shovel.find((e) => e.n === S.shEn);
  if (pan) {
    const pm = (k) => (pe && pe.m[k] ? pe.m[k] : 1);
    base.Luck += (parseNum(pan.luck) || 0) * pm("Luck");
    base.Capacity += (parseNum(pan.capacity) || 0) * pm("Capacity");
    base["Shake Strength"] += (parseNum(pan.strength) || 0) * pm("Shake Strength");
    const sp = String(pan.speed).includes("%") ? parseNum(pan.speed) : (parseNum(pan.speed) || 0) * 100;
    base["Shake Speed"] += sp;
    if (pe)
      Object.entries(pe.a).forEach(([k, v]) => {
        if (k in base) base[k] += v;
      });
    const p = passive(pan.passive);
    Object.entries(p.o).forEach(([k, v]) => (base[k] += v));
    toolLuck += p.lm - 1;
    if (/totem/i.test(pan.passive || "")) notes.push(`${pan.name} also boosts totems (not counted).`);
  }
  if (sh) {
    base["Dig Strength"] += parseNum(sh.strength) || 0;
    base["Dig Speed"] += (parseNum(sh.speed) || 0) * 100;
    base.Toughness = (parseNum(sh.toughness) || 0) + (se && se.tough ? se.tough : 0);
    if (se && !se.tough && !STREAK[se.n]) notes.push(`${se.n}: ${se.d}`);
    const p = passive(sh.passive);
    toolLuck += p.lm - 1;
    if (/25% buffs from Totems/i.test(sh.passive || "")) totemMult = 1.25;
  }
  // Embalmer's Salt: +0.25% sell value per item panned, up to +100%. Counted as maxed out, added like gear.
  if (S.trinket === "Embalmer's Salt") base["Sell Boost"] += 100;
  EQUIP_SLOTS.forEach(([k]) => {
    const v = S.slots[k];
    if (!v || !v.n) return;
    const x = EQUIP_BY_NAME[v.n];
    if (!x) return;
    const entered = ptEnteredStats(v);
    if (entered) {
      for (const [n, value] of Object.entries(entered)) if (n in base) base[n] += value;
      return;
    }
    const mu = MUTATION_BY_NAME[v.m || "None"] || MUTS[0];
    x.st.forEach((s) => {
      const n = s[0];
      if (!(n in base)) return;
      base[n] += equipValue(s, v.l || "6", v.q ?? 100, mu[1]);
    });
    Object.entries(mu[2]).forEach(([n, a]) => (base[n] += a));
  });
  // at night, pieces with Night Luck (Dullahan's Curse) add it to their luck, scaled by stars, roll and mutation like any stat
  if (S.b.night)
    EQUIP_SLOTS.forEach(([k]) => {
      const v = S.slots[k];
      if (!v || !v.n) return;
      const x = EQUIP_BY_NAME[v.n];
      if (!x) return;
      const s = x.st.find((s) => s[0] === "Night Luck");
      if (!s) return;
      const mu = MUTATION_BY_NAME[v.m || "None"] || MUTS[0];
      base.Luck +=
        ptEnteredStats(v)?.["Night Luck"] ??
        equipValue(s, v.l || "6", v.q ?? 100, mu[1]);
    });
  const flat = Object.fromEntries(STATS.map((s) => [s, 0]));
  flat.Luck = Math.max(0, +S.n.flatLuck || 0);
  // permanent quest luck (flat points): Lighthouse +3, Ancient +5, Spirits +50, Dredge Master +3 a quest, login Experience +5 a point
  flat.Luck +=
    (S.b.lighthouse ? 3 : 0) +
    (S.b.ancient ? 5 : 0) +
    (S.b.spirits ? 50 : 0) +
    3 * Math.max(0, +S.n.dredge || 0) +
    5 * Math.max(0, +S.n.xp || 0) +
    (TOMB_MASTERY_LUCK[+S.n.tomb || 0] || 0);
  flat["Dig Strength"] = Math.max(0, +S.n.flatDig || 0);
  // Trader's Recommendation: permanent quest reward, +20 flat Sell Boost. Almost everyone has it, so it's on unless unticked.
  if (S.b.trader !== false) flat["Sell Boost"] += 20;
  const pile = Object.fromEntries(STATS.map((s) => [s, 0]));
  // Nebula Pan and Starcrusher "1.1× additional Luck": +0.1× on the luck boost pile, like other boosts
  pile.Luck += toolLuck;
  const mt = musTotals(S);
  Object.entries(mt.t).forEach(([k, v]) => {
    if (k in pile) pile[k] += v;
  });
  const b = S.b;
  // potions add flat points (their % lines go straight onto the % stats)
  (S.pots || []).forEach((pn) => {
    const p = ((gameData.x2 || {}).potions || []).find((x) => x.n === pn);
    if (!p) return;
    String(p.fx)
      .replace(/\([^)]*\)\s*$/, "")
      .split(/,\s*/)
      .forEach((part) => {
        const m = part.match(/^\+?(-?[\d.,]+)(%?)\s+(.+)$/);
        if (!m) return;
        let k = m[3].trim().replace(/Walkspeed|WalkSpeed/i, "Walk Speed");
        k = STATS.find((s) => s.toLowerCase() === k.toLowerCase()) || k;
        if (k in flat) flat[k] += parseFloat(m[1].replace(/,/g, ""));
      });
  });
  if (b.purity) pile.Luck += 1;
  if (b.vet) pile.Luck += 0.25;
  const RU = S.runes || [];
  if (RU.includes("Speed I")) flat["Walk Speed"] += 2;
  if (RU.includes("Mountain Climber")) flat["Walk Speed"] += 3;
  // Bunny: +5% Modifier Boost for every point of bonus Jump Power (gear), like Summit Seeker does with Walk Speed
  if (RU.includes("Bunny")) {
    const jb = Math.max(0, base["Jump Power"] + flat["Jump Power"]);
    flat["Modifier Boost"] += 5 * jb;
  }
  if (RU.includes("Summit Seeker")) {
    const wb = Math.max(0, base["Walk Speed"] + flat["Walk Speed"]);
    flat["Dig Speed"] += 5 * wb;
    flat["Shake Speed"] += 5 * wb;
  }
  RU.filter((n) => /Critical|Annihilation|Discovery|Explorer|Eternity|Singularity|Seeker/.test(n)).forEach(
    (n) => {
      const r = ((gameData.x2 || {}).runes || []).find((x) => x.n === n);
      if (r) notes.push(`${n}: ${r.d}`);
    },
  );
  if (S.totemKeep) totemMult = S.totemKeep; // breakdown: the shovel's totem bonus is credited to the totem lines
  if (b.luckTotem) pile.Luck += 1 * totemMult;
  if (b.strTotem) {
    pile["Dig Strength"] += 1 * totemMult;
    pile["Shake Strength"] += 1 * totemMult;
  }
  if (b.lumTotem) {
    pile.Capacity += 0.5 * totemMult;
    flat["Shake Speed"] += 50;
    flat["Dig Speed"] += 50;
  }
  const ft = Math.min(19, Math.floor(+S.n.friendTotem));
  if (ft >= 0) pile.Luck += (0.4 + 0.2 * ft) * totemMult;
  pile.Luck +=
    Math.max(0, Math.min(0.5, 0.1 * (+S.n.friends || 0))) +
    (b.sun ? 0.2 : 0) +
    (b.solo ? 0.2 : 0) +
    (+S.n.mastery || 0);
  // Sun Blessing at full charge (assumed): +2× luck, +100% dig/shake speed (added before the multipliers), +0.4× capacity
  if (!S.noSun && !S.sunKeep && sunGear(S).length === 1)
    notes.push(
      "Sun Blessing with one Pharaoh piece: up to +50% Dig and Shake Speed as the bar fills. Its luck and capacity need both the Pharaoh's Pan and the Pharaoh's Shovel.",
    );
  // Pharaoh Set passive: up to +2× luck and +100% dig and shake speed as the bar fills (counted in step with the charge)
  if (sunOn(S)) {
    const c = sunCharge(S);
    pile.Luck += 2 * c;
    flat["Dig Speed"] += 100 * c;
    flat["Shake Speed"] += 100 * c;
    pile.Capacity += 0.4 * Math.max(0, (c - 0.5) / 0.5);
  }
  // one Pharaoh piece alone still charges the bar: up to +50% dig and shake speed (each piece gives half of the set's +100%)
  else if (!S.noSun && sunGear(S).length === 1) {
    const c = sunCharge(S);
    flat["Dig Speed"] += 50 * c;
    flat["Shake Speed"] += 50 * c;
  }
  // Rhythmic shovel enchant at a full perfect-dig streak (assumed when ticked)
  if (rhythmOn(S)) {
    const [st, v] = STREAK[S.shEn];
    pile[st] += v;
  }
  if (b.daily) pile.Luck += 1;
  if (b.xmas) pile.Luck += 11;
  if (b.dailyStr) pile["Dig Strength"] += 1;
  if (b.empower) {
    pile.Luck += 0.4;
    pile.Capacity += 0.4;
  }
  if (b.egg) {
    pile.Luck += 0.5;
    pile.Capacity += 0.5;
    pile["Modifier Boost"] += 0.5;
    pile["Walk Speed"] += 0.5;
  }
  (S.cons || []).forEach((cn) => {
    const c = LIMITED_CONSUMABLES.find((x) => x.n === cn);
    if (c) Object.entries(c.p).forEach(([k, v]) => (pile[k] += v));
  });
  if (b.cookie)
    STATS.forEach((s) => {
      if (!ADDED_ONLY.has(s)) pile[s] += 1;
    });
  // luck trinkets
  if (S.trinket === "Nomad's Compass" && !S.nomadOff) luckMult *= 1.9; // stacked: 6 deposits × +15%, multiplies total luck (nomadOff: not stacked, counts as nothing)
  if (S.trinket === "Senet Die") luckMult *= 1.33; // x0.5–x3 per full pan, counted as ×1.33
  if (S.trinket === "Candy Cane Trinket") luckMult *= 1.1; // every other pan +20% luck (the pans between give +20% items, see panKept)
  let trk = null;
  if (ROLLING_TRINKETS[S.trinket]) {
    const cap = (base.Capacity + flat.Capacity) * (1 + pile.Capacity),
      mb = (base["Modifier Boost"] + flat["Modifier Boost"]) * (1 + pile["Modifier Boost"]);
    trk = trinketLuck(S.trinket, cap, mb, !!S.trkMax);
    if (S.trkFix != null) trk.luck = S.trkFix;
    base.Luck += trk.luck;
  }
  let ev = 1;
  if (b.meteor) ev *= 2;
  if (b.weather) ev *= 1.5;
  if (b.luck4) ev *= 4;
  const tot = {};
  STATS.forEach((s) => {
    tot[s] = ADDED_ONLY.has(s)
      ? base[s] + flat[s]
      : (base[s] + flat[s]) * (1 + pile[s]);
  });
  tot.Luck *= ev * luckMult;
  if (b.mbEv) tot["Modifier Boost"] *= 1.5;
  if ((S.runes || []).includes("Equalizer")) {
    const a = (tot["Dig Speed"] + tot["Shake Speed"]) / 2;
    tot["Dig Speed"] = a;
    tot["Shake Speed"] = a;
  }
  // the game doesn't let Dig Speed go below 10%
  tot["Dig Speed"] = Math.max(10, tot["Dig Speed"]);
  // Volcanic rune: +25% Size Boost on Scorching ores, multiplied like the rest of the Size Boost. Kept beside the totals (the other ores don't get it):
  // the share of ores that are Scorching, and the Size Boost they get
  const sc =
    RU.includes("Volcanic") && !b.purity ? modChanceCalc("Scorching", tot["Modifier Boost"], tot.Luck) : 0;
  const vu = sc ? 25 * (1 + pile["Size Boost"]) : 0;
  Object.defineProperty(tot, "scorch", { value: sc });
  Object.defineProperty(tot, "volc", { value: vu });
  Object.defineProperty(tot, "crit", { value: ptCrit(RU, S.shEn) });
  if (RU.includes("Volcanic"))
    notes.push(
      `Volcanic: Scorching ores get +25% Size Boost, before your multipliers. ${sc ? `That's +${formatNumber(vu, 0)}% with yours. About ${formatNumber(sc * 100, 1)}% of your ores come out Scorching, so it's +${formatNumber(vu * sc, 1)}% on average` : b.purity ? "Purity stops modifiers, so it does nothing" : "With no Modifier Boost it does nothing"} (not in the Size Boost total).`,
    );
  return { base, flat, pile, tot, ev, luckMult, mt, notes, trk, totemMult, toughness: base.Toughness };
}
// Size Boost with the Volcanic rune's average counted in
const sizeEff = (t) => (t["Size Boost"] || 0) + (t.volc || 0) * (t.scorch || 0);
// ---- isolate parts: which groups count, and what each single part adds ----
const GROUPS = [
  ["tools", "Tools"],
  ["jewelry", "Equipment"],
  ["museum", "Museum"],
  ["boosts", "Boosts"],
  ["events", "Events"],
];
function strip(st, g) {
  const t = clone(st);
  if (g === "tools") {
    t.pan = "";
    t.shovel = "";
    t.panEn = "";
    t.shEn = "";
    t.trinket = "";
    t.trkMax = false;
  } else if (g === "jewelry") {
    t.slots = {};
  } else if (g === "museum") {
    t.mus = "none";
  } else if (g === "boosts") {
    const keep = { meteor: t.b.meteor, weather: t.b.weather };
    PERMANENT_BUFFS.forEach((k) => (keep[k] = t.b[k]));
    t.b = keep;
    t.n = {
      friendTotem: -1,
      friends: 0,
      mastery: t.n.mastery || 0,
      flatLuck: 0,
      flatDig: 0,
      dredge: t.n.dredge,
      xp: t.n.xp,
      tomb: t.n.tomb,
    };
    t.pots = [];
    t.runes = [];
    t.cons = [];
  } else if (g === "events") {
    t.b = Object.assign({}, t.b, { meteor: false, weather: false });
  }
  return t;
}
// S.only: null = count everything, otherwise a single part key like "slot:r0", "slot:r0,r1" (same item in several slots) or "group:museum"
function effState() {
  let t = clone(setup);
  const off = setup.isoOff || [];
  off.forEach((g) => {
    t = strip(t, g);
  });
  if (setup.only) {
    const keep = setup.only;
    let o = GROUPS.reduce((a, [g]) => strip(a, g), clone(setup));
    if (keep.startsWith("group:")) o = Object.assign(o, pick(clone(setup), keep.slice(6)));
    else {
      const [k, v] = keep.split(":");
      if (k === "pan") {
        o.pan = setup.pan;
        o.panEn = setup.panEn;
      } else if (k === "shovel") {
        o.shovel = setup.shovel;
        o.shEn = setup.shEn;
      } else if (k === "slot") {
        o.slots = {};
        v.split(",").forEach((x) => {
          o.slots[x] = setup.slots[x];
        });
      }
    }
    t = o;
  }
  return t;
}
function pick(st, g) {
  if (g === "tools")
    return {
      pan: st.pan,
      shovel: st.shovel,
      panEn: st.panEn,
      shEn: st.shEn,
      trinket: st.trinket,
      trkMax: st.trkMax,
    };
  if (g === "jewelry") return { slots: st.slots };
  if (g === "museum") return { mus: st.mus, museumBoard: st.museumBoard };
  if (g === "boosts")
    return {
      b: Object.assign({}, st.b, { meteor: false, weather: false }),
      n: st.n,
      pots: st.pots,
      runes: st.runes,
      cons: st.cons,
    };
  if (g === "events") return { b: { meteor: st.b.meteor, weather: st.b.weather } };
  return {};
}
function parts(st) {
  const P2 = [];
  if (st.pan)
    P2.push([
      "pan:",
      "Pan: " + st.pan + (st.panEn ? " (" + st.panEn + ")" : ""),
      (t) => {
        t.pan = "";
        t.panEn = "";
      },
    ]);
  if (st.shovel)
    P2.push([
      "shovel:",
      "Shovel: " + st.shovel + (st.shEn ? " (" + st.shEn + ")" : ""),
      (t) => {
        t.shovel = "";
        t.shEn = "";
      },
    ]);
  // the same item worn in several slots is one source: "Gold Ring ×3", worked out by taking all of them off together
  const worn = new Map();
  EQUIP_SLOTS.forEach(([k, l]) => {
    const v = (st.slots || {})[k];
    if (v && v.n) {
      if (!worn.has(v.n)) worn.set(v.n, []);
      worn.get(v.n).push([k, l]);
    }
  });
  worn.forEach((ks, n) =>
    P2.push([
      "slot:" + ks.map((x) => x[0]).join(","),
      ks.length > 1 ? n + " ×" + ks.length : ks[0][1] + ": " + n,
      (t) => {
        t.slots = Object.assign({}, t.slots);
        ks.forEach(([k]) => delete t.slots[k]);
      },
    ]),
  );
  if (st.mus !== "none")
    P2.push([
      "group:museum",
      "Museum",
      (t) => {
        t.mus = "none";
      },
    ]);
  P2.push([
    "group:boosts",
    "Boosts (totems, runes, potions, cookie…)",
    (t) => Object.assign(t, strip(t, "boosts")),
  ]);
  if (st.b && (st.b.meteor || st.b.weather))
    P2.push([
      "group:events",
      "Events",
      (t) => {
        t.b = Object.assign({}, t.b, { meteor: false, weather: false });
      },
    ]);
  return P2;
}
const SHOWN = [
  "Luck",
  "Capacity",
  "Size Boost",
  "Modifier Boost",
  "Sell Boost",
  "Dig Strength",
  "Shake Strength",
  "Dig Speed",
  "Shake Speed",
  "Toughness",
];
// Split each stat between its sources so the sources add up to the total.
// Stats multiply (gear × boosts × events), so "how much it drops if you take it away" counts the overlap once per
// source and the rows add up to more than the total. Instead each source gets its Shapley share: what it adds on
// average over every order the sources could be added in. Exact for up to 12 sources, a fixed sample above that.
function shares(base, full) {
  const P = parts(base),
    n = P.length,
    memo = new Map();
  const val = (m) => {
    let r = memo.get(m);
    if (r) return r;
    const t = clone(base);
    P.forEach((p, i) => {
      if (!((m >> i) & 1)) p[2](t);
    });
    r = compute(t).tot;
    memo.set(m, r);
    return r;
  };
  const phi = P.map(() => Object.fromEntries(SHOWN.map((s) => [s, 0]))),
    all = (1 << n) - 1;
  const addMarg = (i, m, w) => {
    const a = val(m | (1 << i)),
      b = val(m);
    SHOWN.forEach((s) => {
      phi[i][s] += w * ((a[s] || 0) - (b[s] || 0));
    });
  };
  if (n <= 12) {
    const fact = [1];
    for (let k = 1; k <= n; k++) fact[k] = fact[k - 1] * k;
    for (let m = 0; m <= all; m++) {
      let c = 0;
      for (let x = m; x; x &= x - 1) c++;
      const w = (fact[c] * fact[n - c - 1]) / fact[n];
      for (let i = 0; i < n; i++) if (!((m >> i) & 1)) addMarg(i, m, w);
    }
  } else {
    let seed = 12345;
    const rnd = () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const N = 400;
    for (let k = 0; k < N; k++) {
      const o = [...Array(n).keys()];
      for (let i = n - 1; i > 0; i--) {
        const j = Math.floor(rnd() * (i + 1));
        [o[i], o[j]] = [o[j], o[i]];
      }
      let m = 0;
      o.forEach((i) => {
        addMarg(i, m, 1 / N);
        m |= 1 << i;
      });
    }
  }
  const rows = P.map(([key, label], i) => {
    const d = {};
    SHOWN.forEach((s) => {
      if (Math.abs(phi[i][s]) > 1e-6) d[s] = phi[i][s];
    });
    return { key, label, d };
  });
  // whatever you'd have with none of these sources
  const zero = val(0),
    bd = {};
  SHOWN.forEach((s) => {
    if (Math.abs(zero[s] || 0) > 1e-6) bd[s] = zero[s];
  });
  rows.push({ key: null, label: "Base (without any of these)", d: bd });
  return rows.filter((x) => Object.keys(x.d).length);
}
// ---- detailed breakdown: every stat is flat points × a multiplier; each source shows what it adds to either side ----
// One line per source: every ring on its own line, every museum display, every potion, totem and rune.
// Each line is "what changes if you take just that away"; anything left over (two sources boosting each other) is shown as "Combined effect".
const totemMultiplier = (B) => {
  const sh = GEAR.shovels.find((x) => x.name === B.shovel);
  return sh && /25% buffs from Totems/i.test(sh.passive || "") ? 1.25 : 1;
};
// rune switches (S.b.sun etc.) and the runes they stand for, so the breakdown names the rune instead of "sun"
const RUNEFLAG = { Sunblessed: "sun", Abyssal: "sun", Solitude: "solo", Purity: "purity", Veteran: "vet" };
// the other runes that change a stat in the totals
const RUNECALC = [
  "Solitude",
  "Purity",
  "Veteran",
  "Bunny",
  "Summit Seeker",
  "Speed I",
  "Mountain Climber",
  "Equalizer",
  "Volcanic",
];
const runeCovers = (B, k) => (B.runes || []).some((n) => RUNEFLAG[n] === k);
const BOOST_LABELS = {
  sun: "Sunblessed / Abyssal rune",
  solo: "Solitude rune",
  purity: "Purity rune",
  vet: "Veteran rune",
  trader: "Trader's Recommendation",
  lighthouse: "Lighthouse Blessing",
  ancient: "Ancient Blessing",
  spirits: "Blessing of the Spirits",
  daily: "Daily login luck",
  dailyStr: "Daily login strength",
  empower: "Empowering sluice",
  egg: "Easter Sluice (Egg Hunter)",
};
function breakdownSources(B) {
  const L = [];
  const sunB = sunOn(B);
  const lab = (k) => {
    if (BOOST_LABELS[k]) return BOOST_LABELS[k];
    const e = document.querySelector(`[data-b="${k}"]`);
    return e ? e.parentElement.textContent.trim() : k;
  };
  if (B.pan) {
    if (B.panEn)
      L.push({
        key: "pan:",
        label: `Pan enchant: ${B.panEn}`,
        cut: (t) => {
          t.panEn = "";
        },
      });
    L.push({
      key: "pan:",
      label: "Pan: " + B.pan,
      cut: (t) => {
        t.pan = "";
        t.panEn = "";
        if (sunB) t.sunKeep = true;
      },
      minus: B.panEn ? 0 : null,
    });
  }
  if (B.shovel) {
    if (B.shEn)
      L.push({
        key: "shovel:",
        label: STREAK[B.shEn]
          ? `${B.shEn} (${rhythmOn(B) ? "Assuming a full streak" : "streak off"})`
          : `Shovel enchant: ${B.shEn}`,
        cut: (t) => {
          t.shEn = "";
        },
      });
    const tmB = compute(B).totemMult;
    L.push({
      key: "shovel:",
      label: "Shovel: " + B.shovel,
      cut: (t) => {
        t.shovel = "";
        t.shEn = "";
        if (sunB) t.sunKeep = true;
        if (tmB !== 1) t.totemKeep = tmB;
      },
      minus: B.shEn ? 0 : null,
    });
  }
  if (
    ROLLING_TRINKETS[B.trinket] ||
    B.trinket === "Nomad's Compass" ||
    B.trinket === "Senet Die" ||
    B.trinket === "Candy Cane Trinket"
  )
    L.push({
      key: "pan:",
      label:
        "Trinket: " +
        (B.trinket === "Nomad's Compass"
          ? "Nomad's Compass (×1.9, Assuming 6 deposits stacked)"
          : B.trinket === "Senet Die"
            ? "Senet Die (Assuming ×1.33)"
            : B.trinket === "Candy Cane Trinket"
              ? "Candy Cane Trinket (×1.1 on average)"
              : `${B.trinket} (Assuming the ${B.trkMax ? "max" : "average"} roll)`),
      cut: (t) => {
        t.trinket = "";
      },
    });
  if (B.trinket === "Embalmer's Salt")
    L.push({
      key: "pan:",
      label: "Trinket: Embalmer's Salt (Assuming it's maxed)",
      cut: (t) => {
        t.trinket = "";
      },
    });
  if (sunOn(B)) {
    const g = sunGear(B);
    L.push({
      key: g[0] === B.shovel && g.length === 1 ? "shovel:" : "pan:",
      label: `Sun Blessing (${sunCharge(B) >= 1 ? "Assuming it's fully charged" : Math.round(sunCharge(B) * 100) + "% charged"})`,
      cut: (t) => {
        t.noSun = true;
      },
    });
  }
  EQUIP_SLOTS.forEach(([k, l]) => {
    const v = (B.slots || {})[k];
    if (v && v.n)
      L.push({
        key: "slot:" + k,
        label: `${l}: ${v.n}`,
        sub: [
          v.l === "0" ? "0★" : v.l === "1" ? "1★" : v.l === "5" ? "5★" : "6★",
          v.m && v.m !== "None" ? v.m : "",
          (v.q ?? 100) < 100 ? (v.q ?? 100) + "%" : "",
        ]
          .filter(Boolean)
          .join(", "),
        cut: (t) => {
          t.slots = Object.assign({}, t.slots);
          delete t.slots[k];
        },
      });
  });
  const bd = B.mus !== "none" ? musBoard(B) : null;
  if (bd)
    MUSEUM_ORDER.forEach((r) =>
      (bd[r] || []).forEach((sl, i) => {
        if (!sl || !sl.m) return;
        const u = sl.u || "None";
        L.push({
          key: "group:museum",
          label: `Museum: ${sl.m === "Any" ? "Any " + r : sl.m}`,
          sub: [sl.m === "Any" ? "" : r, u === "None" ? "" : u].filter(Boolean).join(", "),
          cut: (t) => {
            const b2 = JSON.parse(JSON.stringify(musBoard(t) || {}));
            if (b2[r] && b2[r][i]) b2[r][i] = { m: null, u: "None" };
            t.mus = "custom";
            t.museumBoard = b2;
          },
        });
      }),
    );
  Object.entries(B.b || {}).forEach(([k, v]) => {
    if (!v || k === "meteor" || k === "weather" || k === "trader" || runeCovers(B, k)) return;
    L.push({
      key: "group:boosts",
      label: lab(k),
      sub:
        /Totem$/.test(k) && totemMultiplier(B) !== 1
          ? `incl. the shovel's +${formatNumber((totemMultiplier(B) - 1) * 100, 0)}% totem bonus`
          : "",
      cut: (t) => {
        t.b = Object.assign({}, t.b, { [k]: false });
      },
    });
  });
  (B.pots || []).forEach((n) =>
    L.push({
      key: "group:boosts",
      label: "Potion: " + n,
      cut: (t) => {
        t.pots = (t.pots || []).filter((x) => x !== n);
      },
    }),
  );
  (B.cons || []).forEach((n) =>
    L.push({
      key: "group:boosts",
      label: "Consumable: " + n,
      cut: (t) => {
        t.cons = (t.cons || []).filter((x) => x !== n);
      },
    }),
  );
  (B.runes || []).forEach((n) =>
    L.push({
      key: "group:boosts",
      label: "Rune: " + n,
      cut: (t) => {
        t.runes = (t.runes || []).filter((x) => x !== n);
        const f = RUNEFLAG[n];
        if (f && !runeCovers(t, f)) t.b = Object.assign({}, t.b, { [f]: false });
      },
    }),
  );
  const n = B.n || {};
  if (+n.friendTotem >= 0)
    L.push({
      key: "group:boosts",
      label: `Friendship Totem (${+n.friendTotem} nearby)`,
      sub:
        totemMultiplier(B) !== 1
          ? `incl. the shovel's +${formatNumber((totemMultiplier(B) - 1) * 100, 0)}% totem bonus`
          : "",
      cut: (t) => {
        t.n = Object.assign({}, t.n, { friendTotem: -1 });
      },
    });
  if (+n.friends > 0)
    L.push({
      key: "group:boosts",
      label: `${+n.friends} friend${+n.friends === 1 ? "" : "s"} online`,
      cut: (t) => {
        t.n = Object.assign({}, t.n, { friends: 0 });
      },
    });
  if (+n.mastery > 0)
    L.push({
      key: "group:boosts",
      label: "Location mastery",
      cut: (t) => {
        t.n = Object.assign({}, t.n, { mastery: 0 });
      },
    });
  if (B.b.trader !== false)
    L.push({
      key: "group:boosts",
      label: "Trader's Recommendation",
      cut: (t) => {
        t.b = Object.assign({}, t.b, { trader: false });
      },
    });
  if (+n.dredge > 0)
    L.push({
      key: "group:boosts",
      label: `Dredge Master (${formatNumber(+n.dredge, 0)} quests)`,
      cut: (t) => {
        t.n = Object.assign({}, t.n, { dredge: 0 });
      },
    });
  if (+n.tomb > 0)
    L.push({
      key: "group:boosts",
      label: `Tomb Mastery ${n.tomb}`,
      cut: (t) => {
        t.n = Object.assign({}, t.n, { tomb: 0 });
      },
    });
  if (+n.xp > 0)
    L.push({
      key: "group:boosts",
      label: `Login Experience (${formatNumber(+n.xp, 0)} points)`,
      cut: (t) => {
        t.n = Object.assign({}, t.n, { xp: 0 });
      },
    });
  if (+n.flatLuck > 0)
    L.push({
      key: "group:boosts",
      label: "Other flat luck",
      cut: (t) => {
        t.n = Object.assign({}, t.n, { flatLuck: 0 });
      },
    });
  if (+n.flatDig > 0)
    L.push({
      key: "group:boosts",
      label: "Flat dig strength",
      cut: (t) => {
        t.n = Object.assign({}, t.n, { flatDig: 0 });
      },
    });
  if (B.b && B.b.meteor)
    L.push({
      key: "group:events",
      label: "Meteor shower",
      cut: (t) => {
        t.b = Object.assign({}, t.b, { meteor: false });
      },
    });
  if (B.b && B.b.weather)
    L.push({
      key: "group:events",
      label: "Weather event",
      cut: (t) => {
        t.b = Object.assign({}, t.b, { weather: false });
      },
    });
  return L;
}
// how much detail: 0 just stats, 1 semi (flat × multiplier = total), 2 full breakdown. Old saves: "show breakdown" off = 0
const breakdownLevel = () => (setup.brkLevel != null ? +setup.brkLevel : 0);
const BREAKDOWN_LEVELS = ["Just stats", "Semi", "Full breakdown"];
// multiplier lines: small museum bonuses (a Common display's +0.005×) need more than 2 decimals; trailing zeros are dropped
const formatMuseumMultiplier = (v) => (v >= 100 ? formatNumber(v, 2) : String(+v.toFixed(4)));
// only stats that boosts multiply; Walk Speed, Jump Power, Inventory Size and Toughness are just added up, so a breakdown says nothing
const BREAKDOWN_STATS = [
  "Luck",
  "Capacity",
  "Size Boost",
  "Modifier Boost",
  "Sell Boost",
  "Dig Strength",
  "Shake Strength",
  "Dig Speed",
  "Shake Speed",
];
const FLAT_ONLY = ADDED_ONLY;
// per-stat breakdown data, shared by the page and the saved image
// returns [{s,flatT,mult,xm,total,F:[{x,v}],M:[{x,v}],X:[{x,v}]}] for every stat you have that isn't switched off
function brkData(B) {
  const R = compute(B);
  // the Umbrella / Reactor luck is credited to the trinket alone: other lines keep it fixed, so a capacity
  // source doesn't also claim the luck the Reactor gets from that capacity
  const src = breakdownSources(B).map((x) => {
    const t = clone(B);
    if (R.trk) t.trkFix = R.trk.luck;
    x.cut(t);
    if (!t.trinket) delete t.trkFix;
    return { ...x, W: compute(t) };
  });
  src.forEach((x, i) => {
    if (x.minus === 0) x.minusOf = src[i - 1];
  });
  const fl = (o, s) => (o.base[s] || 0) + (o.flat[s] || 0),
    hide = new Set(setup.brkHide || []);
  const stats = BREAKDOWN_STATS.filter(
    (s) => (Math.abs(R.tot[s] || 0) > 1e-9 || s === "Luck") && !hide.has(s),
  );
  const out = stats.map((s) => {
    const fo1 = FLAT_ONLY.has(s),
      flatT = fl(R, s),
      mult = fo1 ? 1 : 1 + (R.pile[s] || 0);
    const F = [],
      M = [],
      X = [];
    let fSum = 0,
      mSum = 0;
    src.forEach((x) => {
      let df = flatT - fl(x.W, s),
        dm = fo1 ? 0 : (R.pile[s] || 0) - (x.W.pile[s] || 0);
      if (x.minusOf) {
        df -= flatT - fl(x.minusOf.W, s);
        dm -= fo1 ? 0 : (R.pile[s] || 0) - (x.minusOf.W.pile[s] || 0);
      }
      if (Math.abs(df) > 1e-9) {
        F.push({ x, v: df });
        fSum += df;
      }
      if (Math.abs(dm) > 1e-9) {
        M.push({ x, v: dm });
        mSum += dm;
      }
      if (s === "Luck") {
        const re = R.ev / (x.W.ev || 1),
          rl = R.luckMult / (x.W.luckMult || 1);
        if (Math.abs(re - 1) > 1e-9) X.push({ x, v: re });
        if (Math.abs(rl - 1) > 1e-9) X.push({ x, v: rl });
      }
    });
    const ov = {
      label: "Combined effect",
      sub: "two of your things working together, e.g. Mass Reactor luck that comes from your capacity",
    };
    if (Math.abs(flatT - fSum) > 1e-6) F.push({ x: ov, v: flatT - fSum });
    if (!fo1 && Math.abs(mult - 1 - mSum) > 1e-6) M.push({ x: ov, v: mult - 1 - mSum });
    F.sort((a, b) => b.v - a.v);
    M.sort((a, b) => b.v - a.v);
    return {
      s,
      flatT,
      mult,
      xm: s === "Luck" ? (R.ev || 1) * (R.luckMult || 1) : 1,
      total: R.tot[s] || 0,
      F,
      M,
      X,
      fo1,
    };
  });
  return { R, src, stats: out };
}
function renderParts() {
  const B = clone(setup);
  (setup.isoOff || []).forEach((g) => Object.assign(B, strip(B, g)));
  const D = brkData(B);
  const tv = (s, v) =>
    PERCENT_STATS.has(s)
      ? formatNumber(v, 1) + "%"
      : formatNumber(v, s === "Luck" || s === "Capacity" ? 0 : 1);
  const sv = (s, v) => (v < 0 ? "−" : "+") + tv(s, Math.abs(v));
  const row = (x, txt, neg) =>
    `<div class="pt${x.key && setup.only === x.key ? " on" : ""}"${x.key ? ` role="button" tabindex="0" data-only="${escapeHtml(x.key)}" aria-pressed="${setup.only === x.key}"` : ""}><b>${escapeHtml(x.label)}${x.sub ? ` <small>${escapeHtml(x.sub)}</small>` : ""}</b><span class="lk2" style="color:${neg ? "var(--neg,#c53030)" : "var(--accent)"}">${txt}</span></div>`;
  const lv = breakdownLevel();
  const cards =
    lv === 1
      ? D.stats
          .map(
            ({ s, flatT, mult, xm, total, fo1 }) =>
              `<div class="bks bksemi"><div class="bkst"><b style="color:var(--pt-no-stat,${statHex(s)})">${escapeHtml(s)}</b></div><div class="sem"><div><small>Flat points</small><b>${tv(s, flatT)}</b></div><div><small>Multiplier</small><b>${fo1 ? "-" : "×" + formatMuseumMultiplier(mult)}</b></div>${xm !== 1 ? `<div><small>Events &amp; tools</small><b>×${formatNumber(xm, 2)}</b></div>` : ""}<div class="semt"><small>Total</small><b style="color:var(--pt-no-stat,${statHex(s)})">${tv(s, total)}</b></div></div></div>`,
          )
          .join("")
      : D.stats
          .map(({ s, flatT, mult, xm, total, F, M, X, fo1 }) => {
            const formula =
              fo1 || (mult === 1 && xm === 1)
                ? ""
                : `${tv(s, flatT)} × ${formatMuseumMultiplier(mult)}${xm !== 1 ? ` × ${formatNumber(xm, 2)}` : ""} = `;
            return `<div class="bks"><div class="bkst"><b style="color:var(--pt-no-stat,${statHex(s)})">${escapeHtml(s)}</b><span>${formula}<em>${tv(s, total)}</em></span></div>
      <div class="bksub"><span>Flat points</span><span>${tv(s, flatT)}</span></div>${F.length ? F.map((o) => row(o.x, sv(s, o.v), o.v < 0)).join("") : '<p class="bkn">None</p>'}
      ${fo1 || !M.length ? "" : `<div class="bksub"><span>Multiplier (from ×1)</span><span>×${formatMuseumMultiplier(mult)}</span></div>${M.map((o) => row(o.x, (o.v < 0 ? "−" : "+") + formatMuseumMultiplier(Math.abs(o.v)) + "×", o.v < 0)).join("")}`}
      ${X.length ? `<div class="bksub"><span>Multiplies the total</span><span>×${formatNumber(xm, 2)}</span></div>${X.map((o) => row(o.x, "×" + formatNumber(o.v, 2), o.v < 1)).join("")}` : ""}</div>`;
          })
          .join("");
  byId("parts").innerHTML =
    D.src.length || Math.abs(D.R.tot.Luck || 0) > 0
      ? cards ||
        '<p class="hint">Every stat is switched off. Turn some on in the Breakdown column of Your stats.</p>'
      : '<p class="hint">Add some gear or boosts to see where your stats come from.</p>';
  byId("brkLvl").value = String(lv);
  byId("brkLvl").setAttribute("aria-valuetext", BREAKDOWN_LEVELS[lv]);
  document.querySelectorAll("[data-lvl]").forEach((b) => b.classList.toggle("on", +b.dataset.lvl === lv));
  byId("brkBody").hidden = lv === 0;
  byId("parts").classList.toggle("semi", lv === 1);
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-bstat]");
  if (!b) return;
  const h = new Set(setup.brkHide || []);
  const k = b.dataset.bstat;
  h.has(k) ? h.delete(k) : h.add(k);
  setup.brkHide = [...h];
  save();
  render();
});
// Discord ANSI colors for compact copies ONLY. Full breakdown stays Markdown.
const STAT_ANSI = {
  "Modifier Boost": "2;32", // dark green
  "Luck": "1;33",
  "Capacity": "1;35",
  "Size Boost": "1;36",
  "Sell Boost": "1;34",
  "Dig Strength": "1;31",
  "Shake Strength": "1;33",
  "Dig Speed": "1;36",
  "Shake Speed": "1;35",
  "Walk Speed": "1;34",
  "Jump Power": "1;32",
  "Inventory Size": "1;37",
  "Toughness": "1;31",
};
function discordCompactAnsi(lines) {
  const esc = "\u001b[",
    reset = esc + "0m";
  const colored = lines.map((line, i) => {
    if (i === 0) return esc + "1;37m" + line.replace(/\*\*/g, "") + reset;
    if (line.startsWith("Pan:")) return esc + "0;37m" + line + reset;
    const stat = Object.keys(STAT_ANSI).find((name) => line.startsWith("**" + name + ":**"));
    if (!stat) return line;
    const color = STAT_ANSI[stat] || "0;37";
    return esc + color + "m" + line.replace("**" + stat + ":**", stat + ":").replace(/\*\*/g, "") + reset;
  });
  return "```ansi\n" + colored.join("\n") + "\n```";
}
const ANSI = {
  Luck: 32,
  Capacity: 33,
  "Size Boost": 31,
  "Modifier Boost": 36,
  "Sell Boost": 33,
  "Dig Strength": 31,
  "Shake Strength": 35,
  "Dig Speed": 34,
  "Shake Speed": 35,
  "Walk Speed": 37,
  "Jump Power": 32,
  "Inventory Size": 37,
  Toughness: 37,
};
byId("brkLvl").addEventListener("input", () => {
  setup.brkLevel = +byId("brkLvl").value;
  save();
  renderParts();
});
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-lvl]");
  if (!b) return;
  setup.brkLevel = +b.dataset.lvl;
  save();
  renderParts();
});
function renderIso() {
  const off = setup.isoOff || [];
  byId("isoChips").innerHTML = GROUPS.map(
    ([g, l]) =>
      `<button type="button" class="chip" data-iso="${g}" aria-pressed="${!off.includes(g) && !setup.only}">${l}</button>`,
  ).join("");
  const n = byId("isoNote");
  if (setup.only) {
    const lbl = (parts(setup).find((p) => p[0] === setup.only) || [0, "that part"])[1];
    n.innerHTML = `<span>Showing only <b>${escapeHtml(lbl)}</b></span> <button type="button" class="rst" data-only-clear>Show everything</button>`;
  } else
    n.textContent = off.length
      ? "Left out: " +
        GROUPS.filter(([g]) => off.includes(g))
          .map(([, l]) => l)
          .join(", ") +
        "."
      : "Nothing left out.";
}
document.addEventListener("click", (e) => {
  const c = e.target.closest("[data-iso]");
  if (c) {
    setup.only = null;
    const g = c.dataset.iso;
    const off = new Set(setup.isoOff || []);
    off.has(g) ? off.delete(g) : off.add(g);
    setup.isoOff = [...off];
    save();
    render();
    return;
  }
  if (e.target.closest("[data-only-clear]")) {
    setup.only = null;
    save();
    render();
    return;
  }
  const p = e.target.closest("[data-only]");
  if (p) {
    setup.only = setup.only === p.dataset.only ? null : p.dataset.only;
    save();
    render();
    return;
  }
  const r = e.target.closest("[data-reset]");
  if (r) {
    if (!r.classList.contains("arm")) {
      r.classList.add("arm");
      r.textContent = "Sure?";
      setTimeout(() => {
        r.classList.remove("arm");
        r.textContent = "Reset";
      }, 2500);
      return;
    }
    resetGroup(r.dataset.reset);
    return;
  }
});
document.addEventListener("keydown", (e) => {
  const p = e.target.closest && e.target.closest("[data-only]");
  if (p && (e.key === "Enter" || e.key === " ")) {
    e.preventDefault();
    p.click();
  }
});
function resetGroup(g) {
  if (g === "tools") {
    setup.pan = "";
    setup.shovel = "";
    setup.panEn = "";
    setup.shEn = "";
  } else if (g === "jewelry") {
    setup.slots = {};
  } else if (g === "museum") {
    setup.mus = "none";
    setup.museumBoard = null;
  } else if (g === "boosts") {
    const kb = {};
    PERMANENT_BUFFS.forEach((k) => {
      if (k in setup.b) kb[k] = setup.b[k];
    });
    setup.b = kb;
    setup.n = {
      friendTotem: -1,
      friends: 0,
      mastery: setup.n.mastery || 0,
      flatLuck: 0,
      flatDig: 0,
      dredge: setup.n.dredge,
      xp: setup.n.xp,
      tomb: setup.n.tomb,
    };
    setup.pots = [];
    setup.runes = [];
    setup.cons = [];
  }
  setup.only = null;
  save();
  fillAll();
}
byId("resetAll").onclick = () => {
  const b = byId("resetAll");
  if (!b.classList.contains("arm")) {
    b.classList.add("arm");
    b.textContent = "Reset everything?";
    setTimeout(() => {
      b.classList.remove("arm");
      b.textContent = "Reset everything";
    }, 2500);
    return;
  }
  ["tools", "jewelry", "museum", "boosts"].forEach((g) => resetGroup(g));
  setup.isoOff = [];
  setup.only = null;
  setup.owned = false;
  b.classList.remove("arm");
  b.textContent = "Reset everything";
  save();
  fillAll();
};
// ---- what to upgrade next ----------------------------------------------------
// Tries every pan, shovel and piece of equipment in your slots, works out what each one would add to the goal you
// pick, and what it would cost: money from the shop, or the minerals you'd have to farm (turned into pans with the
// same luck model as Luck odds). Equipment is compared at 6★ and 100% quality, which is the best it can roll.
const UPGRADE_GOALS = [
  ["Luck", { Luck: 1 }],
  ["Capacity", { Capacity: 1 }],
  ["Modifier Boost", { "Modifier Boost": 1 }],
  ["Size Boost", { "Size Boost": 1 }],
  ["Luck + Size", { Luck: 1, "Size Boost": 1 }],
  ["Selling", { "Sell Boost": 1, "Size Boost": 0.5, Luck: 0.3 }],
  ["Speed", { "Dig Speed": 1, "Shake Speed": 1, "Dig Strength": 0.5, "Shake Strength": 0.5 }],
  [
    "Everything",
    {
      Luck: 1,
      Capacity: 1,
      "Size Boost": 0.6,
      "Modifier Boost": 0.6,
      "Sell Boost": 0.4,
      "Dig Speed": 0.3,
      "Shake Speed": 0.3,
    },
  ],
];
// drop model, same as Luck odds: how often each mineral comes up in each zone
const UPGRADE_DROPS = {};
gameData.mins.forEach((m) =>
  (m.ch || []).forEach((c) => {
    const l = c[0];
    const p = parseFloat(String(c[1]).replace(/[%,]/g, "")) / 100;
    if (!(p > 0)) return;
    (UPGRADE_DROPS[l] = UPGRADE_DROPS[l] || []).push({ m, p });
  }),
);
function dropList(loc) {
  const b = baseLoc(loc),
    own = UPGRADE_DROPS[loc] || [];
  let out;
  if (b !== loc && UPGRADE_DROPS[b])
    out = UPGRADE_DROPS[b].filter((x) => !own.some((y) => y.m === x.m)).concat(own);
  else if (own.length < 2) {
    const seen = new Set();
    out = [];
    Object.keys(UPGRADE_DROPS)
      .filter((v) => v !== loc && baseLoc(v) === loc)
      .forEach((v) =>
        UPGRADE_DROPS[v].concat(own).forEach((x) => {
          if (!seen.has(x.m)) {
            seen.add(x.m);
            out.push(x);
          }
        }),
      );
  } else out = [...own];
  return out.length < 2 ? [] : out;
}
let upgradePans = null,
  upgradePansKey = "";
// expected pans to get one of a mineral, at your luck and capacity, in the zone where it comes up most
function pansFor(name) {
  const L = Math.max(1, compute(effState()).tot.Luck || 1),
    cap = Math.max(1, +setup.n.cap || +setup.cap || 1);
  const n = panItems(yourCapacity()) * ptDupMult(compute(effState()).tot);
  const key = Math.round(L) + "|" + Math.round(n * 100);
  if (upgradePansKey !== key) {
    upgradePansKey = key;
    upgradePans = {};
    Object.keys(UPGRADE_DROPS).forEach((loc) => {
      if (/^The Void/.test(loc)) return;
      const list = dropList(loc).sort((a, b) => a.p - b.p);
      const tot = list.reduce((s, x) => s + x.p, 0);
      let c = 0;
      const f = (lo, hi, l) => Math.pow(1 - lo, l) - Math.pow(1 - hi, l);
      list.forEach((x) => {
        const [lo, hi, sn] = tieSpan(list, x, tot);
        const eff =
          ((0.2891 * f(lo, hi, 1) +
            0.028 * f(lo, hi, Math.max(1, 0.04317 * L)) +
            0.1905 * f(lo, hi, Math.max(1, 0.40579 * L)) +
            0.4924 * f(lo, hi, Math.max(1, 1.74153 * L))) /
            sn) *
          rareBand(tot / x.p);
        const per = 1 - Math.pow(1 - eff, n);
        if (per > 0)
          upgradePans[x.m.n] = Math.min(upgradePans[x.m.n] == null ? Infinity : upgradePans[x.m.n], 1 / per);
      });
    });
  }
  return upgradePans[name];
}
// your pan capacity: the museum and gear feed it, so read it off your own stats
function yourCapacity() {
  return Math.max(1, compute(effState()).tot.Capacity || 1);
}
const formatMoney = (v) => {
  const n = typeof v === "number" ? v : parseFloat(String(v || "").replace(/[^0-9.]/g, ""));
  return !isFinite(n) || n <= 0 ? 0 : n;
};
const moneyText = (n) =>
  n >= 1e12
    ? "$" + formatNumber(n / 1e12, n < 1e13 ? 1 : 0) + "T"
    : n >= 1e9
      ? "$" + formatNumber(n / 1e9, n < 1e10 ? 1 : 0) + "B"
      : n >= 1e6
        ? "$" + formatNumber(n / 1e6, n < 1e7 ? 1 : 0) + "M"
        : n >= 1e3
          ? "$" + formatNumber(n / 1e3, 0) + "k"
          : "$" + formatNumber(n, 0);
const pansText = (p) =>
  !p
    ? ""
    : p >= 1e9
      ? formatNumber(p / 1e9, 1) + "B pans"
      : p >= 1e6
        ? formatNumber(p / 1e6, 1) + "M pans"
        : p >= 1e3
          ? formatNumber(p / 1e3, p < 1e4 ? 1 : 0) + "k pans"
          : formatNumber(p, 0) + " pans";
// what the recipe would cost you in pans (unknown minerals are skipped and flagged)
function recipeCost(x) {
  let pans = 0,
    unknown = (x.rec || []).length ? 0 : 1;
  (x.rec || []).forEach(([q, n]) => {
    const p = pansFor(n);
    if (p == null) unknown++;
    else pans += q * p;
  });
  return { pans, unknown };
}
const upgradeScore = (tot, w) =>
  Object.entries(w).reduce(
    (a, [s, k]) => a + k * Math.log(1 + Math.max(0, (s === "Size Boost" ? sizeEff(tot) : tot[s]) || 0)),
    0,
  );
// Custom goal: a weight per stat. Scores use log(1+stat), so a weight is how much a % gain in that stat is worth:
// Luck 2, Capacity 1 means +10% luck counts as much as +20% capacity.
const CUSTOM_STATS = [
  "Luck",
  "Capacity",
  "Size Boost",
  "Modifier Boost",
  "Sell Boost",
  "Dig Strength",
  "Shake Strength",
  "Dig Speed",
  "Shake Speed",
];
const customWeights = () => {
  const w = setup.upW || { Luck: 1 };
  const o = {};
  CUSTOM_STATS.forEach((s) => {
    if (+w[s] > 0) o[s] = +w[s];
  });
  return Object.keys(o).length ? o : { Luck: 1 };
};
function upGoal() {
  if (setup.upGoal === "Custom") return ["Custom", customWeights()];
  const g = UPGRADE_GOALS.find((g) => g[0] === setup.upGoal) || UPGRADE_GOALS[0];
  return g;
}
function renderCustomWeights() {
  const el = byId("upCustom");
  const on = setup.upGoal === "Custom";
  el.hidden = !on;
  if (!on) {
    el.innerHTML = "";
    return;
  }
  const w = setup.upW || { Luck: 1 };
  el.innerHTML =
    CUSTOM_STATS.map((s) => {
      const v = +w[s] || 0;
      return `<label><span style="color:var(--pt-no-stat,${statHex(s)})">${escapeHtml(s)}</span><input type="range" min="0" max="5" step="0.5" value="${v}" data-ucw="${escapeHtml(s)}" aria-label="${escapeHtml(s)} weight"><span class="v${v > 0 ? " on" : ""}">${v ? formatNumber(v, 1).replace(/\.0$/, "") : "off"}</span></label>`;
    }).join("") + `<p class="hint" id="ucwH">${customHint()}</p>`;
}
function customHint() {
  const e = Object.entries(customWeights()).sort((a, b) => b[1] - a[1]);
  if (e.length < 2)
    return `Only ${escapeHtml(e[0][0])} counts. Raise another stat to weigh them against each other.`;
  const [a, b] = [e[0], e[e.length - 1]];
  return `With these weights, +10% ${escapeHtml(a[0])} counts as much as +${formatNumber((10 * a[1]) / b[1], 0)}% ${escapeHtml(b[0])}.`;
}
document.addEventListener("input", (e) => {
  const r = e.target.closest && e.target.closest("[data-ucw]");
  if (!r) return;
  setup.upW = Object.assign({ Luck: 1 }, setup.upW || {}, { [r.dataset.ucw]: +r.value });
  const v = r.parentElement.querySelector(".v");
  v.textContent = +r.value ? String(+r.value) : "off";
  v.classList.toggle("on", +r.value > 0);
  byId("ucwH").innerHTML = customHint();
  save();
  clearTimeout(window._ucT);
  window._ucT = setTimeout(renderUpList, 150);
});
// every swap worth trying, with what it gives and what it costs
// chance an ore gets one particular modifier, at a Modifier Boost (in %) and luck. Same model as Modifier odds:
// "any modifier" from the boost, then which one from rolls that keep the rarest.
const MODIFIER_WEIGHTS = [
  ["Perfect", 0.0001],
  ["Lunar", 0.00025],
  ["Mutated", 0.001],
  ["Cosmic", 0.005],
  ["Iridescent", 0.02],
  ["Irradiated", 0.1],
  ["Scorching", 0.25],
  ["Glowing", 0.5],
  ["Pure", 0.8],
  ["Shiny", 1],
];
function modChanceCalc(u, mbPct, luck) {
  const anyMod = ptAnyMod;
  const list = MODIFIER_WEIGHTS.filter(([k]) => k !== "Lunar" || u === "Lunar");
  if (!list.some(([k]) => k === u)) return 0;
  const tot = list.reduce((a, x) => a + x[1], 0);
  const f = (N) => {
    let a = 0;
    const o = {};
    list.forEach(([k, w2]) => {
      const p = w2 / tot;
      o[k] = Math.pow(1 - a, N) - Math.pow(Math.max(0, 1 - a - p), N);
      a += p;
    });
    return o;
  };
  const L = Math.max(
      1,
      17.49 * Math.pow(Math.max(1, mbPct) / 100, 0.838) + (0.49 * Math.max(0, luck)) / 1000,
    ),
    parts = [f(1), f(Math.max(1, L * 0.172)), f(L)];
  return anyMod(mbPct) * (0.313 * parts[0][u] + 0.127 * parts[1][u] + 0.559 * parts[2][u]);
}
// Keep it one tap: an upgrade only counts if a full pan still fills in one dig (Dig Strength × 1.5 at least Capacity).
// A setup that isn't one tap yet only gets upgrades that don't take it further away
const tapPart = (t) => (digFill(t["Dig Strength"]) * ptCritX(t)) / Math.max(1, t.Capacity || 0);
const tapNeed = (t) => Math.ceil(Math.max(1, t.Capacity || 0) / digFill(1) / ptCritX(t) - 1e-9);
function tapNote() {
  if (!setup.upTap) return "";
  const st = upState(),
    t = compute(st).tot,
    d = tapNeed(t) - t["Dig Strength"];
  return d > 1e-6
    ? `<b>Your setup isn't one tap yet:</b> it has ${formatNumber(t["Dig Strength"], 0)} Dig Strength and needs ${formatNumber(tapNeed(t), 0)}. Only upgrades that don't move it further away are shown. `
    : `Every upgrade here keeps your pan one tap${st.b && st.b.strTotem ? ", with the Strength Totem on" : ""}. `;
}
// What the suggestions are worked out on: your setup without the groups left out under Counting. Showing a single part in the
// breakdown is only a view, so it doesn't count here
const upState = () => {
  const k = setup.only;
  setup.only = null;
  try {
    return effState();
  } finally {
    setup.only = k;
  }
};
// the Counting group a suggestion belongs to. A left-out group looks empty here, so nothing from it is suggested:
// it would offer what you already have, and Try it would go over your real gear or museum
const upGroup = (c) =>
  /^Museum/.test(c.kind)
    ? "museum"
    : /^(Potion|Consumable|Totem|Rune)$/.test(c.kind)
      ? "boosts"
      : /^(Pan|Shovel|Trinket|Pan enchant)$/.test(c.kind)
        ? "tools"
        : "jewelry";
const upOff = () =>
  GROUPS.filter(([g]) => g !== "events" && (setup.isoOff || []).includes(g)).map(([, l]) => l);
const upOffNote = () => {
  const l = upOff();
  return l.length
    ? `<b>${escapeHtml(l.join(", "))}</b> ${l.length > 1 || (l[0] !== "Equipment" && l[0] !== "Museum") ? "are" : "is"} left out under Counting in Your stats, so nothing from there is suggested. `
    : "";
};
const upNone = () =>
  ({ boost: "boosts", museum: "museum" })[setup.upCat] &&
  (setup.isoOff || []).includes({ boost: "boosts", museum: "museum" }[setup.upCat])
    ? "Nothing to show: that group is left out under Counting in Your stats."
    : `Nothing here beats what you already have for this goal${setup.upTap ? " and keeps it one tap" : ""}.`;
function upCandidates() {
  const base = upState(),
    now = compute(base),
    w = upGoal()[1];
  const s0 = upgradeScore(now.tot, w);
  const tapMin = setup.upTap ? Math.min(1, tapPart(now.tot)) - 1e-9 : -1,
    uGood = (t) => (tapPart(t) >= tapMin ? upgradeScore(t, w) : -Infinity);
  const offG = new Set(setup.isoOff || []);
  const out = [];
  const add = (c) => {
    if (offG.has(upGroup(c))) return;
    const t = compute(c.state).tot;
    const gain = uGood(t) - s0;
    if (gain <= 1e-9) return;
    const d = {};
    Object.keys(w).forEach((s) => {
      const v = (t[s] || 0) - (now.tot[s] || 0);
      if (Math.abs(v) > 0.01) d[s] = v;
    });
    if (c.kind === "Rune" && c.name === "Volcanic" && w["Size Boost"])
      d["Size Boost"] = sizeEff(t) - (t["Size Boost"] || 0);
    if (!Object.keys(d).length) return;
    out.push({ ...c, gain, d, tot: t });
  };
  // pans and shovels: straight from the shop
  const limited = (p) => /limited/i.test(p.section || "") || !formatMoney(p.price);
  GEAR.pans.forEach((p) => {
    if (p.name === setup.pan) return;
    const st = clone(base);
    st.pan = p.name;
    add({
      kind: "Pan",
      name: p.name,
      where: p.location,
      money: formatMoney(p.price),
      pans: 0,
      limited: limited(p),
      state: st,
      apply: () => {
        setup.pan = p.name;
      },
    });
  });
  GEAR.shovels.forEach((p) => {
    if (p.name === setup.shovel) return;
    const st = clone(base);
    st.shovel = p.name;
    add({
      kind: "Shovel",
      name: p.name,
      where: p.location,
      money: formatMoney(p.price),
      pans: 0,
      limited: limited(p),
      state: st,
      apply: () => {
        setup.shovel = p.name;
      },
    });
  });
  // equipment: the best slot for each piece. Rings can be worn more than once, so a ring you already wear
  // is still suggested for your other ring slots; only the slot that already holds it is skipped.
  const best = {};
  EQUIP_SLOTS.forEach(([k, label, slot]) => {
    EQUIPMENT.filter((x) => x.slot === slot).forEach((x) => {
      const cur = setup.slots[k] || {};
      if (cur.n === x.n) return;
      if (ONE_ONLY.has(x.n) && EQUIP_SLOTS.some(([kk]) => kk !== k && (base.slots[kk] || {}).n === x.n))
        return;
      const st = clone(base);
      st.slots = Object.assign({}, st.slots, { [k]: { n: x.n, l: "6", q: 100, m: cur.m || "None" } });
      const t = compute(st).tot;
      const g = uGood(t) - s0;
      if (g <= 1e-9) return;
      if (!best[x.n] || g > best[x.n].gain) {
        const c = recipeCost(x);
        best[x.n] = {
          kind: label,
          replaces: cur.n || "",
          name: x.n,
          rarity: x.r,
          money: x.cur === "$" ? formatMoney(x.price) : 0,
          other: x.cur !== "$" ? formatNumber(formatMoney(x.price), 0) + " " + x.cur : "",
          limited: !!x.ev,
          pans: c.pans,
          unknown: c.unknown,
          gain: g,
          state: st,
          apply: () => {
            setup.slots[k] = Object.assign({}, setup.slots[k], { n: x.n, l: "6", q: 100 });
          },
          recipe: (x.rec || []).map(([q, n]) => q + "× " + n).join(", "),
        };
      }
    });
  });
  Object.values(best).forEach((c) => add(c));
  // the same ring in several slots: swap it into every ring slot it beats (weakest first) as one suggestion
  const ringK = EQUIP_SLOTS.filter((d) => d[2] === "Ring").map((d) => d[0]);
  EQUIPMENT.filter((x) => x.slot === "Ring" && best[x.n] && !ONE_ONLY.has(x.n)).forEach((x) => {
    let st = clone(base),
      sc = s0;
    const used = [];
    for (;;) {
      let pick = null;
      ringK.forEach((k) => {
        const cur = st.slots[k] || {};
        if (cur.n === x.n) return;
        const t2 = clone(st);
        t2.slots = Object.assign({}, t2.slots, { [k]: { n: x.n, l: "6", q: 100, m: cur.m || "None" } });
        const g = uGood(compute(t2).tot);
        if (g > sc + 1e-9 && (!pick || g > pick.g)) pick = { k, g, t2, was: cur.n || "empty" };
      });
      if (!pick) break;
      st = pick.t2;
      sc = pick.g;
      used.push(pick);
    }
    if (used.length < 2) return;
    const b1 = best[x.n],
      nn = used.length;
    add({
      kind: `Rings ×${nn}`,
      replaces: Object.entries(used.reduce((o, u) => ((o[u.was] = (o[u.was] || 0) + 1), o), {}))
        .map(([n, c]) => (c > 1 ? c + "× " : "") + n)
        .join(", "),
      name: `${x.n} ×${nn}`,
      rarity: x.r,
      money: (b1.money || 0) * nn,
      other: b1.other ? b1.other + ` (×${nn})` : "",
      limited: b1.limited,
      pans: (b1.pans || 0) * nn,
      unknown: b1.unknown,
      state: st,
      apply: () => {
        used.forEach((u) => {
          setup.slots[u.k] = Object.assign({}, setup.slots[u.k], { n: x.n, l: "6", q: 100 });
        });
      },
      recipe: b1.recipe ? `${nn}× (${b1.recipe})` : "",
    });
  });
  // equipment mutations: for each worn piece, the mutation that helps this goal most (no cost counted).
  // Festive needs the Christmas event, so it only shows with "Include event gear".
  const MLIM = new Set(
    ((gameData.ench || {}).muts || []).filter((m) => /event/i.test(m.ev || "")).map((m) => m.n),
  );
  const bestMut = {};
  EQUIP_SLOTS.forEach(([k, label]) => {
    const cur = (base.slots || {})[k];
    if (!cur || !cur.n) return;
    const curM = cur.m || "None";
    let bm = null;
    MUTS.forEach(([u]) => {
      if (u === curM || u === "None" || (MLIM.has(u) && !setup.upEvent)) return;
      const st = clone(base);
      st.slots = Object.assign({}, st.slots, { [k]: Object.assign({}, cur, { m: u }) });
      const g = uGood(compute(st).tot) - s0;
      if (g > 1e-9 && (!bm || g > bm.g)) bm = { u, g, st };
    });
    if (!bm) return;
    const key = cur.n + "|" + curM;
    if (bestMut[key] && bestMut[key].gain >= bm.g) return;
    bestMut[key] = {
      kind: `Mutation (${label})`,
      name: `${bm.u} ${cur.n}`,
      replaces: curM === "None" ? "no mutation" : curM,
      money: 0,
      pans: 0,
      limited: MLIM.has(bm.u),
      gain: bm.g,
      state: bm.st,
      apply: () => {
        setup.slots[k] = Object.assign({}, setup.slots[k], { m: bm.u });
      },
    };
  });
  Object.values(bestMut).forEach((c) => add(c));
  // potions and limited consumables you don't have on yet. Halloween and Christmas treats only show with "Include event gear".
  ((gameData.x2 || {}).potions || []).forEach((po) => {
    if ((base.pots || []).includes(po.n)) return;
    const st = clone(base);
    st.pots = [...(base.pots || []), po.n];
    const m = /\$/.test(po.cost || "") ? formatMoney(po.cost) : 0;
    add({
      kind: "Potion",
      name: po.n,
      where: [po.fx, po.where].filter(Boolean).join(", "),
      money: m,
      other: m ? "" : String(po.cost || "").replace(/Meteor Shards/i, "shards"),
      pans: 0,
      limited: false,
      state: st,
      apply: () => {
        setup.pots = [...new Set([...(setup.pots || []), po.n])];
      },
    });
  });
  // luck trinkets, Beach Umbrella and Mass Reactor at both the average and the max roll
  [
    ["Beach Umbrella", false],
    ["Beach Umbrella", true],
    ["Mass Reactor", false],
    ["Mass Reactor", true],
    ["Nomad's Compass", false],
    ["Senet Die", false],
    ["Candy Cane Trinket", false],
  ].forEach(([n, mx]) => {
    if (base.trinket === n && (!ROLLING_TRINKETS[n] || !!base.trkMax === mx)) return;
    const st = clone(base);
    st.trinket = n;
    st.trkMax = mx;
    add({
      kind: "Trinket",
      name: trinketLabel(n, mx),
      replaces: base.trinket ? trinketLabel(base.trinket, !!base.trkMax) : "",
      where:
        n === "Nomad's Compass"
          ? "6 deposits stacked: ×1.9 total luck"
          : n === "Senet Die"
            ? "counted as ×1.33 luck"
            : n === "Candy Cane Trinket"
              ? "counted as ×1.1 luck, and it empowers the Christmas pan and shovel"
              : "",
      money: 0,
      pans: 0,
      limited: n === "Candy Cane Trinket",
      state: st,
      apply: () => {
        setup.trinket = n;
        setup.trkMax = mx;
      },
    });
  });
  if (base.trinket !== "Embalmer's Salt") {
    const st = clone(base);
    st.trinket = "Embalmer's Salt";
    add({
      kind: "Trinket",
      name: "Embalmer's Salt",
      replaces: base.trinket || "",
      where: "maxed out: +100% Sell Boost",
      money: 0,
      pans: 0,
      limited: false,
      state: st,
      apply: () => {
        setup.trinket = "Embalmer's Salt";
      },
    });
  }
  // totems and the XP Cookie (the cookie only comes from Cookie Time and the Christmas shop, so it counts as event)
  [
    ["luckTotem", "Luck Totem", "2× Luck, 300 Meteor Shards"],
    ["strTotem", "Strength Totem", "2× Dig and Shake Strength, 180 Meteor Shards"],
    ["lumTotem", "Luminant Totem", "1.5× Capacity, +50% Dig and Shake Speed, 600 Meteor Shards"],
    ["cookie", "XP Cookie", "+1× most stats, 1 min", true],
  ].forEach(([k, n, fx, ev]) => {
    if ((base.b || {})[k]) return;
    const st = clone(base);
    st.b = Object.assign({}, st.b, { [k]: true });
    add({
      kind: ev ? "Consumable" : "Totem",
      name: n,
      where: fx,
      money: 0,
      pans: 0,
      limited: !!ev,
      state: st,
      apply: () => {
        setup.b[k] = true;
      },
    });
  });
  // runes that change your stats and that you don't have on. With every rune slot used, each one is a swap for the counted rune you'd
  // miss least; runes the totals can't count (Critical, Annihilation, Explorer...) are never taken off. Sunblessed and Abyssal share one switch.
  const worn = [
    ...new Set(
      (setup.runes || []).concat(
        ["Sunblessed", "Solitude", "Purity", "Veteran"].filter(
          (n) => setup.b[RUNEFLAG[n]] && !runeCovers(setup, RUNEFLAG[n]),
        ),
      ),
    ),
  ];
  const sunN = base.b && base.b.night ? "Abyssal" : "Sunblessed",
    runeFull = worn.length >= (+ptInv.prog().runes || 5);
  const runeSwap = (st, o, n) => {
    st.runes = (st.runes || []).filter((x) => x !== o && x !== n).concat(n);
    st.b = Object.assign({}, st.b);
    [o, n].forEach((x) => {
      const k = RUNEFLAG[x];
      if (k) st.b[k] = st.runes.some((y) => RUNEFLAG[y] === k);
    });
  };
  [sunN, ...RUNECALC].forEach((n) => {
    if (
      worn.includes(n) ||
      (n === sunN && (worn.includes("Sunblessed") || worn.includes("Abyssal"))) ||
      ptInv.status("item", n) === "skip"
    )
      return;
    // Purity stops modifiers, so it's no help to a goal that wants Modifier Boost
    if (n === "Purity" && w["Modifier Boost"] > 0) return;
    let b = null;
    (runeFull ? worn.filter((o) => RUNEFLAG[o] || RUNECALC.includes(o)) : [""]).forEach((o) => {
      const st = clone(base);
      runeSwap(st, o, n);
      const g = uGood(compute(st).tot);
      if (!b || g > b.g) b = { g, o, st };
    });
    if (!b) return;
    const R = ((gameData.x2 || {}).runes || []).find((x) => x.n === n) || {};
    add({
      kind: "Rune",
      name: n,
      replaces: b.o,
      where: [
        R.d,
        n === "Volcanic"
          ? `About ${formatNumber(compute(b.st).tot.scorch * 100, 1)}% of your ores are Scorching, so the Size Boost here is an average.`
          : "",
        R.w,
      ]
        .filter(Boolean)
        .join(" ")
        .replace(/\.$/, ""),
      money: 0,
      pans: 0,
      limited: false,
      state: b.st,
      apply: () => {
        worn.forEach((x) => {
          if (!(setup.runes || []).includes(x) && setup.b[RUNEFLAG[x]])
            setup.runes = (setup.runes || []).concat(x);
        });
        runeSwap(setup, b.o, n);
      },
    });
  });
  const CEV = { "Candy Corn": 1, "Ghost Gummy": 1, "Gingerbread Cookie": 1 };
  LIMITED_CONSUMABLES.forEach((c) => {
    if ((base.cons || []).includes(c.n)) return;
    const st = clone(base);
    st.cons = [...(base.cons || []), c.n];
    add({
      kind: "Consumable",
      name: c.n,
      where: c.fx,
      money: 0,
      pans: 0,
      limited: !!CEV[c.n],
      state: st,
      apply: () => {
        setup.cons = [...new Set([...(setup.cons || []), c.n])];
      },
    });
  });
  // pan enchants: each one you don't have. Effort = rolls to hit it on the best enchant table (one roll counted as 10 pans),
  // or 1 when there's an Enchant Book for it
  const EN = gameData.ench || { pan: [] };
  if (base.pan)
    EN.pan.forEach((e) => {
      if (e.n === base.panEn) return;
      const st = clone(base);
      st.panEn = e.n;
      const ps = (e.ch || []).map((x) => parseFloat(x) / 100).filter((x) => x > 0),
        best = ps.length ? Math.max(...ps) : 0;
      add({
        kind: "Pan enchant",
        name: e.n,
        replaces: base.panEn || "",
        where: e.src ? e.src : best ? `~1 in ${formatNumber(1 / best, 0)} rolls` : "",
        money: 0,
        pans: e.src ? 0 : best ? Math.round(10 / best) : 0,
        unknown: !e.src && !best,
        limited: false,
        state: st,
        apply: () => {
          setup.panEn = e.n;
        },
        enchant: true,
      });
    });
  // museum: for each rarity row, the best mineral you don't display yet, in that row's emptiest or weakest slot
  // (at full size and no modifier; effort = pans to find one at your luck)
  // no museum yet (or "No museum"): start from an empty one, so its slots still get suggestions
  const mb = (base.mus && base.mus !== "none" ? musBoard(base) : null) || blankBoard();
  const noMin = new Set(); // rarities with an empty display that no mineral left helps
  if (mb) {
    const shown = new Set();
    MUSEUM_ORDER.forEach((r) =>
      (mb[r] || []).forEach((sl) => {
        if (sl && sl.m && sl.m !== "Any") shown.add(String(sl.m).toLowerCase());
      }),
    );
    MUSEUM_ORDER.forEach((r) => {
      const row = Array.from(
        { length: MUSEUM_SLOTS[r] },
        (_, i) => (mb[r] || [])[i] || { m: null, u: "None" },
      );
      // weakest slot: empty first, else the one whose removal costs the least for this goal
      let wi = row.findIndex((sl) => !sl.m);
      if (wi < 0) {
        let lo = Infinity;
        row.forEach((sl, i) => {
          const b2 = JSON.parse(JSON.stringify(mb));
          b2[r] = row.map((q, j) => (j === i ? { m: null, u: "None" } : q));
          const t2 = clone(base);
          t2.mus = "custom";
          t2.museumBoard = b2;
          const sc = upgradeScore(compute(t2).tot, w);
          if (s0 - sc < lo) {
            lo = s0 - sc;
            wi = i;
          }
        });
      }
      // Keep it one tap: that slot may hold the Dig Strength you need, so every slot in the row is tried
      let bestM = null;
      (setup.upTap ? row.map((_, i) => i) : [wi]).forEach((wj) =>
        gameData.mins
          .filter((m) => m.r === r && !shown.has(m.n.toLowerCase()))
          .forEach((m) => {
            const b2 = JSON.parse(JSON.stringify(mb));
            b2[r] = row.map((q, j) => (j === wj ? { m: m.n, u: "None" } : q));
            const t2 = clone(base);
            t2.mus = "custom";
            t2.museumBoard = b2;
            const g = uGood(compute(t2).tot) - s0;
            if (g > 1e-9 && (!bestM || g > bestM.g + 1e-12)) bestM = { m, g, st: t2, b2, wi: wj };
          }),
      );
      if (!bestM) {
        if (!row[wi].m) noMin.add(r);
        return;
      }
      const pn = pansFor(bestM.m.n),
        was = row[bestM.wi].m;
      add({
        kind: `Museum (${r})`,
        name: bestM.m.n,
        replaces: was ? (was === "Any" ? "Any " + r : was) : "",
        rarity: r,
        money: 0,
        pans: pn == null ? 0 : pn,
        unknown: pn == null,
        limited: false,
        state: bestM.st,
        apply: () => {
          setup.mus = "custom";
          setup.museumBoard = bestM.b2;
        },
        where: [
          pn == null ? "not panned" : "",
          base.mus !== "custom" ? "Try it copies your museum into a custom one" : "",
        ]
          .filter(Boolean)
          .join(", "),
      });
    });
  }
  // museum modifiers: for every display, the best modifier for this goal. Effort = pans to find the mineral ÷ the chance it
  // rolls that modifier at your Modifier Boost and luck (same model as Modifier odds and the farm routes)
  if (mb) {
    const T = compute(base).tot,
      mbx = Math.max(0, T["Modifier Boost"] || 0),
      lk = T.Luck || 0;
    // an empty display no mineral helps still gets one: any mineral of that rarity, for its modifier (one suggestion per rarity)
    MUSEUM_ORDER.forEach((r) =>
      Array.from({ length: MUSEUM_SLOTS[r] }, (_, i) => (mb[r] || [])[i]).forEach((sl0, i) => {
        const empty = !sl0 || !sl0.m;
        if (empty && !noMin.has(r)) return;
        if (empty) noMin.delete(r);
        const sl = empty ? { m: "Any", u: "None" } : sl0,
          curU = sl.u || "None";
        let bestU = null;
        const okU = sl.m === "Any" ? new Set(ptAdv.anyMods(r)) : null;
        Object.keys(MODS).forEach((u) => {
          if (u === curU || u === "None" || u === "Lunar" || (okU && !okU.has(u))) return;
          const b2 = JSON.parse(JSON.stringify(mb));
          b2[r] = b2[r] || [];
          while (b2[r].length < i) b2[r].push({ m: null, u: "None" });
          b2[r][i] = { m: sl.m, u };
          const t2 = clone(base);
          t2.mus = "custom";
          t2.museumBoard = b2;
          const ch = modChanceCalc(u, mbx, lk);
          if (ch <= 0 && !setup.upEvent) return;
          const g = uGood(compute(t2).tot) - s0;
          if (g <= 1e-9) return;
          const find =
            sl.m === "Any"
              ? Math.min(
                  ...gameData.mins
                    .filter((m) => m.r === r)
                    .map((m) => pansFor(m.n))
                    .filter((v) => v != null),
                )
              : pansFor(sl.m);
          const pn = find != null && isFinite(find) && ch > 0 ? find / ch : null;
          const c = { g, u, pn, st: t2, b2, ch };
          const val = g,
            eff = pn == null ? Infinity : pn;
          if (
            !bestU ||
            val > bestU.val + 1e-9 ||
            (val > bestU.val - 1e-9 && eff < (bestU.pn == null ? Infinity : bestU.pn))
          )
            bestU = { ...c, val };
        });
        if (!bestU) return;
        // the mineral itself adds nothing to this goal: suggest "Any" of that rarity, so any mineral with the modifier will do
        if (sl.m !== "Any") {
          const b3 = JSON.parse(JSON.stringify(bestU.b2));
          b3[r][i] = { m: "Any", u: bestU.u };
          const t3 = clone(base);
          t3.mus = "custom";
          t3.museumBoard = b3;
          if (uGood(compute(t3).tot) >= upgradeScore(compute(bestU.st).tot, w) - 1e-9) {
            const fa = Math.min(
              ...gameData.mins
                .filter((m) => m.r === r)
                .map((m) => pansFor(m.n))
                .filter((v) => v != null),
            );
            bestU = {
              ...bestU,
              b2: b3,
              st: t3,
              any: true,
              pn: isFinite(fa) && bestU.ch > 0 ? fa / bestU.ch : bestU.pn,
            };
          }
        }
        const nm = bestU.any || sl.m === "Any" ? `Any ${r}` : sl.m;
        add({
          kind: empty ? `Museum (${r})` : `Museum modifier (${r})`,
          name: `${bestU.u} ${nm}`,
          replaces: empty ? "" : (bestU.any ? sl.m + ", " : "") + (curU === "None" ? "no modifier" : curU),
          rarity: r,
          money: 0,
          pans: bestU.pn == null ? 0 : bestU.pn,
          unknown: bestU.pn == null,
          limited: false,
          state: bestU.st,
          apply: () => {
            setup.mus = "custom";
            setup.museumBoard = bestU.b2;
          },
          where: [
            empty ? "fills an empty display, any mineral will do" : "",
            bestU.ch > 0 ? `${bestU.u} on ~1 in ${formatNumber(1 / bestU.ch, 0)} ores` : "",
            base.mus !== "custom" ? "Try it copies your museum into a custom one" : "",
          ]
            .filter(Boolean)
            .join(", "),
        });
      }),
    );
  }
  const effort = (c) => Math.max(1, (c.pans || 0) + (c.money || 0) / 1000) * (c.unknown ? 20 : 1);
  out.forEach((c) => {
    c.effort = effort(c);
    c.value = c.gain / c.effort;
  });
  const keep = setup.upEvent ? out : out.filter((c) => !c.limited);
  keep.sort((a, b) => b.gain - a.gain);
  return keep;
}
function renderUp() {
  const on = setup.showUp === true;
  byId("showUp").checked = on;
  byId("upBody").hidden = !on;
  byId("upTap").checked = !!setup.upTap;
  byId("upTapL").hidden = !on;
  byId("upGoal").innerHTML = [...UPGRADE_GOALS.map(([n]) => n), "Custom"]
    .map(
      (n) =>
        `<button type="button" class="chip" data-ug="${escapeHtml(n)}" aria-pressed="${(setup.upGoal || "Luck") === n}">${escapeHtml(n)}</button>`,
    )
    .join("");
  renderCustomWeights();
  byId("upCat").innerHTML = UPGRADE_CATEGORIES.map(
    ([v, n]) =>
      `<button type="button" class="chip" data-ucat="${v}" aria-pressed="${(setup.upCat || "all") === v}"${setup.upMode === "path" ? ` disabled title="The upgrade path uses every type"` : ""}>${n}</button>`,
  ).join("");
  byId("upSort").innerHTML =
    [
      ["list", "Top 10"],
      ["path", "Upgrade path"],
    ]
      .map(
        ([v, n]) =>
          `<button type="button" class="chip" data-um="${v}" aria-pressed="${(setup.upMode || "list") === v}">${n}</button>`,
      )
      .join("") +
    `<button type="button" class="chip" data-uev="1" aria-pressed="${!!setup.upEvent}" title="Event and limited-time gear you can't just go and get">Include event gear</button>`;
  if (!on) {
    byId("upList").innerHTML = "";
    byId("upHint").textContent = "";
    return;
  }
  renderUpList();
}
// Upgrade path: take the biggest gain, apply it, then pick again from there. Skipped steps are left out
// and the path is worked out again without them.
const upKey = (c) => c.kind + "|" + c.name;
function upPath(n) {
  const real = setup,
    skip = new Set(setup.upSkip || []),
    steps = [];
  let cur = clone(real);
  try {
    for (let i = 0; i < n; i++) {
      setup = cur;
      const c = upCandidates().find((x) => !skip.has(upKey(x)));
      if (!c) break;
      c.apply();
      cur = clone(setup);
      steps.push(Object.assign(c, { after: cur }));
    }
  } finally {
    setup = real;
  }
  return steps;
}
const upRow = (c, i, btns) => {
  const gains = Object.entries(c.d)
    .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))
    .slice(0, 3)
    .map(
      ([s, v]) =>
        `<span class="${v < 0 ? "neg" : "gain"}">${escapeHtml(s)} <b>${formatSignedValue(s, v)}</b></span>`,
    )
    .join("");
  const money = c.money ? moneyText(c.money) : c.other || (c.limited ? "event" : "");
  const grind = c.pans ? pansText(c.pans) : "";
  const meta =
    c.kind +
    (c.replaces ? " (instead of " + c.replaces + ")" : "") +
    (c.where ? ", " + c.where : "") +
    (c.recipe ? ", " + c.recipe : "") +
    (c.unknown ? ", some materials aren't panned" : "");
  return `<div class="upi${btns.length > 1 ? " pth" : ""}">${btns.length > 1 ? `<span class="upnum">${i + 1}</span>` : ""}<span class="upn"><b>${escapeHtml(c.name)}</b><span class="uph" title="${escapeHtml(meta)}">${escapeHtml(meta)}</span><span class="upg">${gains}</span></span>
      <span class="upb">${btns.join("")}</span></div>`;
};
// boosts multiply (gear + flat points), so a goal stat at 0 from gear can't be raised by museum, totems or cookies
function zeroNote() {
  const R = compute(upState());
  const z = Object.keys(upGoal()[1]).filter((k) => (R.base[k] || 0) + (R.flat[k] || 0) <= 1e-9);
  return z.length
    ? `<br><b>${escapeHtml(z.join(", "))}</b> is 0 from your gear, and museum, totem and cookie boosts multiply what gear gives, so they can't raise it yet. Gear with ${escapeHtml(z.join(" or "))} comes first.`
    : "";
}
function renderPath() {
  const steps = upPath(8);
  const sk = (setup.upSkip || []).length;
  byId("upHint").innerHTML =
    upOffNote() +
    tapNote() +
    `Each step is picked after the ones above it are done. Equipment is shown at 6★ and 100% quality.` +
    zeroNote() +
    (sk ? ` <button type="button" class="rst" data-upunskip="1">Bring back ${sk} skipped</button>` : "");
  if (!steps.length) {
    byId("upList").innerHTML = `<p class="hint">${upNone()}</p>`;
    lastUpgrades = [];
    return;
  }
  const tm = steps.reduce((a, c) => a + (c.money || 0), 0),
    tp = steps.reduce((a, c) => a + (c.pans || 0), 0);
  byId("upList").innerHTML =
    steps
      .map((c, i) =>
        upRow(c, i, [
          `<button type="button" class="btn sm" data-upto="${i}" title="Applies steps 1 to ${i + 1}">${i ? "Do 1–" + (i + 1) : "Do it"}</button>`,
          `<button type="button" class="btn sm ghost" data-upskip="${i}" title="Leave this out and work the path out again">Skip</button>`,
        ]),
      )
      .join("") +
    `<div class="uptot"><span>Whole path</span><span class="upb">${steps.length > 1 ? `<button type="button" class="btn sm" data-upto="${steps.length - 1}" title="Applies every step at once">Do all ${steps.length}</button>` : ""}</span></div>`;
  lastUpgrades = steps;
}
// what kind of suggestion it is, for the filter
const UPGRADE_CATEGORIES = [
  ["all", "All"],
  ["gear", "Gear"],
  ["museum", "Museum"],
  ["mut", "Mutations & enchants"],
  ["boost", "Potions, runes & boosts"],
];
const upgradeCategory = (c) =>
  /^Museum/.test(c.kind)
    ? "museum"
    : /^(Mutation|Pan enchant)/.test(c.kind)
      ? "mut"
      : /^(Potion|Consumable|Totem|Rune)$/.test(c.kind)
        ? "boost"
        : "gear";
function renderUpList() {
  if (setup.upMode === "path") return renderPath();
  const cf = setup.upCat || "all";
  const list = upCandidates()
    .filter((c) => cf === "all" || upgradeCategory(c) === cf)
    .slice(0, 10);
  byId("upHint").innerHTML =
    upOffNote() +
    tapNote() +
    `Equipment is shown at 6★ and 100% quality. These are alternatives, so try one at a time; to do several at once, use the <button type="button" class="rst" data-uppath="1">Upgrade path</button>, which has a Do all button.` +
    zeroNote();
  if (!list.length) {
    byId("upList").innerHTML = `<p class="hint">${upNone()}</p>`;
    return;
  }
  byId("upList").innerHTML = list
    .map((c, i) => upRow(c, i, [`<button type="button" class="btn sm" data-uptry="${i}">Try it</button>`]))
    .join("");
  lastUpgrades = list;
}
const formatSignedValue = (s, v) =>
  (v < 0 ? "−" : "+") +
  (PERCENT_STATS.has(s)
    ? formatNumber(Math.abs(v), 1) + "%"
    : formatNumber(Math.abs(v), Math.abs(v) < 10 ? 1 : 0));
let lastUpgrades = [],
  upgradeUndo = null;
byId("showUp").addEventListener("change", () => {
  setup.showUp = byId("showUp").checked;
  save();
  renderUp();
});
byId("upTap").addEventListener("change", () => {
  setup.upTap = byId("upTap").checked;
  save();
  renderUp();
});
document.addEventListener("click", (e) => {
  const g = e.target.closest("[data-ug]");
  if (g) {
    setup.upGoal = g.dataset.ug;
    save();
    renderUp();
    return;
  }
  const uc = e.target.closest("[data-ucat]");
  if (uc) {
    setup.upCat = uc.dataset.ucat;
    save();
    renderUp();
    return;
  }
  const um = e.target.closest("[data-um]");
  if (um) {
    setup.upMode = um.dataset.um;
    save();
    renderUp();
    return;
  }
  const sk = e.target.closest("[data-upskip]");
  if (sk) {
    const c = lastUpgrades[+sk.dataset.upskip];
    if (c) {
      setup.upSkip = [...(setup.upSkip || []), upKey(c)];
      save();
      renderUpList();
    }
    return;
  }
  if (e.target.closest("[data-upunskip]")) {
    setup.upSkip = [];
    save();
    renderUpList();
    return;
  }
  if (e.target.closest("[data-uppath]")) {
    setup.upMode = "path";
    save();
    renderUp();
    return;
  }
  const ut = e.target.closest("[data-upto]");
  if (ut) {
    const c = lastUpgrades[+ut.dataset.upto];
    if (!c) return;
    upgradeUndo = clone(setup);
    const keep = {
      upMode: setup.upMode,
      upSkip: setup.upSkip,
      upGoal: setup.upGoal,
      upW: setup.upW,
      upEvent: setup.upEvent,
    };
    Object.assign(setup, clone(c.after), keep);
    save();
    fillAll();
    toastUp(+ut.dataset.upto ? `Did steps 1–${+ut.dataset.upto + 1}` : `Did ${c.name}`);
    return;
  }
  const ev = e.target.closest("[data-uev]");
  if (ev) {
    setup.upEvent = !setup.upEvent;
    save();
    renderUp();
    return;
  }
  const t = e.target.closest("[data-uptry]");
  if (t) {
    const c = lastUpgrades[+t.dataset.uptry];
    if (!c) return;
    upgradeUndo = clone(setup);
    c.apply();
    save();
    fillAll();
    toastUp(`Tried ${c.name}`);
    return;
  }
  const u = e.target.closest("[data-upundo]");
  if (u && upgradeUndo) {
    Object.assign(setup, upgradeUndo);
    upgradeUndo = null;
    save();
    fillAll();
    return;
  }
});
function toastUp(msg) {
  let d = document.querySelector(".uptoast");
  if (!d) {
    d = document.createElement("div");
    d.className = "uptoast";
    document.body.appendChild(d);
  }
  d.innerHTML = `${escapeHtml(msg)} <button type="button" class="btn sm" data-upundo="1">Undo</button>`;
  d.hidden = false;
  clearTimeout(toastUp.t);
  toastUp.t = setTimeout(() => {
    d.hidden = true;
  }, 6000);
}

// stats spread: the four "Your stats" numbers this build gives, in the same rounding Settings uses
function spreadVals() {
  const t = compute(setup).tot;
  return {
    luck: String(Math.round(t.Luck || 0)),
    cap: String(Math.round(t.Capacity || 0)),
    sb: String(Math.round((t["Size Boost"] || 0) * 10) / 10),
    mb: String(Math.round(t["Modifier Boost"] || 0)),
  };
}
function renderSpread() {
  renderSpread0();
  setupSync();
}
function renderSpread0() {
  const v = spreadVals();
  let y = {};
  try {
    y = window.parent.ptYou.get("settings") || {};
  } catch (e) {}
  const F = [
    ["luck", "Luck", ""],
    ["cap", "Pan capacity", ""],
    ["sb", "Size Boost %", "%"],
    ["mb", "Modifier Boost %", "%"],
  ];
  byId("spread").innerHTML = F.map(([k, n]) => {
    const same = String(y[k] ?? "") === v[k];
    return `<div class="sp1${same ? " ok" : ""}"><small>${n}</small><b>${formatNumber(+v[k], k === "sb" ? 1 : 0)}</b><small class="now">${same ? "Matches Your stats" : y[k] ? "Your stats: " + escapeHtml(formatNumber(+y[k], k === "sb" ? 1 : 0)) : "Not set in Your stats"}</small></div>`;
  }).join("");
}

// My setup: once you change anything here, every page gets these stats
let setupTouched = false,
  setupTimer = 0;
document.addEventListener(
  "input",
  () => {
    setupTouched = true;
  },
  true,
);
document.addEventListener(
  "change",
  () => {
    setupTouched = true;
  },
  true,
);
function setupSync() {
  if (!setupTouched) return;
  clearTimeout(setupTimer);
  setupTimer = setTimeout(() => {
    try {
      window.parent.ptYou.set(spreadVals(), window, "settings");
    } catch (e) {}
    renderSpread0();
  }, 300);
}
document.getElementById("skipSetup").onclick = () => {
  try {
    window.parent.show("bestbuild");
  } catch (e) {}
};
document.addEventListener("click", (e) => {
  if (!e.target.closest("#spSet")) return;
  try {
    window.parent.ptYou.set(spreadVals(), window, "settings");
  } catch (e) {}
  renderSpread();
  toast("Your stats updated");
});
// always in the Your stats table, also at 0, so the table keeps its height
const MAIN_STATS = new Set([
  "Luck",
  "Capacity",
  "Size Boost",
  "Modifier Boost",
  "Sell Boost",
  "Dig Strength",
  "Shake Strength",
  "Dig Speed",
  "Shake Speed",
]);
function render() {
  try {
    byId("sunWrap").hidden = sunGear(setup).length < 2;
  } catch (e) {}
  document.querySelectorAll("[data-source]").forEach((label) => {
    const item = setup.slots[label.dataset.source],
      used = !!item?.n;
    // quality is already in its own box: the label only says when stats were typed in
    label.textContent = used && ptEnteredStats(item) ? "Entered stats" : "";
    const ed = document.querySelector(`[data-edit-slot="${label.dataset.source}"]`);
    if (ed) ed.style.visibility = used ? "" : "hidden";
  });
  renderSpread();
  if (typeof fillProg === "function" && byId("progSum")) fillProg();
  renderIso();
  renderParts();
  renderUp();
  const r = compute(effState());
  const f = (s, v) =>
    PERCENT_STATS.has(s)
      ? formatNumber(v, 1) + "%"
      : formatNumber(v, s === "Luck" || s === "Capacity" ? 0 : 1);
  byId("out").innerHTML =
    `<table class="out"><tr><th>Stat</th><th>Gear</th><th>Boost pile</th><th>Total</th><th class="bkc" title="Show this stat in the detailed breakdown">Breakdown</th></tr>${STATS.map(
      (s) => {
        const show = r.base[s] || r.tot[s] || MAIN_STATS.has(s);
        if (!show) return "";
        const on = !(setup.brkHide || []).includes(s);
        return `<tr class="${s === "Luck" ? "big" : ""}"><td>${s}</td><td>${f(s, r.base[s] + r.flat[s])}</td><td>${ADDED_ONLY.has(s) ? "-" : "×" + formatNumber(1 + r.pile[s], 2)}</td><td class="tot">${f(s, r.tot[s])}</td><td class="bkc"><button type="button" class="sw2" role="switch" data-bstat="${escapeHtml(s)}" aria-checked="${on}" aria-label="Show ${escapeHtml(s)} in the detailed breakdown" title="${on ? "Shown" : "Hidden"} in the detailed breakdown"></button></td></tr>`;
      },
    ).join("")}</table>
    <p class="hint" data-lx="l-d43169">${[r.ev > 1 ? `Events multiply final luck by ×${r.ev}.` : "", r.luckMult > 1 ? `Your trinket multiplies final luck by ×${formatNumber(r.luckMult, 2)}.` : "", r.mt.n ? `Museum: ${r.mt.n} display${r.mt.n === 1 ? "" : "s"} counted.` : "No museum counted.", ...r.notes].filter(Boolean).join(" ")}</p>`;
  const mtS = musTotals(setup);
  byId("musTxt").textContent =
    setup.mus === "none"
      ? ""
      : mtS.n
        ? Object.entries(mtS.t)
            .filter(([, v]) => v)
            .map(([k, v]) => `${k} ${v < 0 ? "−" : "+"}${formatNumber(Math.abs(v), 3)}×`)
            .join(", ")
        : "That museum board is empty. Fill it in on the Museum planner page.";
}
// ---- save the build as an image: gear, boosts, then the stats table (what "Your stats" shows) ----
// build name: used as the image title and file name, and as the first line of the Discord copies
const buildTitle = () => String(setup.bname || "").trim() || "My build";
byId("bName").value = setup.bname || "";
byId("bName").addEventListener("input", () => {
  setup.bname = byId("bName").value;
  save();
});
const RARITY_HEX = {
  Ascended: "#ffd36b",
  Exotic: "#f17ad6",
  Mythic: "#f0687f",
  Legendary: "#f2b53a",
  Epic: "#b880ee",
  Rare: "#68a6f0",
  Uncommon: "#6cc46e",
  Common: "#a3adb8",
};
const MUTATION_HEX = {
  Silver: "#a9b4be",
  Gold: "#d9a520",
  Diamond: "#5fc8e8",
  Granite: "#8d8d86",
  Overclocked: "#e0602f",
  Festive: "#d23c3c",
  Sunforged: "#ffc457",
  Prismatic: "#c05bd8",
};
// copy the stat panel as text, ready to paste into Discord
byId("cpStats").onclick = async () => {
  const st = effState(),
    t = compute(st).tot;
  const gear = [setup.pan && "Pan: " + setup.pan, setup.shovel && "Shovel: " + setup.shovel]
    .filter(Boolean)
    .join(", ");
  const hid = new Set(setup.brkHide || []),
    lines = SHOW.filter((s) => t[s] && !hid.has(s)).map((s) => `**${s}:** ${formatStatValue(s, t[s])}`);
  if (!lines.length) {
    ptToast("Nothing to copy yet. Pick some gear first.");
    return;
  }
  const txt = discordCompactAnsi(
    ["**" + (String(setup.bname || "").trim() || "My Prospecting stats") + "**", gear, ...lines].filter(
      Boolean,
    ),
  );
  let ok = false;
  ok = await ptCopyText(txt);
  ptToast(ok ? "Stats copied, paste them anywhere" : "Couldn't copy, your browser blocked it");
};
byId("toImg").onclick = () => {
  const st = effState();
  const hasGear = st.pan || st.shovel || EQUIP_SLOTS.some(([k]) => ((st.slots || {})[k] || {}).n);
  if (!hasGear) {
    ptToast("Pick some gear first");
    return;
  }
  ptExportSave(buildTitle());
};
// ---- the saved build card: pan, shovel and museum up top, then stats, equipment and boosts ----
// ---- gear picker with hover preview ----
const clone = (o) => JSON.parse(JSON.stringify(o));
// rings the game only lets you wear one of at a time
// rings the game only lets you wear once: the known list plus anything whose description says so
const takenElsewhere = (k, n) =>
  ONE_ONLY.has(n) && EQUIP_SLOTS.some(([kk]) => kk !== k && (setup.slots[kk] || {}).n === n);
const slotOf = (k) => (k === "pan" || k === "shovel" ? null : EQUIP_SLOTS.find((d) => d[0] === k));
const curName = (k) =>
  k === "pan" ? setup.pan : k === "shovel" ? setup.shovel : (setup.slots[k] || {}).n || "";
const itemsFor = (k) =>
  k === "pan"
    ? GEAR.pans.map((x) => ({ n: x.name, r: "", img: GEAR.img[x.image], x, kind: "pan" }))
    : k === "shovel"
      ? GEAR.shovels.map((x) => ({ n: x.name, r: "", img: GEAR.img[x.image], x, kind: "shovel" }))
      : EQUIPMENT.filter((x) => x.slot === slotOf(k)[2]).map((x) => ({
          n: x.n,
          r: x.r,
          img: gameData.eimg[x.img],
          x,
          kind: "eq",
        }));
const withItem = (k, n) => {
  const t = clone(setup);
  if (k === "pan") t.pan = n;
  else if (k === "shovel") t.shovel = n;
  else {
    (t.slots[k] = t.slots[k] || {}).n = n;
  }
  return t;
};
const SHOW = [
  "Luck",
  "Capacity",
  "Shake Strength",
  "Shake Speed",
  "Dig Strength",
  "Dig Speed",
  "Size Boost",
  "Modifier Boost",
  "Sell Boost",
  "Inventory Size",
  "Walk Speed",
  "Jump Power",
  "Toughness",
];
const formatStatValue = (s, v) =>
  PERCENT_STATS.has(s) ? formatNumber(v, 1) + "%" : formatNumber(v, s === "Luck" || s === "Capacity" ? 0 : 1);
const formatChange = (s, d) => (d > 0 ? "+" : d < 0 ? "−" : "±") + formatStatValue(s, Math.abs(d));
function itemStats(k, it) {
  if (!it) return [];
  if (it.kind === "pan") {
    const x = it.x;
    return [
      ["Luck", parseNum(x.luck)],
      ["Capacity", parseNum(x.capacity)],
      ["Shake Strength", parseNum(x.strength)],
      ["Shake Speed", String(x.speed).includes("%") ? parseNum(x.speed) : parseNum(x.speed) * 100],
      ...(x.passive ? [["Passive", x.passive]] : []),
    ];
  }
  if (it.kind === "shovel") {
    const x = it.x;
    return [
      ["Dig Strength", parseNum(x.strength)],
      ["Dig Speed", parseNum(x.speed) * 100],
      ["Toughness", parseNum(x.toughness)],
      ...(x.passive ? [["Passive", x.passive]] : []),
    ];
  }
  const v = setup.slots[k] || {};
  const entered = ptEnteredStats({ ...v, n: it.x.n });
  if (entered) return Object.entries(entered);
  const mu = MUTATION_BY_NAME[v.m || "None"] || MUTS[0];
  const out = it.x.st.map((s) => [
    s[0],
    equipValue(s, v.l || "6", v.q ?? 100, mu[1]),
  ]);
  Object.entries(mu[2]).forEach(([n, a]) => {
    const o = out.find((z) => z[0] === n);
    if (o) o[1] += a;
    else out.push([n, a]);
  });
  return out;
}
function deltaRows(a, b) {
  return SHOW.map((s) => [s, a.tot[s], b.tot[s]]).filter(([s, x, y]) => Math.abs(y - x) > 1e-9);
}
function previewHtml(k, it, mode) {
  const cur = compute(setup);
  const head = it
    ? `<div class="pvh">${it.img ? `<img src="${it.img}" alt="">` : `<span class="icon"></span>`}<div><b>${escapeHtml(it.n)}</b>${it.r ? `<span class="rr" style="--rc:${rarityColor(it.r)}">${it.r} ${it.x.slot}</span>` : ""}</div></div>`
    : `<div class="pvh"><div><b>Empty slot</b><span class="muted">Nothing equipped</span></div></div>`;
  const v = setup.slots[k] || {};
  const sub =
    it && it.kind === "eq"
      ? ` <span data-lx="l-e31b5f">${v.l === "0" ? "no stars" : v.l === "1" ? "1★" : v.l === "5" ? "5★" : "6★"}, ${v.m && v.m !== "None" ? v.m : "no mutation"}, ${v.q ?? 100}% quality</span>`
      : "";
  const st = itemStats(k, it)
    .map(([n, val]) =>
      n === "Passive"
        ? `<div><span>Passive</span><span data-lx="l-f6e3d7">${escapeHtml(val)}</span></div>`
        : `<div><span>${escapeHtml(n)}</span><span class="mono ${ptGood(n, val) < 0 ? "dn" : ""}">${PERCENT_STATS.has(n) || (it.kind === "eq" && it.x.st.find((z) => z[0] === n && z[5])) ? (val > 0 ? "+" : "") + formatNumber(val, 1) + "%" : (val > 0 && it.kind === "eq" ? "+" : "") + formatNumber(val, 2)}</span></div>`,
    )
    .join("");
  let dl;
  if (mode === "current") {
    const without = compute(withItem(k, ""));
    dl = deltaRows(without, cur);
    dl = dl.length
      ? `<div class="pvt">What it adds to your totals</div><div class="pvs">${dl.map(([s, x, y]) => `<div><span>${s}</span><span class="mono ${y > x ? "up" : "dn"}">${formatChange(s, y - x)}</span></div>`).join("")}</div>`
      : "";
  } else if (it && takenElsewhere(k, it.n)) {
    dl = `<div class="pvt">Only one can be worn</div><span class="muted">${escapeHtml(it.n)} is already in another slot.</span>`;
  } else {
    const nx = compute(withItem(k, it ? it.n : ""));
    const rows = deltaRows(cur, nx);
    dl =
      `<div class="pvt">${curName(k) === (it ? it.n : "") ? "Already equipped" : "Your totals if you pick this"}</div>` +
      (rows.length
        ? `<div class="pvs">${rows.map(([s, x, y]) => `<div><span>${s}</span><span class="mono">${formatStatValue(s, x)} → <b class="${y > x ? "up" : "dn"}">${formatStatValue(s, y)}</b> <span class="${y > x ? "up" : "dn"}">(${formatChange(s, y - x)})</span></span></div>`).join("")}</div>`
        : `<span class="muted">No change.</span>`);
  }
  return head + (st ? `<div class="pvt">Item stats${sub}</div><div class="pvs">${st}</div>` : "") + dl;
}
function paintPicks() {
  document.querySelectorAll("[data-pick]").forEach((b) => {
    const k = b.dataset.pick;
    const n = curName(k);
    const it = n && itemsFor(k).find((i) => i.n === n);
    b.innerHTML = `${it && it.img ? `<img src="${it.img}" alt="">` : ""}<span class="pn ${n ? "" : "nil"}">${n ? escapeHtml(n) : k === "pan" ? "No pan" : k === "shovel" ? "No shovel" : "Empty"}</span>${it && it.r ? `<span class="rr" style="--rc:${rarityColor(it.r)}">${it.r}</span>` : ""}<span class="car" aria-hidden="true">▾</span>`;
  });
}
// open / navigate / pick
const picker = byId("picker"),
  pickerSearch = byId("pkQ"),
  pickerList = byId("pkList"),
  pickerPreview = byId("pkPv"),
  tooltip = byId("tip");
let pickerSlot = null,
  pickerButton = null,
  pickerItems = [],
  pickerIndex = 0;
function openPicker(btn) {
  pickerSlot = btn.dataset.pick;
  pickerButton = btn;
  tooltip.hidden = true;
  pickerSearch.value = "";
  picker.hidden = false;
  place();
  listPicker();
  pickerIndex = Math.max(
    0,
    pickerItems.findIndex((i) => (i ? i.n : "") === curName(pickerSlot)),
  );
  markSel();
  pickerSearch.focus();
}
function place() {
  const r = pickerButton.getBoundingClientRect(),
    vw = innerWidth,
    vh = innerHeight;
  const w = Math.min(vw - 16, vw <= 700 ? 440 : 680);
  const left = Math.min(Math.max(8, r.left), vw - w - 8);
  const below = vh - r.bottom - 12,
    above = r.top - 12;
  const h = Math.min(
    vw <= 700 ? Math.min(560, vh - 16) : 460,
    Math.max(below, above, vw <= 700 ? vh - 16 : 0),
  );
  picker.style.width = w + "px";
  picker.style.left = left + "px";
  picker.style.height = h + "px";
  if (vw <= 700) {
    picker.style.top = Math.max(8, (vh - h) / 2) + "px";
    picker.style.left = (vw - w) / 2 + "px";
  } else if (below >= Math.min(320, above)) {
    picker.style.top = r.bottom + 4 + "px";
  } else {
    picker.style.top = r.top - 4 - h + "px";
  }
}
function listPicker() {
  const q = pickerSearch.value.trim().toLowerCase();
  const cur = compute(setup);
  pickerItems = [
    null,
    ...itemsFor(pickerSlot).filter(
      (i) =>
        (!setup.owned || isOwned(i.n) || i.n === curName(pickerSlot)) &&
        (!q || (i.n + " " + i.r).toLowerCase().includes(q)),
    ),
  ];
  pickerList.innerHTML = pickerItems
    .map((it, i) => {
      let d = "";
      if (it) {
        const nx = compute(withItem(pickerSlot, it.n));
        const dv = nx.tot.Luck - cur.tot.Luck;
        if (Math.abs(dv) > 0.5)
          d = `<span class="dl ${dv > 0 ? "up" : "dn"}">${dv > 0 ? "+" : "−"}${formatNumber(Math.abs(dv), 0)} luck</span>`;
      }
      const blocked = it && takenElsewhere(pickerSlot, it.n);
      if (blocked) d = `<span class="dl">already worn</span>`;
      return `<div class="opt${(it ? it.n : "") === curName(pickerSlot) ? " cur" : ""}${blocked ? " off" : ""}" role="option" id="po${i}" data-oi="${i}" aria-selected="false"${blocked ? ' aria-disabled="true" title="Only one can be worn at a time"' : ""}>${it && it.img ? `<img src="${it.img}" alt="">` : `<span data-lx="l-b45a96"></span>`}<span class="on"><b>${it ? escapeHtml(it.n) : pickerSlot === "pan" ? "No pan" : pickerSlot === "shovel" ? "No shovel" : "Empty slot"}</b>${it && it.r ? `<span class="rr" style="--rc:${rarityColor(it.r)}">${it.r}</span>` : ""}</span>${d}</div>`;
    })
    .join("");
  pickerIndex = Math.min(pickerIndex, pickerItems.length - 1);
  markSel();
}
function markSel() {
  pickerList
    .querySelectorAll(".opt")
    .forEach((o) => o.setAttribute("aria-selected", String(+o.dataset.oi === pickerIndex)));
  const o = pickerList.querySelector(`[data-oi="${pickerIndex}"]`);
  if (o) {
    o.scrollIntoView({ block: "nearest" });
    pickerSearch.setAttribute("aria-activedescendant", o.id);
  }
  pickerPreview.innerHTML = previewHtml(pickerSlot, pickerItems[pickerIndex], "pick");
}
function choose(i) {
  const it = pickerItems[i];
  if (it && takenElsewhere(pickerSlot, it.n)) {
    pickerPreview.insertAdjacentHTML(
      "afterbegin",
      `<p class="hint" data-lx="l-f95e73">Only one ${escapeHtml(it.n)} can be worn at a time, and it's already in another slot.</p>`,
    );
    return;
  }
  const n = it ? it.n : "";
  if (pickerSlot === "pan") setup.pan = n;
  else if (pickerSlot === "shovel") setup.shovel = n;
  else (setup.slots[pickerSlot] = setup.slots[pickerSlot] || {}).n = n;
  save();
  closePicker();
  paintPicks();
  render();
}
function closePicker() {
  if (picker.hidden) return;
  picker.hidden = true;
  const b = pickerButton;
  pickerSlot = null;
  b && b.focus();
}
pickerSearch.addEventListener("input", () => {
  pickerIndex = pickerSearch.value.trim() ? 1 : 0;
  listPicker();
  if (pickerItems.length < 2) {
    pickerIndex = 0;
    markSel();
  }
});
pickerSearch.addEventListener("keydown", (e) => {
  if (e.key === "ArrowDown") {
    e.preventDefault();
    pickerIndex = Math.min(pickerItems.length - 1, pickerIndex + 1);
    markSel();
  } else if (e.key === "ArrowUp") {
    e.preventDefault();
    pickerIndex = Math.max(0, pickerIndex - 1);
    markSel();
  } else if (e.key === "Enter") {
    e.preventDefault();
    choose(pickerIndex);
  } else if (e.key === "Escape") {
    e.preventDefault();
    closePicker();
  } else if (e.key === "Tab") {
    closePicker();
  }
});
pickerList.addEventListener("mousemove", (e) => {
  const o = e.target.closest("[data-oi]");
  if (o && +o.dataset.oi !== pickerIndex) {
    pickerIndex = +o.dataset.oi;
    markSel();
  }
});
pickerList.addEventListener("click", (e) => {
  const o = e.target.closest("[data-oi]");
  if (o) choose(+o.dataset.oi);
});
document.addEventListener("mousedown", (e) => {
  if (!picker.hidden && !picker.contains(e.target) && !e.target.closest("[data-pick]")) closePicker();
});
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-pick]");
  if (!b || e.ctrlKey || e.metaKey) return;
  if (!picker.hidden && pickerButton === b) {
    closePicker();
    return;
  }
  openPicker(b);
});
addEventListener("resize", () => {
  if (!picker.hidden) place();
});
document.addEventListener(
  "scroll",
  () => {
    if (!picker.hidden) place();
    tooltip.hidden = true;
  },
  true,
);
// hovering an equipped piece shows what it gives you
let tooltipTimer = null;
document.addEventListener("mouseover", (e) => {
  const b = e.target.closest("[data-pick]");
  if (!b || !picker.hidden || matchMedia("(hover:none)").matches) return;
  clearTimeout(tooltipTimer);
  tooltipTimer = setTimeout(() => {
    const k = b.dataset.pick;
    const n = curName(k);
    const it = n && itemsFor(k).find((i) => i.n === n);
    tooltip.innerHTML = `<div class="pvp">${it ? previewHtml(k, it, "current") : '<span class="muted">Empty. Click to pick something and preview how it changes your stats.</span>'}</div>`;
    tooltip.hidden = false;
    const r = b.getBoundingClientRect();
    const tw = 290,
      th = tooltip.offsetHeight;
    let x = r.right + 8;
    if (x + tw > innerWidth - 8) x = Math.max(8, r.left - tw - 8);
    if (x < 8 || (r.right + 8 + tw > innerWidth - 8 && r.left - tw - 8 < 8))
      x = Math.min(innerWidth - tw - 8, Math.max(8, r.left));
    let y = Math.min(innerHeight - th - 8, Math.max(8, r.top));
    if (x < r.right && x + tw > r.left)
      y = r.bottom + 6 > innerHeight - th - 8 ? r.top - th - 6 : r.bottom + 6;
    tooltip.style.left = x + "px";
    tooltip.style.top = y + "px";
  }, 120);
});
document.addEventListener("mouseout", (e) => {
  if (
    e.target.closest("[data-pick]") &&
    !(
      e.relatedTarget &&
      e.relatedTarget.closest &&
      e.relatedTarget.closest("[data-pick]") === e.target.closest("[data-pick]")
    )
  ) {
    clearTimeout(tooltipTimer);
    tooltip.hidden = true;
  }
});
function fillEnch() {
  const EN = gameData.ench || { pan: [], shovel: [] };
  byId("panEn").innerHTML =
    `<option value="">No enchant</option>` +
    EN.pan
      .map(
        (e) =>
          `<option value="${escapeHtml(e.n)}"${e.n === setup.panEn ? " selected" : ""}>${escapeHtml(e.n)}</option>`,
      )
      .join("");
  byId("shEn").innerHTML =
    `<option value="">No enchant</option>` +
    EN.shovel
      .map(
        (e) =>
          `<option value="${escapeHtml(e.n)}"${e.n === setup.shEn ? " selected" : ""}>${escapeHtml(e.n)}</option>`,
      )
      .join("");
  // trinkets: the luck ones and Embalmer's Salt are counted; the rest only kick in on certain pans, so they're listed
  const TRN = (gameData.x2 || {}).trinkets || [];
  if (setup.trinket && !TRN.some((t) => t.n === setup.trinket)) setup.trinket = "";
  byId("trinket").innerHTML =
    `<option value="">No trinket</option>` +
    TRN.map(
      (t) =>
        `<option value="${escapeHtml(t.n)}"${t.n === setup.trinket ? " selected" : ""}>${escapeHtml(t.n)}</option>`,
    ).join("");
  const tk = TRN.find((t) => t.n === setup.trinket);
  byId("trkRollW").hidden = !ROLLING_TRINKETS[setup.trinket];
  byId("trkRoll").value = setup.trkMax ? "max" : "avg";
  const tr = ROLLING_TRINKETS[setup.trinket] ? compute(setup).trk : null;
  const tkTxt = !tk
    ? ""
    : tk.n === "Embalmer's Salt"
      ? `${tk.n}: counted as maxed out, +100% Sell Boost (it builds up 0.25% per item panned and resets when you sell).`
      : tr
        ? `${tk.n}: counted at the ${setup.trkMax ? "max" : "average"} roll, about ${formatNumber(tr.n, 0)} minerals a pan${tk.n === "Beach Umbrella" ? ` × ${formatNumber(tr.pm * 100, 0)}% modified` : " (20 kept)"} = +${formatNumber(tr.luck, 0)} base luck.`
        : tk.n === "Nomad's Compass"
          ? `${tk.n}: counted as always stacked, 6 deposits × +15% = ×1.9 on your total luck.`
          : tk.n === "Senet Die"
            ? `${tk.n}: rolls ×0.5 to ×3 luck each full pan, counted as ×1.33 on your total luck.`
            : tk.n === "Candy Cane Trinket"
              ? `${tk.n}: every other pan gives +20% luck, counted as ×1.1 on your total luck. The pans between give +20% items. The Gingerbread Pan and Candy Cane Shovel use their empowered stats.`
              : `${tk.n}: ${tk.fx} (not counted in the stats, it depends on what you pan)`;
  const pe = EN.pan.find((e) => e.n === setup.panEn),
    se = EN.shovel.find((e) => e.n === setup.shEn);
  byId("enNote").textContent = [
    tkTxt,
    pe
      ? `${pe.n}: ` +
        [
          ...Object.entries(pe.m).map(([k, v]) => `${v}× pan ${k.toLowerCase()}`),
          ...Object.entries(pe.a).map(
            ([k, v]) =>
              `${v > 0 ? "+" : "−"}${Math.abs(v)}${["Shake Speed", "Size Boost", "Modifier Boost", "Sell Boost"].includes(k) ? "%" : ""} ${k.toLowerCase()}`,
          ),
        ].join(", ") +
        "."
      : "",
    se ? `${se.n}: ${se.d}` : "",
  ]
    .filter(Boolean)
    .join(" ");
}
// ---- custom museum editor ----
const MUSEUM_ORDER = ["Exotic", "Mythic", "Legendary", "Epic", "Rare", "Uncommon", "Common"],
  MUSEUM_SLOTS = { Exotic: 1, Mythic: 2, Legendary: 3, Epic: 3, Rare: 3, Uncommon: 3, Common: 3 };
const blankBoard = () =>
  Object.fromEntries(
    MUSEUM_ORDER.map((r) => [r, Array.from({ length: MUSEUM_SLOTS[r] }, () => ({ m: null, u: "None" }))]),
  );
const boostTxt = (m) =>
  m && m.mu ? m.mu.b.map(([s, v]) => `${s} ${v < 0 ? "−" : "+"}${Math.abs(v)}×`).join(", ") : "";
function musEditor() {
  const ed = byId("musEd");
  byId("musCopy").hidden = setup.mus === "custom";
  if (setup.mus !== "custom") {
    ed.innerHTML = "";
    return;
  }
  setup.museumBoard = setup.museumBoard ? window.parent.ptCleanBoard(setup.museumBoard).b : blankBoard();
  const bd = setup.museumBoard;
  ed.innerHTML = MUSEUM_ORDER.map((r) => {
    const opts = gameData.mins.filter((m) => m.r === r && m.mu);
    return `<div class="mrow" style="--rc:${rarityColor(r)}"><span class="rl">${r}</span><div class="mslots">${(
      bd[r] || []
    )
      .map(
        (sl, i) => `<div class="msl">
    <input type="text" data-mmi="${r}|${i}" placeholder="Empty" aria-label="${r} display ${i + 1}">
    <select data-mu="${r}|${i}" aria-label="${r} display ${i + 1} modifier">${gameData.mods.map((md) => `<option value="${escapeHtml(md[0])}"${md[0] === (sl.u || "None") ? " selected" : ""}>${md[0] === "None" ? "No modifier" : escapeHtml(md[0])}</option>`).join("")}</select></div>`,
      )
      .join("")}</div></div>`;
  }).join("");
  // each display is a search box with the mineral's picture, in the list and once picked; "Any" shows the same ? tile as museum views elsewhere
  ed.querySelectorAll("[data-mmi]").forEach((inp) => {
    const [r, i] = inp.dataset.mmi.split("|"),
      sl = () => setup.museumBoard[r][+i];
    const items = [
      { n: "Empty", v: null, tag: "No mineral" },
      { n: "Any", v: "Any", ic: ANY_IMG, tag: "Only the modifier counts" },
    ].concat(
      gameData.mins
        .filter((m) => m.r === r && m.mu)
        .map((m) => ({ n: m.n, v: m.n, ic: m.ic, col: rarityColor(r), tag: boostTxt(m) })),
    );
    const used = (x) => {
      const j =
        x.v && x.v !== "Any" ? setup.museumBoard[r].findIndex((y, k) => k !== +i && y && y.m === x.v) : -1;
      return j < 0 ? "" : `${x.v} is already in ${r} display ${j + 1}. Each mineral can only go in once.`;
    };
    makeAutocomplete({
      inp,
      items,
      keep: true,
      off: used,
      cur: () => sl().m || "",
      icon: () => {
        const v = sl().m;
        if (!v) return "";
        if (v === "Any") return ANY_IMG;
        const m = gameData.mins.find((x) => x.n === v);
        return m && m.ic;
      },
      pick: (x) => {
        sl().m = x.v;
        save();
        render();
      },
    });
  });
}
// the "Any" display tile as a picture: a rounded square with a ?, like .pt-many
const ANY_IMG =
  "data:image/svg+xml," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 34 34"><rect width="34" height="34" rx="8" fill="#2a3038"/><text x="17" y="23.5" text-anchor="middle" font-family="Segoe UI,system-ui,sans-serif" font-size="18" font-weight="700" fill="#9aa4ae">?</text></svg>',
  );
byId("musCopy").onclick = () => {
  const src = setup.mus === "custom" ? null : musBoard();
  const bd = blankBoard();
  if (src)
    MUSEUM_ORDER.forEach((r) =>
      (src[r] || []).forEach((sl, i) => {
        if (bd[r][i] && sl) bd[r][i] = { m: sl.m || null, u: sl.u || "None" };
      }),
    );
  if (setup.mus !== "custom" || !setup.museumBoard) setup.museumBoard = bd;
  setup.mus = "custom";
  save();
  fillMus();
  musEditor();
  render();
};
// ---- build sheet <-> calculator ----
function toBuildSheet() {
  const ringSlots = EQUIP_SLOTS.filter((d) => d[2] === "Ring")
    .map(([k]) => setup.slots[k] || {})
    .filter((v) => v.n);
  const groups = [];
  ringSlots.forEach((v) => {
    const key = v.n + "|" + (v.m || "None") + "|" + (v.l || "6") + "|" + (v.q ?? 100);
    const g = groups.find((g) => g.key === key);
    if (g) g.c++;
    else groups.push({ key, v, c: 1 });
  });
  const extra = (v) => {
    const t = [];
    if (v.l === "5" || v.l === "1") t.push(v.l + "★");
    else if (v.l === "0") t.push("0★");
    if ((v.q ?? 100) !== 100) t.push((v.q ?? 100) + "% quality");
    return t.join(", ");
  };
  const eqOut = (v) => ({
    name: (v && v.n) || "",
    mut: v && v.m && v.m !== "None" ? v.m : "",
    note: v && v.n ? extra(v) : "",
  });
  const mb = musBoard();
  const museum = {};
  const mods = {};
  MUSEUM_ORDER.forEach((r) => {
    museum[r] = Array.from({ length: MUSEUM_SLOTS[r] }, (_, i) => {
      const sl = mb && mb[r] && mb[r][i];
      if (sl && sl.m) {
        mods[sl.u || "None"] = (mods[sl.u || "None"] || 0) + 1;
      }
      return { m: sl && sl.m ? [sl.m] : [], pick: 1, join: "|", mark: "", span: 1 };
    });
  });
  const modList = Object.entries(mods).sort((a, b) => b[1] - a[1]);
  const mod = modList.length ? modList[0][0] : "Any";
  const notes = [];
  if (modList.length > 1)
    notes.push(
      "Museum modifiers in the calculator were mixed: " + modList.map(([m, c]) => `${c}× ${m}`).join(", "),
    );
  const r = compute(setup);
  notes.push(`Calculated luck: ${formatNumber(r.tot.Luck, 0)} with the boosts set in My setup`);
  return {
    name: "",
    subtitle: "From My setup",
    notes: notes.join("\n"),
    mod: mod === "None" ? "Any" : mod,
    museum,
    neck: eqOut(setup.slots.neck),
    charm: eqOut(setup.slots.charm),
    rings: groups.length
      ? groups.map((g) => ({
          count: g.c + "×",
          name: g.v.n,
          mut: g.v.m && g.v.m !== "None" ? g.v.m : "",
          note: extra(g.v),
        }))
      : [{ count: "", mut: "", name: "", note: "" }],
    split6: false,
    rings6: [],
    pan: { name: setup.pan || "", enchant: setup.panEn || "", trinket: setup.trinket || "", note: "" },
    shovel: { name: setup.shovel || "", enchant: setup.shEn || "", note: "" },
  };
}
byId("toBuild").onclick = () => {
  try {
    window.parent.ptSendBuild(toBuildSheet());
  } catch (e) {}
};
// ---- the build as Build sheets text (paste it in Build sheets > Edit as text > Paste as new build) ----
function buildSheetText() {
  const L = [];
  const r = compute(setup);
  const tv = (s, v) => (PERCENT_STATS.has(s) ? formatNumber(v, 1) + "%" : formatNumber(v, 0));
  const eqT = (v) => {
    const t = [];
    if (v.l === "5" || v.l === "1") t.push(v.l + "★");
    else if (v.l === "0") t.push("0★");
    if ((v.q ?? 100) !== 100) t.push((v.q ?? 100) + "% quality");
    return `${v.n}${v.m && v.m !== "None" ? ` (${v.m})` : ""}${t.length ? " // " + t.join(", ") : ""}`;
  };
  L.push("Title: " + ((setup.bname || "").trim() || "My setup"), "Subtitle: GRAY From My setup", "Notes:");
  // totals, each in its stat's colour
  [
    ["Luck", "GREEN BOLD"],
    ["Capacity", "GOLD"],
    ["Size Boost", "RED"],
    ["Modifier Boost", "LIME"],
    ["Sell Boost", "YELLOW"],
  ].forEach(([st, c]) => {
    const v = r.tot[st] || 0;
    if (v > 0) L.push(`- ${c} ${st}: ${tv(st, v)}`);
  });
  L.push("- FADED Totals with every boost ticked in My setup");
  if (sunOn(setup))
    L.push(
      sunCharge(setup) >= 1
        ? "- FADED Sun Blessing counted as fully charged"
        : `- FADED Sun Blessing counted at ${Math.round(sunCharge(setup) * 100)}% charge`,
    );
  if (rhythmOn(setup)) L.push(`- FADED ${setup.shEn} counted at a full perfect-dig streak`);
  if (setup.trinket === "Nomad's Compass") L.push("- FADED Nomad's Compass counted fully stacked");
  if (setup.trinket === "Senet Die") L.push("- FADED Senet Die counted as ×1.33");
  if (setup.trinket === "Candy Cane Trinket") L.push("- FADED Candy Cane Trinket counted as ×1.1 luck");
  if (ROLLING_TRINKETS[setup.trinket])
    L.push(`- FADED ${setup.trinket} counted at the ${setup.trkMax ? "max" : "average"} roll`);
  if (setup.trinket === "Embalmer's Salt") L.push("- FADED Embalmer's Salt counted as maxed");
  // museum: the most used modifier goes on top, any other one is written after its mineral
  const mb = musBoard() || {};
  const cnt = {};
  MUSEUM_ORDER.forEach((rr) =>
    (mb[rr] || []).forEach((sl) => {
      if (sl && sl.m && sl.u && sl.u !== "None") cnt[sl.u] = (cnt[sl.u] || 0) + 1;
    }),
  );
  const main = (Object.entries(cnt).sort((a, b) => b[1] - a[1])[0] || ["Any"])[0];
  L.push("", "Museum", "Modifier: " + main);
  MUSEUM_ORDER.forEach((rr) => {
    L.push(
      `${rr}: ` +
        Array.from({ length: MUSEUM_SLOTS[rr] }, (_, i) => {
          const sl = (mb[rr] || [])[i];
          if (!sl || !sl.m) return "-";
          const u = sl.u || "None";
          const ov = main === "Any" ? (u !== "None" ? u : "") : u === main ? "" : u;
          return sl.m + (ov ? ` (${ov})` : "");
        }).join(" | "),
    );
  });
  // equipment
  L.push("", "Equipment");
  if (setup.slots.charm && setup.slots.charm.n) L.push("Charm: " + eqT(setup.slots.charm));
  if (setup.slots.neck && setup.slots.neck.n) L.push("Necklace: " + eqT(setup.slots.neck));
  const rings = [];
  EQUIP_SLOTS.filter((d) => d[2] === "Ring").forEach(([k]) => {
    const v = setup.slots[k];
    if (!v || !v.n) return;
    const t = eqT(v);
    const g = rings.find((x) => x.t === t);
    if (g) g.c++;
    else rings.push({ t, c: 1 });
  });
  if (rings.length) {
    L.push("Rings:");
    rings.forEach((g) => L.push(`- ${g.c}× ${g.t}`));
  }
  if ((setup.runes || []).length) L.push("Runes: " + setup.runes.join(", "));
  (setup.pots || []).forEach((n) => L.push("Extra: Potion = " + n));
  (setup.cons || []).forEach((n) => L.push("Extra: Consumable = " + n));
  const BN = {
    luckTotem: "Luck Totem",
    strTotem: "Strength Totem",
    lumTotem: "Luminant Totem",
    cookie: "XP Cookie",
    daily: "Daily login luck",
    dailyStr: "Daily login strength",
    empower: "Empowering sluice",
    egg: "Easter Sluice (Egg Hunter)",
    meteor: "Meteor shower",
    weather: "Weather event",
  };
  Object.keys(BN).forEach((k) => {
    if (setup.b && setup.b[k])
      L.push(`Extra: ${k === "meteor" || k === "weather" ? "Event" : "Boost"} = ${BN[k]}`);
  });
  if (+setup.n.friendTotem >= 0) L.push(`Extra: Boost = Friendship Totem // ${+setup.n.friendTotem} nearby`);
  L.push("", "Pan & shovel");
  if (setup.pan)
    L.push(
      "Pan: " +
        [
          setup.pan,
          setup.panEn ? "enchant " + setup.panEn : "",
          setup.trinket ? "trinket " + setup.trinket : "",
        ]
          .filter(Boolean)
          .join("; "),
    );
  if (setup.shovel)
    L.push("Shovel: " + [setup.shovel, setup.shEn ? "enchant " + setup.shEn : ""].filter(Boolean).join("; "));
  return L.join("\n");
}
byId("toBuildTxt").onclick = async () => {
  const t = buildSheetText();
  try {
    await navigator.clipboard.writeText(t);
    toast("Copied. In Build sheets: Edit as text, then Paste as new build");
  } catch (e) {
    toast("Couldn't copy");
  }
};
byId("fromBuild").onclick = () => {
  try {
    window.parent.ptPickBuild();
  } catch (e) {}
};
// called by the shell with a state made from a build sheet: gear + museum are replaced, boosts are kept
// build sheets are hand-typed, so match names loosely: curly quotes, footnote marks and short names like "Pharaoh's"
const normN = (t) =>
  String(t || "")
    .replace(/[’‘`]/g, "'")
    .replace(/[†‡♠♣♥♦*§¹²³]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
function resolveName(t, names, suffix) {
  const n = normN(t);
  if (!n) return "";
  const L = names.map((x) => [x, normN(x)]);
  return (L.find(([, y]) => y === n) ||
    L.find(([, y]) => suffix && y === n + " " + suffix) ||
    L.find(([, y]) => y.startsWith(n + " ")) ||
    L.find(([, y]) => y.includes(n)) || [""])[0];
}
window.ptLoadMuseum = (bd) => {
  setup.museumBoard = window.parent.ptCleanBoard(bd).b;
  setup.mus = "custom";
  save();
  fillAll();
};
window.ptTotals = () => compute(setup).tot;
// what every % of Size Boost is multiplied by (museum, XP Cookie), for tools that add Size Boost of their own
window.ptSizeMul = () => 1 + compute(setup).pile["Size Boost"];
// stats for a build from Build sheets, split by where they come from; never changes the calculator's own setup
window.ptBreakdown = (st) => {
  const EN = gameData.ench || { pan: [], shovel: [] };
  const R = (t, names, suf) => resolveName(t, names, suf) || "";
  const slots = {};
  Object.entries(st.slots || {}).forEach(([k, v]) => {
    if (!v || !v.n) {
      slots[k] = {};
      return;
    }
    const slot = (EQUIP_SLOTS.find((d) => d[0] === k) || [])[2];
    slots[k] = Object.assign({}, v, {
      n: R(
        v.n,
        EQUIPMENT.filter((x) => x.slot === slot).map((x) => x.n),
        "",
      ),
    });
  });
  const bd = clone(st.museumBoard || blankBoard());
  MUSEUM_ORDER.forEach((r) =>
    (bd[r] || []).forEach((sl) => {
      if (sl && sl.m)
        sl.m =
          sl.m === "Any"
            ? "Any"
            : R(
                sl.m,
                gameData.mins.filter((x) => x.r === r).map((x) => x.n),
                "",
              ) || null;
    }),
  );
  const T = {
    pan: R(
      st.pan,
      GEAR.pans.map((x) => x.name),
      "pan",
    ),
    shovel: R(
      st.shovel,
      GEAR.shovels.map((x) => x.name),
      "shovel",
    ),
    panEn: R(
      st.panEn,
      EN.pan.map((e) => e.n),
      "",
    ),
    shEn: R(
      st.shEn,
      EN.shovel.map((e) => e.n),
      "",
    ),
    trinket: "",
    slots,
    mus: "custom",
    museumBoard: bd,
    b: {},
    n: { friendTotem: -1, friends: 0, mastery: 0, flatLuck: 0, flatDig: 0 },
    pots: [],
    runes: [],
  };
  const full = compute(T),
    noJ = compute(Object.assign(clone(T), { slots: {} })),
    noT = compute(Object.assign(clone(T), { pan: "", shovel: "", panEn: "", shEn: "" }));
  return STATS.filter((x) => x !== "Inventory Size")
    .map((x) => ({
      s: x,
      tools: noJ.base[x],
      jewelry: noT.base[x],
      museum: full.pile[x],
      total: full.tot[x],
    }))
    .filter((r) => r.tools || r.jewelry || r.museum || r.total);
};
window.ptLoadState = (st) => {
  const missed = [];
  const R = (t, names, suf, label) => {
    const r = resolveName(t, names, suf);
    if (t && !r) missed.push(`${label} “${t}”`);
    return r;
  };
  const EN = gameData.ench || { pan: [], shovel: [] };
  const slots = {};
  Object.entries(st.slots || {}).forEach(([k, v]) => {
    if (!v || !v.n) {
      slots[k] = {};
      return;
    }
    const slot = (EQUIP_SLOTS.find((d) => d[0] === k) || [])[2];
    const n = R(
      v.n,
      EQUIPMENT.filter((x) => x.slot === slot).map((x) => x.n),
      "",
      (slot || "item").toLowerCase(),
    );
    slots[k] = Object.assign({}, v, { n });
  });
  // one-only rings: drop repeats
  const seen = new Set();
  Object.keys(slots)
    .filter((k) => /^r\d/.test(k))
    .sort()
    .forEach((k) => {
      const n = slots[k].n;
      if (n && ONE_ONLY.has(n)) {
        if (seen.has(n)) slots[k] = {};
        else seen.add(n);
      }
    });
  const bd = st.museumBoard || blankBoard();
  MUSEUM_ORDER.forEach((r) =>
    (bd[r] || []).forEach((sl) => {
      if (sl && sl.m) {
        const m = R(
          sl.m,
          gameData.mins.filter((x) => x.r === r).map((x) => x.n),
          "",
          "mineral",
        );
        sl.m = m || null;
      }
    }),
  );
  const cb = window.parent.ptCleanBoard(bd);
  cb.out.forEach((x) => missed.push(x));
  Object.assign(setup, {
    pan: R(
      st.pan,
      GEAR.pans.map((x) => x.name),
      "pan",
      "pan",
    ),
    shovel: R(
      st.shovel,
      GEAR.shovels.map((x) => x.name),
      "shovel",
      "shovel",
    ),
    panEn: R(
      st.panEn,
      EN.pan.map((e) => e.n),
      "",
      "pan enchant",
    ),
    shEn: R(
      st.shEn,
      EN.shovel.map((e) => e.n),
      "",
      "shovel enchant",
    ),
    trinket: R(
      st.trinket,
      ((gameData.x2 || {}).trinkets || []).map((t) => t.n),
      "",
      "trinket",
    ),
    slots,
    mus: "custom",
    museumBoard: cb.b,
  });
  save();
  fillAll();

  const t = document.createElement("div");
  t.className = "toast";
  t.setAttribute("role", "status");
  t.textContent =
    (st.from ? `Loaded “${st.from}” from Build sheets` : "Loaded from Build sheets") +
    (missed.length
      ? `. Couldn't match ${missed.join(", ")}, so ${missed.length === 1 ? "it was" : "they were"} left empty.`
      : "") +
    (st.extraRings
      ? `. The build lists ${st.extraRings} more ring${st.extraRings === 1 ? "" : "s"} than the 8 slots, so only the first 8 were used.`
      : "");
  Object.assign(t.style, {
    position: "fixed",
    left: "50%",
    bottom: "20px",
    transform: "translateX(-50%)",
    background: "var(--fg)",
    color: "var(--bg)",
    padding: "8px 14px",
    borderRadius: "8px",
    zIndex: 60,
    fontSize: "13.5px",
  });
  document.body.appendChild(t);
  setTimeout(() => t.remove(), missed.length || st.extraRings ? 6000 : 2400);
};
function fillPots() {
  const PO = (gameData.x2 || {}).potions || [];
  setup.pots = (setup.pots || []).filter((n) => PO.some((p) => p.n === n));
  const mp = moneyPots().filter((p) => !setup.pots.includes(p.n)).length;
  byId("potAdd").innerHTML =
    `<option value="">Add a potion…</option>${mp ? `<option value="__money">＋ Every money potion (${mp})</option>` : ""}` +
    PO.filter((p) => !setup.pots.includes(p.n))
      .map((p) => `<option value="${escapeHtml(p.n)}">${escapeHtml(p.n)}, ${escapeHtml(p.fx)}</option>`)
      .join("");
  byId("potBox").hidden = !setup.pots.length;
  byId("potList").innerHTML = setup.pots
    .map(
      (n) =>
        `<span class="bchip">${window.ptIc ? ptIc(n, "Consumable") : ""}${escapeHtml(n)}<button type="button" data-rmpot="${escapeHtml(n)}" aria-label="Remove ${escapeHtml(n)}">×</button></span>`,
    )
    .join("");
}
function toast(t) {
  document.querySelectorAll(".ctoast").forEach((x) => x.remove());
  const d = document.createElement("div");
  d.className = "ctoast";
  d.setAttribute("role", "status");
  d.textContent = t;
  d.style.cssText =
    "position:fixed;left:50%;bottom:20px;transform:translateX(-50%);background:var(--fg);color:var(--bg);padding:8px 14px;border-radius:8px;font-size:13.5px;z-index:40";
  document.body.appendChild(d);
  setTimeout(() => d.remove(), 2200);
}
// every potion bought with money, except the Traveling Merchant's (he isn't always around)
const moneyPots = () =>
  ((gameData.x2 || {}).potions || []).filter((p) => /\$/.test(p.cost) && !/travel/i.test(p.where || ""));
byId("potClear").onclick = () => {
  if (!(setup.pots || []).length) return;
  setup.pots = [];
  save();
  fillPots();
  render();
  toast("Potions cleared");
};
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-rmpot]");
  if (!b) return;
  setup.pots = (setup.pots || []).filter((n) => n !== b.dataset.rmpot);
  save();
  fillPots();
  render();
});
// boosts you turn on for a while: one dropdown to add them, chips to see and remove them (numbers stay editable on the chip)
const BOOSTS = [
  [
    "Totems",
    [
      ["b", "luckTotem", "Luck Totem (+1× luck)"],
      ["b", "strTotem", "Strength Totem (+1× strength)"],
      ["b", "lumTotem", "Luminant Totem (+0.5× capacity, +50% speed)"],
      ["n", "friendTotem", "Friendship Totem", 0, "players nearby"],
    ],
  ],
  [
    "Daily and sluices",
    [
      ["b", "daily", "Daily login luck (2× luck)"],
      ["b", "dailyStr", "Daily login strength (2× dig strength)"],
      ["b", "empower", "Empowering sluice (1.4× luck and capacity)"],
      ["b", "egg", "Easter Sluice, Egg Hunter (1.5×)"],
      ["b", "cookie", "XP Cookie"],
    ],
  ],
  [
    "Runes",
    [
      ["b", "sun", "Sunblessed / Abyssal rune (+0.2× luck)"],
      ["b", "solo", "Solitude rune (+0.2× luck)"],
      ["b", "purity", "Purity rune (+1× luck, no modifiers)"],
      ["b", "vet", "Veteran rune (+0.25× luck when mastered)"],
    ],
  ],
  [
    "Events and time",
    [
      ["b", "meteor", "Meteor Shower (×2 luck)"],
      ["b", "weather", "Weather event (×1.5 luck)"],
      ["b", "night", "Night (counts Night Luck)"],
    ],
  ],
  ["Limited consumables", LIMITED_CONSUMABLES.map((c) => ["c", c.n, `${c.n}, ${c.fx}`])],
  [
    "Other",
    [
      ["n", "friends", "Friends online", 1, "online"],
      ["n", "flatLuck", "Other flat luck", 100, "luck"],
      ["n", "flatDig", "Flat dig strength", 10, "strength"],
    ],
  ],
];
const boostOn = ([k, key]) =>
  k === "b"
    ? !!setup.b[key]
    : k === "c"
      ? (setup.cons || []).includes(key)
      : key === "friendTotem"
        ? +setup.n.friendTotem >= 0
        : +setup.n[key] > 0;
function fillBoosts() {
  setup.cons = (setup.cons || []).filter((n) => LIMITED_CONSUMABLES.some((c) => c.n === n));
  byId("bAdd").innerHTML =
    `<option value="">Add a boost…</option>` +
    BOOSTS.map(([g, l]) => {
      const off = l.filter((x) => !boostOn(x));
      return off.length
        ? `<optgroup label="${escapeHtml(g)}">${off.map((x) => `<option value="${x[0]}:${escapeHtml(x[1])}">${escapeHtml(x[2])}</option>`).join("")}</optgroup>`
        : "";
    }).join("");
  const on = BOOSTS.flatMap(([, l]) => l.filter(boostOn));
  byId("bList").innerHTML =
    on
      .map((x) => {
        const lab = x[0] === "c" ? x[1] : x[2].replace(/\s*\(.*$/, "");
        return `<span class="bchip">${window.ptIc ? ptIc(lab, "Consumable") : ""}${escapeHtml(lab)}${x[0] === "n" ? `<input type="number" min="0" step="1"${x[1] === "friendTotem" ? ' max="19"' : ""} data-n="${x[1]}" value="${escapeHtml(setup.n[x[1]])}" aria-label="${escapeHtml(x[2])}" title="${escapeHtml(x[4])}">` : ""}<button type="button" data-rmb="${x[0]}:${escapeHtml(x[1])}" aria-label="Remove ${escapeHtml(lab)}">×</button></span>`;
      })
      .join("") ||
    '<span class="hint">None on. Add totems, daily boosts, runes, events and more from the list.</span>';
  fillProg();
}
function fillProg() {
  const b = setup.b,
    n = setup.n;
  const P_ = [
    b.trader !== false && "Trader",
    b.lighthouse && "Lighthouse",
    b.ancient && "Ancient",
    b.spirits && "Spirits",
    +n.dredge > 0 && `${n.dredge} Dredge quests`,
    +n.xp > 0 && `${n.xp} Experience`,
    +n.tomb > 0 && `Tomb Mastery ${n.tomb}`,
    +n.mastery > 0 && `Mastery +${n.mastery}×`,
  ].filter(Boolean);
  byId("progSum").textContent = P_.length
    ? P_.join(", ")
    : "Nothing set yet: quest luck, Dredge quests, Experience, masteries";
}
document.addEventListener("change", (e) => {
  if (e.target.id !== "bAdd" || !e.target.value) return;
  const [k, ...r] = e.target.value.split(":");
  const key = r.join(":");
  const x = BOOSTS.flatMap(([, l]) => l).find((y) => y[0] === k && y[1] === key);
  if (k === "b") setup.b[key] = true;
  else if (k === "c") setup.cons = [...(setup.cons || []), key];
  else if (x) setup.n[key] = x[3];
  if (key === "sun" || key === "solo" || key === "purity" || key === "vet") syncRuneFlags();
  save();
  fillAll();
});
document.addEventListener("click", (e) => {
  const r = e.target.closest("[data-rmb]");
  if (!r) return;
  const [k, ...rr] = r.dataset.rmb.split(":");
  const key = rr.join(":");
  if (k === "b") setup.b[key] = false;
  else if (k === "c") setup.cons = (setup.cons || []).filter((n) => n !== key);
  else setup.n[key] = key === "friendTotem" ? -1 : 0;
  if (["sun", "solo", "purity", "vet"].includes(key)) syncRuneFlags();
  save();
  fillAll();
});
byId("bClear").onclick = () => {
  BOOSTS.flatMap(([, l]) => l).forEach((x) => {
    if (x[0] === "b") setup.b[x[1]] = false;
    else if (x[0] === "n") setup.n[x[1]] = x[1] === "friendTotem" ? -1 : 0;
  });
  setup.cons = [];
  save();
  fillAll();
  toast("Boosts cleared");
};
// rune ticks here keep the rune list (shared with the Runes page) in step
function syncRuneFlags() {
  const R = new Set(setup.runes || []);
  const set = (n, on) => (on ? R.add(n) : R.delete(n));
  set("Solitude", !!setup.b.solo);
  set("Purity", !!setup.b.purity);
  set("Veteran", !!setup.b.vet);
  if (!setup.b.sun) {
    R.delete("Sunblessed");
    R.delete("Abyssal");
  } else if (!R.has("Sunblessed") && !R.has("Abyssal")) R.add("Sunblessed");
  setup.runes = [...R];
}
function fillCons() {
  fillBoosts();
}
function fillRhy() {
  byId("sunWrap").hidden = sunGear(setup).length < 2;
  byId("sunCh").value = String(setup.sunCh == null ? 100 : setup.sunCh);
  const k = STREAK[setup.shEn];
  byId("rhyWrap").hidden = !k;
  byId("rhy").checked = setup.rhy !== false;
  if (k) byId("rhyTxt").textContent = `Full perfect-dig streak (+${k[1]}× ${k[0].toLowerCase()})`;
}
function fillRunes() {
  const RU = (setup.runes || []).filter(
    (n) => !["Sunblessed", "Abyssal", "Solitude", "Purity", "Veteran"].includes(n),
  );
  byId("runeList").innerHTML =
    RU.map((n) => `<span class="bchip" data-lx="l-96c9b3">${escapeHtml(n)}</span>`).join("") ||
    '<span class="hint">None</span>';
}
window.ptSetRunes = (list) => {
  setup.runes = list || [];
  setup.b.sun = setup.runes.includes("Sunblessed") || setup.runes.includes("Abyssal");
  setup.b.solo = setup.runes.includes("Solitude");
  setup.b.purity = setup.runes.includes("Purity");
  setup.b.vet = setup.runes.includes("Veteran");
  save();
  fillAll();
};
byId("runePage").onclick = () => {
  try {
    window.parent.ptCallTool("runes", "ptOpenItem", "");
  } catch (e) {}
};
function fillAll() {
  fillEnch();
  fillPots();
  fillCons();
  fillRhy();
  fillRunes();
  byId("allMut").innerHTML =
    `<option value="">Set all mutations…</option>` +
    MUTS.map((m) => `<option value="${m[0]}">${m[0] === "None" ? "No mutation" : m[0]}</option>`).join("");
  fillTools();
  buildSlots();
  paintPicks();
  fillMus();
  musEditor();
  document
    .querySelectorAll("[data-b]")
    .forEach(
      (i) => (i.checked = i.dataset.b === "trader" ? setup.b.trader !== false : !!setup.b[i.dataset.b]),
    );
  document.querySelectorAll("[data-n]").forEach((i) => (i.value = setup.n[i.dataset.n] ?? 0));
  byId("ownedOnly").checked = !!setup.owned;
  render();
}
document.addEventListener("change", (e) => {
  const t = e.target;
  if (t.id === "potAdd") {
    if (t.value === "__money") {
      const add = moneyPots()
        .map((p) => p.n)
        .filter((n) => !(setup.pots || []).includes(n));
      setup.pots = [...(setup.pots || []), ...add];
      fillPots();
      toast(`Added ${add.length} money potion${add.length === 1 ? "" : "s"}`);
    } else if (t.value) {
      setup.pots = [...(setup.pots || []), t.value];
      fillPots();
    } else return;
  } else if (t.id === "bAdd") {
    return;
  } else if (t.id === "rhy") {
    setup.rhy = t.checked;
  } else if (t.id === "sunCh") {
    setup.sunCh = +t.value;
  } else if (t.dataset.mm) {
    const [r, i] = t.dataset.mm.split("|");
    setup.museumBoard[r][+i].m = t.value || null;
  } else if (t.dataset.mu) {
    const [r, i] = t.dataset.mu.split("|");
    setup.museumBoard[r][+i].u = t.value;
  } else if (t.id === "mus") {
    setup.mus = t.value;
    musEditor();
  } else if (t.id === "panEn") {
    setup.panEn = t.value;
    fillEnch();
  } else if (t.id === "shEn") {
    setup.shEn = t.value;
    fillEnch();
    fillRhy();
  } else if (t.id === "trinket") {
    setup.trinket = t.value;
    fillEnch();
  } else if (t.id === "trkRoll") {
    setup.trkMax = t.value === "max";
    fillEnch();
  } else if (t.id === "ownedOnly") {
    setup.owned = t.checked;
    save();
    fillAll();
    return;
  } else if (t.dataset.lvl) {
    (setup.slots[t.dataset.lvl] = setup.slots[t.dataset.lvl] || {}).l = t.value;
  } else if (t.dataset.mut) {
    (setup.slots[t.dataset.mut] = setup.slots[t.dataset.mut] || {}).m = t.value;
  } else if (t.id === "allMut") {
    if (!t.value) return;
    EQUIP_SLOTS.forEach(([k]) => {
      (setup.slots[k] = setup.slots[k] || {}).m = t.value;
      document.querySelector(`[data-mut="${k}"]`).value = t.value;
    });
    t.value = "";
  } else if (t.dataset.q) {
    if (setup.slots[t.dataset.q]) delete setup.slots[t.dataset.q].manualRoll;
    (setup.slots[t.dataset.q] = setup.slots[t.dataset.q] || {}).q = Math.min(100, Math.max(0, +t.value || 0));
  } else if (t.dataset.b) {
    setup.b[t.dataset.b] = t.checked;
  } else if (t.dataset.n) {
    setup.n[t.dataset.n] = +t.value || 0;
  } else return;
  save();
  render();
});
document.addEventListener("input", (e) => {
  const t = e.target;
  if (t.dataset.q) {
    (setup.slots[t.dataset.q] = setup.slots[t.dataset.q] || {}).q = Math.min(100, Math.max(0, +t.value || 0));
    save();
    render();
  } else if (t.dataset.n && t.type === "number") {
    setup.n[t.dataset.n] = +t.value || 0;
    save();
    render();
  }
});
document.querySelector(".seg").addEventListener("click", (e) => {
  const b = e.target.closest("[data-all]");
  if (!b) return;
  EQUIP_SLOTS.forEach(([k]) => {
    (setup.slots[k] = setup.slots[k] || {}).l = b.dataset.all;
    document.querySelector(`[data-lvl="${k}"]`).value = b.dataset.all;
  });
  save();
  render();
});
window.onStoreChange = () => {
  if (setup.owned) fillAll();
};
// the museum may have changed while this tool was hidden
// coming back to this tab: re-read the museum, but only rebuild when it actually changed.
// Rebuilding on every focus replaced the buttons under the mouse, so the first click on the page got lost.
const museumSignature = () => {
  try {
    return ["mp-board", "mp-loadouts"].map((k) => localStorage.getItem(k) || "").join("|");
  } catch (e) {
    return "";
  }
};
let lastMuseum = museumSignature();
window.addEventListener("focus", () => {
  const sg = museumSignature();
  if (sg === lastMuseum) return;
  lastMuseum = sg;
  fillMus();
  render();
});
window.ptRefresh = () => {
  fillMus();
  render();
};
window.ptYouChanged = renderSpread;
// rings you can only wear one of, for the build search (advisor-engine.js)
// quality boxes stay tucked away at a 100% roll; click to change, or pick 5★ to see them
document.addEventListener("click", (e) => {
  const q = e.target.closest("[data-qopen]");
  if (!q) return;
  const inp = document.querySelector(`[data-q="${q.dataset.qopen}"]`);
  q.hidden = true;
  if (inp) {
    inp.hidden = false;
    inp.focus();
    inp.select();
  }
});
document.addEventListener("change", (e) => {
  const t = e.target;
  if (!t.dataset || !t.dataset.lvl) return;
  const k = t.dataset.lvl,
    inp = document.querySelector(`[data-q="${k}"]`),
    qb = document.querySelector(`[data-qopen="${k}"]`);
  if (!inp || !qb) return;
  const show = t.value !== "6" || +inp.value !== 100;
  inp.hidden = !show;
  qb.hidden = show;
});
window.ptConsumables = () => LIMITED_CONSUMABLES.map((c) => ({ n: c.n, fx: c.fx }));
// the saved build card for any build (Build Maker shows it on the page)
window.ptImgStats = () => SHOW.slice();
window.ptBuildTextOf = (st) => {
  const keep = setup;
  setup = Object.assign(clone(keep), st);
  window.setupState = setup;
  try {
    return buildSheetText();
  } finally {
    setup = keep;
    window.setupState = keep;
  }
};
window.ptUseBuild = (st, museum) => {
  Object.assign(setup, {
    pan: st.pan,
    panEn: st.panEn,
    shovel: st.shovel,
    shEn: st.shEn,
    trinket: st.trinket,
    slots: clone(st.slots),
  });
  if (museum) {
    setup.mus = "custom";
    setup.museumBoard = clone(st.museumBoard);
  }
  if (st.b && "night" in st.b) setup.b.night = st.b.night;
  if (st.rhy === false) setup.rhy = false;
  save();
  fillAll();
};
// a build's gear with your own boosts (for comparing builds fairly)
window.ptTotalsWithGear = (g) => {
  const st = Object.assign(clone(setup), {
    pan: g.pan || "",
    panEn: g.panEn || "",
    shovel: g.shovel || "",
    shEn: g.shEn || "",
    trinket: g.trinket || "",
    slots: clone(g.slots || {}),
    mus: "custom",
    museumBoard: clone(g.museumBoard || {}),
    only: null,
  });
  return compute(st).tot;
};
window.ptSlotDefs = () => EQUIP_SLOTS.map(([k, l, slot]) => [k, l, slot]);
window.ptCalcSnapshot = () => clone(setup);
window.ptMusRows = () => MUSEUM_ORDER.map((r) => [r, MUSEUM_SLOTS[r]]);
["shMenu", "bsMenu"].forEach((id) =>
  byId(id).addEventListener("click", (e) => {
    if (e.target.closest(".smi")) setTimeout(() => (byId(id).open = false), 0);
  }),
);
document.addEventListener("click", (e) => {
  ["shMenu", "bsMenu"].forEach((id) => {
    const m = byId(id);
    if (m.open && !e.target.closest("#" + id)) m.open = false;
  });
});
byId("shareB").addEventListener("click", async () => {
  const url = await ptCopyShare(buildSheetText());
  ptToast(
    url
      ? "Share link copied: it opens this build as a build sheet"
      : "Couldn't copy, your browser blocked it",
  );
});
fillAll();

const editEquipmentSlot = ptEquipmentEditor({
  tool: "calc",
  entries: () =>
    EQUIP_SLOTS.filter(([k]) => EQUIP_BY_NAME[setup.slots[k]?.n]).map(([k, label]) => {
      const item = setup.slots[k];
      return {
        item,
        slot: k,
        label,
        mutation: item.m,
        stars: item.l,
        stats: ptEquipmentFields(EQUIP_BY_NAME[item.n], MUTATION_BY_NAME[item.m] || MUTS[0], item.l),
      };
    }),
  snapshot: () => setup.slots,
  restore: (slots) => {
    setup.slots = slots;
  },
  maximum: () =>
    Object.values(setup.slots).forEach((v) => {
      if (v) v.q = 100;
    }),
  refresh: () => {
    save();
    fillAll();
  },
});

document.getElementById("slots").addEventListener("click", (event) => {
  const edit = event.target.closest("[data-edit-slot]");
  if (edit) editEquipmentSlot(edit.dataset.editSlot);
});

// jump bar: scroll to a part of the page (What I have opens as its own page)
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-sj]");
  if (!b) return;
  if (b.dataset.sj === "invBox") {
    window.ptOpenInventory();
    return;
  }
  const el = byId(b.dataset.sj);
  if (el) el.scrollIntoView({ block: "start", behavior: "smooth" });
});
