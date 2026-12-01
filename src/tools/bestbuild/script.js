// ---- Build advisor: asks what you want and what you have, finds a build with My setup's own engine (calc/advisor-engine.js) ----
const $ = (id) => document.getElementById(id);
const PW = window.parent;
const MUTN = ["None", "Silver", "Gold", "Diamond", "Granite", "Overclocked", "Festive", "Sunforged", "Prismatic"];
const X2 = P.x2 || {};
let S = {
  goal: "onetap", min: "", kg: "", bestZone: true, drMode: "capped", drLuck: 75000, dr: [{ n: "", c: 1 }, { n: "", c: 1 }, { n: "", c: 1 }], useCap: true, w: { Luck: 1, Capacity: 0.6 },
  perfect: true, streak: true, mastered: false, trkMax: false, sun: true, nomad: true, night: false,
  curOwned: true, budget: "few", nUp: 3, musMax: "Mythic", craft: true, reforge: true, muts: ["Sunforged", "Prismatic"],
  buffs: { luckTotem: "some", strTotem: "some" }, unown: [], rOneTap: false, rNoStr: false, rTough: true, rRings: false, must: [], locks: {}, lims: [], pSome: 0, pCheap: false,
};
try { Object.assign(S, JSON.parse(localStorage.getItem("pt-advisor") || "{}")); } catch (e) {}
if (S.goal === "museum") S.goal = "hybrid";
const save = () => { try { localStorage.setItem("pt-advisor", JSON.stringify(S)); } catch (e) {} };
const lg = (v) => Math.log(Math.max(1e-300, v));
const PROG = () => ptInv.prog();

// ---- presets: what each goal optimises ----
const GOALS = [
  ["onetap", "One-tap luck efficiency", "Most finds per minute of your target mineral (or of rare minerals, with no target) while every pan still fills in one dig. Luck sets each mineral's chance, capacity how many a pan holds, and pan time counts every dig and shake."],
  ["money", "Money farming", "Estimated money per pan in your zone: how many minerals a pan holds, times the zone's mineral mix at your luck, sell value, average size, what modifiers add and Sell Boost. Rough, but fair for comparing builds."],
  ["persell", "Money per sell", "The average value of what you sell: the zone's mineral mix at your luck, times sell value, average size (Size Boost and how your capacity spreads the rolls), the average modifier increase (how often you get one and which) and Sell Boost. Also shows a full backpack's worth."],
  ["sell", "Sell Boost", "The highest Sell Boost, to put on just before selling ores you already have."],
  ["hybrid", "Hybrid", "For museum hunting. Modifier Boost first, then Size Boost, while keeping useful luck, capacity and speed: rare finds per minute × what modifiers add (counted twice) × size (counted half)."],
  ["size", "Maximum size", "The biggest minerals. With a target mineral and weight, it scores your chance per minute of a find at least that heavy; otherwise Size Boost."],
  ["items", "Items farming", "Most minerals per minute, or most of your target mineral per minute (for Dredge Master requests). Luck only counts for a target."],
  ["dredge", "Dredge Master", "Two loadouts for the Dredge Master's requests. Capped: for minerals a luck cap helps, it gets your luck to the target and pours everything else into Dig Strength and Capacity. Uncapped: for the rarer minerals, luck, capacity and speed evenly. Enter the requests to see which loadout each one needs."],
  ["tomb", "Tomb (best per pan)", "Best odds per pan, for when pans are limited rather than time, like the Pharaoh's Tomb: your target mineral's chance per pan, or luck × minerals per pan with no target. Speed doesn't count."],
  ["custom", "Custom", "You set how much each stat matters."],
];
const GOAL_STATS = {
  persell: ["Size Boost", "Modifier Boost", "Sell Boost", "Luck", "Capacity", "Inventory Size"],
  dredge: ["Luck", "Capacity", "Dig Strength", "Dig Speed", "Shake Strength", "Shake Speed"],
  tomb: ["Luck", "Capacity"],
  onetap: ["Luck", "Capacity", "Dig Strength", "Dig Speed", "Shake Strength", "Shake Speed"],
  money: ["Luck", "Capacity", "Dig Strength", "Dig Speed", "Shake Strength", "Shake Speed", "Size Boost", "Modifier Boost", "Sell Boost"],
  sell: ["Sell Boost"],
  hybrid: ["Modifier Boost", "Size Boost", "Luck", "Capacity", "Dig Strength", "Dig Speed", "Shake Strength", "Shake Speed"],
  size: ["Size Boost", "Luck", "Capacity", "Dig Strength", "Dig Speed", "Shake Strength", "Shake Speed"],
  items: ["Capacity", "Dig Strength", "Dig Speed", "Shake Strength", "Shake Speed", "Luck"],
};
const WSTATS = ["Luck", "Capacity", "Size Boost", "Modifier Boost", "Sell Boost", "Dig Strength", "Dig Speed", "Shake Strength", "Shake Speed", "Walk Speed", "Inventory Size", "Toughness"];
const WDER = ["Minerals per minute", "Rare finds per minute"];
const usefulOf = () => (S.goal === "custom" ? (() => { const u = new Set(); Object.entries(S.w).forEach(([s, w]) => { if (!(w > 0)) return; if (WDER.includes(s)) ["Luck", "Capacity", "Dig Strength", "Shake Strength", "Dig Speed", "Shake Speed"].forEach((x) => u.add(x)); else u.add(s); }); return [...u]; })() : GOAL_STATS[S.goal]).filter((k) => k !== "Luck" || S.goal !== "items" || S.min);

