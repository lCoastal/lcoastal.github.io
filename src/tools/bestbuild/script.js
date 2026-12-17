// ---- Build advisor: asks what you want and what you have, finds a build with My setup's own engine (calc/advisor-engine.js) ----
const $ = (id) => document.getElementById(id);
const PW = window.parent;
const MUTN = ["None", "Silver", "Gold", "Diamond", "Granite", "Overclocked", "Festive", "Sunforged", "Prismatic"];
const X2 = P.x2 || {};
let S = {
  goal: "onetap", mod: "Cosmic", min: "", kg: "", bestZone: true, drMode: "capped", drLuck: 75000, dr: [{ n: "", c: 1 }, { n: "", c: 1 }, { n: "", c: 1 }], useCap: true, w: { Luck: 1, Capacity: 0.6 },
  perfect: true, streak: true, mastered: false, trkMax: false, sun: true, nomad: true, night: false,
  curOwned: true, pick: false, pickK: { tot: true, money: true, other: false, relic: false }, showCons: true, budget: "few", nUp: 3, musMax: "Exotic", craft: true, reforge: true, muts: ["Sunforged", "Prismatic"], mutsSet: 1,
  buffs: { luckTotem: "some", strTotem: "some" }, unown: [], rOneTap: false, rNoStr: false, rTough: true, rRings: false, must: [], locks: {}, lims: [], pSome: 0, pCheap: false,
};
S.simple = true; // the short version of the page
try { const sv = localStorage.getItem("pt-advisor"); if (sv) Object.assign(S, JSON.parse(sv)); else Object.assign(S, { budget: "long" }); } catch (e) {}
if (S.goal === "museum") S.goal = "hybrid";
// counting your own gear is optional: off unless you'd picked a choice that needs it
delete S.ticks; // the ticks of the old step-by-step list
if (S.gear == null) S.gear = S.budget === "owned" || S.budget === "few";
if (!S.gear && S.budget !== "all") S.budget = "long";
const curOn = () => !!S.gear && S.curOwned;
const save = () => { try { localStorage.setItem("pt-advisor", JSON.stringify(S)); } catch (e) {} };
// Hybrid got a new score: slider changes saved against the old one no longer mean the same, so they start over once
if (S.hybV !== 2) { if (S.adj) delete S.adj.hybrid; S.hybV = 2; save(); }
const lg = (v) => Math.log(Math.max(1e-300, v));
%%MONEYMODEL%%
const PROG = () => ptInv.prog();

// ---- presets: what each goal optimises ----
const GOALS = [
  ["onetap", "One-tap luck efficiency", "Most finds per minute of your target mineral (or of rare minerals, with no target) while every pan still fills in one dig. Luck sets each mineral's chance, capacity how many a pan holds, and pan time counts every dig and shake."],
  ["money", "Money farming", "Estimated money per minute: money per pan (how many minerals a pan holds × the zone's mineral mix at your luck × sell value × average size × what modifiers add × Sell Boost) times pans per minute, so a faster build can beat a slightly richer one. Rough, but fair for comparing builds."],
  ["persell", "Money per sell", "The average value of what you sell: the zone's mineral mix at your luck, times sell value, average size (Size Boost and how your capacity spreads the rolls), the average modifier increase (how often you get one and which) and Sell Boost. Also shows a full backpack's worth."],
  ["sell", "Sell Boost", "The highest Sell Boost, to put on just before selling ores you already have."],
  ["hybrid", "Hybrid (luck)", "For museum hunting, leaning on luck: finds that are rare, have a strong modifier (Cosmic or better) and are heavy enough for a good museum boost. Modifier Boost counts most. Size Boost counts until your finds reach their full museum boost (200× base weight, 150× for Sandsteel), then luck, capacity and speed take over."],
  ["hybmod", "Hybrid (modifiers & size)", "For museum hunting, leaning on modifiers and weight: the same as Hybrid (luck), but Modifier Boost and Size Boost count much more and luck less. Picks builds with more Cosmic-or-better finds at full museum weight, even if they're a bit less rare."],
  ["modifier", "Modifier hunting", "Most finds per minute with the modifier you pick: minerals per minute × the chance one gets it. Pick a mineral too, and only that one counts. More Modifier Boost isn't always better: it turns common modifiers like Shiny into rarer ones."],
  ["size", "Maximum size", "The biggest minerals. With a target mineral and weight, it scores your chance per minute of a find at least that heavy; otherwise Size Boost."],
  ["items", "Items farming", "Most minerals per minute, or most of your target mineral per minute (for Dredge Master requests). Luck only counts for a target."],
  ["shards", "Farm shards", "Meteor Shards: the most pans per minute, times Shard Find, with one dig and one shake per pan when that's possible. How often a pan gives shards isn't known, so this counts every pan as the same chance and picks the bigger pan when speeds are nearly equal. The Frostbound Band is the only piece with Shard Find: it counts if you marked it as owned or wanted in What I have, or with Everything in the game."],
  ["dredge", "Dredge Master", "Two loadouts for the Dredge Master's requests. Capped: for minerals a luck cap helps, it gets your luck to the target and pours everything else into Dig Strength and Capacity. Uncapped: for the rarer minerals, luck, capacity and speed evenly. Enter the requests and each loadout is built to finish the ones it's for in the least time, in their best zones and with their best luck caps."],
  ["treasure", "Treasure hunting", "Treasure maps, in this order: the most Treasure Map Chance, then Dig Speed down to its 10% minimum (with pieces that lower it, like a low-roll Venomshank), then as many digs and as few shakes per pan as possible, with enough Toughness to dig in more zones. Treasure Hunter on the shovel doubles the chance. Pan speed doesn't count."],
  ["tomb", "Tomb (best per pan)", "Best odds per pan, for when pans are limited rather than time, like the Pharaoh's Tomb: your target mineral's chance per pan, or luck × minerals per pan with no target. Speed doesn't count."],
  ["tombhy", "Tomb Raider hybrid", "Hybrid for the Pharaoh's Tomb, where each vein only gives 6 pans: rare finds per pan (not per minute) with a strong modifier (Cosmic or better) at museum weight, for Entombed minerals and crafting. Speed doesn't count. Charge your Nomad's Compass before a run."],
  ["geode", "Geode opening", "For opening geodes: as much Luck and Size Boost as possible, for rarer and bigger Crystalline minerals. Speed and Capacity don't count. Not for Treasure Chests: luck doesn't change what's in them."],
  ["walk", "Walk speed", "The most Walk Speed, for getting around the map."],
  ["custom", "Custom", "You set how much each stat matters."],
];
// the modifiers a build can go for: [value, label]
const HUNT = [["Any", "Any modifier"], ["Cosmic+", "Cosmic or rarer"]].concat(MODW.map(([k]) => [k, k + (k === "Lunar" ? " (night only)" : "")]), [["Voidtorn", "Voidtorn (Void Touched shovel)"], ["Crystalline", "Crystalline (Crystal Touch shovel)"]]);
const huntLab = () => (S.mod === "Any" ? "modified" : S.mod === "Cosmic+" ? "Cosmic or rarer" : S.mod);
const nightOn = () => S.night || (S.goal === "modifier" && S.mod === "Lunar");
const GOAL_STATS = {
  modifier: ["Modifier Boost", "Capacity", "Dig Strength", "Dig Speed", "Shake Strength", "Shake Speed", "Luck"],
  persell: ["Size Boost", "Modifier Boost", "Sell Boost", "Luck", "Capacity", "Inventory Size"],
  dredge: ["Luck", "Capacity", "Dig Strength", "Dig Speed", "Shake Strength", "Shake Speed"],
  tomb: ["Luck", "Capacity"],
  tombhy: ["Modifier Boost", "Size Boost", "Luck", "Capacity"],
  geode: ["Luck", "Size Boost"],
  walk: ["Walk Speed"],
  treasure: ["Dig Speed", "Capacity", "Dig Strength", "Shake Strength", "Toughness"],
  onetap: ["Luck", "Capacity", "Dig Strength", "Dig Speed", "Shake Strength", "Shake Speed"],
  money: ["Luck", "Capacity", "Dig Strength", "Dig Speed", "Shake Strength", "Shake Speed", "Size Boost", "Modifier Boost", "Sell Boost"],
  sell: ["Sell Boost"],
  shards: ["Dig Speed", "Shake Speed", "Shake Strength", "Dig Strength", "Capacity"],
  hybrid: ["Modifier Boost", "Size Boost", "Luck", "Capacity", "Dig Strength", "Dig Speed", "Shake Strength", "Shake Speed"],
  hybmod: ["Modifier Boost", "Size Boost", "Luck", "Capacity", "Dig Strength", "Dig Speed", "Shake Strength", "Shake Speed"],
  size: ["Size Boost", "Luck", "Capacity", "Dig Strength", "Dig Speed", "Shake Strength", "Shake Speed"],
  items: ["Capacity", "Dig Strength", "Dig Speed", "Shake Strength", "Shake Speed", "Luck"],
};
const WSTATS = ["Luck", "Capacity", "Size Boost", "Modifier Boost", "Sell Boost", "Dig Strength", "Dig Speed", "Shake Strength", "Shake Speed", "Walk Speed", "Inventory Size", "Toughness"];
const WDER = ["Minerals per minute", "Rare finds per minute"];
// the stats with a weight above 0 (per-minute weights stand for the stats behind them)
const PM_STATS = ["Luck", "Capacity", "Dig Strength", "Shake Strength", "Dig Speed", "Shake Speed"];
const statsOfW = (ws) => [...new Set(ws.flatMap((s) => (WDER.includes(s) ? PM_STATS : [s])))];
// stats a preset was leaned towards with its sliders
const leanStats = () => { const a = S.goal !== "custom" && S.adj && S.adj[S.goal]; return a && a.w && a.base ? statsOfW(Object.keys(a.w).filter((k) => r1(a.w[k]) > r1(a.base[k]))) : []; };
const usefulOf = () => (S.goal === "custom" ? statsOfW(Object.keys(S.w).filter((s) => S.w[s] > 0).sort((a, b) => S.w[b] - S.w[a])) : [...new Set(GOAL_STATS[S.goal].filter((k) => k !== "Luck" || S.goal !== "items" || S.min).concat(leanStats()))]);

// ---- drop model (same as Luck odds / Best luck cap) ----
const minObj = () => MINS.find((m) => m.n === S.min) || null;
function zoneInfo() {
  const farm = farmZone(), m = minObj(), auto = farm || autoZone();
  if (m) {
    const all = zonesOf(m), can = all.filter(reached), zs = can.length ? can : all;
    if (farm && all.includes(farm)) return { z: farm, note: "" };
    const best = zs.slice().sort((a, b) => (effFn(b, m) || (() => 0))(1000) - (effFn(a, m) || (() => 0))(1000))[0] || "";
    if (!can.length) return { z: best, note: `${m.n} doesn't drop in any zone up to your last one. This uses ${best || "no zone"}.` };
    return { z: best, note: farm ? `${m.n} doesn't drop in ${farm}, so this uses ${best}, where it drops most.` : `This uses ${best}, where ${m.n} drops most.` };
  }
  if (S.bestZone !== false && (S.goal === "money" || S.goal === "persell")) return { z: auto, note: "" };
  return { z: auto, note: farm ? "" : auto ? `You didn't pick a zone to farm, so this uses ${auto}.` : "No farming zone set: zone-based numbers are left out." };
}