// ---- drop model (same as Luck odds / Best luck cap) ----
const CAP_EFF = 0.56, CAPS = [1, 5, 10, 25, 50, 100, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000];
const LOC = {};
P.mins.forEach((m) => (m.ch || []).forEach((c) => { const l = c[0]; const p = parseFloat(String(c[1]).replace(/[%,]/g, "")) / 100; if (!(p > 0)) return; (LOC[l] = LOC[l] || []).push({ m, p }); }));
function fullList(loc) {
  const b = baseLoc(loc); const own = LOC[loc] || []; let out;
  if (b !== loc && LOC[b]) out = LOC[b].filter((x) => !own.some((y) => y.m === x.m)).concat(own);
  else if (own.length < 2) { const seen = new Set(); out = []; Object.keys(LOC).filter((v) => v !== loc && baseLoc(v) === loc).forEach((v) => LOC[v].concat(own).forEach((x) => { if (!seen.has(x.m)) { seen.add(x.m); out.push(x); } })); }
  else out = [...own];
  return out.length < 2 ? [] : out;
}
function effFn(loc, m) {
  const list = fullList(loc).sort((a, b) => a.p - b.p); const tot = list.reduce((s, x) => s + x.p, 0); const x = list.find((y) => y.m === m); if (!x) return null;
  const [lo, hi, sn] = tieSpan(list, x, tot), rb = rareBand(tot / x.p); const f = (l) => Math.pow(1 - lo, l) - Math.pow(1 - hi, l);
  return (L) => (0.2891 * f(1) + 0.028 * f(Math.max(1, 0.04317 * L)) + 0.1905 * f(Math.max(1, 0.40579 * L)) + 0.4924 * f(Math.max(1, 1.74153 * L))) / sn * rb;
}
const MINS = P.mins.filter((m) => Object.keys(LOC).some((l) => fullList(l).some((x) => x.m === m))).sort((a, b) => a.n.localeCompare(b.n));
const zonesOf = (m) => Object.keys(LOC).filter((l) => fullList(l).some((x) => x.m === m) && (LOC[l].length > 1 || baseLoc(l) !== l));
const minObj = () => MINS.find((m) => m.n === S.min) || null;
const LOCS = P.locs || [];
const toughOf = (z) => { const l = LOCS.find((x) => x.n === z || x.n === baseLoc(z || "")); const t = l ? parseFloat(l.t) : NaN; return isFinite(t) ? t : 0; };
// the zone the goal is worked out in: where you farm, or the best zone for your target mineral if it doesn't drop there
function zoneInfo() {
  const farm = PROG().farm, m = minObj();
  if (m) {
    const zs = zonesOf(m);
    if (farm && zs.includes(farm)) return { z: farm, note: "" };
    const best = zs.slice().sort((a, b) => (effFn(b, m) || (() => 0))(1000) - (effFn(a, m) || (() => 0))(1000))[0] || "";
    return { z: best, note: farm ? `${m.n} doesn't drop in ${farm}, so this uses ${best}, where it drops most.` : `No farming zone set, so this uses ${best}, where ${m.n} drops most.` };
  }
  if (S.bestZone !== false && (S.goal === "money" || S.goal === "persell")) return { z: farm || "", note: "" };
  return { z: farm || "", note: farm ? "" : "No farming zone set: zone-based numbers are left out." };
}

// every zone you could farm: unlocked (furthest area; the first area only when that's not set), with its Toughness
function bestZones() {
  const top = PROG().top || REG[0], ti = REG.indexOf(top);
  return Object.keys(LOC).filter((z) => fullList(z).length && (LOC[z].length > 1 || baseLoc(z) !== z)).map((z) => {
    const l = LOCS.find((x) => x.n === z || x.n === baseLoc(z));
    return { z, rg: l ? l.rg : "", t: toughOf(z) };
  }).filter((x) => !x.rg || REG.indexOf(x.rg) <= ti).map((x) => Object.assign(x, { mx: fullList(x.z).map((y) => ({ m: y.m, f: effFn(x.z, y.m) })).filter((y) => y.f) }));
}
// ---- how a pan goes (same timing as Pan speed) ----
const autoPan = () => PROG().play === "auto";
const effL = (t, st) => Math.max(1, t.Luck * (autoPan() && st.shEn !== "Mastered" ? 2 / 3 : 1));
const digsOf = (t) => Math.min(Math.ceil(Math.max(1, t.Capacity)), Math.ceil(Math.max(1, t.Capacity) / Math.max(1e-9, t["Dig Strength"])));
const shakesOf = (t) => Math.min(Math.ceil(Math.max(1, t.Capacity)), Math.ceil(Math.max(1, t.Capacity) / Math.max(1e-9, t["Shake Strength"])));
const panTime = (t) => digsOf(t) * 143.9 * Math.pow(Math.max(1, t["Dig Speed"]), -0.9324) + shakesOf(t) / (23.514 * Math.max(1, t["Shake Speed"]) / (442.88 + Math.max(1, t["Shake Speed"]))) + 1.15;
// what modifiers add to an average mineral's price, from the measured findings (same model as Modifier odds):
// the chance of any modifier at your Modifier Boost, which modifier it is (several rolls keeping the rarest, more with
// boost and luck), and each modifier's sell multiplier (src/data/modInfo.js)
const MODW = [["Perfect", 0.0001], ["Lunar", 0.00025], ["Mutated", 0.001], ["Cosmic", 0.005], ["Iridescent", 0.02], ["Irradiated", 0.1], ["Scorching", 0.25], ["Glowing", 0.5], ["Pure", 0.8], ["Shiny", 1]];
const MOD_MIX = [0.313, 0.127, 0.559], MOD_PART = 0.172;
const MPRICE = Object.fromEntries((P.modInfo || []).map((m) => [m[0], m[1]]));
const modStrength = (mbx, luck) => Math.max(1, 11.662 * Math.pow(Math.max(0, +mbx || 0), 0.838) + 1.96352 * Math.max(0, +luck || 0) / 1000);
function modShares(mb, luck) {
  const list = MODW.filter(([k]) => S.night || k !== "Lunar"), tot = list.reduce((a, x) => a + x[1], 0);
  const f = (N) => { let a = 0; const o = {}; list.forEach(([k, w]) => { const p = w / tot; o[k] = Math.pow(1 - a, N) - Math.pow(Math.max(0, 1 - a - p), N); a += p; }); return o; };
  const L = modStrength(Math.max(1, mb) / 100, luck), parts = [f(1), f(Math.max(1, L * MOD_PART)), f(L)], sh = {};
  list.forEach(([k]) => (sh[k] = MOD_MIX[0] * parts[0][k] + MOD_MIX[1] * parts[1][k] + MOD_MIX[2] * parts[2][k]));
  return sh;
}
// average price multiplier of one mineral: unmodified ones at ×1, modified ones at their modifier's multiplier
const modVal = (mb, luck) => { const q = ptAnyMod(mb), sh = modShares(mb, luck || 0); const avg = Object.entries(sh).reduce((a, [k, p]) => a + p * (MPRICE[k] || 1), 0); return 1 - q + q * avg; };
// weight model, kept per capacity step (it's slow to build)
const WTC = {};
const wt = (cap) => { const k = Math.round(Math.max(1, cap) / 50) * 50; return WTC[k] || (WTC[k] = wtModel(k)); };
// a rate per minute, readable when it's small: "1 every 2 h"
const rateFmt = (v) => { if (!(v > 1e-9)) return "Out of reach"; if (v >= 0.1) return fmt(v, v < 10 ? 2 : 0); const m = 1 / v; return "1 every " + (m < 90 ? fmt(m, 0) + " min" : m < 60 * 48 ? fmt(m / 60, 1) + " h" : fmt(m / 1440, 1) + " days"); };
const price = (m) => parseFloat(String(m.v || "0").replace(/,/g, "")) || 0;