// every zone you could farm: unlocked (up to your last zone; the first area only when that's not set), with its Toughness
const zoneReg = (z) => { const l = LOCS.find((x) => x.n === z || x.n === baseLoc(z)); return l ? l.rg : ""; };
const lastIdx = () => { const i = ptLastIdx(); return i >= 0 ? i : S.budget === "all" ? ptAreas().length - 1 : 0; };
const reached = (z) => { const r = zoneReg(z); if (!r) return true; const i = ptAreas().indexOf(r); return i >= 0 && i <= lastIdx(); };
// no zone picked: the first zone of your last area (the Tomb has limited pans, so the area before it)
// the same when no area is picked either, for "Anything in the game": the newest area counts (Tempered depends on how hard the zone is)
const autoZone = () => (ptLastIdx() < 0 ? "" : newestZone());
const newestZone = () => { const A = ptAreas(), i = A[lastIdx()] === "Pharaoh's Tomb" ? lastIdx() - 1 : lastIdx(); const l = LOCS.find((x) => x.rg === A[i]); return l ? l.n : ""; };
// the zone you farm, if you can be there (limited-time zones always count)
const farmZone = () => { const f = PROG().farm; return f && (reached(f) || ptAreas().indexOf(zoneReg(f)) < 0) ? f : ""; };
function bestZones() {
  return Object.keys(LOC).filter((z) => fullList(z).length && (LOC[z].length > 1 || baseLoc(z) !== z) && !isTomb(z)).map((z) => {
    return { z, rg: zoneReg(z), t: toughOf(z) };
  }).filter((x) => reached(x.z)).map((x) => Object.assign(x, { mx: fullList(x.z).map((y) => ({ m: y.m, f: effFn(x.z, y.m) })).filter((y) => y.f) }));
}
// ---- how a pan goes (same timing as Pan speed) ----
// by hand or auto-pan: read from your profile when a score is set up, not for every build it looks at
let AUTO = null;
const autoPan = () => (AUTO === null ? (AUTO = PROG().play === "auto") : AUTO);
const effL = (t, st) => Math.max(1, t.Luck * (autoPan() && st.shEn !== "Mastered" ? 2 / 3 : 1));
// a rate per minute, readable when it's small: "1 every 2 h"
const rateFmt = (v) => { if (!(v > 1e-9)) return "Out of reach"; if (v >= 0.1) return fmt(v, v < 10 ? 2 : 0); const m = 1 / v; return "1 every " + (m < 90 ? fmt(m, 0) + " min" : m < 60 * 48 ? fmt(m / 60, 1) + " h" : fmt(m / 1440, 1) + " days"); };

// ---- the goal as a score (bigger is better) and its readable value ----
const PCT_STATS = ["Size Boost", "Modifier Boost", "Sell Boost", "Dig Speed", "Shake Speed", "Walk Speed"];
// what a stat is held at when its slider is moved down to 0 (a strong build's values)
const W_REF = { Luck: 80000, Capacity: 4000, "Dig Strength": 3000, "Shake Strength": 600, "Size Boost": 2000, "Modifier Boost": 3000, "Sell Boost": 1000, "Dig Speed": 1500, "Shake Speed": 1500 };
// a build's Shard Find in %, at each piece's stars and quality (whether a mutation raises it isn't known, so it isn't counted)
const SHARDEQ = P.equip.map((e) => ({ n: e.n, s: e.st.find((x) => x[0] === "Shard Find") })).filter((x) => x.s);
const shardFind = (st) => {
  let a = 0; const sl = (st && st.slots) || {};
  for (const k in sl) {
    const v = sl[k]; if (!v || !v.n) continue;
    for (let i = 0; i < SHARDEQ.length; i++) {
      if (SHARDEQ[i].n !== v.n) continue;
      const s = SHARDEQ[i].s, m = v.manualRoll, lo = v.l === "5" || v.l === "0" ? 1 : 3;
      a += m && m.values && m.values["Shard Find"] != null && m.key === JSON.stringify([v.n, v.m || "None", v.l || "6"]) ? +m.values["Shard Find"] || 0 : s[lo] + ((s[lo + 1] - s[lo]) * (v.q ?? 100)) / 100;
    }
  }
  return a;
};
// a build's Treasure Map Chance in %, read from the pieces the same way, and the pieces that lower Dig Speed (for a treasure build, their lowest roll helps)
const TMEQ = P.equip.map((e) => ({ n: e.n, s: e.st.find((x) => x[0] === "Treasure Map Chance") })).filter((x) => x.s);
const SLOWEQ = new Set(P.equip.filter((e) => e.st.some((x) => x[0] === "Dig Speed" && x[3] < 0)).map((e) => e.n));
const tmChance = (st) => {
  let a = 0; const sl = (st && st.slots) || {};
  for (const k in sl) {
    const v = sl[k]; if (!v || !v.n) continue;
    for (let i = 0; i < TMEQ.length; i++) {
      if (TMEQ[i].n !== v.n) continue;
      const s = TMEQ[i].s, m = v.manualRoll, lo = v.l === "5" || v.l === "0" ? 1 : 3;
      a += m && m.values && m.values["Treasure Map Chance"] != null && m.key === JSON.stringify([v.n, v.m || "None", v.l || "6"]) ? +m.values["Treasure Map Chance"] || 0 : (s[lo] + ((s[lo + 1] - s[lo]) * (v.q ?? 100)) / 100) * ptMutMul(s[0], ((P.ench.muts.find((x) => x.n === v.m) || { x: 1 }).x));
    }
  }
  return a;
};
// the share of zones a build's Toughness can dig (for treasure: more zones to hunt maps in)
const TZ = LOCS.map((l) => parseFloat(l.t)).filter((x) => isFinite(x) && x > 0);
const toughShare = (t) => TZ.filter((x) => x <= (+t.Toughness || 0)).length / Math.max(1, TZ.length);
// the Golden Chalice trinket: 20% of dug-up maps give a Legendary Treasure Chest worth 2 chests, so 1.2 chests per map on average
const CHALICE = "Golden Chalice";
const tmMult = (st) => (1 + tmChance(st) / 100) * (st && st.shEn === "Treasure Hunter" ? 2 : 1) * (st && st.trinket === CHALICE ? 1.2 : 1);
// the goal's score as the search sees it
const goalLg = (g, t, st) => { const v = lg(g.val(t, st)); return g.tune ? g.tune(v, t, st) : v; };
function goalFns(raw) {
  AUTO = null;
  const m = minObj(), Z = zoneInfo().z;
  const ef = m && Z ? effFn(Z, m) : null;
  const capE = ef ? CAPS.map((c) => ef(c * CAP_EFF)) : [];
  const each = (L) => { let p = ef(Math.max(1, L)), cap = null; if (S.useCap) CAPS.forEach((c, i) => { if (c < L && capE[i] > p * (1 + 1e-6)) { p = capE[i]; cap = c; } }); return { p, cap }; };
  // the zone's whole mix, for money
  // a zone's mineral mix: the average price × base weight of one mineral at a luck, times the zone's size factor
  const mixOf = (z) => fullList(z).map((x) => ({ m: x.m, f: effFn(z, x.m) })).filter((x) => x.f);
  const mixVal = (mx, z, L) => { let tot = 0, val = 0; mx.forEach((x) => { const p = x.f(L); tot += p; val += p * price(x.m) * (x.m.bw || 0); }); return tot > 0 ? (val / tot) * zoneSize(z) : 0; };
  const mix = Z ? mixOf(Z) : [];
  const zs = Z ? zoneSize(Z) : 1;
  // events kept up (Always): Solar Flare ×1.5 weight (digging in its patches); Volcanic Eruption ×1.5 size and 1.5× items, in its zones only
  const ez = (z) => !!z && ERUPT_ZONES.has(baseLoc(z));
  const sizeX = (st, z) => ((st && st.b && st.b.flare) ? 1.5 : 1) * ((st && st.b && st.b.erupt && ez(z)) ? ERUPT_X : 1);
  const itemX = (st, z) => ((st && st.b && st.b.erupt && ez(z)) ? 1.5 : 1) * WX.reduce((a, w) => a * (st && st.b && st.b[w.k] && wxIn(w, z) ? w.items : 1), 1);
  // minerals per pan, with the eruption and Tempered (+5% per Toughness above the zone's, up to 5)
  const TZ = newestZone(); // Tempered's zone when there's none
  const PI = (t, st, z) => { const zz = z === undefined ? Z : z; return panKept(panItems(t.Capacity) * itemX(st, zz) * temperedX(st, t, zz || TZ), st && st.trinket); };
  // best zone: every zone you've unlocked and your shovel can dig, the richest mix at the build's luck (lukCurve)
  const useBest = S.bestZone !== false && (S.goal === "money" || S.goal === "persell");
  const BZ = useBest ? bestZones() : [];
  BZ.forEach((x) => (x.val = lukCurve((L) => mixVal(x.mx, x.z, L))));
  // the same during a Volcanic Eruption, when its zones give heavier and more minerals
  const BZE = BZ.map((x) => ({ z: x.z, t: x.t, val: ez(x.z) ? lukCurve((L) => mixVal(x.mx, x.z, L) * ERUPT_X * 1.5) : x.val }));
  const oneMix = lukCurve((L) => mixVal(mix, Z, L));
  const zoneFor = (t, st) => {
    if (!useBest) return { z: Z, v: oneMix(effL(t, st)) };
    if (!(st && st.b && st.b.erupt)) return richest(BZ, effL(t, st), +t.Toughness || 0);
    const b = richest(BZE, effL(t, st), +t.Toughness || 0); return { z: b.z, v: b.v / (ez(b.z) ? ERUPT_X * 1.5 : 1) };
  };
  const common = (t, st, z) => { const mv = modValSt(t, st, S.night); return sizeX(st, z) * (1 + t["Size Boost"] / 100) * wt(t.Capacity).mean * mv * volcMoney(t, mv) * (1 + t["Sell Boost"] / 100); };
  // the share of ores past a roll, with the Scorching ones bigger when the Volcanic rune is on
  const sfV = (t, k) => { const w = wt(t.Capacity), s = t.scorch || 0; return s ? (1 - s) * w.sf(k) + s * w.sf(k / volcX(t)) : w.sf(k); };
  // the average value of one mineral you sell
  const perMineral = (t, st) => { const zb = zoneFor(t, st); return zb.v * common(t, st, zb.z); };
  const moneyPerPan = (t, st) => { const zb = zoneFor(t, st); return PI(t, st, zb.z) * zb.v * common(t, st, zb.z); };
  const kg = +S.kg || 0;
  const reach = (t, st) => { if (!m || !kg) return 1; const k = kg / Math.max(1e-9, (m.bw || 1) * (1 + t["Size Boost"] / 100) * zs * sizeX(st, Z)); return sfV(t, k) + 1e-12 * (1 + t["Size Boost"] / 100); };
  const perMin = (t) => 60 / panTime(t);
  const rarePM = (t, st) => effL(t, st) * PI(t, st) * perMin(t);
  // one tap with a little spare: up to 5% better for 10% spare Dig Strength, so a low roll or a lost buff still one-digs
  const spare = (t) => 1 + 0.05 * Math.min(1, Math.max(0, (digFill(t["Dig Strength"]) * ptCritX(t) - t.Capacity) / Math.max(1, 0.1 * t.Capacity)));
  // museum hunting: the target at its full-boost weight
  const mkg = m ? (m.n === "Sandsteel" ? 150 : 200) * (m.bw || 0) : 0;
  // the chance a find is at least w kg; a whisker more for more Size Boost, so an out-of-reach weight still pulls towards it
  const reachKg = (t, w) => { if (!m || !w) return 1; const k = w / Math.max(1e-9, (m.bw || 1) * (1 + t["Size Boost"] / 100) * zs); return wt(t.Capacity).sf(k) + 1e-12 * (1 + t["Size Boost"] / 100); };
  // share of finds at museum weight (200× base, Sandsteel 150×)
  const musK = (t, st) => (m && m.n === "Sandsteel" ? 150 : 200) / Math.max(1e-9, (1 + t["Size Boost"] / 100) * zs * sizeX(st, Z));
  const musShare = (t, st) => sfV(t, musK(t, st));
  // the share of its full museum boost an average find gives: (weight ÷ full-boost weight)^0.42, never over 1 (the curve in Formulas).
  // Grows steadily with Size Boost and levels off as finds reach museum weight; Scorching ones are bigger with the Volcanic rune
  const musAvgOf = (w, k) => { const N = 40, lo = WT_MIN, hi = Math.min(WT_MAX, Math.max(lo, k)); let a = w.sf(hi), h = (hi - lo) / N; for (let i = 0; i < N; i++) { const x = lo + h * i; a += Math.pow(Math.min(1, (x + h / 2) / k), 0.42) * (w.sf(x) - w.sf(x + h)); } return a; };
  const musAvgAt = (w, k) => (w.musC || (w.musC = lukCurve((x) => musAvgOf(w, x / 1000))))(k * 1000); // kept per capacity step: it is slow to add up
  const musAvg = (t, st) => { const w = wt(t.Capacity), k = musK(t, st), s = t.scorch || 0; return (1 - s) * musAvgAt(w, k) + (s ? s * musAvgAt(w, k / volcX(t)) : 0); };
  // the chance a find has a modifier worth displaying: Cosmic or better
  const musMod = (t, st) => { if (st && st.b && st.b.purity) return 0; return ptAnyMod(t["Modifier Boost"]) * modTop(t["Modifier Boost"], t.Luck, S.night, "Cosmic"); };
  // Dredge Master: each request in its best zone for the build
  // (c: its chance there by luck; pm: at each luck cap, the best of that cap and every lower one). Zones you've reached, and never
  // the Tomb (its pans are limited), unless it drops nowhere else
  const drZones = (m) => { const a = zonesOf(m), b = a.filter((z) => !isTomb(z)), c = b.filter(reached); return c.length ? c : b.length ? b : a; };
  const DR = (S.dr || []).map((d) => ({ m: MINS.find((x) => x.n === d.n), c: Math.max(1, +d.c || 1) })).filter((d) => d.m).map((d) => ({ ...d, zs: drZones(d.m).map((z) => ({ z, f: effFn(z, d.m), t: toughOf(z) })).filter((x) => x.f).map((x) => { const c = lukCurve(x.f); let b = 0, bc = null; return { ...x, c, pm: CAPS.map((k) => { const p = x.f(k * CAP_EFF); if (p > b * (1 + 1e-6)) { b = p; bc = k; } return [b, bc]; }) }; }) })).filter((d) => d.zs.length);
  // a request's finds per minute: the best zone your shovel can dig, at the best luck cap your luck is past (or none)
  const drBest = (d, t, st) => { const L = effL(t, st), T = +t.Toughness || 0, pm = perMin(t), n0 = panItems(t.Capacity); let n = 0; while (n < CAPS.length && CAPS[n] < L) n++; let b = null; for (const x of d.zs) { if (x.t > T) continue; let p = x.c(L), cap = null; const q = n ? x.pm[n - 1] : null; if (q && q[0] > p * (1 + 1e-6)) { p = q[0]; cap = q[1]; } const r = p * panKept(n0 * itemX(st, x.z) * temperedX(st, t, x.z), st && st.trinket) * pm; if (!b || r > b.r) b = { z: x.z, r, cap }; } return b || { z: "", r: 1e-12, cap: null }; };
  const needsCap = (d) => { const L = 1e6; return d.zs.some((x) => { const hi = x.f(L); return CAPS.some((c) => c <= 100000 && x.f(c * CAP_EFF) > hi * 1.05); }); };
  // with requests entered, a loadout is scored by how long the requests it's for take in total
  const DRM = DR.filter((d) => needsCap(d) === (S.drMode === "capped"));
  const drMin = (t, st) => DRM.reduce((a, d) => a + d.c / Math.max(1e-12, drBest(d, t, st).r), 0);
  const timeFmt = (mins) => (!isFinite(mins) ? "-" : mins < 1 ? fmt(mins * 60, mins < 1 / 6 ? 1 : 0) + " s" : mins < 90 ? fmt(mins, mins < 10 ? 1 : 0) + " min" : mins < 60 * 48 ? fmt(mins / 60, 1) + " h" : fmt(mins / 1440, 1) + " days");
  // shards: pans per minute × (1 + Shard Find). My setup doesn't track Shard Find, so it's read from the pieces themselves.
  // tune is only for the search: most of a pan is fixed time, so real gains are small and would look like ties, and Dig or Shake Strength
  // only pays off once it reaches one dig or one shake, so getting closer already counts a little. Near-equal speeds go to the pan that
  // holds more (about 0.35% of speed for twice the Capacity), in case shards depend on how many minerals you pan
  const short1 = (need, have) => Math.max(0, need - have) / Math.max(1, need);
  const shardTune = (v, t) => 8 * v + 0.04 * lg(t.Capacity) - 0.3 * (short1(t.Capacity / digFill(1) / ptCritX(t), t["Dig Strength"]) + short1(t.Capacity, t["Shake Strength"]));
  const F = {
    shards: { val: (t, st) => perMin(t) * (1 + shardFind(st) / 100), lab: "Pans per minute × Shard Find", fmt: (v) => fmt(v, 1), tune: shardTune },
    onetap: ef ? { val: (t, st) => each(effL(t, st)).p * PI(t, st) * perMin(t) * spare(t), lab: `${m.n} per minute`, fmt: rateFmt } : { val: (t, st) => rarePM(t, st) * spare(t), lab: "Rare finds score per minute", fmt: (v) => fmt(v, 0) },
    // capped: luck up to the target counts a lot, past it nothing, so the rest goes into minerals per pan and pan speed
    dredge: DRM.length ? { val: (t, st) => 1 / drMin(t, st), lab: `Time for ${DRM.length === 1 ? "the request" : `these ${DRM.length} requests`}`, fmt: (v) => timeFmt(1 / v), time: true } : S.drMode === "capped" ? { val: (t, st) => Math.pow(Math.min(1, effL(t, st) / Math.max(1, +S.drLuck || 75000)), 6) * PI(t, st) * perMin(t), lab: `Minerals per minute at ${fmt(+S.drLuck || 75000, 0)} luck`, fmt: (v) => fmt(v, 1) } : { val: rarePM, lab: "Rare finds score per minute", fmt: (v) => fmt(v, 0) },
    tomb: ef ? { val: (t, st) => 1 - Math.pow(1 - each(effL(t, st)).p, PI(t, st)), lab: `${m.n} chance per pan`, fmt: (v) => (v >= 0.01 ? fmt(v * 100, 1) + "%" : "1 in " + fmt(1 / Math.max(1e-12, v), 0)) } : { val: (t, st) => effL(t, st) * PI(t, st), lab: "Rare finds per pan", fmt: (v) => fmt(v, 0) },
    treasure: { val: (t, st) => digsOf(t) * tmMult(st), lab: "Digs per pan × treasure chance", fmt: (v) => fmt(v, 1), // digs counted smoothly (Capacity ÷ what a dig fills), so every bit of Capacity counts, not only what adds a whole dig
    tune: (v, t, st) => 1000 * lg(tmMult(st)) - 0.3 * Math.max(0, t["Dig Speed"] - 10) + lg(Math.max(1, t.Capacity / digFill(t["Dig Strength"]) / ptCritX(t))) - 0.5 * lg(Math.max(1, t.Capacity / Math.max(1e-9, t["Shake Strength"]))) + 3 * toughShare(t) },
    persell: { val: (t, st) => perMineral(t, st), lab: "Average value per mineral sold", fmt: (v) => "$" + fmt(v, 0) },
    money: { val: (t, st) => moneyPerPan(t, st) * perMin(t), lab: "Money per minute (estimate)", fmt: (v) => "$" + fmt(v, 0) + "/min" },
    sell: { val: (t, st) => (1 + t["Sell Boost"] / 100) * Math.pow(effL(t, st), 0.001), lab: "Sell multiplier", fmt: (v) => "×" + fmt(v, 2) },
    // museum hunting: finds per minute × the chance of a strong modifier × the average museum boost, weighed so Modifier Boost leads,
    // then Size Boost until finds reach museum weight, then luck, capacity and speed
    // one modifier, on one mineral or on anything (the whisker for finds keeps the search moving before the enchant it needs is on)
    modifier: { val: (t, st) => (modChance(S.mod, t, st, nightOn()) + 1e-7) * (ef ? each(effL(t, st)).p : 1) * PI(t, st) * perMin(t), lab: `${huntLab()} ${m ? m.n : "finds"} per minute`.replace(/^./, (c) => c.toUpperCase()), fmt: rateFmt },
    hybrid: { val: (t, st) => 1000 * Math.pow(ef ? each(effL(t, st)).p * PI(t, st) * perMin(t) : rarePM(t, st) / 1e6, 0.5) * Math.pow(musAvg(t, st), 2) * Math.pow(musMod(t, st) + 1e-9, 1.5), lab: ef ? `${m.n} hybrid score` : "Hybrid score", fmt: (v) => (v >= 10 ? fmt(v, 0) : v >= 0.01 ? fmt(v, 2) : v > 0 ? "Under 0.01" : "0") },
    // Hybrid (modifiers & size): rare finds count less, museum weight and Cosmic-or-better odds more
    hybmod: { val: (t, st) => 1000 * Math.pow(ef ? each(effL(t, st)).p * PI(t, st) * perMin(t) : rarePM(t, st) / 1e6, 0.25) * Math.pow(musAvg(t, st), 3) * Math.pow(musMod(t, st) + 1e-9, 2.5), lab: ef ? `${m.n} hybrid score` : "Hybrid score", fmt: (v) => (v >= 10 ? fmt(v, 0) : v >= 0.01 ? fmt(v, 2) : v > 0 ? "Under 0.01" : "0") },
    // Tomb Raider hybrid: Hybrid per pan (the tomb limits pans, not time)
    tombhy: { val: (t, st) => 1000 * Math.pow(ef ? 1 - Math.pow(1 - each(effL(t, st)).p, PI(t, st)) : effL(t, st) * PI(t, st) / 1e6, 0.5) * Math.pow(musAvg(t, st), 2) * Math.pow(musMod(t, st) + 1e-9, 1.5), lab: ef ? `${m.n} tomb hybrid score` : "Tomb hybrid score", fmt: (v) => (v >= 10 ? fmt(v, 0) : v >= 0.01 ? fmt(v, 2) : v > 0 ? "Under 0.01" : "0") },
    // geodes: luck sets how rare, Size Boost how big; nothing about panning counts
    geode: { val: (t) => Math.max(1, +t.Luck || 0) * (1 + Math.max(0, +t["Size Boost"] || 0) / 100), lab: "Luck × Size Boost", fmt: (v) => fmt(v, 0) },
    // walk speed, with a whisker of luck so ties go to the luckier build
    walk: { val: (t, st) => (1 + Math.max(0, +t["Walk Speed"] || 0)) * Math.pow(effL(t, st), 1e-5), lab: "Walk Speed", fmt: (v) => fmt(v - 1, 1) },
    size: m && kg && ef ? { val: (t, st) => each(effL(t, st)).p * PI(t, st) * reach(t, st) * perMin(t), lab: `${m.n} at ${fmt(kg, 1)} kg+ per minute`, fmt: rateFmt } : { val: (t, st) => sizeX(st, Z) * volcSize(t) * (1 + t["Size Boost"] / 100) * wt(t.Capacity).mean * Math.pow(effL(t, st), 0.01), lab: "Average size score", fmt: (v) => fmt(v, 2) },
    items: ef ? { val: (t, st) => each(effL(t, st)).p * PI(t, st) * perMin(t), lab: `${m.n} per minute`, fmt: rateFmt } : { val: (t, st) => PI(t, st) * perMin(t), lab: "Minerals per minute", fmt: (v) => fmt(v, 1) },
    custom: { val: (t, st) => Math.exp(Object.entries(S.w).reduce((a, [s, w]) => a + (w > 0 ? w * Math.log(1 + Math.max(0, s === "Minerals per minute" ? PI(t, st) * perMin(t) : s === "Rare finds per minute" ? rarePM(t, st) / 1e6 : s === "Size Boost" ? sizeEff(t) : s === "Modifier Boost" && st && st.b && st.b.purity ? 0 : +t[s] || 0)) : 0), 0)), lab: "Custom score", fmt: (v) => fmt(lg(v), 2) },
  };
  let g = F[S.goal] || F.onetap;
  // an edited preset keeps its own score. A slider moved up leans it towards the stat: × (1 + stat)^(change / 5).
  // Moved down, the stat counts for less: changes in it are shrunk by slider ÷ preset, so at 0 it's ignored, never avoided
  const adj = !raw && S.goal !== "custom" && S.adj && S.adj[S.goal];
  if (adj && adj.base && adj.w) {
    const g0 = g, sv = (t, st, k) => Math.max(0, k === "Minerals per minute" ? PI(t, st) * perMin(t) : k === "Rare finds per minute" ? rarePM(t, st) / 1e6 : k === "Size Boost" ? sizeEff(t) : k === "Modifier Boost" && st && st.b && st.b.purity ? 0 : +t[k] || 0);
    const d = Object.keys(adj.w).map((k) => [k, (r1(adj.w[k]) - r1(adj.base[k])) / 5]).filter(([, x]) => x > 1e-9);
    const lo = Object.keys(adj.w).filter((k) => W_REF[k] && r1(adj.w[k]) < r1(adj.base[k])).map((k) => [k, r1(adj.w[k]) / r1(adj.base[k]), W_REF[k], PCT_STATS.includes(k) ? 100 : 0]);
    const eased = (t) => { if (!lo.length) return t; const o = Object.assign({}, t); lo.forEach(([k, r, ref, p]) => (o[k] = (ref + p) * Math.pow(Math.max(1, (+t[k] || 0) + p) / (ref + p), r) - p)); return o; };
    g = Object.assign({}, g0, { val: (t, st) => g0.val(eased(t), st) * Math.exp(d.reduce((a, [k, x]) => a + x * Math.log(1 + sv(t, st, k)), 0)), lab: g0.lab + " (edited)", fmt: (v) => g0.fmt(v) });
  }
  return { g, musShare, musAvg, musMod, each: ef ? each : null, m, Z, perMin, digsOf, shakesOf, moneyPerPan, reach, mixN: useBest ? BZ.length : mix.length, perMineral, zoneFor, useBest, DR, DRM, drBest, mkg, timeFmt, needsCap };
}