// ---- the goal as a score (bigger is better) and its readable value ----
function goalFns() {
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
  // best zone: every zone you've unlocked and your shovel can dig, the richest mix at the build's luck (kept per luck step)
  const useBest = S.bestZone !== false && (S.goal === "money" || S.goal === "persell");
  const BZ = useBest ? bestZones() : [];
  const BZC = {};
  const zoneFor = (t, st) => {
    if (!useBest) return { z: Z, v: mixVal(mix, Z, effL(t, st)) };
    const L = effL(t, st), tough = +t.Toughness || 0, key = Math.round(Math.log(L) * 40) + "|" + tough;
    if (BZC[key]) return BZC[key];
    let b = { z: "", v: 0 };
    BZ.forEach((x) => { if (x.t > tough) return; const v = mixVal(x.mx, x.z, L); if (v > b.v) b = { z: x.z, v }; });
    return (BZC[key] = b);
  };
  const common = (t) => (1 + t["Size Boost"] / 100) * wt(t.Capacity).mean * modVal(t["Modifier Boost"], t.Luck) * (1 + t["Sell Boost"] / 100);
  // the average value of one mineral you sell
  const perMineral = (t, st) => zoneFor(t, st).v * common(t);
  const moneyPerPan = (t, st) => panItems(t.Capacity) * perMineral(t, st);
  const kg = +S.kg || 0;
  const reach = (t) => { if (!m || !kg) return 1; const k = kg / Math.max(1e-9, (m.bw || 1) * (1 + t["Size Boost"] / 100) * zs); return wt(t.Capacity).sf(k) + 1e-12 * (1 + t["Size Boost"] / 100); };
  const perMin = (t) => 60 / panTime(t);
  const rarePM = (t, st) => effL(t, st) * panItems(t.Capacity) * perMin(t);
  // one tap with a little spare: up to 5% better for 10% spare Dig Strength, so a low roll or a lost buff still one-digs
  const spare = (t) => 1 + 0.05 * Math.min(1, Math.max(0, (t["Dig Strength"] - t.Capacity) / Math.max(1, 0.1 * t.Capacity)));
  // museum hunting: the target at its full-boost weight
  const mkg = m ? (m.n === "Sandsteel" ? 150 : 200) * (m.bw || 0) : 0;
  // the chance a find is at least w kg; a whisker more for more Size Boost, so an out-of-reach weight still pulls towards it
  const reachKg = (t, w) => { if (!m || !w) return 1; const k = w / Math.max(1e-9, (m.bw || 1) * (1 + t["Size Boost"] / 100) * zs); return wt(t.Capacity).sf(k) + 1e-12 * (1 + t["Size Boost"] / 100); };
  // Dredge Master: each request in its best zone for the build
  const DR = (S.dr || []).map((d) => ({ m: MINS.find((x) => x.n === d.n), c: Math.max(1, +d.c || 1) })).filter((d) => d.m).map((d) => ({ ...d, zs: zonesOf(d.m).map((z) => ({ z, f: effFn(z, d.m) })).filter((x) => x.f) })).filter((d) => d.zs.length);
  const drBest = (d, t, st) => { const L = effL(t, st); let b = null; d.zs.forEach((x) => { const r = x.f(L) * panItems(t.Capacity) * perMin(t); if (!b || r > b.r) b = { z: x.z, r }; }); return b; };
  const needsCap = (d) => { const L = 1e6; return d.zs.some((x) => { const hi = x.f(L); return CAPS.some((c) => c <= 100000 && x.f(c * CAP_EFF) > hi * 1.05); }); };
  const drMin = (t, st) => DR.reduce((a, d) => a + d.c / Math.max(1e-12, drBest(d, t, st).r), 0);
  const timeFmt = (mins) => (!isFinite(mins) ? "-" : mins < 1 ? fmt(mins * 60, 0) + " s" : mins < 90 ? fmt(mins, mins < 10 ? 1 : 0) + " min" : mins < 60 * 48 ? fmt(mins / 60, 1) + " h" : fmt(mins / 1440, 1) + " days");
  const F = {
    onetap: ef ? { val: (t, st) => each(effL(t, st)).p * panItems(t.Capacity) * perMin(t) * spare(t), lab: `${m.n} per minute`, fmt: rateFmt } : { val: (t, st) => rarePM(t, st) * spare(t), lab: "Rare finds score per minute", fmt: (v) => fmt(v, 0) },
    // capped: luck up to the target counts a lot, past it nothing, so the rest goes into minerals per pan and pan speed
    dredge: S.drMode === "capped" ? { val: (t, st) => Math.pow(Math.min(1, effL(t, st) / Math.max(1, +S.drLuck || 75000)), 6) * panItems(t.Capacity) * perMin(t), lab: `Minerals per minute at ${fmt(+S.drLuck || 75000, 0)} luck`, fmt: (v) => fmt(v, 1) } : { val: rarePM, lab: "Rare finds score per minute", fmt: (v) => fmt(v, 0) },
    tomb: ef ? { val: (t, st) => 1 - Math.pow(1 - each(effL(t, st)).p, panItems(t.Capacity)), lab: `${m.n} chance per pan`, fmt: (v) => (v >= 0.01 ? fmt(v * 100, 1) + "%" : "1 in " + fmt(1 / Math.max(1e-12, v), 0)) } : { val: (t, st) => effL(t, st) * panItems(t.Capacity), lab: "Rare finds per pan", fmt: (v) => fmt(v, 0) },
    persell: { val: (t, st) => perMineral(t, st), lab: "Average value per mineral sold", fmt: (v) => "$" + fmt(v, 0) },
    money: { val: (t, st) => moneyPerPan(t, st), lab: "Money per pan (estimate)", fmt: (v) => "$" + fmt(v, 0) },
    sell: { val: (t, st) => (1 + t["Sell Boost"] / 100) * Math.pow(effL(t, st), 0.001), lab: "Sell multiplier", fmt: (v) => "×" + fmt(v, 2) },
    // Modifier Boost counts most (squared), Size Boost half as much as normal (square root)
    hybrid: { val: (t, st) => rarePM(t, st) * Math.sqrt(1 + t["Size Boost"] / 100) * Math.pow(modVal(t["Modifier Boost"], t.Luck), 2), lab: "Hybrid score", fmt: (v) => fmt(v, 0) },
    size: m && kg && ef ? { val: (t, st) => each(effL(t, st)).p * panItems(t.Capacity) * reach(t) * perMin(t), lab: `${m.n} at ${fmt(kg, 1)} kg+ per minute`, fmt: rateFmt } : { val: (t, st) => (1 + t["Size Boost"] / 100) * wt(t.Capacity).mean * Math.pow(effL(t, st), 0.01), lab: "Average size score", fmt: (v) => fmt(v, 2) },
    items: ef ? { val: (t, st) => each(effL(t, st)).p * panItems(t.Capacity) * perMin(t), lab: `${m.n} per minute`, fmt: rateFmt } : { val: (t) => panItems(t.Capacity) * perMin(t), lab: "Minerals per minute", fmt: (v) => fmt(v, 1) },
    custom: { val: (t, st) => Math.exp(Object.entries(S.w).reduce((a, [s, w]) => a + (w > 0 ? w * Math.log(1 + Math.max(0, s === "Minerals per minute" ? panItems(t.Capacity) * perMin(t) : s === "Rare finds per minute" ? rarePM(t, st) / 1e6 : +t[s] || 0)) : 0), 0)), lab: "Custom score", fmt: (v) => fmt(lg(v), 2) },
  };
  const g = F[S.goal] || F.onetap;
  return { g, each: ef ? each : null, m, Z, perMin, digsOf, shakesOf, moneyPerPan, reach, mixN: useBest ? BZ.length : mix.length, perMineral, zoneFor, useBest, DR, drBest, mkg, timeFmt, needsCap };
}