// ---- buffs: Always counts in the normal stats, Sometimes gets a second set, Never stays off ----
// regular weather events: each only counts when the zone you farm is one of theirs (zones from the events data)
const WX = [["blizzard", "Blizzard", 1.5, 1.5, false], ["nimue", "Nimue's Blessing", 1.5, 1, false], ["fog", "Swamp Fog", 1.5, 1, false], ["starfall", "Starfall", 1.5, 1, true], ["sandstorm", "Sandstorm", 1.5, 1, true], ["rapids", "River Rapids", 1, 2, false]]
  .map(([k, n, luck, items, mb]) => { const e = ((P.x2 && P.x2.events) || []).find((x) => x.n === n); return { k, n, luck, items, mb, zones: e ? e.fx.filter((t) => /^\s{2}/.test(t)).map((t) => t.trim()) : [] }; })
  .filter((w) => w.zones.length);
const wxIn = (w, z) => !!z && w.zones.includes(baseLoc(z));
const wxFx = (w) => [w.luck > 1 && "×" + w.luck + " Luck", w.mb && "×1.5 Modifier Boost", w.items > 1 && w.items + "× items"].filter(Boolean).join(", ").replace(/, ([^,]*)$/, " and $1") + " in " + w.zones.join(", ").replace(/, ([^,]*)$/, " and $1") + (w.k === "nimue" ? "; its extra modifier chance isn't counted" : "");
// the group each boost shows in (anything not listed is weather)
const B_GRP = { luckTotem: "Totems", strTotem: "Totems", lumTotem: "Totems", friendTotem: "Totems", daily: "Temporary buffs", dailyStr: "Temporary buffs", xmas: "Temporary buffs", luck4: "Temporary buffs", cookie: "Relics" };
// the relic that spawns a weather event (from the events data), shown as its picture
const EV_RELIC = (n) => (((P.x2 && P.x2.events) || []).find((x) => x.n === n) || {}).relic || [];
const BUFF_B = [["luckTotem", "Luck Totem", "+1× Luck"], ["strTotem", "Strength Totem", "+1× Dig and Shake Strength"], ["lumTotem", "Luminant Totem", "+0.5× Capacity, +50% Dig and Shake Speed"], ["cookie", "XP Cookie", "+1× most stats for 1 min (not Toughness or Inventory Size)"], ["friendTotem", "Friendship Totem", "Luck from players nearby"], ["daily", "Daily login luck", "2× Luck"], ["dailyStr", "Daily login strength", "2× Dig Strength"], ["xmas", "Christmas Blessing", "+11× Luck (an additive 12×)"], ["luck4", "4× Luck", "×4 Luck, multiplying your final luck"], ["meteor", "Meteor Shower", "×2 Luck"], ["flare", "Solar Flare", "×1.5 weight digging in its patches; its extra modifier chance isn't counted"], ["erupt", "Volcanic Eruption", "×1.5 size and 1.5× items, in its zones only"]].concat(WX.map((w) => [w.k, w.n, wxFx(w)]));
const potList = () => (X2.potions || []).map((p) => [p.n, p.fx]);
// what a potion costs, short: "$25B", "150 shards", or "Traveling Merchant" for the ones only it sells
const POT_PRICE = Object.fromEntries((X2.potions || []).map((p) => {
  const c = String(p.cost || "").trim();
  if (/travel/i.test(p.where || "")) return [p.n, "Traveling Merchant"];
  if (/^\$/.test(c)) { const v = parseFloat(c.replace(/[$,]/g, "")); const u = [[1e12, "T"], [1e9, "B"], [1e6, "M"], [1e3, "K"]].find(([x]) => v >= x); return [p.n, u ? "$" + +(v / u[0]).toFixed(2) + u[1] : "$" + v]; }
  const sh = c.match(/^([\d,]+)\s*Meteor Shards?/i); if (sh) return [p.n, sh[1] + " shards"];
  return [p.n, c];
}));
// potions you buy with money (their cost is in $), as one row
const MONEY_POTS = (X2.potions || []).filter(ptMoneyPot).map((p) => p.n);
let CONSL = [];
const buffRows = () => {
  const showAll = !!S.allPots;
  const pots = potList().filter(([n]) => !skippedB("pot:" + n)).filter(([n]) => showAll || MONEY_POTS.includes(n) || ptInv.status("item", n) === "own" || ptInv.status("item", n) === "want" || (S.buffs["pot:" + n] && S.buffs["pot:" + n] !== "never"));
  const B = BUFF_B.filter(([k]) => !skippedB(k)).map(([k, n, fx]) => { const g = B_GRP[k] || "Weather", rl = g === "Weather" ? EV_RELIC(n) : []; return { k, n, fx: fx + (rl.length ? ". Spawned with " + rl.join(" or ") : ""), grp: g, ic: rl[0] ? [rl[0], "Relic"] : null }; });
  const inG = (g) => B.filter((r) => r.grp === g);
  return inG("Totems").concat(inG("Weather"), inG("Temporary buffs"))
    .concat(pots.map(([n, fx]) => ({ k: "pot:" + n, n, fx, grp: "Potions", price: POT_PRICE[n] || "" })))
    .concat(CONSL.filter((c) => !skippedB("cons:" + c.n)).map((c) => ({ k: "cons:" + c.n, n: c.n, fx: c.fx, grp: "Relics" })), inG("Relics"));
};
// a skipped boost (here or in What I have) never counts, whatever it's set to here
const buffName = (k) => (BUFF_B.find((x) => x[0] === k) || [])[1] || k.replace(/^(pot|cons):/, "");
const skippedB = (k) => ptInv.status("item", buffName(k)) === "skip";
const bState = (k) => (skippedB(k) ? "never" : S.buffs[k] || "never");
// Solitude (a rune for playing alone) and the Friendship Totem (luck from players nearby) don't go together:
// with the totem on, Solitude is never suggested; with Solitude required or kept, the totem doesn't count
const friendOn = () => bState("friendTotem") !== "never";
const soloForced = () => (S.must || []).includes("Solitude") || !!(S.locks && S.locks.runes && CUR && (CUR.runes || []).includes("Solitude"));
const noSolo = (r) => !(r === "Solitude" && friendOn() && !soloForced());
// the advisor picks consumables: every one of the ticked kinds you can use (only owned ones unless "Anything in the game")
const TOT_K = [["luckTotem", "Luck Totem"], ["strTotem", "Strength Totem"], ["lumTotem", "Luminant Totem"]];
const canUseC = (n) => ptInv.status("item", n) !== "skip" && ((S.budget === "all" && !S.allNoCons) || ptInv.status("item", n) === "own");
function pickedSet() {
  const K = S.pickK || {}, out = { b: [], pots: [], cons: [] };
  if (!S.pick) return out;
  if (K.tot) TOT_K.forEach(([k, n]) => { if (canUseC(n)) out.b.push(k); });
  potList().forEach(([n]) => { const mo = MONEY_POTS.includes(n); if (((mo && K.money) || (!mo && K.other)) && canUseC(n)) out.pots.push(n); });
  if (K.relic) CONSL.forEach((c) => { if (canUseC(c.n)) out.cons.push(c.n); });
  if (K.other && canUseC("XP Cookie")) out.b.push("cookie");
  return out;
}
// boosts that make this goal worse (worked out at the start of each search): left off even when set to always
let HURT = new Set();
function buffSet(scn) {
  const PK = pickedSet();
  const on = (k) => !HURT.has(k) && (PK.b.includes(k) || PK.pots.includes(k.replace(/^pot:/, "")) && k.startsWith("pot:") || PK.cons.includes(k.replace(/^cons:/, "")) && k.startsWith("cons:") || bState(k) === "always" || (scn === "both" && bState(k) === "some"));
  const b = {}; BUFF_B.forEach(([k]) => { if (k !== "friendTotem") b[k] = on(k); });
  const z = zoneInfo().z; b.weather = WX.some((w) => b[w.k] && w.luck > 1 && wxIn(w, z)); b.mbEv = WX.some((w) => b[w.k] && w.mb && wxIn(w, z));
  return {
    b, n: { friendTotem: on("friendTotem") && !soloForced() ? 0 : -1 },
    pots: potList().map(([n]) => n).filter((n) => on("pot:" + n)),
    cons: CONSL.map((c) => c.n).filter((n) => on("cons:" + n)),
  };
}
const someOn = () => Object.keys(S.buffs).some((k) => bState(k) === "some" && (BUFF_B.some((x) => x[0] === k) || k.startsWith("pot:") || k.startsWith("cons:")));
const someNames = () => buffRows().filter((r) => bState(r.k) === "some").map((r) => r.n);

// ---- what you can use ----
const REG = ptRegions();
const regIdx = (r) => REG.indexOf(r);
const EQB = Object.fromEntries(P.equip.map((e) => [e.n, e]));
const GEARB = Object.fromEntries([...P.gear.pans, ...P.gear.shovels].map((g) => [g.name, g]));
let CUR = null; // My setup's state when the search started
const curNames = () => {
  if (!CUR) return new Set();
  const s = new Set([CUR.pan, CUR.shovel, CUR.trinket, ...Object.values(CUR.slots || {}).map((v) => v && v.n), ...(CUR.runes || [])].filter(Boolean));
  return s;
};
// equipment you can make right now: not limited-time, crafting on, and the blueprint if it needs one
// parts you said you don't have (from the build's "Don't have" buttons): left out of "with what you own"
const unowned = (k, n) => (S.unown || []).includes(k + "|" + n);
function canMakeNow(n) { if (unowned("item", n)) return false; const e = EQB[n]; return !!e && !e.ev && S.craft && ptEqReach(e, lastIdx()) && ptInv.status("item", n) !== "skip" && (!ptNeedsBp(e) || ptInv.bp(n) === true); }
function owns(n) { if (!S.gear || unowned("item", n)) return false; return ptInv.status("item", n) === "own" || (curOn() && curNames().has(n)); }
function ownsEn(n) { if (unowned("en", n)) return false; return ptEnReach(n) || (n === "Mastered" && S.mastered) || (curOn() && CUR && (CUR.panEn === n || CUR.shEn === n)); }
// areas of What I have with nothing selected count as nothing unlocked (and the results say so)
const TRINKETS = (X2.trinkets || []).map((t) => t.n);
const SH_ENB = new Set(((P.ench || {}).shovel || []).map((x) => x.n));
const TRINKB = Object.fromEntries((X2.trinkets || []).map((t) => [t.n, t]));
const ENCHANTS = [...((P.ench || {}).pan || []), ...((P.ench || {}).shovel || [])].map((x) => x.n);
function emptyAreas() {
  const o = ptInv.load(), out = [];
  if (S.budget === "all" || !S.gear) return out;
  if (!RUNES.some((r) => ptInv.status("item", r, o))) out.push("Runes");
  // the rest comes from your last zone, except with only what you own
  if (S.budget !== "owned") return out;
  if (!(o.bp || []).length) out.push("Blueprints (equipment that needs one counts as not unlocked)");
  if (!TRINKETS.some((r) => ptInv.status("item", r, o))) out.push("Trinkets");
  if (![...P.gear.pans, ...P.gear.shovels].some((g) => ptInv.status("item", g.name, o))) out.push("Pans and shovels");
  if (!P.mins.some((m) => ptInv.status("min", m.n, o))) out.push("Museum minerals (none counted as owned)");
  return out;
}
// may a new one be got, with the grind budget and limits?
function canGet(n) {
  const st = ptInv.status("item", n);
  if (st === "skip") return false;
  if (st === "want" && S.gear) return true;
  // everything else comes from your last zone: sold, found or craftable by then
  const e = EQB[n], g = GEARB[n], t = TRINKB[n];
  if (e) return S.craft && ptEqReach(e, lastIdx());
  if (g) return ptGearReach(g, lastIdx());
  if (t) { const i = ptAreas().indexOf(ptAreaOf(t.where)); return i >= 0 && i <= lastIdx(); }
  return st !== "";
}
const canGetEn = (n) => ptEnReach(n);

const MUS_R = ["Common", "Uncommon", "Rare", "Epic", "Legendary", "Mythic", "Exotic"];
const MINB = Object.fromEntries(P.mins.map((m) => [m.n, m]));
const ownsMin = (n) => (!!S.gear && !unowned("min", n) && ptInv.status("min", n) === "own") || (curOn() && CUR && Object.values(CUR.museumBoardCur || {}).flat().some((x) => x && x.m === n));
const canGetMin = (n) => ptInv.status("min", n) !== "skip" && (S.budget === "all" || ownsMin(n) || (S.gear && ptInv.status("min", n) === "want") || (MUS_R.indexOf((MINB[n] || {}).r) <= MUS_R.indexOf(S.musMax) && ptMinReach(n, lastIdx())));
// Sunforged only comes from the Pharaoh's Tomb, so it doesn't count before that unless you turned it on yourself
const mutsOn = () => (S.plain ? [] : S.mutsSet || S.budget === "all" || ptLastIdx() >= ptAreas().indexOf("Pharaoh's Tomb") ? S.muts : S.muts.filter((m) => m !== "Sunforged"));
// the museum you can fill with what you own: your minerals with their modifier (or none if not known)
function ownedPairs() {
  const o = ptInv.load(), R = {};
  ["Exotic", "Mythic", "Legendary", "Epic", "Rare", "Uncommon", "Common"].forEach((r) => (R[r] = []));
  P.mins.forEach((m) => {
    if (!m.mu || !m.mu.b || !R[m.r]) return;
    if (ptInv.status("min", m.n, o) === "own" && !unowned("min", m.n)) R[m.r].push({ m: m.n, u: "None" });
  });
  if (curOn() && CUR) Object.entries(CUR.museumBoardCur || {}).forEach(([r, arr]) => (arr || []).forEach((x) => { if (x && x.m && x.m !== "Any" && !unowned("min", x.m) && R[r] && !R[r].some((p) => p.m === x.m && p.u === (x.u || "None"))) R[r].push({ m: x.m, u: x.u || "None" }); }));
  return R;
}
const detailOf = (n) => {
  const d = ptInv.detail(n);
  if (d) return d;
  if (CUR) { const v = Object.values(CUR.slots || {}).find((x) => x && x.n === n); if (v) return { l: v.l || "6", m: v.m || "None", q: v.q ?? 100 }; }
  if (owns(n)) return S.reforge ? { l: "6", m: "None", q: 100 } : { l: "5", m: "None", q: 50 };
  return null;
};
const RUNES = (X2.runes || []).map((r) => r.n);
// how many copies of a piece you have: as entered in What I have, or as many as My setup wears
const copiesOf = (n) => { const d = null; const inSetup = curOn() && CUR ? Object.values(CUR.slots || {}).filter((x) => x && x.n === n).length : 0; return Math.max(d && d.c ? +d.c : 1, inSetup); };

// the search setup for one scenario
const cfgBase = (kind, scn) => cfg(kind === "up" ? "upbase" : kind, scn);
function cfg(kind, scn) {
  AUTO = null;
  const prog = PROG();
  const perfect = prog.play !== "auto" && S.perfect;
  const useful = usefulOf();
  const reqs = [];
  if (S.goal === "onetap" || S.rOneTap) reqs.push({ k: "onetap" });
  if (S.rNoStr) reqs.push({ k: "onetap", noStr: true });
  const Z = zoneInfo().z;
  if (S.rTough && Z && toughOf(Z) > 0 && !(S.bestZone !== false && (S.goal === "money" || S.goal === "persell"))) reqs.push({ k: "tough", v: toughOf(Z) });
  if (S.rRings) reqs.push({ k: "rings", n: +prog.rings || 8 });
  (S.must || []).forEach((n) => reqs.push({ k: "must", n }));
  (S.lims || []).forEach((l) => { if (l.s && (l.min !== "" || l.max !== "")) reqs.push({ k: "stat", s: l.s, min: l.min === "" ? null : +l.min, max: l.max === "" ? null : +l.max }); });
  const owned = kind === "owned";
  const needEn = S.goal === "modifier" && MOD_ENCH[S.mod] ? MOD_ENCH[S.mod][0] : "";
  const lock = { slots: {} };
  if (S.gear) Object.entries(S.locks || {}).forEach(([k, v]) => { if (!v) return; if (k.startsWith("slot:")) lock.slots[k.slice(5)] = true; else lock[k] = true; });
  const allowRune = (r) => owns(r) || (!owned && S.gear && ptInv.status("item", r) === "want");
  // anything in the game: every piece, enchant, rune and mineral you haven't skipped
  if (kind === "up" && S.budget === "all") {
    const nsk = (n) => ptInv.status("item", n) !== "skip";
    return Object.assign(cfgBase(kind, scn), {
      avail: nsk, availEn: (n) => !needEn || n === needEn || !SH_ENB.has(n), canNew: nsk,
      detail: (n) => (owns(n) ? detailOf(n) : null), countOf: (n) => (owns(n) ? copiesOf(n) : 0),
      runeSlots: 5, runes: RUNES.filter(nsk).filter(noSolo),
      musPairs: null, musAvail: (n) => ptInv.status("min", n) !== "skip",
    });
  }
  return {
    buffs: buffSet(scn), perfect, streak: perfect && S.streak, sun: S.sun, nomad: S.nomad, trkMax: false, night: nightOn(),
    avail: owned ? (n) => owns(n) || canMakeNow(n) : (n) => owns(n) || canGet(n),
    availEn: (n) => (!needEn || n === needEn || !SH_ENB.has(n)) && (ownsEn(n) || (!owned && canGetEn(n))),
    detail: (n) => (owns(n) ? detailOf(n) : null),
    countOf: (n) => (owns(n) ? copiesOf(n) : 0),
    canNew: owned ? canMakeNow : canGet,
    reforge: S.reforge,
    newRoll: { l: "5", q: 50 },
    muts: mutsOn().length ? mutsOn() : ["None"],
    ringSlots: +prog.rings || 8,
    runeSlots: Math.max(0, +prog.runes ?? 5),
    runes: RUNES.filter(allowRune).filter(noSolo),
    lock,
    museum: true,
    musPairs: owned ? ownedPairs() : null,
    musAvail: owned ? null : canGetMin,
    reqs, useful, musUseful: useful, keepN: S.goal === "shards" ? SHARDEQ.map((x) => x.n) : S.goal === "treasure" ? TMEQ.map((x) => x.n).concat([...SLOWEQ]) : null,
    lowRoll: S.goal === "treasure" ? SLOWEQ : null,
    tieW: curW(),
    plainMus: !!S.plain,
    skip: ptSkipSet(),
    // parts that do nothing for the goal show as "Any"
    goalOnly: true, curShovel: !owned && S.budget !== "all" && curOn() && CUR ? CUR.shovel : "",
    // the shard score is stretched for the search (shardTune), so its random steps are too
    ...(S.goal === "shards" ? { t0: 0.4, t1: 0.004, t2: 0.16 } : {}),
  };
}
const RUNES_MARKED = () => RUNES.some((r) => ptInv.status("item", r));