// ---- buffs: Always counts in the normal stats, Sometimes gets a second set, Never stays off ----
const BUFF_B = [["luckTotem", "Luck Totem", "+1× luck"], ["strTotem", "Strength Totem", "+1× dig and shake strength"], ["lumTotem", "Luminant Totem", "+0.5× capacity, +50% speed"], ["friendTotem", "Friendship Totem", "luck from players nearby"], ["daily", "Daily login luck", "2× luck"], ["dailyStr", "Daily login strength", "2× dig strength"], ["meteor", "Meteor Shower", "×2 luck"], ["weather", "Weather event", "×1.5 luck"]];
const potList = () => (X2.potions || []).map((p) => [p.n, p.fx]);
// potions you buy with money (their cost is in $), as one row
const MONEY_POTS = (X2.potions || []).filter((p) => /^\$/.test(String(p.cost || "").trim())).map((p) => p.n);
let CONSL = [];
const buffRows = () => {
  const showAll = !!S.allPots;
  const pots = potList().filter(([n]) => showAll || MONEY_POTS.includes(n) || ptInv.status("item", n) === "own" || ptInv.status("item", n) === "want" || (S.buffs["pot:" + n] && S.buffs["pot:" + n] !== "never"));
  return BUFF_B.map(([k, n, fx]) => ({ k, n, fx, grp: "Totems, daily and events" }))
    .concat(pots.map(([n, fx]) => ({ k: "pot:" + n, n, fx, grp: "Potions" })))
    .concat(CONSL.map((c) => ({ k: "cons:" + c.n, n: c.n, fx: c.fx, grp: "Relics" })));
};
const bState = (k) => S.buffs[k] || "never";
function buffSet(scn) {
  const on = (k) => bState(k) === "always" || (scn === "both" && bState(k) === "some");
  const b = {}; BUFF_B.forEach(([k]) => { if (k !== "friendTotem") b[k] = on(k); });
  return {
    b, n: { friendTotem: on("friendTotem") ? 0 : -1 },
    pots: potList().map(([n]) => n).filter((n) => on("pot:" + n)),
    cons: CONSL.map((c) => c.n).filter((n) => on("cons:" + n)),
  };
}
const someOn = () => Object.entries(S.buffs).some(([k, v]) => v === "some" && (BUFF_B.some((x) => x[0] === k) || k.startsWith("pot:") || k.startsWith("cons:")));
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
function canMakeNow(n) { if (unowned("item", n)) return false; const e = EQB[n]; return !!e && !e.ev && S.craft && ptInv.status("item", n) !== "skip" && (!ptNeedsBp(e) || ptInv.bp(n) === true); }
function owns(n) { if (unowned("item", n)) return false; return ptInv.status("item", n) === "own" || (S.curOwned && curNames().has(n)); }
function ownsEn(n) { if (unowned("en", n)) return false; return ptInv.status("en", n) === "own" || (n === "Mastered" && S.mastered) || (S.curOwned && CUR && (CUR.panEn === n || CUR.shEn === n)); }
// areas of What I have with nothing selected count as nothing unlocked (and the results say so)
const TRINKETS = (X2.trinkets || []).map((t) => t.n);
const ENCHANTS = [...((P.ench || {}).pan || []), ...((P.ench || {}).shovel || [])].map((x) => x.n);
function emptyAreas() {
  const o = ptInv.load(), out = [];
  if (!PROG(o).top) out.push("Furthest area unlocked (only the first area counts)");
  if (!(o.bp || []).length) out.push("Blueprints (equipment that needs one counts as not unlocked)");
  if (!RUNES.some((r) => ptInv.status("item", r, o))) out.push("Runes");
  if (!TRINKETS.some((r) => ptInv.status("item", r, o))) out.push("Trinkets");
  if (!ENCHANTS.some((r) => ptInv.status("en", r, o))) out.push("Enchants");
  if (![...P.gear.pans, ...P.gear.shovels].some((g) => ptInv.status("item", g.name, o))) out.push("Pans and shovels");
  if (!P.mins.some((m) => ptInv.status("min", m.n, o))) out.push("Museum minerals (none counted as owned)");
  return out;
}
// may a new one be got, with the grind budget and limits?
function canGet(n) {
  const st = ptInv.status("item", n);
  if (st === "skip") return false;
  if (st === "want") return true;
  const e = EQB[n];
  if (e) return !e.ev && S.craft;
  const g = GEARB[n];
  if (g) {
    const top = PROG().top || REG[0];
    return !(regIdx(g.location) > regIdx(top) && regIdx(g.location) >= 0);
  }
  if (RUNES.includes(n)) return RUNES.some((r) => ptInv.status("item", r)) && st !== "";
  if (TRINKETS.includes(n)) return TRINKETS.some((r) => ptInv.status("item", r)) && st !== "";
  return st !== "";
}
const canGetEn = (n) => { const st = ptInv.status("en", n); return st === "want" || st === "own"; };

const MUS_R = ["Common", "Uncommon", "Rare", "Epic", "Legendary", "Mythic", "Exotic"];
const MINB = Object.fromEntries(P.mins.map((m) => [m.n, m]));
const ownsMin = (n) => !unowned("min", n) && ptInv.status("min", n) === "own" || (S.curOwned && CUR && Object.values(CUR.museumBoardCur || {}).flat().some((x) => x && x.m === n));
const canGetMin = (n) => ptInv.status("min", n) !== "skip" && (ownsMin(n) || ptInv.status("min", n) === "want" || MUS_R.indexOf((MINB[n] || {}).r) <= MUS_R.indexOf(S.musMax));
// the museum you can fill with what you own: your minerals with their modifier (or none if not known)
function ownedPairs() {
  const o = ptInv.load(), R = {};
  ["Exotic", "Mythic", "Legendary", "Epic", "Rare", "Uncommon", "Common"].forEach((r) => (R[r] = []));
  P.mins.forEach((m) => {
    if (!m.mu || !m.mu.b || !R[m.r]) return;
    if (ptInv.status("min", m.n, o) === "own" && !unowned("min", m.n)) R[m.r].push({ m: m.n, u: "None" });
  });
  if (S.curOwned && CUR) Object.entries(CUR.museumBoardCur || {}).forEach(([r, arr]) => (arr || []).forEach((x) => { if (x && x.m && x.m !== "Any" && !unowned("min", x.m) && R[r] && !R[r].some((p) => p.m === x.m && p.u === (x.u || "None"))) R[r].push({ m: x.m, u: x.u || "None" }); }));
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
const copiesOf = (n) => { const d = null; const inSetup = S.curOwned && CUR ? Object.values(CUR.slots || {}).filter((x) => x && x.n === n).length : 0; return Math.max(d && d.c ? +d.c : 1, inSetup); };

// the search setup for one scenario
function cfg(kind, scn) {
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
  const lock = { slots: {} };
  Object.entries(S.locks || {}).forEach(([k, v]) => { if (!v) return; if (k.startsWith("slot:")) lock.slots[k.slice(5)] = true; else lock[k] = true; });
  const allowRune = (r) => owns(r) || (!owned && ptInv.status("item", r) === "want");
  return {
    buffs: buffSet(scn), perfect, streak: perfect && S.streak, sun: S.sun, nomad: S.nomad, trkMax: S.trkMax, night: S.night,
    avail: owned ? (n) => owns(n) || canMakeNow(n) : (n) => owns(n) || canGet(n),
    availEn: owned ? ownsEn : (n) => ownsEn(n) || canGetEn(n),
    detail: (n) => (owns(n) ? detailOf(n) : null),
    countOf: (n) => (owns(n) ? copiesOf(n) : 0),
    canNew: owned ? canMakeNow : canGet,
    reforge: S.reforge,
    newRoll: { l: "5", q: 50 },
    muts: S.muts.length ? S.muts : ["None"],
    ringSlots: +prog.rings || 8,
    runeSlots: Math.max(0, +prog.runes ?? 5),
    runes: RUNES.filter(allowRune),
    lock,
    museum: true,
    musPairs: owned ? ownedPairs() : null,
    musAvail: owned ? null : canGetMin,
    reqs, useful, musUseful: useful.filter((k) => k !== "Dig Speed" && k !== "Shake Speed"),
    skip: ptSkipSet(),
    restarts: S.goal === "dredge" ? (owned ? 5 : 10) : owned ? 3 : 5,
  };
}
const RUNES_MARKED = () => RUNES.some((r) => ptInv.status("item", r));

// ---- form ----
function drawForm() {
  $("goal").innerHTML = GOALS.map(([k, l]) => `<button type="button" class="chip" data-g="${k}" aria-pressed="${S.goal === k}">${l}</button>`).join("");
  $("goalTxt").textContent = (GOALS.find((g) => g[0] === S.goal) || GOALS[0])[2];
  $("custom").hidden = false;
  $("wHint").textContent = S.goal === "custom" ? "How much each stat matters, 0 to 5. Doubling a stat on weight 2 counts twice as much as on weight 1." : "Roughly what this preset weighs. Move a slider to make your own: it switches to Custom, starting from these.";
  $("kgFld").hidden = S.goal !== "size";
  $("minFld").hidden = S.goal === "sell" || S.goal === "custom" || S.goal === "dredge";
  $("drRow").hidden = S.goal !== "dredge";
  $("drMode").innerHTML = [["capped", "Capped luck loadout"], ["uncapped", "Uncapped loadout"]].map(([k, l]) => `<button type="button" class="chip" data-drm="${k}" aria-pressed="${S.drMode === k}">${l}</button>`).join("");
  $("drLuckFld").hidden = S.drMode !== "capped";
  if (document.activeElement !== $("drLuck")) $("drLuck").value = S.drLuck;
  { const f = S.goal === "dredge" ? goalFns() : null; $("drWhich").innerHTML = f && f.DR.length ? f.DR.map((d) => `<span class="tg">${esc(d.m.n)}: ${f.needsCap(d) ? "capped" : "uncapped"}</span>`).join(" ") : ""; }
  const mm = minObj();
  $("musKg").textContent = "";
  (S.dr || []).forEach((d, i) => { const q = $("dq" + i), c = $("dc" + i); if (q && document.activeElement !== q) q.value = d.n || ""; if (c && document.activeElement !== c) c.value = d.c || 1; });
  $("bzFld").hidden = !(S.goal === "money" || S.goal === "persell");
  $("bestZone").checked = S.bestZone !== false;
  $("capFld").hidden = !["onetap", "items", "size", "tomb"].includes(S.goal);
  $("minWhy").textContent = S.goal === "money" ? "Not needed: money uses the zone's whole mix." : "With a target, extra luck is only worth what it adds to that mineral's odds (too much can even push you past it).";
  $("mq").value = S.min; $("kg").value = S.kg; $("useCap").checked = !!S.useCap;
  const p = PROG();
  $("farm").innerHTML = `<option value="">Not set</option>` + LOCS.map((l) => `<option${p.farm === l.n ? " selected" : ""}>${esc(l.n)}</option>`).join("");
  $("top").innerHTML = `<option value="">Not set (first area only)</option>` + REG.map((r) => `<option${p.top === r ? " selected" : ""}>${esc(r)}</option>`).join("");
  $("rings").innerHTML = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => `<option${+p.rings === n ? " selected" : ""}>${n}</option>`).join("");
  $("runeN").innerHTML = [0, 1, 2, 3, 4, 5].map((n) => `<option${+p.runes === n ? " selected" : ""}>${n}</option>`).join("");
  $("play").value = p.play === "auto" ? "auto" : "manual";
  ["perfect", "streak", "mastered", "trkMax", "sun", "nomad", "night", "curOwned", "craft", "reforge", "rOneTap", "rNoStr", "rTough", "rRings", "pCheap"].forEach((k) => ($(k).checked = !!S[k]));
  $("perfectFld").hidden = p.play === "auto"; $("masteredFld").hidden = p.play !== "auto"; $("streak").disabled = p.play === "auto" || !S.perfect;
  if (S.goal === "onetap") { $("rOneTap").checked = true; $("rOneTap").disabled = true; } else $("rOneTap").disabled = false;
  const Z = zoneInfo().z;
  $("toughTxt").textContent = Z ? `${Z} needs Toughness ${toughOf(Z) || "-"}` : "Set the zone you farm first";
  // budget
  const BUD = [["owned", "Only what I own"], ["few", "A few upgrades"], ["long", "Long-term target"]];
  $("budget").innerHTML = BUD.map(([k, l]) => `<button type="button" class="chip" data-bud="${k}" aria-pressed="${S.budget === k}">${l}</button>`).join("");
  $("budgetTxt").textContent = S.budget === "owned" ? "Just the best way to use what you have." : S.budget === "few" ? "The best build with what you have, plus the few upgrades that help most." : "The best build you could work towards, and the order to get there.";
  $("budgetN").hidden = S.budget !== "few";
  $("nUp").innerHTML = [1, 2, 3, 4, 5, 6, 8, 10].map((n) => `<option${+S.nUp === n ? " selected" : ""}>${n}</option>`).join("");
  $("musMax").innerHTML = MUS_R.slice().reverse().map((r) => `<option${S.musMax === r ? " selected" : ""}>${r}</option>`).join("");
  $("muts").innerHTML = MUTN.map((m) => `<button type="button" class="chip" data-m="${m}" aria-pressed="${S.muts.includes(m)}">${m}</button>`).join("");
  drawBuffs();
  // rules
  $("must").innerHTML = (S.must || []).map((n) => `<button type="button" class="chip" data-unmust="${esc(n)}" aria-label="Remove ${esc(n)}">${esc(n)} ×</button>`).join("") || '<span class="hint">Nothing yet</span>';
  drawLocks();
  $("lims").innerHTML = (S.lims || []).map((l, i) => `<div class="limr"><select data-ls="${i}" aria-label="Stat">${WSTATS.map((s) => `<option${l.s === s ? " selected" : ""}>${s}</option>`).join("")}</select><input type="number" data-lmin="${i}" value="${l.min ?? ""}" placeholder="min" aria-label="Minimum"><input type="number" data-lmax="${i}" value="${l.max ?? ""}" placeholder="max" aria-label="Maximum"><button type="button" class="lnk" data-ldel="${i}">Remove</button></div>`).join("");
  $("pSome").value = S.pSome;
  $("pSomeTxt").textContent = +S.pSome > 0 ? `Occasional buffs count ${Math.round(S.pSome * 100)}% in the ranking.` : "Only buffs you keep up always count. Builds that need occasional buffs are shown separately.";
  drawHave();
  drawW();
}
function drawBuffs() {
  const rows = buffRows();
  let last = "";
  // the two totems first; everything else folded away
  const rowHTML = (r) => {
    const st = bState(r.k);
    return `<div class="brow"><span class="bnm"><b>${esc(r.n)}</b><small>${esc(r.fx || "")}</small></span><span class="iseg" role="group" aria-label="${esc(r.n)}">${[["always", "Always"], ["some", "Sometimes"], ["never", "Never"]].map(([v, l]) => `<button type="button" data-bk="${esc(r.k)}" data-bv="${v}" aria-pressed="${st === v}">${l}</button>`).join("")}</span></div>`;
  };
  const top = rows.filter((r) => r.k === "luckTotem" || r.k === "strTotem");
  // the money potions, set all at once
  const mpSt = MONEY_POTS.map((n) => bState("pot:" + n));
  const mpAll = mpSt.every((x) => x === mpSt[0]) ? mpSt[0] : "";
  const mpRow = `<div class="brow mprow"><span class="bnm" title="${esc(MONEY_POTS.join(", "))}"><b>Money potions</b><small>All ${MONEY_POTS.length} potions you buy with $ (set one by one under More buffs)</small></span><span class="iseg" role="group" aria-label="Money potions">${[["always", "Always"], ["some", "Sometimes"], ["never", "Never"]].map(([v, l]) => `<button type="button" data-mpot="${v}" aria-pressed="${mpAll === v}">${l}</button>`).join("")}</span></div>`;
  const rest = rows.filter((r) => !top.includes(r));
  const restOn = rest.filter((r) => bState(r.k) !== "never").length;
  const open = $("moreBuffs") ? $("moreBuffs").open : false;
  $("buffs").innerHTML = top.map(rowHTML).join("") + mpRow + `<details id="moreBuffs"${open ? " open" : ""}><summary>More buffs: other totems, daily login, events, potions and relics${restOn ? ` <span class="hint">(${restOn} on)</span>` : ""}</summary>` + rest.map((r) => {
    const h = r.grp !== last ? `<div class="bgh">${esc(r.grp)}${r.grp === "Potions" ? ` <button type="button" class="lnk" id="allPots">${S.allPots ? "Only mine" : "Show all potions"}</button>` : ""}</div>` : "";
    last = r.grp;
    return h + rowHTML(r);
  }).join("") + "</details>";
}
function drawHave() {
  const c = ptInv.counts(), p = PROG();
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
  hybrid: { "Rare finds per minute": 1, "Modifier Boost": 2, "Size Boost": 0.5 },
  size: { "Size Boost": 5, Luck: 0.1 },
  items: { "Minerals per minute": 5 },
  dredge: { "Minerals per minute": 3, Luck: 1, Capacity: 1, "Dig Strength": 1 },
  tomb: { Luck: 1, Capacity: 0.6 },
};
const curW = () => (S.goal === "custom" ? S.w : PRESET_W[S.goal] || {});
function drawW(skip) { const W = curW(); WSTATS.concat(WDER).forEach((s) => { const v = r1(W[s]); document.querySelectorAll(`[data-w="${s}"]`).forEach((i) => { if (i !== skip) i.value = i.type === "number" ? v.toFixed(1) : v; }); document.querySelector(`[data-row="${s}"]`).classList.toggle("off", !(v > 0)); }); }
$("weights").addEventListener("input", (e) => {
  const t = e.target.closest("[data-w]"); if (!t) return;
  // a preset becomes Custom, starting from its weights (One-tap keeps its one-dig rule)
  if (S.goal !== "custom") { if (S.goal === "onetap") S.rOneTap = true; S.w = Object.assign({}, curW()); S.goal = "custom"; S.w[t.dataset.w] = r1(t.value); save(); drawForm(); return; }
  S.w[t.dataset.w] = r1(t.value); save(); drawW(t);
});