// ---- form ----
// the Simple page: the common goals in plain words
const EASY = [
  ["onetap", "Find rare minerals", "A build with lots of luck that fills the pan in one dig. Good for most players."],
  ["money", "Make money", "The most money per minute from everything you pan."],
  ["items", "Get lots of minerals", "As many minerals per minute as possible, for crafting materials and Dredge Master requests."],
  ["modifier", "Hunt a modifier", "The most finds with the modifier you pick, like Mutated or Perfect. Pick a mineral too if you need a certain one."],
  ["shards", "Farm shards", "The most pans per minute for Meteor Shards, with the Frostbound Band if you marked it in What I have or picked everything in the game. Best during a Meteor Shower."],
  ["treasure", "Hunt treasure", "The most Treasure Map Chance, then Dig Speed at its 10% minimum, then many digs, few shakes and enough Toughness for more zones."],
  ["hybrid", "Fill my museum", "Heavy, rare finds with good modifiers, for strong museum displays."],
  ["sell", "Sell for more", "The highest Sell Boost. Put it on just before you sell, then switch back."],
];
// settings from All options that still change the result on the Simple page
function hiddenOn() {
  const o = [];
  if ((S.must || []).length) o.push("items you must use");
  if (S.gear && Object.values(S.locks || {}).some(Boolean)) o.push("pieces you keep");
  if ((S.lims || []).some((l) => l.min !== "" || l.max !== "")) o.push("stat limits");
  if (S.rNoStr || S.rRings || (S.rOneTap && S.goal !== "onetap")) o.push("rules");
  if (editOf()) o.push("changed stat weights");
  if (S.pick) o.push("consumables the advisor picks");
  if (S.musMax !== "Exotic") o.push("a museum limit");
  if (!S.craft) o.push("crafting is off");
  return o;
}
function drawMode() {
  document.querySelector(".wrap").classList.toggle("simple", !!S.simple);
  $("mode").innerHTML = [[1, "Simple"], [0, "All options"]].map(([k, l]) => `<button type="button" class="chip" data-mode="${k}" aria-pressed="${!!k === !!S.simple}">${l}</button>`).join("");
  const h = S.simple ? hiddenOn() : [];
  $("hidOn").hidden = !h.length;
  $("hidOn").textContent = h.length ? `Still counted from All options: ${h.join(", ")}.` : "";
}
function drawForm() {
  drawMode();
  const GL = S.simple ? EASY.concat(EASY.some((g) => g[0] === S.goal) ? [] : GOALS.filter((g) => g[0] === S.goal)) : GOALS;
  $("goal").innerHTML = GL.map(([k, l]) => `<button type="button" class="chip" data-g="${k}" aria-pressed="${S.goal === k}">${l}</button>`).join("");
  $("goalTxt").textContent = (GL.find((g) => g[0] === S.goal) || GL[0])[2];
  $("custom").hidden = false;
  $("wHint").textContent = S.goal === "custom" ? "How much each stat matters, 0 to 5. Doubling a stat on weight 2 counts twice as much as on weight 1." : "What this preset really weighs at your build in My setup: how much each stat moves its score (the biggest is 5). Move a slider up to lean the preset towards that stat, or down to make it count less (0 ignores it); it keeps its own score.";
  $("kgFld").hidden = S.goal !== "size";
  $("minFld").hidden = (S.simple && (S.goal === "money" || S.goal === "hybrid" || S.goal === "hybmod")) || S.goal === "sell" || S.goal === "custom" || S.goal === "dredge" || S.goal === "shards" || S.goal === "treasure" || S.goal === "geode" || S.goal === "walk";
  $("drRow").hidden = S.goal !== "dredge";
  $("drMode").innerHTML = [["capped", "Capped luck loadout"], ["uncapped", "Uncapped loadout"]].map(([k, l]) => `<button type="button" class="chip" data-drm="${k}" aria-pressed="${S.drMode === k}">${l}</button>`).join("");
  if (document.activeElement !== $("drLuck")) $("drLuck").value = S.drLuck;
  { const f = S.goal === "dredge" ? goalFns() : null; $("drLuckFld").hidden = S.drMode !== "capped" || !!(f && f.DRM.length); $("drWhich").innerHTML = f && f.DR.length ? f.DR.map((d) => `<span class="tg">${esc(d.m.n)}: ${f.needsCap(d) ? "capped" : "uncapped"}</span>`).join(" ") : ""; }
  const mm = minObj();
  $("musKg").textContent = "";
  (S.dr || []).forEach((d, i) => { const q = $("dq" + i), c = $("dc" + i); if (q && document.activeElement !== q) q.value = d.n || ""; if (c && document.activeElement !== c) c.value = d.c || 1; });
  $("bzFld").hidden = !(S.goal === "money" || S.goal === "persell");
  $("bestZone").checked = S.bestZone !== false;
  $("capFld").hidden = !["onetap", "items", "size", "tomb", "tombhy", "modifier"].includes(S.goal);
  $("modFld").hidden = S.goal !== "modifier";
  $("mod").innerHTML = HUNT.map(([k, l]) => `<option value="${k}"${S.mod === k ? " selected" : ""}>${l}</option>`).join("");
  $("modTxt").textContent = S.mod === "Voidtorn" ? "Counts the 5% from the Void Touched shovel enchant. Galactic tools give some too, but how many isn't known." : S.mod === "Crystalline" ? "Counts the 10% from the Crystal Touch shovel enchant. Every mineral from a geode is Crystalline too." : S.mod === "Lunar" ? "Only at night, so this counts as playing at night." : "Treasured and Entombed only come from chests and the Tomb, so no build helps with them.";
  $("minWhy").textContent = S.goal === "modifier" ? "Pick the mineral you need it on. Leave it empty for any mineral." : S.simple && S.goal !== "money" ? "Looking for one mineral? Pick it here. Leave it empty for all of them." : S.goal === "money" ? "Not needed: money uses the zone's whole mix." : "With a target, extra luck is only worth what it adds to that mineral's odds (too much can even push you past it).";
  $("mq").value = S.min; $("kg").value = S.kg; $("useCap").checked = !!S.useCap;
  const p = PROG();
  const fz = farmZone(), az = (!fz && zoneInfo().z) || autoZone();
  $("farm").innerHTML = `<option value="">Pick for me${az && !(S.goal === "money" || S.goal === "persell") ? ` (${esc(az)})` : ""}</option>` + ptAreas().concat("Limited time").map((a) => { const zs = LOCS.filter((l) => l.rg === a && (a === "Limited time" || reached(l.n))); return zs.length ? `<optgroup label="${esc(a)}">${zs.map((l) => `<option${fz === l.n ? " selected" : ""}>${esc(l.n)}</option>`).join("")}</optgroup>` : ""; }).join("");
  const li = ptLastIdx();
  const allG = S.budget === "all";
  $("areas").innerHTML = ptAreas().map((r, i) => `<button type="button" class="area${!allG && i < li ? " in" : ""}" data-area="${esc(r)}" aria-pressed="${!allG && i === li}"><b>${esc(r)}</b>${ptAreaList(r) ? `<small>${esc(ptAreaList(r))}</small>` : ""}</button>`).join("") + `<button type="button" class="area" data-area="*" aria-pressed="${allG}"><b>Everything in the game</b><small>Limited-time gear too</small></button>`;
  $("topTxt").textContent = allG ? "Uses every pan, shovel, piece of equipment and mineral in the game." : li < 0 ? "" : `Uses gear and minerals up to ${ptAreas()[li]}. Nothing from later areas${S.gear ? ", unless you own or want it" : ""}.`;
  $("voidOk").checked = ptVoidOk();
  $("rings").innerHTML = ptInv.ringOpts();
  $("runeN").innerHTML = [0, 1, 2, 3, 4, 5].map((n) => `<option${+p.runes === n ? " selected" : ""}>${n}</option>`).join("");
  $("play").value = p.play === "auto" ? "auto" : "manual";
  ["perfect", "streak", "mastered", "sun", "nomad", "night", "curOwned", "craft", "reforge", "rOneTap", "rNoStr", "rTough", "rRings", "pCheap"].forEach((k) => ($(k).checked = !!S[k]));
  $("extras").checked = !S.plain;
  $("perfectFld").hidden = p.play === "auto"; $("masteredFld").hidden = p.play !== "auto"; $("streak").disabled = p.play === "auto" || !S.perfect;
  if (S.goal === "onetap") { $("rOneTap").checked = true; $("rOneTap").disabled = true; } else $("rOneTap").disabled = false;
  const Z = zoneInfo().z;
  $("toughTxt").textContent = Z ? `${Z} needs Toughness ${toughOf(Z) || "-"}` : "Set the zone you farm first";
  // budget
  $("gear").checked = !!S.gear; $("gearBox").hidden = !S.gear; $("lockFld").hidden = !S.gear;
  const BUD = [["owned", "Only what I own"], ["few", "A few upgrades"], ["long", "Anything up to my area"]];
  $("budget").innerHTML = BUD.map(([k, l]) => `<button type="button" class="chip" data-bud="${k}" aria-pressed="${S.budget === k}">${l}</button>`).join("");
  $("noConsFld").hidden = S.budget !== "all"; $("budget").hidden = S.budget === "all";
  $("allNoCons").checked = !!S.allNoCons;
  $("budgetTxt").textContent = S.budget === "owned" ? "Just the best way to use what you have." : S.budget === "few" ? "The best build with what you have, plus the few upgrades that help most." : S.budget === "all" ? "Your area is set to everything in the game, so your gear is only used to show what to change." : "The best build you can work towards without unlocking a new area.";
  $("budgetN").hidden = S.budget !== "few";
  $("nUp").innerHTML = [1, 2, 3, 4, 5, 6, 8, 10].map((n) => `<option${+S.nUp === n ? " selected" : ""}>${n}</option>`).join("");
  if (!S.musExV) { S.musMax = "Exotic"; S.musExV = 1; save(); } // the default became Exotic: switch everyone once
  $("musMax").innerHTML = MUS_R.slice().reverse().map((r) => `<option${S.musMax === r ? " selected" : ""}>${r}</option>`).join("");
  $("muts").innerHTML = MUTN.map((m) => `<button type="button" class="chip" data-m="${m}" aria-pressed="${mutsOn().includes(m)}">${m}</button>`).join("");
  drawBuffs();
  // rules
  $("must").innerHTML = (S.must || []).map((n) => `<button type="button" class="chip" data-unmust="${esc(n)}" aria-label="Remove ${esc(n)}">${esc(n)} ×</button>`).join("") || '<span class="hint">Nothing yet</span>';
  drawLocks();
  $("lims").innerHTML = (S.lims || []).map((l, i) => `<div class="limr"><select data-ls="${i}" aria-label="Stat">${WSTATS.map((s) => `<option${l.s === s ? " selected" : ""}>${s}</option>`).join("")}</select><input type="number" min="0" data-lmin="${i}" value="${l.min ?? ""}" placeholder="min" aria-label="Minimum"><input type="number" min="0" data-lmax="${i}" value="${l.max ?? ""}" placeholder="max" aria-label="Maximum"><button type="button" class="lnk" data-ldel="${i}">Remove</button></div>`).join("");
  $("pSome").value = S.pSome;
  $("pSomeTxt").textContent = +S.pSome > 0 ? `Occasional buffs count ${Math.round(S.pSome * 100)}% in the ranking.` : "Only buffs you keep up always count. Builds that need occasional buffs are shown separately.";
  drawHave();
  drawW(); drawEditNote();
  formulaW();
}
// the advisor picks consumables: which kinds
const PICK_K = [["tot", "Totems"], ["money", "Money potions"], ["other", "Other potions"], ["relic", "Relics"]];
function drawPick() {
  $("pick").checked = !!S.pick; $("showCons").checked = S.showCons !== false;
  $("pickK").hidden = !S.pick;
  $("pickK").innerHTML = PICK_K.map(([k, l]) => `<button type="button" class="chip" data-pk="${k}" aria-pressed="${!!(S.pickK || {})[k]}">${l}</button>`).join("");
}
$("pick").addEventListener("change", () => { S.pick = $("pick").checked; save(); drawPick(); });
$("showCons").addEventListener("change", () => { S.showCons = $("showCons").checked; save(); if (typeof LAST !== "undefined" && LAST) showRes(); });
document.addEventListener("click", (e) => { const b = e.target.closest("[data-pk]"); if (b) { S.pickK = Object.assign({}, S.pickK, { [b.dataset.pk]: !(S.pickK || {})[b.dataset.pk] }); save(); drawPick(); } });
// buffs: one chip each, tap to go Off → Always → Sometimes → Off; each group can be set at once
const B_NEXT = { never: "always", always: "some", some: "never" };
const B_LAB = { always: "Always", some: "Sometimes", never: "Off" };
function drawBuffs() {
  drawPick();
  const rows = buffRows();
  const chip = (r) => { const st = bState(r.k); return `<button type="button" class="bchip" data-bcyc="${esc(r.k)}" data-st="${st}" title="${esc(r.fx || "")}"><b>${window.ptIc ? (r.ic ? ptIc(r.ic[0], r.ic[1]) : ptIc(r.n, "Consumable")) : ""}${esc(r.n)}</b><small>${B_LAB[st]}${r.price ? ` · <span class="bprice">${esc(r.price)}</span>` : ""}</small></button>`; };
  const grps = [];
  rows.forEach((r) => { let g = grps.find((x) => x.n === r.grp); if (!g) grps.push((g = { n: r.grp, rows: [] })); g.rows.push(r); });
  const on = rows.filter((r) => bState(r.k) !== "never");
  const skipped = (X2.potions || []).filter((p) => skippedB("pot:" + p.n)).length + CONSL.filter((c) => skippedB("cons:" + c.n)).length + BUFF_B.filter(([k]) => skippedB(k)).length;
  const setAll = (gi) => `<span class="bset">${["always", "some", "never"].map((v) => `<button type="button" class="lnk" data-bgrp="${gi}" data-bv="${v}">${v === "never" ? "All off" : "All " + B_LAB[v].toLowerCase()}</button>`).join("")}</span>`;
  $("buffs").innerHTML =
    `<p class="bon">${on.length ? `<b>On:</b> ${on.map((r) => `<button type="button" class="bx" data-boff="${esc(r.k)}" title="Turn off">${esc(r.n)}${bState(r.k) === "some" ? " <small>(sometimes)</small>" : ""} ×</button>`).join(" ")}` : "Nothing on. Tap a boost below: once for Always, twice for Sometimes, three times for Off."}</p>` +
    grps.map((g, gi) => `<div class="bgrp"><div class="bgh">${esc(g.n)}${g.n === "Potions" ? ` <button type="button" class="lnk" id="allPots">${S.allPots ? "Only money potions and mine" : "Show all potions"}</button> <button type="button" class="lnk" data-mpot="always">Money potions always</button>` : ""}${setAll(gi)}</div><div class="bchips">${g.rows.map(chip).join("")}</div></div>`).join("") +
    (skipped ? `<p class="hint">${skipped} boost${skipped === 1 ? "" : "s"} you skipped ${skipped === 1 ? "isn't" : "aren't"} shown and never count${skipped === 1 ? "s" : ""}. To use one again, click it under Skipped.</p>` : "");
  drawBuffs.grps = grps;
}
document.addEventListener("click", (e) => {
  const c = e.target.closest("[data-bcyc]"); if (c) { const k = c.dataset.bcyc; S.buffs[k] = B_NEXT[bState(k)]; save(); drawBuffs(); return; }
  const o = e.target.closest("[data-boff]"); if (o) { S.buffs[o.dataset.boff] = "never"; save(); drawBuffs(); return; }
  const g = e.target.closest("[data-bgrp]"); if (g) { const gr = (drawBuffs.grps || [])[+g.dataset.bgrp]; if (gr) gr.rows.forEach((r) => (S.buffs[r.k] = g.dataset.bv)); save(); drawBuffs(); }
});
function drawHave() {
  const c = ptInv.counts();
  $("haveSum").textContent = c.own || c.want || c.skip ? `In your profile: ${c.own} things you have, ${c.want} you want, ${c.skip} skipped.` : "Nothing marked yet. Mark what you have in My setup › What I have, or keep “Count what's in My setup as owned” on.";
  const ea = emptyAreas();
  $("emptySum").innerHTML = ea.length ? `<b>Nothing selected for:</b> ${ea.map(esc).join(", ")}. These count as nothing unlocked. <button type="button" class="lnk" data-editinv>Mark them in What I have</button>` : "";
  $("emptySum").hidden = !ea.length;
  $("startSum").textContent = "The build is compared with what's in My setup now. To start from a build sheet, load it into My setup first.";
}
// pieces of your current build you can keep fixed
async function drawLocks() {
  let snap = null;
  try { const cw = await PW.ptCalcWin(); snap = cw.ptAdv.snapshot(); } catch (e) {}
  if (!snap) { $("locks").innerHTML = '<span class="hint">Open My setup once to see your pieces.</span>'; return; }
  const parts = [["pan", snap.pan + (snap.panEn ? ", " + snap.panEn : "")], ["shovel", snap.shovel + (snap.shEn ? ", " + snap.shEn : "")], ["trinket", snap.trinket || ""]]
    .concat(Object.entries(snap.slots || {}).filter(([, v]) => v && v.n).map(([k, v]) => ["slot:" + k, v.n]))
    .concat([["museum", "Museum"], ["runes", "Runes"]]).filter((x) => x[1]);
  $("locks").innerHTML = parts.map(([k, l]) => `<button type="button" class="chip" data-lock="${esc(k)}" aria-pressed="${!!(S.locks || {})[k]}">${esc(l)}</button>`).join("");
}
// custom weights
$("weights").innerHTML = WSTATS.concat(WDER).map((s) => `${s === WDER[0] ? `<span class="wsep">Per minute, from your digs and shakes</span>` : ""}<label class="wt" data-row="${s}"><span>${s}</span><input type="range" min="0" max="5" step="0.1" data-w="${s}" aria-label="${s} weight"><input type="number" class="wn" min="0" max="5" step="0.1" data-w="${s}" aria-label="${s} weight, exact"></label>`).join("");
const r1 = (v) => Math.round(Math.min(5, Math.max(0, +v || 0)) * 10) / 10;
// roughly how each preset weighs the stats, shown on the sliders (moving one turns it into Custom)
const PRESET_W = {
  onetap: { "Rare finds per minute": 5 },
  money: { Luck: 1, Capacity: 1, "Size Boost": 1, "Modifier Boost": 1, "Sell Boost": 1 },
  sell: { "Sell Boost": 5 },
  persell: { "Size Boost": 2, "Modifier Boost": 2, "Sell Boost": 2, Luck: 0.5, Capacity: 0.3 },
  hybrid: { "Rare finds per minute": 2, "Modifier Boost": 5, "Size Boost": 2.5 },
  hybmod: { "Rare finds per minute": 1, "Modifier Boost": 5, "Size Boost": 4 },
  size: { "Size Boost": 5, Luck: 0.1 },
  items: { "Minerals per minute": 5 },
  shards: { "Dig Speed": 5, "Shake Speed": 4, "Shake Strength": 2, "Dig Strength": 2 },
  modifier: { "Minerals per minute": 5, "Modifier Boost": 3 },
  dredge: { "Minerals per minute": 3, Luck: 1, Capacity: 1, "Dig Strength": 1 },
  tomb: { Luck: 1, Capacity: 0.6 },
  tombhy: { "Modifier Boost": 5, "Size Boost": 2.5, Luck: 1, Capacity: 0.6 },
  geode: { Luck: 5, "Size Boost": 5 },
  walk: { "Walk Speed": 5 },
  treasure: { Capacity: 3 },
};
// what each stat really weighs in a preset: how much the score moves when the stat moves, at your build in My setup
// (the same scale as Custom: score ∝ (1 + stat)^weight), scaled so the biggest is 5
let FW = { key: "", w: null };
async function formulaW() {
  if (S.goal === "custom") return;
  let tot = null, st = null;
  try { const cw = await PW.ptCalcWin(); tot = cw.ptAdv.totals(); st = cw.ptAdv.snapshot(); } catch (e) {}
  if (!tot || !st) return;
  const key = S.goal + "|" + JSON.stringify(tot) + "|" + (S.min || "") + "|" + (S.kg || "") + "|" + (zoneInfo().z || "") + "|" + S.drMode + "|" + S.bestZone + "|" + S.mod;
  if (FW.key === key && FW.w) return;
  let g; try { g = goalFns(true).g; } catch (e) { return; }
  const t0 = Object.assign({}, tot);
  // with hardly any Modifier Boost, every bit of it changes the odds so much that all other weights would read 0: read Hybrid from 800% up
  if (S.goal === "hybrid" || S.goal === "hybmod" || S.goal === "tombhy") t0["Modifier Boost"] = Math.max(800, +t0["Modifier Boost"] || 0);
  const v0 = g.val(t0, st);
  if (!(v0 > 0) || !isFinite(v0)) return;
  const e = {};
  WSTATS.forEach((s2) => {
    // % stats move as a multiplier (1 + x%), the rest as (1 + x)
    const x = +t0[s2] || 0, pc = PCT_STATS.includes(s2), x1 = pc ? (100 + x) * 1.05 - 100 : (1 + x) * 1.05 - 1, t1 = Object.assign({}, t0, { [s2]: x1 });
    let v1; try { v1 = g.val(t1, st); } catch (er) { return; }
    const el = Math.log(v1 / v0) / Math.log(1.05);
    if (isFinite(el) && el > 0.02) e[s2] = el;
  });
  const mx = Math.max(0, ...Object.values(e));
  const w = {}; Object.entries(e).forEach(([k, v]) => (w[k] = mx > 0 ? (v / mx) * 5 : 0));
  FW = { key, w, flat: mx < 0.05 };
  drawW(); drawEditNote();
  if (FW.flat && !editOf()) $("wHint").textContent = "At your build in My setup, no stat moves this goal's score much any more, so these weights are relative and small changes don't matter. Move a slider to lean the preset towards that stat.";
}
const baseW = () => (FW.w && FW.key.startsWith(S.goal + "|") ? FW.w : PRESET_W[S.goal] || {});
const editOf = () => (S.goal !== "custom" && S.adj && S.adj[S.goal] && S.adj[S.goal].w && Object.keys(S.adj[S.goal].w).length ? S.adj[S.goal] : null);
const curW = () => (S.goal === "custom" ? S.w : Object.assign({}, baseW(), (editOf() || {}).w || {}));
function drawW(skip) { const W = curW(); WSTATS.concat(WDER).forEach((s) => { const v = r1(W[s]); document.querySelectorAll(`[data-w="${s}"]`).forEach((i) => { if (i !== skip) i.value = i.type === "number" ? v.toFixed(1) : v; }); document.querySelector(`[data-row="${s}"]`).classList.toggle("off", !(v > 0)); }); }
// "Edited" line with a reset, under the sliders of a preset you changed
function drawEditNote() {
  const ed = editOf(), el = $("wEdit");
  if (!el) return;
  el.hidden = !ed;
  if (ed) el.innerHTML = `<b>Edited preset.</b> It still uses its own score, leaned by your changes: ${Object.entries(ed.w).filter(([k, v]) => r1(v) !== r1(ed.base[k])).map(([k, v]) => `${esc(k)} ${r1(ed.base[k]).toFixed(1)} → ${r1(v).toFixed(1)}`).join(", ") || "no changes"}. <button type="button" class="lnk" data-wreset>Reset to the preset</button>`;
}
document.addEventListener("click", (e) => { if (e.target.closest("[data-wreset]")) { if (S.adj) delete S.adj[S.goal]; save(); drawW(); drawEditNote(); } });
$("weights").addEventListener("input", (e) => {
  const t = e.target.closest("[data-w]"); if (!t) return;
  // a preset stays itself: the slider tilts its score (its own score and museum share still show in the result)
  if (S.goal !== "custom") { S.adj = S.adj || {}; const a = S.adj[S.goal] || (S.adj[S.goal] = { base: Object.assign({}, baseW()), w: {} }); a.w[t.dataset.w] = r1(t.value); save(); drawW(t); drawEditNote(); return; }
  S.w[t.dataset.w] = r1(t.value); save(); drawW(t);
});