makeAC({ inp: $("mq"), free: true, items: MINS.map((m) => ({ n: m.n, tag: m.r, ic: m.ic, col: rc(m.r) })), icon: () => { const m = minObj(); return m && m.ic; }, pick: (x) => { S.min = x.n; save(); drawForm(); } });
// Dredge Master: which loadout, and the luck to reach
document.addEventListener("click", (e) => { const b = e.target.closest("[data-drm]"); if (b) { S.drMode = b.dataset.drm; save(); drawForm(); } });
$("drLuck").addEventListener("change", () => { S.drLuck = Math.max(1, +$("drLuck").value || 75000); save(); drawForm(); });
// Dredge Master: three requests
[0, 1, 2].forEach((i) => {
  makeAC({ inp: $("dq" + i), free: true, items: MINS.map((m) => ({ n: m.n, tag: m.r, ic: m.ic, col: rc(m.r) })), icon: () => { const m = MINS.find((x) => x.n === (S.dr[i] || {}).n); return m && m.ic; }, pick: (x) => { S.dr[i] = Object.assign({ c: 1 }, S.dr[i], { n: x.n }); save(); drawForm(); } });
  $("dq" + i).addEventListener("change", () => setTimeout(drawForm, 0));
  $("dq" + i).addEventListener("change", () => { if (!$("dq" + i).value.trim()) { S.dr[i] = { n: "", c: 1 }; save(); } });
  $("dc" + i).addEventListener("change", () => { S.dr[i] = Object.assign({ n: "" }, S.dr[i], { c: Math.max(1, +$("dc" + i).value || 1) }); save(); });
});
$("mq").addEventListener("change", () => { if (!$("mq").value.trim()) { S.min = ""; save(); drawForm(); } });
makeAC({ inp: $("mustQ"), items: P.equip.map((x) => ({ n: x.n, tag: x.r + " " + x.slot, ic: P.eimg && P.eimg[x.img], col: rc(x.r) })).concat(P.gear.pans.map((x) => ({ n: x.name, tag: "Pan" })), P.gear.shovels.map((x) => ({ n: x.name, tag: "Shovel" })), (X2.trinkets || []).map((t) => ({ n: t.n, tag: "Trinket" })), RUNES.map((n) => ({ n, tag: "Rune" }))), pick: (x) => { if (!S.must.includes(x.n)) S.must.push(x.n); $("mustQ").value = ""; save(); drawForm(); } });
document.addEventListener("click", (e) => {
  const g = e.target.closest("[data-g]"); if (g) { S.goal = g.dataset.g; save(); drawForm(); return; }
  const bd = e.target.closest("[data-bud]"); if (bd) { S.budget = bd.dataset.bud; save(); drawForm(); return; }
  const m = e.target.closest("[data-m]"); if (m) { const n = m.dataset.m; S.muts = S.muts.includes(n) ? S.muts.filter((x) => x !== n) : S.muts.concat([n]); save(); drawForm(); return; }
  const mp = e.target.closest("[data-mpot]"); if (mp) { MONEY_POTS.forEach((n) => (S.buffs["pot:" + n] = mp.dataset.mpot)); save(); drawBuffs(); return; }
  const b = e.target.closest("[data-bk]"); if (b) { S.buffs[b.dataset.bk] = b.dataset.bv; save(); drawBuffs(); return; }
  if (e.target.closest("#allPots")) { S.allPots = !S.allPots; save(); drawBuffs(); return; }
  const um = e.target.closest("[data-unmust]"); if (um) { S.must = S.must.filter((x) => x !== um.dataset.unmust); save(); drawForm(); return; }
  const lk = e.target.closest("[data-lock]"); if (lk) { S.locks = S.locks || {}; S.locks[lk.dataset.lock] = !S.locks[lk.dataset.lock]; save(); lk.setAttribute("aria-pressed", String(!!S.locks[lk.dataset.lock])); return; }
  const ld = e.target.closest("[data-ldel]"); if (ld) { S.lims.splice(+ld.dataset.ldel, 1); save(); drawForm(); return; }
});
$("limAdd").onclick = () => { S.lims.push({ s: "Luck", min: "", max: "" }); save(); drawForm(); };
$("lims").addEventListener("change", (e) => { const t = e.target; const i = +(t.dataset.ls ?? t.dataset.lmin ?? t.dataset.lmax); if (!S.lims[i]) return; if (t.dataset.ls != null) S.lims[i].s = t.value; if (t.dataset.lmin != null) S.lims[i].min = t.value; if (t.dataset.lmax != null) S.lims[i].max = t.value; save(); });
["perfect", "streak", "mastered", "trkMax", "sun", "nomad", "night", "curOwned", "craft", "reforge", "rOneTap", "rNoStr", "rTough", "rRings", "pCheap", "useCap"].forEach((k) => $(k).addEventListener("change", () => { S[k] = $(k).checked; if (k === "mastered") ptInv.set("en", "Mastered", S.mastered ? "own" : ""); save(); drawForm(); }));
$("bestZone").addEventListener("change", () => { S.bestZone = $("bestZone").checked; save(); });
$("kg").addEventListener("change", () => { S.kg = $("kg").value; save(); });
$("musMax").addEventListener("change", () => { S.musMax = $("musMax").value; save(); });
$("nUp").addEventListener("change", () => { S.nUp = +$("nUp").value; save(); });
$("pSome").addEventListener("input", () => { S.pSome = +$("pSome").value; save(); $("pSomeTxt").textContent = +S.pSome > 0 ? `Occasional buffs count ${Math.round(S.pSome * 100)}% in the ranking.` : "Only buffs you keep up always count. Builds that need occasional buffs are shown separately."; });
[["farm", "farm"], ["top", "top"], ["rings", "rings"], ["runeN", "runes"], ["play", "play"]].forEach(([id, k]) => $(id).addEventListener("change", () => { ptInv.setProg({ [k]: k === "rings" || k === "runes" ? +$(id).value : $(id).value }); drawForm(); }));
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
  const f = S.fold || [];
  STEPS().forEach((sec, i) => {
    const h = sec.querySelector("h2");
    const rb = sec.querySelector("#rulesBox");
    if (rb) { if (!rb.dataset.wired) { rb.dataset.wired = "1"; rb.addEventListener("toggle", () => { S.fold = S.fold || []; S.fold[i] = !rb.open; save(); drawFoldBtn(); }); } rb.open = !f[i]; return; }
    sec.classList.toggle("folded", !!f[i]);
    h.setAttribute("role", "button");
    h.setAttribute("tabindex", "0");
    h.setAttribute("aria-expanded", String(!f[i]));
  });
  drawFoldBtn();
}
const allFolded = () => STEPS().every((_, i) => (S.fold || [])[i]);
const drawFoldBtn = () => ($("foldAll").textContent = allFolded() ? "Expand all" : "Collapse all");
const toggleStep = (i) => { S.fold = S.fold || []; S.fold[i] = !S.fold[i]; save(); drawFolds(); };
document.addEventListener("click", (e) => { const h = e.target.closest("section.step > h2"); if (!h || e.target.closest("button,a,input,select,label")) return; toggleStep(STEPS().indexOf(h.parentElement)); });
document.addEventListener("keydown", (e) => { const h = e.target.closest && e.target.closest("section.step > h2"); if (h && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); toggleStep(STEPS().indexOf(h.parentElement)); } });
$("foldAll").onclick = () => { const v = !allFolded(); S.fold = STEPS().map(() => v); save(); drawFolds(); };
drawFolds();