makeAC({ inp: $("mq"), free: true, strict: "pick", items: MINS.map((m) => ({ n: m.n, tag: m.r, ic: m.ic, col: rc(m.r) })), icon: () => { const m = minObj(); return m && m.ic; }, pick: (x) => { S.min = x.n; save(); drawForm(); } });
// Dredge Master: which loadout, and the luck to reach
document.addEventListener("click", (e) => { const b = e.target.closest("[data-drm]"); if (b) { S.drMode = b.dataset.drm; save(); drawForm(); } });
$("drLuck").addEventListener("change", () => { S.drLuck = Math.max(1, +$("drLuck").value || 75000); save(); drawForm(); });
// Dredge Master: three requests
[0, 1, 2].forEach((i) => {
  makeAC({ inp: $("dq" + i), free: true, strict: "pick", items: MINS.map((m) => ({ n: m.n, tag: m.r, ic: m.ic, col: rc(m.r) })), icon: () => { const m = MINS.find((x) => x.n === (S.dr[i] || {}).n); return m && m.ic; }, pick: (x) => { S.dr[i] = Object.assign({ c: 1 }, S.dr[i], { n: x.n }); save(); drawForm(); } });
  $("dq" + i).addEventListener("change", () => setTimeout(drawForm, 0));
  $("dq" + i).addEventListener("change", () => { if (!$("dq" + i).value.trim()) { S.dr[i] = { n: "", c: 1 }; save(); } });
  $("dc" + i).addEventListener("change", () => { S.dr[i] = Object.assign({ n: "" }, S.dr[i], { c: Math.max(1, +$("dc" + i).value || 1) }); save(); });
});
$("mq").addEventListener("change", () => { if (!$("mq").value.trim()) { S.min = ""; save(); drawForm(); } });
makeAC({ inp: $("mustQ"), cur: () => "", items: P.equip.map((x) => ({ n: x.n, tag: x.r + " " + x.slot, ic: P.eimg && P.eimg[x.img], col: rc(x.r) })).concat(P.gear.pans.map((x) => ({ n: x.name, tag: "Pan" })), P.gear.shovels.map((x) => ({ n: x.name, tag: "Shovel" })), (X2.trinkets || []).map((t) => ({ n: t.n, tag: "Trinket" })), RUNES.map((n) => ({ n, tag: "Rune" }))), pick: (x) => { if (!S.must.includes(x.n)) S.must.push(x.n); $("mustQ").value = ""; save(); drawForm(); } });
document.addEventListener("click", (e) => {
  const g = e.target.closest("[data-g]"); if (g) { S.goal = g.dataset.g; save(); drawForm(); return; }
  const bd = e.target.closest("[data-bud]"); if (bd) { S.budget = bd.dataset.bud; save(); drawForm(); return; }
  const m = e.target.closest("[data-m]"); if (m) { const n = m.dataset.m, on = mutsOn(); S.muts = on.includes(n) ? on.filter((x) => x !== n) : on.concat([n]); S.mutsSet = 1; S.plain = false; save(); drawForm(); return; }
  const mp = e.target.closest("[data-mpot]"); if (mp) { MONEY_POTS.forEach((n) => (S.buffs["pot:" + n] = mp.dataset.mpot)); save(); drawBuffs(); return; }
  const b = e.target.closest("[data-bk]"); if (b) { S.buffs[b.dataset.bk] = b.dataset.bv; save(); drawBuffs(); return; }
  if (e.target.closest("#allPots")) { S.allPots = !S.allPots; save(); drawBuffs(); return; }
  const um = e.target.closest("[data-unmust]"); if (um) { S.must = S.must.filter((x) => x !== um.dataset.unmust); save(); drawForm(); return; }
  const lk = e.target.closest("[data-lock]"); if (lk) { S.locks = S.locks || {}; S.locks[lk.dataset.lock] = !S.locks[lk.dataset.lock]; save(); lk.setAttribute("aria-pressed", String(!!S.locks[lk.dataset.lock])); return; }
  const ld = e.target.closest("[data-ldel]"); if (ld) { S.lims.splice(+ld.dataset.ldel, 1); save(); drawForm(); return; }
});
$("limAdd").onclick = () => { S.lims.push({ s: "Luck", min: "", max: "" }); save(); drawForm(); };
$("lims").addEventListener("change", (e) => { const t = e.target; const i = +(t.dataset.ls ?? t.dataset.lmin ?? t.dataset.lmax); if (!S.lims[i]) return; if (t.dataset.ls != null) S.lims[i].s = t.value; if (t.dataset.lmin != null) S.lims[i].min = t.value; if (t.dataset.lmax != null) S.lims[i].max = t.value;
  // a lowest above the highest can't be met by any build: the box you didn't just fill in is emptied
  const l = S.lims[i]; if (l.min !== "" && l.max !== "" && +l.min > +l.max) { if (t.dataset.lmin != null) l.max = ""; else l.min = ""; ptSay("The minimum can't be above the maximum"); save(); drawForm(); return; } save(); });
["perfect", "streak", "mastered", "sun", "nomad", "night", "curOwned", "craft", "reforge", "rOneTap", "rNoStr", "rTough", "rRings", "pCheap", "useCap"].forEach((k) => $(k).addEventListener("change", () => { S[k] = $(k).checked; if (k === "mastered") ptInv.set("en", "Mastered", S.mastered ? "own" : ""); save(); drawForm(); }));
$("bestZone").addEventListener("change", () => { S.bestZone = $("bestZone").checked; save(); });
$("mod").addEventListener("change", () => { S.mod = $("mod").value; save(); drawForm(); });
$("kg").addEventListener("change", () => { S.kg = $("kg").value; save(); });
$("allNoCons").addEventListener("change", () => { S.allNoCons = $("allNoCons").checked; save(); drawForm(); });
$("musMax").addEventListener("change", () => { S.musMax = $("musMax").value; save(); });
$("nUp").addEventListener("change", () => { S.nUp = +$("nUp").value; save(); });
$("pSome").addEventListener("input", () => { S.pSome = +$("pSome").value; save(); $("pSomeTxt").textContent = +S.pSome > 0 ? `Occasional buffs count ${Math.round(S.pSome * 100)}% in the ranking.` : "Only buffs you keep up always count. Builds that need occasional buffs are shown separately."; });
$("voidOk").addEventListener("change", () => { ptInv.setProg({ void: $("voidOk").checked }); drawForm(); });
// step 1: the newest area you've unlocked, or the whole game
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-area]"); if (!b) return;
  const a = b.dataset.area;
  if (a === "*") S.budget = "all"; else { if (S.budget === "all") S.budget = "long"; ptInv.setProg({ top: a }); }
  save(); drawForm();
  const n = document.querySelector(`[data-area="${CSS.escape(a)}"]`); if (n) n.focus({ preventScroll: true });
});
$("gear").addEventListener("change", () => { S.gear = $("gear").checked; if (!S.gear && S.budget !== "all") S.budget = "long"; save(); drawForm(); });
// plain: no mutations and no museum modifiers
$("extras").addEventListener("change", () => { S.plain = !$("extras").checked; save(); drawForm(); });
document.addEventListener("click", (e) => { const b = e.target.closest("[data-plain]"); if (!b || $("run").disabled) return; S.plain = b.dataset.plain === "1"; save(); drawForm(); $("run").click(); });
document.addEventListener("click", (e) => { const b = e.target.closest("[data-mode]"); if (!b) return; S.simple = b.dataset.mode === "1"; save(); drawForm(); drawFolds(); if (LAST) showRes(); });
[["farm", "farm"], ["rings", "rings"], ["runeN", "runes"], ["play", "play"]].forEach(([id, k]) => $(id).addEventListener("change", () => { ptInv.setProg({ [k]: k === "rings" || k === "runes" ? +$(id).value : $(id).value }); drawForm(); }));
document.addEventListener("click", (e) => { if (e.target.closest("[data-editinv]")) $("editInv").click(); });
$("editInv").onclick = () => { try { PW.ptCallTool("calc", "ptOpenInventory"); } catch (e) {} };
$("fromSetup").onclick = () => { try { PW.show("calc"); } catch (e) {} };
$("fromSheet").onclick = () => { try { PW.ptPickBuild(); } catch (e) {} };
window.ptInvChanged = () => { if (!document.activeElement || !document.activeElement.closest(".step")) drawForm(); else drawHave(); };
window.ptRefresh = () => { drawLocks(); drawHave(); };
(async () => { try { const cw = await PW.ptCalcWin(); CONSL = cw.ptConsumables ? cw.ptConsumables() : []; } catch (e) {} drawForm(); })();
drawForm();

// every step folds down to its title line: click the title, or Collapse all
const STEPS = () => [...document.querySelectorAll("section.step")];
function drawFolds() {
  if (S.foldV !== 3) { S.fold = []; S.foldV = 3; save(); } // the steps were regrouped: start unfolded
  const f = S.fold || [];
  STEPS().forEach((sec, i) => {
    const h = sec.querySelector("h2");
    const rb = sec.querySelector("#rulesBox");
    if (rb) { if (!rb.dataset.wired) { rb.dataset.wired = "1"; rb.addEventListener("toggle", () => { S.fold = S.fold || []; S.fold[i] = !rb.open; save(); drawFoldBtn(); }); } rb.open = !f[i]; return; }
    sec.classList.toggle("folded", !!f[i] && !S.simple);
    if (S.simple) { h.removeAttribute("role"); h.removeAttribute("tabindex"); h.removeAttribute("aria-expanded"); return; }
    h.setAttribute("role", "button");
    h.setAttribute("tabindex", "0");
    h.setAttribute("aria-expanded", String(!f[i]));
  });
  drawFoldBtn();
}
const allFolded = () => STEPS().every((_, i) => (S.fold || [])[i]);
const drawFoldBtn = () => ($("foldAll").textContent = allFolded() ? "Expand all" : "Collapse all");
const toggleStep = (i) => { if (S.simple) return; S.fold = S.fold || []; S.fold[i] = !S.fold[i]; save(); drawFolds(); };
document.addEventListener("click", (e) => { const h = e.target.closest("section.step > h2"); if (!h || e.target.closest("button,a,input,select,label")) return; toggleStep(STEPS().indexOf(h.parentElement)); });
document.addEventListener("keydown", (e) => { const h = e.target.closest && e.target.closest("section.step > h2"); if (h && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); toggleStep(STEPS().indexOf(h.parentElement)); } });
$("foldAll").onclick = () => { const v = !allFolded(); S.fold = STEPS().map(() => v); save(); drawFolds(); };
drawFolds();
