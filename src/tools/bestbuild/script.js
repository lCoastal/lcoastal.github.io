// ---- Build advisor: asks what you want and what you have, finds a build with My setup's own engine (calc/advisor-engine.js) ----
const byId = (id) => document.getElementById(id);
const parentWin = window.parent;
const MUTATION_NAMES = [
  "None",
  "Silver",
  "Gold",
  "Diamond",
  "Granite",
  "Overclocked",
  "Festive",
  "Sunforged",
  "Prismatic",
];
const extraData = gameData.x2 || {};
let pageState = {
  goal: "onetap",
  mod: "Any",
  min: "",
  kg: "",
  bestZone: true,
  drMode: "capped",
  drLuck: 75000,
  capLuck: 50000,
  dr: [
    { n: "", c: 1 },
    { n: "", c: 1 },
    { n: "", c: 1 },
  ],
  useCap: true,
  w: { Luck: 1, Capacity: 0.6 },
  perfect: true,
  streak: true,
  mastered: false,
  trkMax: false,
  sun: true,
  nomad: true,
  night: false,
  curOwned: true,
  pick: false,
  pickK: { tot: true, money: true, other: false, relic: false },
  showCons: true,
  budget: "few",
  nUp: 3,
  musMax: "Exotic",
  craft: true,
  reforge: true,
  stars: "6",
  rollQ: 100,
  muts: ["Sunforged", "Prismatic"],
  ban: [],
  banMod: [],
  onlyMod: "",
  treasured: false,
  buffs: { luckTotem: "some", strTotem: "some" },
  unown: [],
  rOneTap: false,
  rNoStr: false,
  rTough: true,
  rRings: false,
  must: [],
  locks: {},
  lims: [],
  pSome: 0,
  pCheap: false,
};
pageState.simple = true; // the short version of the page
try {
  const sv = localStorage.getItem("pt-advisor");
  if (sv) Object.assign(pageState, JSON.parse(sv));
  else Object.assign(pageState, { budget: "long" });
} catch (e) {}
if (pageState.goal === "museum") pageState.goal = "hybrid";
// counting your own gear is optional: off unless you'd picked a choice that needs it
delete pageState.ticks; // the ticks of the old step-by-step list
if (pageState.gear == null) pageState.gear = pageState.budget === "owned" || pageState.budget === "few";
if (!pageState.gear && pageState.budget !== "all") pageState.budget = "long";
const countWorn = () => !!pageState.gear && pageState.curOwned;
const save = () => {
  try {
    localStorage.setItem("pt-advisor", JSON.stringify(pageState));
  } catch (e) {}
};
// Some goals got a new score: slider changes saved against the old one no longer mean the same, so they start over once
if (pageState.hybV !== 3) {
  if (pageState.adj) ["hybrid", "hybmod", "tombhy", "tomb", "modifier"].forEach((k) => delete pageState.adj[k]);
  pageState.hybV = 3;
  save();
}
// "I'll reforge for a top roll" (6★, 100% quality) is on by default: settings saved before that start with it on once
if (pageState.reforgeV !== 1) {
  pageState.reforge = true;
  pageState.reforgeV = 1;
  save();
}
// stars and roll are their own choice now: "I'll reforge" turned off used to mean 5★ and a 50% roll
if (pageState.rollV !== 1) {
  if (!pageState.reforge) Object.assign(pageState, { stars: "5", rollQ: 50 });
  pageState.rollV = 1;
  save();
}
// the stars and roll a piece counts at when it isn't one you own
const rollPick = () => ({ l: pageState.stars === "5" ? "5" : "6", q: Math.min(100, Math.max(0, +pageState.rollQ || 0)) });
const rollTxt = () => `${rollPick().l}★, ${rollPick().q}% rolls`;
const safeLog = (v) => Math.log(Math.max(1e-300, v));
%%MONEYMODEL%%
const progress = () => ptInv.prog();

// ---- presets: what each goal optimises ----
const GOALS = [
  [
    "onetap",
    "One-tap luck efficiency",
    "Most finds per minute of your target mineral (or of rare minerals, with no target) while every pan still fills in one dig. Luck sets each mineral's chance, capacity how many a pan holds, and pan time counts every dig and shake.",
  ],
  [
    "luckcap",
    "Luck cap",
    "For playing with a luck cap. It gets your luck to the cap and puts everything else into minerals per minute, because luck past the cap does nothing. The luck from a Candy Cane Trinket, Senet Die or Nomad's Compass isn't counted: you don't have it on every pan.",
  ],
  [
    "exotics",
    "Exotics farming",
    "The best chance of an Exotic from each pan: Luck and Capacity come first and speed counts a little, so each pan is better but takes longer than with One-tap luck efficiency.",
  ],
  [
    "money",
    "Money farming",
    "Estimated money per minute: money per pan (how many minerals a pan holds × the zone's mineral mix at your luck × sell value × average size × what modifiers add × Sell Boost) times pans per minute, so a faster build can beat a slightly richer one. Rough, but fair for comparing builds.",
  ],
  [
    "persell",
    "Money per sell",
    "The average value of what you sell: the zone's mineral mix at your luck, times sell value, average size (Size Boost and how your capacity spreads the rolls), the average modifier increase (how often you get one and which) and Sell Boost. Also shows a full backpack's worth.",
  ],
  ["sell", "Sell Boost", "The highest Sell Boost, to put on just before selling ores you already have."],
  [
    "hybrid",
    "Hybrid (luck)",
    "For museum hunting, leaning on luck: rare finds per minute, a high Modifier Boost and finds heavy enough for a good museum boost. Size Boost counts until your finds reach their full museum boost (200× base weight).",
  ],
  [
    "hybmod",
    "Hybrid (modifiers & size)",
    "For museum hunting, leaning on modifiers and weight: the same as Hybrid (luck), but it goes for a much higher Modifier Boost and Size Boost and gives up some luck for them.",
  ],
  [
    "modifier",
    "Modifier Boost",
    "The highest Modifier Boost there is, so more of your finds have a modifier and the rare ones come up more. Rare finds per minute only decide between builds with about the same boost. Voidtorn and Crystalline come from a shovel enchant instead: for those it's the most finds per minute with that enchant.",
  ],
  [
    "size",
    "Maximum size",
    "The biggest minerals. With a target mineral and weight, it scores your chance per minute of a find at least that heavy; otherwise Size Boost.",
  ],
  [
    "items",
    "Items farming",
    "Most minerals per minute, or most of your target mineral per minute (for Dredge Master requests). Luck only counts for a target.",
  ],
  [
    "shards",
    "Farm shards",
    "Meteor Shards: the most pans per minute, times Shard Find, with one dig and one shake per pan when that's possible. How often a pan gives shards isn't known, so this counts every pan as the same chance and picks the bigger pan when speeds are nearly equal. The Frostbound Band is the only piece with Shard Find: it counts if you marked it as owned or wanted in What I have, or with Everything in the game.",
  ],
  [
    "dredge",
    "Dredge Master",
    "Two loadouts for the Dredge Master's requests. Capped: for minerals a luck cap helps, it gets your luck to the target and pours everything else into Dig Strength and Capacity. Uncapped: for the rarer minerals, luck, capacity and speed evenly. Enter the requests and each loadout is built to finish the ones it's for in the least time, in their best zones and with their best luck caps.",
  ],
  [
    "treasure",
    "Treasure hunting",
    "The most treasure chests per minute, from maps you dig up. Treasure Map Chance and the Treasure Hunter shovel enchant count most. A dig finds a map more often the lower your Dig Speed is, down to 10%, so it uses 1★ pieces that lower it, like Venomshank. Near ties go to more luck.",
  ],
  [
    "tomb",
    "Tomb (best per vein)",
    "The most from each vein in the Pharaoh's Tomb: your target mineral's chance per vein, or rare finds per vein with no target. A vein gives 7 pans, 8 with the Ring of Ra. Speed doesn't count, and totems don't either: they can't be placed in there.",
  ],
  [
    "tombhy",
    "Tomb Raider hybrid",
    "Hybrid for the Pharaoh's Tomb: rare finds per vein (7 pans, 8 with the Ring of Ra) with a high Modifier Boost and good museum weight, for Entombed minerals and crafting. Speed doesn't count, and totems don't either: they can't be placed in there. Charge your Nomad's Compass before a run.",
  ],
  [
    "geode",
    "Geode opening",
    "For opening geodes: as much Luck and Size Boost as possible, for rarer and bigger Crystalline minerals. Speed and Capacity don't count. Not for Treasure Chests: luck doesn't change what's in them.",
  ],
  ["walk", "Walk speed", "The most Walk Speed, for getting around the map."],
  ["custom", "Custom", "You set how much each stat matters."],
];
// what a Modifier Boost build can go for: [value, label]. Every panned modifier wants the same thing, the highest Modifier Boost
const HUNT_MODIFIERS = [
  ["Any", "Shiny to Perfect"],
  ["Lunar", "Lunar (night only)"],
  ["Voidtorn", "Voidtorn (Void Touched shovel)"],
  ["Crystalline", "Crystalline (Crystal Touch shovel)"],
];
if (!HUNT_MODIFIERS.some(([k]) => k === pageState.mod)) pageState.mod = "Any";
// Voidtorn and Crystalline come from an enchant at a known rate, whatever your Modifier Boost
const enchantHunt = () => !!MODIFIER_ENCHANTS[pageState.mod];
const nightOn = () => pageState.night || (pageState.goal === "modifier" && pageState.mod === "Lunar");
const GOAL_STATS = {
  modifier: [
    "Modifier Boost",
    "Luck",
    "Capacity",
    "Dig Strength",
    "Dig Speed",
    "Shake Strength",
    "Shake Speed",
  ],
  persell: ["Size Boost", "Modifier Boost", "Sell Boost", "Luck", "Capacity", "Inventory Size"],
  dredge: ["Luck", "Capacity", "Dig Strength", "Dig Speed", "Shake Strength", "Shake Speed"],
  tomb: ["Luck", "Capacity"],
  luckcap: ["Luck", "Capacity", "Dig Strength", "Dig Speed", "Shake Strength", "Shake Speed"],
  exotics: ["Luck", "Capacity", "Dig Strength", "Dig Speed", "Shake Strength", "Shake Speed"],
  tombhy: ["Modifier Boost", "Size Boost", "Luck", "Capacity"],
  geode: ["Luck", "Size Boost"],
  walk: ["Walk Speed"],
  treasure: ["Dig Speed", "Capacity", "Dig Strength", "Shake Strength", "Toughness"],
  onetap: ["Luck", "Capacity", "Dig Strength", "Dig Speed", "Shake Strength", "Shake Speed"],
  money: [
    "Luck",
    "Capacity",
    "Dig Strength",
    "Dig Speed",
    "Shake Strength",
    "Shake Speed",
    "Size Boost",
    "Modifier Boost",
    "Sell Boost",
  ],
  sell: ["Sell Boost"],
  shards: ["Dig Speed", "Shake Speed", "Shake Strength", "Dig Strength", "Capacity"],
  hybrid: [
    "Modifier Boost",
    "Size Boost",
    "Luck",
    "Capacity",
    "Dig Strength",
    "Dig Speed",
    "Shake Strength",
    "Shake Speed",
  ],
  hybmod: [
    "Modifier Boost",
    "Size Boost",
    "Luck",
    "Capacity",
    "Dig Strength",
    "Dig Speed",
    "Shake Strength",
    "Shake Speed",
  ],
  size: ["Size Boost", "Luck", "Capacity", "Dig Strength", "Dig Speed", "Shake Strength", "Shake Speed"],
  items: ["Capacity", "Dig Strength", "Dig Speed", "Shake Strength", "Shake Speed", "Luck"],
};
const WEIGHT_STATS = [
  "Luck",
  "Capacity",
  "Size Boost",
  "Modifier Boost",
  "Sell Boost",
  "Dig Strength",
  "Dig Speed",
  "Shake Strength",
  "Shake Speed",
  "Walk Speed",
  "Inventory Size",
  "Toughness",
];
const DERIVED_WEIGHTS = ["Minerals per minute", "Rare finds per minute"];
// the stats with a weight above 0 (per-minute weights stand for the stats behind them)
const PER_MINUTE_STATS = ["Luck", "Capacity", "Dig Strength", "Shake Strength", "Dig Speed", "Shake Speed"];
const statsOfWeights = (ws) => [
  ...new Set(ws.flatMap((s) => (DERIVED_WEIGHTS.includes(s) ? PER_MINUTE_STATS : [s]))),
];
// stats a preset was leaned towards with its sliders
const leanStats = () => {
  const a = pageState.goal !== "custom" && pageState.adj && pageState.adj[pageState.goal];
  return a && a.w && a.base
    ? statsOfWeights(Object.keys(a.w).filter((k) => roundWeight(a.w[k]) > roundWeight(a.base[k])))
    : [];
};
const usefulOf = () =>
  pageState.goal === "custom"
    ? statsOfWeights(
        Object.keys(pageState.w)
          .filter((s) => pageState.w[s] > 0)
          .sort((a, b) => pageState.w[b] - pageState.w[a]),
      )
    : [
        ...new Set(
          GOAL_STATS[pageState.goal]
            .filter((k) => k !== "Luck" || pageState.goal !== "items" || pageState.min)
            .concat(leanStats()),
        ),
      ];

// ---- drop model (same as Luck odds / Best luck cap) ----
// (a luck cap build is for everything you pan, so it has no target)
const targetMineral = () =>
  (pageState.goal !== "luckcap" && MINS.find((m) => m.n === pageState.min)) || null;
function zoneInfo() {
  const farm = farmZone(),
    m = targetMineral(),
    auto = farm || autoZone();
  // walk speed is the same everywhere: only a zone you picked counts, for its Toughness
  if (pageState.goal === "walk") return { z: farm, note: "" };
  if (m) {
    const all = zonesOf(m),
      can = all.filter(reached),
      zs = can.length ? can : all;
    if (farm && all.includes(farm)) return { z: farm, note: "" };
    const best =
      zs
        .slice()
        .sort(
          (a, b) => (effectiveShare(b, m) || (() => 0))(1000) - (effectiveShare(a, m) || (() => 0))(1000),
        )[0] || "";
    if (!can.length)
      return {
        z: best,
        note: `${m.n} doesn't drop in any zone up to your last one. This uses ${best || "no zone"}.`,
      };
    return {
      z: best,
      note: farm
        ? `${m.n} doesn't drop in ${farm}, so this uses ${best}, where it drops most.`
        : `This uses ${best}, where ${m.n} drops most.`,
    };
  }
  if (pageState.bestZone !== false && (pageState.goal === "money" || pageState.goal === "persell"))
    return { z: auto, note: "" };
  return {
    z: auto,
    note: farm || tombGoal()
      ? ""
      : auto
        ? `You didn't pick a zone to farm, so this uses ${auto}.`
        : "No farming zone set: zone-based numbers are left out.",
  };
}

// every zone you could farm: unlocked (up to your last zone; the first area only when that's not set), with its Toughness
const zoneRegion = (z) => {
  const l = LOCS.find((x) => x.n === z || x.n === baseLoc(z));
  return l ? l.rg : "";
};
const lastIdx = () => {
  const i = ptLastIdx();
  return i >= 0 ? i : pageState.budget === "all" ? ptAreas().length - 1 : 0;
};
const reached = (z) => {
  const r = zoneRegion(z);
  if (!r) return true;
  const i = ptAreas().indexOf(r);
  return i >= 0 && i <= lastIdx();
};
// no zone picked: the first zone of your last area (the Tomb has limited pans, so the area before it)
// the same when no area is picked either, for "Anything in the game": the newest area counts (Tempered depends on how hard the zone is)
const autoZone = () => (ptLastIdx() < 0 ? "" : newestZone());
const newestZone = () => {
  const A = ptAreas(),
    i = A[lastIdx()] === "Pharaoh's Tomb" ? lastIdx() - 1 : lastIdx();
  const l = LOCS.find((x) => x.rg === A[i]);
  return l ? l.n : "";
};
// the zone you farm, if you can be there (limited-time zones always count)
const farmZone = () => {
  const f = progress().farm;
  return f && (reached(f) || ptAreas().indexOf(zoneRegion(f)) < 0) ? f : "";
};
function bestZones() {
  return Object.keys(LOCATION_DROPS)
    .filter((z) => fullList(z).length && (LOCATION_DROPS[z].length > 1 || baseLoc(z) !== z) && !isTomb(z))
    .map((z) => {
      return { z, rg: zoneRegion(z), t: toughOf(z) };
    })
    .filter((x) => reached(x.z))
    .map((x) =>
      Object.assign(x, {
        mx: fullList(x.z)
          .map((y) => ({ m: y.m, f: effectiveShare(x.z, y.m) }))
          .filter((y) => y.f),
      }),
    );
}
// ---- how a pan goes (same timing as Pan speed) ----
// by hand or auto-pan: read from your profile when a score is set up, not for every build it looks at
let AUTO = null;
const autoPan = () => (AUTO === null ? (AUTO = progress().play === "auto") : AUTO);
const LUCK_CAPS = [25000, 50000, 100000];
if (!LUCK_CAPS.includes(pageState.capLuck)) pageState.capLuck = 50000;
// the luck every pan has, for a luck cap: without what the Candy Cane Trinket gives every other pan, at the Senet Die's worst roll,
// and without a stacked Nomad's Compass
const steadyLuck = (t, st) => {
  const k = st && st.trinket;
  return (
    effectiveLuck(t, st) /
    (k === "Candy Cane Trinket" ? 1.1 : k === "Senet Die" ? 1.33 / 0.5 : k === "Nomad's Compass" && pageState.nomad && !st.nomadOff ? 1.9 : 1)
  );
};
const effectiveLuck = (t, st) => Math.max(1, t.Luck * (autoPan() && st.shEn !== "Mastered" ? 2 / 3 : 1));
// a rate per minute, readable when it's small: "1 every 2 h"
const formatRate = (v) => {
  if (!(v > 1e-9)) return "Out of reach";
  if (v >= 0.1) return formatNumber(v, v < 10 ? 2 : 0);
  const m = 1 / v;
  return (
    "1 every " +
    (m < 90
      ? formatNumber(m, 0) + " min"
      : m < 60 * 48
        ? formatNumber(m / 60, 1) + " h"
        : formatNumber(m / 1440, 1) + " days")
  );
};

// ---- the goal as a score (bigger is better) and its readable value ----
const PCT_STATS = ["Size Boost", "Modifier Boost", "Sell Boost", "Dig Speed", "Shake Speed", "Walk Speed"];
// what a stat is held at when its slider is moved down to 0 (a strong build's values)
const WEIGHT_REFERENCE = {
  Luck: 80000,
  Capacity: 4000,
  "Dig Strength": 3000,
  "Shake Strength": 600,
  "Size Boost": 2000,
  "Modifier Boost": 3000,
  "Sell Boost": 1000,
  "Dig Speed": 1500,
  "Shake Speed": 1500,
};
// a build's Shard Find in %, at each piece's stars and quality (whether a mutation raises it isn't known, so it isn't counted)
const SHARD_EQUIPMENT = gameData.equip
  .map((e) => ({ n: e.n, s: e.st.find((x) => x[0] === "Shard Find") }))
  .filter((x) => x.s);
const SHARD_STAT = new Map(SHARD_EQUIPMENT.map((x) => [x.n, x.s]));
const shardFind = (st) => {
  let a = 0;
  const sl = (st && st.slots) || {};
  for (const k in sl) {
    const v = sl[k],
      s = v && v.n ? SHARD_STAT.get(v.n) : null;
    if (s) {
      const
        m = v.manualRoll,
        [lo, hi] = ptStarRange(s, v.l);
      a +=
        m &&
        m.values &&
        m.values["Shard Find"] != null &&
        m.key === JSON.stringify([v.n, v.m || "None", v.l || "6"])
          ? +m.values["Shard Find"] || 0
          : lo + ((hi - lo) * (v.q ?? 100)) / 100;
    }
  }
  return a;
};
// a build's Treasure Map Chance in %, read from the pieces the same way, and the pieces that lower Dig Speed (for a treasure build, a 1★ one helps)
const TREASURE_MAP_EQUIPMENT = gameData.equip
  .map((e) => ({ n: e.n, s: e.st.find((x) => x[0] === "Treasure Map Chance") }))
  .filter((x) => x.s);
// the tomb: a vein gives 7 pans, and pieces with Vein Pans (Ring of Ra) add theirs. Totems can't be placed in there
const VEIN_PANS = 7,
  VEIN_STAT = new Map(
    gameData.equip
      .map((e) => [e.n, e.st.find((x) => x[0] === "Vein Pans")])
      .filter((x) => x[1])
      .map(([n, x]) => [n, x[4]]),
  );
const veinPans = (st) => {
  let a = VEIN_PANS;
  const sl = (st && st.slots) || {};
  for (const k in sl) if (sl[k] && VEIN_STAT.has(sl[k].n)) a += VEIN_STAT.get(sl[k].n);
  return a;
};
// panning in the tomb: a zone in it, or one of its goals (unless the mineral you're after only drops outside)
const tombGoal = () => pageState.goal === "tomb" || pageState.goal === "tombhy";
const inTomb = () => {
  const z = zoneInfo().z;
  return (!!z && isTomb(z)) || (tombGoal() && !targetMineral());
};
const TOTEM_BOOSTS = ["luckTotem", "strTotem", "lumTotem", "friendTotem"];
const SLOW_EQUIPMENT = new Set(
  gameData.equip.filter((e) => e.st.some((x) => x[0] === "Dig Speed" && x[3] < 0)).map((e) => e.n),
);
const TREASURE_STAT = new Map(TREASURE_MAP_EQUIPMENT.map((x) => [x.n, x.s])),
  MUTATION_X = new Map(gameData.ench.muts.map((x) => [x.n, x.x]));
const treasureMapChance = (st) => {
  let a = 0;
  const sl = (st && st.slots) || {};
  for (const k in sl) {
    const v = sl[k],
      s = v && v.n ? TREASURE_STAT.get(v.n) : null;
    if (s) {
      const
        m = v.manualRoll,
        [lo, hi] = ptStarRange(s, v.l);
      a +=
        m &&
        m.values &&
        m.values["Treasure Map Chance"] != null &&
        m.key === JSON.stringify([v.n, v.m || "None", v.l || "6"])
          ? +m.values["Treasure Map Chance"] || 0
          : (lo + ((hi - lo) * (v.q ?? 100)) / 100) *
            ptMutMul(s[0], MUTATION_X.get(v.m) || 1);
    }
  }
  return a;
};
const slowPieces = (st) => Object.values((st && st.slots) || {}).filter((v) => v && SLOW_EQUIPMENT.has(v.n)).length;
// maps from one dig: a 0.2% base chance that goes up as Dig Speed goes down (wiki, Treasure Map)
const mapsPerDig = (t) => (0.002 * 100) / Math.max(10, t["Dig Speed"]);
// the share of zones a build's Toughness can dig (for treasure: more zones to hunt maps in)
const ZONE_TOUGHNESS = LOCS.map((l) => parseFloat(l.t)).filter((x) => isFinite(x) && x > 0);
const toughShare = (t) => {
  let n = 0;
  for (let i = 0; i < ZONE_TOUGHNESS.length; i++) if (ZONE_TOUGHNESS[i] <= (+t.Toughness || 0)) n++;
  return n / Math.max(1, ZONE_TOUGHNESS.length);
};
// the Golden Chalice trinket: 20% of dug-up maps give a Legendary Treasure Chest worth 2 chests, so 1.2 chests per map on average
const CHALICE = "Golden Chalice";
const treasureMapMult = (st) =>
  (1 + treasureMapChance(st) / 100) *
  (st && st.shEn === "Treasure Hunter" ? 2 : 1) *
  (st && st.trinket === CHALICE ? 1.2 : 1);
// the goal's score as the search sees it
const goalLogScore = (g, t, st) => {
  const v = safeLog(g.val(t, st));
  return g.tune ? g.tune(v, t, st) : v;
};
function goalFns(raw) {
  AUTO = null;
  const m = targetMineral(),
    Z = zoneInfo().z;
  const ef = m && Z ? effectiveShare(Z, m) : null;
  const capE = ef ? CAPS.map((c) => ef(c * CAP_EFF)) : [];
  const each = (L) => {
    let p = ef(Math.max(1, L)),
      cap = null;
    if (pageState.useCap)
      CAPS.forEach((c, i) => {
        if (c < L && capE[i] > p * (1 + 1e-6)) {
          p = capE[i];
          cap = c;
        }
      });
    return { p, cap };
  };
  // the zone's whole mix, for money
  // a zone's mineral mix: the average price × base weight of one mineral at a luck, times the zone's size factor
  const mixOf = (z) =>
    fullList(z)
      .map((x) => ({ m: x.m, f: effectiveShare(z, x.m) }))
      .filter((x) => x.f);
  const mixVal = (mx, z, L) => {
    let tot = 0,
      val = 0;
    mx.forEach((x) => {
      const p = x.f(L);
      tot += p;
      val += p * price(x.m) * (x.m.bw || 0);
    });
    return tot > 0 ? (val / tot) * zoneSize(z) : 0;
  };
  const mix = Z ? mixOf(Z) : [];
  const zs = Z ? zoneSize(Z) : 1;
  // events kept up (Always): Solar Flare ×1.5 weight (digging in its patches); Volcanic Eruption ×1.5 size and 1.5× items, in its zones only
  const ez = (z) => !!z && ERUPT_ZONES.has(baseLoc(z));
  const sizeX = (st, z) =>
    (st && st.b && st.b.flare ? 1.5 : 1) * (st && st.b && st.b.erupt && ez(z) ? ERUPTION_WEIGHT_MULT : 1);
  const itemX = (st, z) =>
    (st && st.b && st.b.erupt && ez(z) ? 1.5 : 1) *
    WEATHER_EVENTS.reduce((a, w) => a * (st && st.b && st.b[w.k] && weatherInZone(w, z) ? w.items : 1), 1);
  // minerals per pan, with the eruption, Tempered (+5% per Toughness above the zone's, up to 5) and Duplicate Chance
  const TZ = newestZone(); // Tempered's zone when there's none
  const PI = (t, st, z) => {
    const zz = z === undefined ? Z : z;
    return panKept(
      panItems(t.Capacity) * itemX(st, zz) * temperedMultiplier(st, t, zz || TZ) * ptDupMult(t),
      st && st.trinket,
    );
  };
  // best zone: every zone you've unlocked and your shovel can dig, the richest mix at the build's luck (luckCurve)
  const useBest =
    pageState.bestZone !== false && (pageState.goal === "money" || pageState.goal === "persell");
  const BZ = useBest ? bestZones() : [];
  BZ.forEach((x) => (x.val = luckCurve((L) => mixVal(x.mx, x.z, L))));
  // the same during a Volcanic Eruption, when its zones give heavier and more minerals
  const BZE = BZ.map((x) => ({
    z: x.z,
    t: x.t,
    val: ez(x.z) ? luckCurve((L) => mixVal(x.mx, x.z, L) * ERUPTION_WEIGHT_MULT * 1.5) : x.val,
  }));
  const oneMix = luckCurve((L) => mixVal(mix, Z, L));
  const zoneFor = (t, st) => {
    if (!useBest) return { z: Z, v: oneMix(effectiveLuck(t, st)) };
    if (!(st && st.b && st.b.erupt)) return richest(BZ, effectiveLuck(t, st), +t.Toughness || 0);
    const b = richest(BZE, effectiveLuck(t, st), +t.Toughness || 0);
    return { z: b.z, v: b.v / (ez(b.z) ? ERUPTION_WEIGHT_MULT * 1.5 : 1) };
  };
  const common = (t, st, z) => {
    const mv = modValueForBuild(t, st, pageState.night);
    return (
      sizeX(st, z) *
      (1 + t["Size Boost"] / 100) *
      weightModelFor(t.Capacity).mean *
      mv *
      scorchingMoney(t, mv) *
      (1 + t["Sell Boost"] / 100)
    );
  };
  // the share of ores past a roll, with the Scorching ones bigger when the Volcanic rune is on
  const sfV = (t, k) => {
    const w = weightModelFor(t.Capacity),
      s = t.scorch || 0;
    return s ? (1 - s) * w.sf(k) + s * w.sf(k / scorchingFactor(t)) : w.sf(k);
  };
  // the average value of one mineral you sell
  const perMineral = (t, st) => {
    const zb = zoneFor(t, st);
    return zb.v * common(t, st, zb.z);
  };
  const moneyPerPan = (t, st) => {
    const zb = zoneFor(t, st);
    return PI(t, st, zb.z) * zb.v * common(t, st, zb.z);
  };
  // pans in a tomb vein (1 when it's not the tomb: then it's per pan)
  const TOMB = inTomb(),
    pansOf = (st) => (TOMB ? veinPans(st) : 1);
  // the Modifier Boost number itself, as a multiplier (+4,900% = 50). Not turned into chances: only a higher number counts
  const modX = (t, st) => (st && st.b && st.b.purity ? 0.01 : 1 + Math.max(0, +t["Modifier Boost"] || 0) / 100);
  const kg = +pageState.kg || 0;
  const reach = (t, st) => {
    if (!m || !kg) return 1;
    const k = kg / Math.max(1e-9, (m.bw || 1) * (1 + t["Size Boost"] / 100) * zs * sizeX(st, Z));
    return sfV(t, k) + 1e-12 * (1 + t["Size Boost"] / 100);
  };
  const perMin = (t) => 60 / panTime(t);
  const rarePM = (t, st) => effectiveLuck(t, st) * PI(t, st) * perMin(t);
  // one tap with a little spare: up to 5% better for 10% spare Dig Strength, so a low roll or a lost buff still one-digs
  const spare = (t) =>
    1 +
    0.05 *
      Math.min(
        1,
        Math.max(0, (digFill(t["Dig Strength"]) * ptCritX(t) - t.Capacity) / Math.max(1, 0.1 * t.Capacity)),
      );
  // museum hunting: the target at its full-boost weight
  const mkg = m ? 200 * (m.bw || 0) : 0;
  // the chance a find is at least w kg; a whisker more for more Size Boost, so an out-of-reach weight still pulls towards it
  const reachKg = (t, w) => {
    if (!m || !w) return 1;
    const k = w / Math.max(1e-9, (m.bw || 1) * (1 + t["Size Boost"] / 100) * zs);
    return weightModelFor(t.Capacity).sf(k) + 1e-12 * (1 + t["Size Boost"] / 100);
  };
  // share of finds at museum weight (200× base)
  const musK = (t, st) =>
    200 / Math.max(1e-9, (1 + t["Size Boost"] / 100) * zs * sizeX(st, Z));
  const musShare = (t, st) => sfV(t, musK(t, st));
  // the share of its full museum boost an average find gives: (weight ÷ full-boost weight)^0.42, never over 1 (the curve in Formulas).
  // Grows steadily with Size Boost and levels off as finds reach museum weight; Scorching ones are bigger with the Volcanic rune
  const musAvgOf = (w, k) => {
    const N = 40,
      lo = WT_MIN,
      hi = Math.min(WT_MAX, Math.max(lo, k));
    let a = w.sf(hi),
      h = (hi - lo) / N;
    for (let i = 0; i < N; i++) {
      const x = lo + h * i;
      a += Math.pow(Math.min(1, (x + h / 2) / k), 0.42) * (w.sf(x) - w.sf(x + h));
    }
    return a;
  };
  const musAvgAt = (w, k) => (w.musC || (w.musC = luckCurve((x) => musAvgOf(w, x / 1000))))(k * 1000); // kept per capacity step: it is slow to add up
  const musAvg = (t, st) => {
    const w = weightModelFor(t.Capacity),
      k = musK(t, st),
      s = t.scorch || 0;
    return (1 - s) * musAvgAt(w, k) + (s ? s * musAvgAt(w, k / scorchingFactor(t)) : 0);
  };
  // Dredge Master: each request in its best zone for the build
  // (c: its chance there by luck; pm: at each luck cap, the best of that cap and every lower one). Zones you've reached, and never
  // the Tomb (its pans are limited), unless it drops nowhere else
  const drZones = (m) => {
    const a = zonesOf(m),
      b = a.filter((z) => !isTomb(z)),
      c = b.filter(reached);
    return c.length ? c : b.length ? b : a;
  };
  const DR = (pageState.dr || [])
    .map((d) => ({ m: MINS.find((x) => x.n === d.n), c: Math.max(1, +d.c || 1) }))
    .filter((d) => d.m)
    .map((d) => ({
      ...d,
      zs: drZones(d.m)
        .map((z) => ({ z, f: effectiveShare(z, d.m), t: toughOf(z) }))
        .filter((x) => x.f)
        .map((x) => {
          const c = luckCurve(x.f);
          let b = 0,
            bc = null;
          return {
            ...x,
            c,
            pm: CAPS.map((k) => {
              const p = x.f(k * CAP_EFF);
              if (p > b * (1 + 1e-6)) {
                b = p;
                bc = k;
              }
              return [b, bc];
            }),
          };
        }),
    }))
    .filter((d) => d.zs.length);
  // a request's finds per minute: the best zone your shovel can dig, at the best luck cap your luck is past (or none)
  const drBest = (d, t, st) => {
    const L = effectiveLuck(t, st),
      T = +t.Toughness || 0,
      pm = perMin(t),
      n0 = panItems(t.Capacity) * ptDupMult(t);
    let n = 0;
    while (n < CAPS.length && CAPS[n] < L) n++;
    let b = null;
    for (const x of d.zs) {
      if (x.t > T) continue;
      let p = x.c(L),
        cap = null;
      const q = n ? x.pm[n - 1] : null;
      if (q && q[0] > p * (1 + 1e-6)) {
        p = q[0];
        cap = q[1];
      }
      const r = p * panKept(n0 * itemX(st, x.z) * temperedMultiplier(st, t, x.z), st && st.trinket) * pm;
      if (!b || r > b.r) b = { z: x.z, r, cap };
    }
    return b || { z: "", r: 1e-12, cap: null };
  };
  const needsCap = (d) => {
    const L = 1e6;
    return d.zs.some((x) => {
      const hi = x.f(L);
      return CAPS.some((c) => c <= 100000 && x.f(c * CAP_EFF) > hi * 1.05);
    });
  };
  // with requests entered, a loadout is scored by how long the requests it's for take in total
  const DRM = DR.filter((d) => needsCap(d) === (pageState.drMode === "capped"));
  const drMin = (t, st) => DRM.reduce((a, d) => a + d.c / Math.max(1e-12, drBest(d, t, st).r), 0);
  const timeFmt = (mins) =>
    !isFinite(mins)
      ? "-"
      : mins < 1
        ? formatNumber(mins * 60, mins < 1 / 6 ? 1 : 0) + " s"
        : mins < 90
          ? formatNumber(mins, mins < 10 ? 1 : 0) + " min"
          : mins < 60 * 48
            ? formatNumber(mins / 60, 1) + " h"
            : formatNumber(mins / 1440, 1) + " days";
  // shards: pans per minute × (1 + Shard Find). My setup doesn't track Shard Find, so it's read from the pieces themselves.
  // tune is only for the search: most of a pan is fixed time, so real gains are small and would look like ties, and Dig or Shake Strength
  // only pays off once it reaches one dig or one shake, so getting closer already counts a little. Near-equal speeds go to the pan that
  // holds more (about 0.35% of speed for twice the Capacity), in case shards depend on how many minerals you pan
  const short1 = (need, have) => Math.max(0, need - have) / Math.max(1, need);
  const shardTune = (v, t) =>
    8 * v +
    0.04 * safeLog(t.Capacity) -
    0.3 *
      (short1(t.Capacity / digFill(1) / ptCritX(t), t["Dig Strength"]) +
        short1(t.Capacity, t["Shake Strength"]));
  const hybridText = (v) =>
    v >= 10 ? formatNumber(v, 0) : v >= 0.01 ? formatNumber(v, 2) : v > 0 ? "Under 0.01" : "0";
  // a vein's pans are what counts; among builds that get about the same from one, the faster build
  const veinSpeed = (v, t) => v + 0.05 * safeLog(perMin(t));
  // the most from each vein in the tomb, or from each pan anywhere else
  const perVein = ef
    ? {
        val: (t, st) => 1 - Math.pow(1 - each(effectiveLuck(t, st)).p, PI(t, st) * pansOf(st)),
        lab: `${m.n} chance per ${TOMB ? "vein" : "pan"}`,
        fmt: (v) =>
          v >= 0.01 ? formatNumber(v * 100, 1) + "%" : "1 in " + formatNumber(1 / Math.max(1e-12, v), 0),
        tune: veinSpeed,
      }
    : {
        val: (t, st) => effectiveLuck(t, st) * PI(t, st) * pansOf(st),
        lab: TOMB ? "Rare finds per vein" : "Rare finds score per pan",
        fmt: (v) => formatNumber(v, 0),
        tune: veinSpeed,
      };
  // luck up to the target counts a lot, past it nothing, so the rest goes into minerals per pan and pan speed
  const cappedAt = (cap, luck) => ({
    val: (t, st) => Math.pow(Math.min(1, luck(t, st) / Math.max(1, cap)), 6) * PI(t, st) * perMin(t),
    lab: `Minerals per minute at ${formatNumber(cap, 0)} luck`,
    fmt: (v) => (v < 1 ? "-" : formatNumber(v, 1)),
  });
  const F = {
    luckcap: cappedAt(pageState.capLuck, steadyLuck),
    // per pan, but a pan can't take forever: half the speed has to be worth about 20% more
    exotics: { ...perVein, tune: (v, t) => v + 0.3 * safeLog(perMin(t)) },
    tomb: perVein,
    shards: {
      val: (t, st) => perMin(t) * (1 + shardFind(st) / 100),
      lab: "Pans per minute × Shard Find",
      fmt: (v) => formatNumber(v, 1),
      tune: shardTune,
    },
    onetap: ef
      ? {
          val: (t, st) => each(effectiveLuck(t, st)).p * PI(t, st) * perMin(t) * spare(t),
          lab: `${m.n} per minute`,
          fmt: formatRate,
        }
      : {
          val: (t, st) => rarePM(t, st) * spare(t),
          lab: "Rare finds score per minute",
          fmt: (v) => formatNumber(v, 0),
        },
    dredge: DRM.length
      ? {
          val: (t, st) => 1 / drMin(t, st),
          lab: `Time for ${DRM.length === 1 ? "the request" : `these ${DRM.length} requests`}`,
          fmt: (v) => timeFmt(1 / v),
          time: true,
        }
      : pageState.drMode === "capped"
        ? cappedAt(+pageState.drLuck || 75000, effectiveLuck)
        : { val: rarePM, lab: "Rare finds score per minute", fmt: (v) => formatNumber(v, 0) },
    treasure: {
      val: (t, st) => digsOf(t) * mapsPerDig(t) * treasureMapMult(st) * perMin(t),
      lab: "Treasure chests per minute",
      fmt: (v) => formatNumber(v, 2),
      // digging is nearly all of a slow build's time, so most parts change this by under 1%. Near ties go to more luck (twice the
      // luck is worth about 0.7%), to more zones your shovel can dig (0.3% each) and to fewer pieces that lower Dig Speed (2% each)
      tune: (v, t, st) =>
        8 * (v + 0.01 * safeLog(effectiveLuck(t, st)) + 0.06 * toughShare(t) - 0.02 * slowPieces(st)),
    },
    persell: {
      val: (t, st) => perMineral(t, st),
      lab: "Average value per mineral sold",
      fmt: (v) => "$" + formatNumber(v, 0),
    },
    money: {
      val: (t, st) => moneyPerPan(t, st) * perMin(t),
      lab: "Money per minute (estimate)",
      fmt: (v) => "$" + formatNumber(v, 0) + "/min",
    },
    sell: {
      val: (t) => 1 + t["Sell Boost"] / 100,
      lab: "Sell multiplier",
      fmt: (v) => "×" + formatNumber(v, 2),
      tune: (v, t, st) => v + 0.001 * safeLog(effectiveLuck(t, st)),
    },
    // Modifier Boost: the highest number. Rare finds per minute (or your mineral's) are only a whisker on top, so what the boost
    // doesn't need goes into them. Voidtorn and Crystalline: finds per minute with their enchant on
    modifier: enchantHunt()
      ? {
          val: (t, st) =>
            (modChance(pageState.mod, t, st, false) + 1e-7) *
            (ef ? each(effectiveLuck(t, st)).p : 1) *
            PI(t, st) *
            perMin(t),
          lab: `${pageState.mod} ${m ? m.n : "finds"} per minute`,
          fmt: formatRate,
        }
      : {
          val: modX,
          lab: "Modifier Boost",
          fmt: (v) => formatStatValue("Modifier Boost", Math.max(0, (v - 1) * 100)),
          // (under 15 pans a minute it does cost: a few more % aren't worth a build that hardly pans)
          tune: (v, t, st) =>
            v +
            0.2 * Math.min(0, safeLog(perMin(t) / 15)) +
            (ef
              ? 0.1 * safeLog(each(effectiveLuck(t, st)).p * PI(t, st) * perMin(t))
              : 0.02 * safeLog(rarePM(t, st))),
        },
    // museum hunting: rare finds per minute, the average museum boost of a find, and the Modifier Boost number
    hybrid: {
      val: (t, st) =>
        10 *
        Math.pow(ef ? each(effectiveLuck(t, st)).p * PI(t, st) * perMin(t) : rarePM(t, st) / 1e6, 0.5) *
        Math.pow(musAvg(t, st), 1.5) *
        Math.pow(modX(t, st), 0.75),
      lab: ef ? `${m.n} hybrid score` : "Hybrid score",
      fmt: hybridText,
    },
    // Hybrid (modifiers & size): Modifier Boost and museum weight lead, rare finds count less
    hybmod: {
      val: (t, st) =>
        10 *
        Math.pow(ef ? each(effectiveLuck(t, st)).p * PI(t, st) * perMin(t) : rarePM(t, st) / 1e6, 0.125) *
        Math.pow(musAvg(t, st), 1.5) *
        modX(t, st),
      lab: ef ? `${m.n} hybrid score` : "Hybrid score",
      fmt: hybridText,
    },
    // Tomb Raider hybrid: per vein (the tomb limits pans, not time), and luck counts a bit more than in Hybrid
    tombhy: {
      val: (t, st) =>
        10 *
        Math.pow(
          ef
            ? 1 - Math.pow(1 - each(effectiveLuck(t, st)).p, PI(t, st) * pansOf(st))
            : (effectiveLuck(t, st) * PI(t, st) * pansOf(st)) / 1e6,
          0.5,
        ) *
        Math.pow(musAvg(t, st), 1.5) *
        Math.pow(modX(t, st), 0.5),
      lab: ef ? `${m.n} tomb hybrid score` : "Tomb hybrid score",
      fmt: hybridText,
      tune: veinSpeed,
    },
    // geodes: luck sets how rare, Size Boost how big; nothing about panning counts
    geode: {
      val: (t) => Math.max(1, +t.Luck || 0) * (1 + Math.max(0, +t["Size Boost"] || 0) / 100),
      lab: "Luck × Size Boost",
      fmt: (v) => formatNumber(v, 0),
    },
    // walk speed, with a whisker of luck so ties go to the luckier build
    walk: {
      val: (t) => 1 + Math.max(0, +t["Walk Speed"] || 0),
      lab: "Walk Speed",
      fmt: (v) => formatNumber(v - 1, 1),
      tune: (v, t, st) => v + 1e-5 * safeLog(effectiveLuck(t, st)),
    },
    size:
      m && kg && ef
        ? {
            val: (t, st) => each(effectiveLuck(t, st)).p * PI(t, st) * reach(t, st) * perMin(t),
            lab: `${m.n} at ${formatNumber(kg, 1)} kg+ per minute`,
            fmt: formatRate,
          }
        : {
            val: (t, st) =>
              sizeX(st, Z) *
              scorchingSize(t) *
              (1 + t["Size Boost"] / 100) *
              weightModelFor(t.Capacity).mean,
            lab: "Average size score",
            fmt: (v) => formatNumber(v, 2),
            tune: (v, t, st) => v + 0.01 * safeLog(effectiveLuck(t, st)) + 0.02 * safeLog(PI(t, st) * perMin(t)),
          },
    items: ef
      ? {
          val: (t, st) => each(effectiveLuck(t, st)).p * PI(t, st) * perMin(t),
          lab: `${m.n} per minute`,
          fmt: formatRate,
        }
      : { val: (t, st) => PI(t, st) * perMin(t), lab: "Minerals per minute", fmt: (v) => formatNumber(v, 1) },
    custom: {
      val: (t, st) =>
        Math.exp(
          Object.entries(pageState.w).reduce(
            (a, [s, w]) =>
              a +
              (w > 0
                ? w *
                  Math.log(
                    1 +
                      Math.max(
                        0,
                        s === "Minerals per minute"
                          ? PI(t, st) * perMin(t)
                          : s === "Rare finds per minute"
                            ? rarePM(t, st) / 1e6
                            : s === "Size Boost"
                              ? effectiveSizeBoost(t)
                              : s === "Modifier Boost" && st && st.b && st.b.purity
                                ? 0
                                : +t[s] || 0,
                      ),
                  )
                : 0),
            0,
          ),
        ),
      lab: "Custom score",
      fmt: (v) => formatNumber(safeLog(v), 2),
    },
  };
  let g = F[pageState.goal] || F.onetap;
  // an edited preset keeps its own score. A slider moved up leans it towards the stat: × (1 + stat)^(change / 5).
  // Moved down, the stat counts for less: changes in it are shrunk by slider ÷ preset, so at 0 it's ignored, never avoided
  const adj = !raw && pageState.goal !== "custom" && pageState.adj && pageState.adj[pageState.goal];
  if (adj && adj.base && adj.w) {
    const g0 = g,
      sv = (t, st, k) =>
        Math.max(
          0,
          k === "Minerals per minute"
            ? PI(t, st) * perMin(t)
            : k === "Rare finds per minute"
              ? rarePM(t, st) / 1e6
              : k === "Size Boost"
                ? effectiveSizeBoost(t)
                : k === "Modifier Boost" && st && st.b && st.b.purity
                  ? 0
                  : +t[k] || 0,
        );
    const d = Object.keys(adj.w)
      .map((k) => [k, (roundWeight(adj.w[k]) - roundWeight(adj.base[k])) / 5])
      .filter(([, x]) => x > 1e-9);
    const lo = Object.keys(adj.w)
      .filter((k) => WEIGHT_REFERENCE[k] && roundWeight(adj.w[k]) < roundWeight(adj.base[k]))
      .map((k) => [
        k,
        roundWeight(adj.w[k]) / roundWeight(adj.base[k]),
        WEIGHT_REFERENCE[k],
        PCT_STATS.includes(k) ? 100 : 0,
      ]);
    const eased = (t) => {
      if (!lo.length) return t;
      const o = Object.assign({}, t);
      lo.forEach(
        ([k, r, ref, p]) => (o[k] = (ref + p) * Math.pow(Math.max(1, (+t[k] || 0) + p) / (ref + p), r) - p),
      );
      return o;
    };
    g = Object.assign({}, g0, {
      val: (t, st) =>
        g0.val(eased(t), st) * Math.exp(d.reduce((a, [k, x]) => a + x * Math.log(1 + sv(t, st, k)), 0)),
      lab: g0.lab + " (edited)",
      fmt: (v) => g0.fmt(v),
    });
  }
  return {
    g,
    musShare,
    musAvg,
    each: ef ? each : null,
    m,
    Z,
    perMin,
    digsOf,
    shakesOf,
    moneyPerPan,
    reach,
    mixN: useBest ? BZ.length : mix.length,
    perMineral,
    zoneFor,
    useBest,
    DR,
    DRM,
    drBest,
    mkg,
    timeFmt,
    needsCap,
  };
}

// ---- buffs: Always counts in the normal stats, Sometimes gets a second set, Never stays off ----
// regular weather events: each only counts when the zone you farm is one of theirs (zones from the events data)
const WEATHER_EVENTS = [
  ["blizzard", "Blizzard", 1.5, 1.5, false],
  ["nimue", "Nimue's Blessing", 1.5, 1, false],
  ["fog", "Swamp Fog", 1.5, 1, false],
  ["starfall", "Starfall", 1.5, 1, true],
  ["sandstorm", "Sandstorm", 1.5, 1, true],
  ["rapids", "River Rapids", 1, 2, false],
]
  .map(([k, n, luck, items, mb]) => {
    const e = ((gameData.x2 && gameData.x2.events) || []).find((x) => x.n === n);
    return {
      k,
      n,
      luck,
      items,
      mb,
      zones: e ? e.fx.filter((t) => /^\s{2}/.test(t)).map((t) => t.trim()) : [],
    };
  })
  .filter((w) => w.zones.length);
const weatherInZone = (w, z) => !!z && w.zones.includes(baseLoc(z));
const weatherEffect = (w) =>
  [w.luck > 1 && "×" + w.luck + " Luck", w.mb && "×1.5 Modifier Boost", w.items > 1 && w.items + "× items"]
    .filter(Boolean)
    .join(", ")
    .replace(/, ([^,]*)$/, " and $1") +
  " in " +
  w.zones.join(", ").replace(/, ([^,]*)$/, " and $1") +
  (w.k === "nimue" ? "; its extra modifier chance isn't counted" : "");
// the group each boost shows in (anything not listed is weather)
const BOOST_GROUP = {
  luckTotem: "Totems",
  strTotem: "Totems",
  lumTotem: "Totems",
  friendTotem: "Totems",
  daily: "Temporary buffs",
  dailyStr: "Temporary buffs",
  xmas: "Temporary buffs",
  luck4: "Temporary buffs",
  cookie: "Relics",
};
// the relic that spawns a weather event (from the events data), shown as its picture
const eventRelic = (n) =>
  (((gameData.x2 && gameData.x2.events) || []).find((x) => x.n === n) || {}).relic || [];
const BUFF_BOOSTS = [
  ["luckTotem", "Luck Totem", "+1× Luck"],
  ["strTotem", "Strength Totem", "+1× Dig and Shake Strength"],
  ["lumTotem", "Luminant Totem", "+0.5× Capacity, +50% Dig and Shake Speed"],
  ["cookie", "XP Cookie", "+1× most stats for 1 min (not Toughness or Inventory Size)"],
  ["friendTotem", "Friendship Totem", "Luck from players nearby"],
  ["daily", "Daily login luck", "2× Luck"],
  ["dailyStr", "Daily login strength", "2× Dig Strength"],
  ["xmas", "Christmas Blessing", "+11× Luck (an additive 12×)"],
  ["luck4", "4× Luck", "×4 Luck, multiplying your final luck"],
  ["meteor", "Meteor Shower", "×2 Luck"],
  ["flare", "Solar Flare", "×1.5 weight digging in its patches; its extra modifier chance isn't counted"],
  ["erupt", "Volcanic Eruption", "×1.5 size and 1.5× items, in its zones only"],
].concat(WEATHER_EVENTS.map((w) => [w.k, w.n, weatherEffect(w)]));
const potList = () => (extraData.potions || []).map((p) => [p.n, p.fx]);
// what a potion costs, short: "$25B", "150 shards", or "Traveling Merchant" for the ones only it sells
const POT_PRICE = Object.fromEntries(
  (extraData.potions || []).map((p) => {
    const c = String(p.cost || "").trim();
    if (/travel/i.test(p.where || "")) return [p.n, "Traveling Merchant"];
    if (/^\$/.test(c)) {
      const v = parseFloat(c.replace(/[$,]/g, ""));
      const u = [
        [1e12, "T"],
        [1e9, "B"],
        [1e6, "M"],
        [1e3, "K"],
      ].find(([x]) => v >= x);
      return [p.n, u ? "$" + +(v / u[0]).toFixed(2) + u[1] : "$" + v];
    }
    const sh = c.match(/^([\d,]+)\s*Meteor Shards?/i);
    if (sh) return [p.n, sh[1] + " shards"];
    return [p.n, c];
  }),
);
// potions you buy with money (their cost is in $), as one row
const MONEY_POTS = (extraData.potions || []).filter(ptMoneyPot).map((p) => p.n);
let consumableList = [];
const buffRows = () => {
  const showAll = !!pageState.allPots;
  const pots = potList()
    .filter(([n]) => !isBuffSkipped("pot:" + n))
    .filter(
      ([n]) =>
        showAll ||
        MONEY_POTS.includes(n) ||
        ptInv.status("item", n) === "own" ||
        ptInv.status("item", n) === "want" ||
        (pageState.buffs["pot:" + n] && pageState.buffs["pot:" + n] !== "never"),
    );
  const B = BUFF_BOOSTS.filter(([k]) => !isBuffSkipped(k)).map(([k, n, fx]) => {
    const g = BOOST_GROUP[k] || "Weather",
      rl = g === "Weather" ? eventRelic(n) : [];
    return {
      k,
      n,
      fx: fx + (rl.length ? ". Spawned with " + rl.join(" or ") : ""),
      grp: g,
      ic: rl[0] ? [rl[0], "Relic"] : null,
    };
  });
  const inG = (g) => B.filter((r) => r.grp === g);
  return inG("Totems")
    .concat(inG("Weather"), inG("Temporary buffs"))
    .concat(pots.map(([n, fx]) => ({ k: "pot:" + n, n, fx, grp: "Potions", price: POT_PRICE[n] || "" })))
    .concat(
      consumableList
        .filter((c) => !isBuffSkipped("cons:" + c.n))
        .map((c) => ({
          k: "cons:" + c.n,
          n: c.n,
          fx: c.fx,
          grp: "Relics",
        })),
      inG("Relics"),
    );
};
// a skipped boost (here or in What I have) never counts, whatever it's set to here
const buffName = (k) => (BUFF_BOOSTS.find((x) => x[0] === k) || [])[1] || k.replace(/^(pot|cons):/, "");
const isBuffSkipped = (k) => ptInv.status("item", buffName(k)) === "skip";
const buffState = (k) => (isBuffSkipped(k) ? "never" : pageState.buffs[k] || "never");
// Solitude (a rune for playing alone) and the Friendship Totem (luck from players nearby) don't go together:
// with the totem on, Solitude is never suggested; with Solitude required or kept, the totem doesn't count
const friendOn = () => buffState("friendTotem") !== "never";
const soloForced = () =>
  (pageState.must || []).includes("Solitude") ||
  !!(pageState.locks && pageState.locks.runes && setupState && (setupState.runes || []).includes("Solitude"));
const noSolo = (r) => !(r === "Solitude" && friendOn() && !soloForced());
// the advisor picks consumables: every one of the ticked kinds you can use (only owned ones unless "Anything in the game")
const CONSUMABLE_KINDS = [
  ["luckTotem", "Luck Totem"],
  ["strTotem", "Strength Totem"],
  ["lumTotem", "Luminant Totem"],
];
const canUseConsumable = (n) =>
  ptInv.status("item", n) !== "skip" &&
  ((pageState.budget === "all" && !pageState.allNoCons) || ptInv.status("item", n) === "own");
function pickedSet() {
  const K = pageState.pickK || {},
    out = { b: [], pots: [], cons: [] };
  if (!pageState.pick) return out;
  if (K.tot)
    CONSUMABLE_KINDS.forEach(([k, n]) => {
      if (canUseConsumable(n)) out.b.push(k);
    });
  potList().forEach(([n]) => {
    const mo = MONEY_POTS.includes(n);
    if (((mo && K.money) || (!mo && K.other)) && canUseConsumable(n)) out.pots.push(n);
  });
  if (K.relic)
    consumableList.forEach((c) => {
      if (canUseConsumable(c.n)) out.cons.push(c.n);
    });
  if (K.other && canUseConsumable("XP Cookie")) out.b.push("cookie");
  return out;
}
// boosts that make this goal worse (worked out at the start of each search): left off even when set to always
let hurtingBoosts = new Set();
function buffSet(scn) {
  const PK = pickedSet();
  const tomb = inTomb();
  const on = (k) =>
    !(tomb && TOTEM_BOOSTS.includes(k)) &&
    !hurtingBoosts.has(k) &&
    (PK.b.includes(k) ||
      (PK.pots.includes(k.replace(/^pot:/, "")) && k.startsWith("pot:")) ||
      (PK.cons.includes(k.replace(/^cons:/, "")) && k.startsWith("cons:")) ||
      buffState(k) === "always" ||
      (scn === "both" && buffState(k) === "some"));
  const b = {};
  BUFF_BOOSTS.forEach(([k]) => {
    if (k !== "friendTotem") b[k] = on(k);
  });
  const z = zoneInfo().z;
  b.weather = WEATHER_EVENTS.some((w) => b[w.k] && w.luck > 1 && weatherInZone(w, z));
  b.mbEv = WEATHER_EVENTS.some((w) => b[w.k] && w.mb && weatherInZone(w, z));
  return {
    b,
    n: { friendTotem: on("friendTotem") && !soloForced() ? 0 : -1 },
    pots: potList()
      .map(([n]) => n)
      .filter((n) => on("pot:" + n)),
    cons: consumableList.map((c) => c.n).filter((n) => on("cons:" + n)),
  };
}
const someOn = () =>
  Object.keys(pageState.buffs).some(
    (k) =>
      buffState(k) === "some" &&
      (BUFF_BOOSTS.some((x) => x[0] === k) || k.startsWith("pot:") || k.startsWith("cons:")),
  );
const someNames = () =>
  buffRows()
    .filter((r) => buffState(r.k) === "some")
    .map((r) => r.n);

// ---- what you can use ----
const REGIONS = ptRegions();
const regIdx = (r) => REGIONS.indexOf(r);
const EQUIP_BY_NAME = Object.fromEntries(gameData.equip.map((e) => [e.n, e]));
const GEAR_BY_NAME = Object.fromEntries(
  [...gameData.gear.pans, ...gameData.gear.shovels].map((g) => [g.name, g]),
);
let setupState = null; // My setup's state when the search started
const curNames = () => {
  if (!setupState) return new Set();
  const s = new Set(
    [
      setupState.pan,
      setupState.shovel,
      setupState.trinket,
      ...Object.values(setupState.slots || {}).map((v) => v && v.n),
      ...(setupState.runes || []),
    ].filter(Boolean),
  );
  return s;
};
// equipment you can make right now: not limited-time, crafting on, and the blueprint if it needs one
// parts you said you don't have (from the build's "Don't have" buttons): left out of "with what you own"
const unowned = (k, n) => (pageState.unown || []).includes(k + "|" + n);
function canMakeNow(n) {
  if (unowned("item", n)) return false;
  const e = EQUIP_BY_NAME[n];
  return (
    !!e &&
    !e.ev &&
    pageState.craft &&
    ptEqReach(e, lastIdx()) &&
    ptInv.status("item", n) !== "skip" &&
    (!ptNeedsBp(e) || ptInv.bp(n) === true)
  );
}
function owns(n) {
  if (!pageState.gear || unowned("item", n)) return false;
  return ptInv.status("item", n) === "own" || (countWorn() && curNames().has(n));
}
function ownsEnchant(n) {
  if (unowned("en", n)) return false;
  return (
    ptEnReach(n) ||
    (n === "Mastered" && pageState.mastered) ||
    (countWorn() && setupState && (setupState.panEn === n || setupState.shEn === n))
  );
}
// areas of What I have with nothing selected count as nothing unlocked (and the results say so)
const TRINKETS = (extraData.trinkets || []).map((t) => t.n);
const SHOVEL_ENCHANTS = new Set(((gameData.ench || {}).shovel || []).map((x) => x.n));
const TRINKET_BY_NAME = Object.fromEntries((extraData.trinkets || []).map((t) => [t.n, t]));
const ENCHANTS = [...((gameData.ench || {}).pan || []), ...((gameData.ench || {}).shovel || [])].map(
  (x) => x.n,
);
function emptyAreas() {
  const o = ptInv.load(),
    out = [];
  if (pageState.budget === "all" || !pageState.gear) return out;
  // everything comes from your last zone, except with only what you own
  if (pageState.budget !== "owned") return out;
  if (!RUNES.some((r) => ptInv.status("item", r, o))) out.push("Runes");
  if (!(o.bp || []).length) out.push("Blueprints (equipment that needs one counts as not unlocked)");
  if (!TRINKETS.some((r) => ptInv.status("item", r, o))) out.push("Trinkets");
  if (![...gameData.gear.pans, ...gameData.gear.shovels].some((g) => ptInv.status("item", g.name, o)))
    out.push("Pans and shovels");
  if (!gameData.mins.some((m) => ptInv.status("min", m.n, o)))
    out.push("Museum minerals (none counted as owned)");
  return out;
}
// may a new one be got, with the grind budget and limits?
function canGet(n) {
  const st = ptInv.status("item", n);
  if (st === "skip") return false;
  if (st === "want" && pageState.gear) return true;
  // everything else comes from your last zone: sold, found or craftable by then
  const e = EQUIP_BY_NAME[n],
    g = GEAR_BY_NAME[n],
    t = TRINKET_BY_NAME[n];
  if (e) return pageState.craft && ptEqReach(e, lastIdx());
  if (g) return ptGearReach(g, lastIdx());
  if (RUNES.includes(n)) return ptRuneReach(n, lastIdx());
  if (t) {
    const i = ptAreas().indexOf(ptAreaOf(t.where));
    return i >= 0 && i <= lastIdx();
  }
  return st !== "";
}
const canGetEnchant = (n) => ptEnReach(n);

const MUSEUM_RARITIES = ["Common", "Uncommon", "Rare", "Epic", "Legendary", "Mythic", "Exotic"];
const MINERAL_BY_EXACT_NAME = Object.fromEntries(gameData.mins.map((m) => [m.n, m]));
const ownsMin = (n) =>
  (!!pageState.gear && !unowned("min", n) && ptInv.status("min", n) === "own") ||
  (countWorn() &&
    setupState &&
    Object.values(setupState.museumBoardCur || {})
      .flat()
      .some((x) => x && x.m === n));
const canGetMin = (n) =>
  !mineralGives(n, bannedStats()) &&
  ptInv.status("min", n) !== "skip" &&
  (pageState.budget === "all" ||
    ownsMin(n) ||
    (pageState.gear && ptInv.status("min", n) === "want") ||
    (MUSEUM_RARITIES.indexOf((MINERAL_BY_EXACT_NAME[n] || {}).r) <=
      MUSEUM_RARITIES.indexOf(pageState.musMax) &&
      ptMinReach(n, lastIdx())));
// Sunforged only comes from the desert (Scarab Catalysts), so it never counts before that
const sunforgedOk = () =>
  pageState.budget === "all" || ptLastIdx() >= ptAreas().indexOf("Sunscorched Desert");
const mutsOn = () =>
  pageState.plain
    ? []
    : pageState.muts.filter((m) => m !== "Sunforged" || sunforgedOk());
// the museum you can fill with what you own: your minerals with their modifier (or none if not known)
function ownedPairs() {
  const o = ptInv.load(),
    R = {};
  ["Exotic", "Mythic", "Legendary", "Epic", "Rare", "Uncommon", "Common"].forEach((r) => (R[r] = []));
  gameData.mins.forEach((m) => {
    if (!m.mu || !m.mu.b || !R[m.r]) return;
    if (ptInv.status("min", m.n, o) === "own" && !unowned("min", m.n)) R[m.r].push({ m: m.n, u: "None" });
  });
  if (countWorn() && setupState)
    Object.entries(setupState.museumBoardCur || {}).forEach(([r, arr]) =>
      (arr || []).forEach((x) => {
        if (
          x &&
          x.m &&
          x.m !== "Any" &&
          !unowned("min", x.m) &&
          R[r] &&
          !R[r].some((p) => p.m === x.m && p.u === (x.u || "None"))
        )
          R[r].push({ m: x.m, u: x.u || "None" });
      }),
    );
  return R;
}
const detailOf = (n) => {
  const d = ptInv.detail(n);
  if (d) return d;
  if (setupState) {
    const v = Object.values(setupState.slots || {}).find((x) => x && x.n === n);
    if (v) return { l: v.l || "6", m: v.m || "None", q: v.q ?? 100 };
  }
  if (owns(n)) return { ...rollPick(), m: "None" };
  return null;
};
const RUNES = (extraData.runes || []).map((r) => r.n);
// how many copies of a piece you have: as entered in What I have, or as many as My setup wears
const copiesOf = (n) => {
  const d = null;
  const inSetup =
    countWorn() && setupState
      ? Object.values(setupState.slots || {}).filter((x) => x && x.n === n).length
      : 0;
  return Math.max(d && d.c ? +d.c : 1, inSetup);
};

// ---- "Never use items that give": every part that raises a stat you picked is left out ----
// what enchants, runes and trinkets raise, when it isn't in their numbers
const EXTRA_GIVES = {
  Rhythmic: ["Luck"],
  "Non Euclidean": ["Capacity"],
  Overdrive: ["Dig Strength"],
  Toughened: ["Toughness"],
  Abyssal: ["Luck"],
  Sunblessed: ["Luck"],
  Solitude: ["Luck"],
  Veteran: ["Luck"],
  Purity: ["Luck"],
  Bunny: ["Modifier Boost"],
  "Critical I": ["Dig Strength"],
  "Critical II": ["Dig Strength"],
  "Mountain Climber": ["Walk Speed"],
  "Speed I": ["Walk Speed"],
  "Summit Seeker": ["Dig Speed", "Shake Speed"],
  Equalizer: ["Dig Speed", "Shake Speed"],
  Volcanic: ["Size Boost"],
  "Beach Umbrella": ["Luck"],
  "Mass Reactor": ["Luck"],
  "Senet Die": ["Luck"],
  "Nomad's Compass": ["Luck"],
  "Candy Cane Trinket": ["Luck"],
  "Embalmer's Salt": ["Sell Boost"],
};
const BAN_STATS = WEIGHT_STATS.filter((s) => s !== "Toughness");
const bannedStats = () => (pageState.ban || []).filter((s) => BAN_STATS.includes(s));
// museum modifiers that can be left out everywhere. Treasured has its own switch and Entombed is never suggested, so they aren't listed
const BAN_MODS = (gameData.mods || [])
  .map((m) => m[0])
  .filter((u) => u !== "None" && u !== "Treasured" && u !== "Entombed");
const ONLY_MODS = BAN_MODS.concat("Treasured");
const onlyMod = () => (ONLY_MODS.includes(pageState.onlyMod) ? pageState.onlyMod : "");
const treasuredOk = () => (onlyMod() ? onlyMod() === "Treasured" : !!pageState.treasured);
const bannedMods = () =>
  BAN_MODS.filter((u) => (onlyMod() ? u !== onlyMod() : (pageState.banMod || []).includes(u)));
// does a piece, pan, shovel, rune or trinket raise one of these stats? A minus doesn't count.
// Every pan and shovel has its own luck, capacity, strength and speed, so only their extra passives count
function itemGives(n, B) {
  const e = EQUIP_BY_NAME[n];
  if (e)
    return e.st.some(
      (s) => Math.max(...s.slice(1, 5)) > 0 && (B.includes(s[0]) || (/ Luck$/.test(s[0]) && B.includes("Luck"))),
    );
  const g = GEAR_BY_NAME[n];
  if (g)
    return String(g.passive || "")
      .split(/,\s*/)
      .some((p) => !/^[-−]/.test(p) && B.some((s) => p.includes(s)));
  return (EXTRA_GIVES[n] || []).some((s) => B.includes(s));
}
function enchantGives(n, B) {
  const x = ((gameData.ench || {}).pan || []).find((y) => y.n === n);
  return x
    ? B.some((s) => (x.a || {})[s] > 0 || (x.m || {})[s] > 1)
    : (EXTRA_GIVES[n] || []).some((s) => B.includes(s));
}
const mineralGives = (n, B) =>
  (((MINERAL_BY_EXACT_NAME[n] || {}).mu || {}).b || []).some(([s, v]) => v > 0 && B.includes(s));
const modifierGives = (u, B) =>
  (((gameData.mods || []).find((m) => m[0] === u) || [])[1] || []).some((s) => B.includes(s));
const withoutBannedPairs = (P, B = bannedStats()) =>
  P &&
  Object.fromEntries(
    Object.entries(P).map(([r, a]) => [
      r,
      a.filter((x) => !mineralGives(x.m, B) && !modifierGives(x.u, B) && !bannedMods().includes(x.u)),
    ]),
  );
// ---- "Skip things": one box for items, minerals, a modifier on every mineral, or one modifier on one mineral ----
// everything goes in the shared skip list, except a modifier on every mineral (pageState.banMod)
let skipPool = null,
  skipPoolFor = "",
  skipAll = false,
  skipNew = false; // the list changed since the build on the page
function skipItems() {
  const mods = pageState.plain ? [] : onlyMod() ? [onlyMod()] : BAN_MODS.filter((u) => !bannedMods().includes(u)).concat(treasuredOk() ? "Treasured" : []),
    key = mods.join() + consumableList.length;
  if (skipPool && skipPoolFor === key) return skipPool;
  const eq = gameData.equip.map((x) => ({ k: "item|" + x.n, n: x.n, tag: x.r + " " + x.slot, ic: ptBkIC("Equipment", x.n), col: rarityColor(x.r) })),
    named = (a, tag, kind) => (a || []).map((x) => ({ k: "item|" + (x.n || x.name), n: x.n || x.name, tag, ic: ptBkIC(kind, x.n || x.name) })),
    en = (a, tag) => (a || []).map((x) => ({ k: "en|" + x.n, n: x.n + " enchant", tag })),
    mi = MINS.filter((m) => m.mu && m.mu.b),
    ok = (n, u) => {
      try {
        return window.parent.ptModAllowed(n, u);
      } catch (e) {
        return true;
      }
    };
  const L = eq.concat(
    named(gameData.gear.pans, "Pan", "Pan"),
    named(gameData.gear.shovels, "Shovel", "Shovel"),
    named(extraData.trinkets, "Trinket", "Trinket"),
    named(extraData.runes, "Rune", "Rune"),
    mi.map((m) => ({ k: "min|" + m.n, n: m.n, tag: m.r + " mineral", ic: m.ic, col: rarityColor(m.r) })),
    pageState.plain || onlyMod() ? [] : BAN_MODS.map((u) => ({ k: "ban|" + u, n: u + " modifier", tag: "On every mineral" })),
    en((gameData.ench || {}).pan, "Pan"),
    en((gameData.ench || {}).shovel, "Shovel"),
    named(extraData.potions, "Potion", "Consumable"),
    named(consumableList, "Consumable", "Consumable"),
    named(
      BUFF_BOOSTS.filter((x) => /Totem$|^cookie$/.test(x[0])).map((x) => ({ n: x[1] })),
      "Boost",
      "Consumable",
    ),
    mi.filter((m) => !ptOnlyMod(m.n)).flatMap((m) =>
      mods
        .filter((u) => ok(m.n, u))
        .map((u) => ({ k: "mod|" + m.n + "|" + u, n: m.n + ": " + u, q: `${m.n}: ${u} on ${m.n} ${u} ${m.n}`, tag: "Only this modifier", ic: m.ic })),
    ),
  );
  const seen = new Set();
  skipPoolFor = key;
  return (skipPool = L.filter((x) => !seen.has(x.k) && seen.add(x.k)));
}
const isSkipped = (k) => (k.startsWith("ban|") ? (pageState.banMod || []).includes(k.slice(4)) : ptSkips().includes(k));
function drawSkips() {
  const L = ptSkips()
    .map((x) => {
      const n = ptSkipName(x),
        ic = ptSkipKind(x)[1];
      return [x, x.startsWith("en|") ? n + " enchant" : n, ic && ptBkIC(ic, x.split("|")[1])];
    })
    .reverse()
    .concat(pageState.plain || onlyMod() ? [] : bannedMods().map((u) => ["ban|" + u, u + " modifier", ""]));
  const max = skipAll || L.length <= 14 ? L.length : 12;
  byId("skL").innerHTML =
    L.slice(0, max)
      .map(
        ([k, n, ic]) =>
          `<button type="button" class="chip" data-unskip="${escapeHtml(k)}" title="Use ${escapeHtml(n)} again">${ic ? `<img src="${ic}" alt="">` : ""}${escapeHtml(n)} ×</button>`,
      )
      .join("") +
    (max < L.length ? `<button type="button" class="lnk" data-skipmore>Show ${L.length - max} more</button>` : "") +
    (L.length > 1 ? '<button type="button" class="lnk" data-unskip="*">Clear all</button>' : "");
  byId("skL").hidden = !L.length;
  byId("skTxt").hidden = !(skipNew && LAST);
}
function setSkip(k, on) {
  if (k === "*") {
    ptSetSkips([]);
    pageState.banMod = [];
  } else if (k.startsWith("ban|")) {
    const u = k.slice(4);
    pageState.banMod = (pageState.banMod || []).filter((x) => x !== u).concat(on ? u : []);
  } else ptSetSkips(ptSkips().filter((x) => x !== k).concat(on ? k : []));
  skipNew = true;
  save();
  drawForm();
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-unskip]");
  if (b) return setSkip(b.dataset.unskip, false);
  if (!e.target.closest("[data-skipmore]")) return;
  skipAll = true;
  drawSkips();
});
// the search setup without those parts. "Must use" items and parts you keep stay in
function withoutBanned(c) {
  const B = bannedStats(),
    U = bannedMods();
  if (U.length)
    Object.assign(c, {
      modOk: (u) => !U.includes(u) && !modifierGives(u, B),
      musPairs: withoutBannedPairs(c.musPairs, B),
    });
  if (!B.length) return c;
  const must = pageState.must || [];
  const fine = (n) => must.includes(n) || !itemGives(n, B);
  const both = (f, g) => (n) => g(n) && (!f || f(n));
  return Object.assign(c, {
    avail: both(c.avail, fine),
    canNew: both(c.canNew, fine),
    availEn: both(c.availEn, (n) => !enchantGives(n, B)),
    runes: c.runes && c.runes.filter(fine),
    musAvail: both(c.musAvail, (n) => !mineralGives(n, B)),
    modOk: (u) => !U.includes(u) && !modifierGives(u, B),
    musPairs: withoutBannedPairs(c.musPairs, B),
    curShovel: c.curShovel && fine(c.curShovel) ? c.curShovel : "",
  });
}

// the search setup for one scenario
const baseSearchConfig = (kind, scn) => searchConfig(kind === "up" ? "upbase" : kind, scn);
const searchConfig = (kind, scn) => withoutBanned(fullSearchConfig(kind, scn));
// One-tap luck efficiency always wants one dig per pan. On the Simple page the same goal takes more digs when that finds more
const needTap = () => pageState.rOneTap || (pageState.goal === "onetap" && !pageState.simple);
function fullSearchConfig(kind, scn) {
  AUTO = null;
  const prog = progress();
  const perfect = prog.play !== "auto" && pageState.perfect;
  const useful = usefulOf();
  const reqs = [];
  if (needTap()) reqs.push({ k: "onetap" });
  if (pageState.rNoStr) reqs.push({ k: "onetap", noStr: true });
  const Z = zoneInfo().z;
  if (
    pageState.rTough &&
    Z &&
    toughOf(Z) > 0 &&
    !(pageState.bestZone !== false && (pageState.goal === "money" || pageState.goal === "persell"))
  )
    reqs.push({ k: "tough", v: toughOf(Z) });
  if (pageState.rRings) reqs.push({ k: "rings", n: +prog.rings || 8 });
  (pageState.must || []).forEach((n) => reqs.push({ k: "must", n }));
  (pageState.lims || []).forEach((l) => {
    if (l.s && (l.min !== "" || l.max !== ""))
      reqs.push({ k: "stat", s: l.s, min: l.min === "" ? null : +l.min, max: l.max === "" ? null : +l.max });
  });
  const owned = kind === "owned";
  const needEn =
    pageState.goal === "modifier" && enchantHunt() ? MODIFIER_ENCHANTS[pageState.mod][0] : "";
  const lock = { slots: {} };
  if (pageState.gear)
    Object.entries(pageState.locks || {}).forEach(([k, v]) => {
      if (!v) return;
      if (k.startsWith("slot:")) lock.slots[k.slice(5)] = true;
      else lock[k] = true;
    });
  const allowRune = (r) => owns(r) || (!owned && canGet(r));
  // anything in the game: every piece, enchant, rune and mineral you haven't skipped
  if (kind === "up" && pageState.budget === "all") {
    const nsk = (n) => ptInv.status("item", n) !== "skip";
    return Object.assign(baseSearchConfig(kind, scn), {
      avail: nsk,
      availEn: (n) => !needEn || n === needEn || !SHOVEL_ENCHANTS.has(n),
      canNew: nsk,
      detail: (n) => (owns(n) ? detailOf(n) : null),
      countOf: (n) => (owns(n) ? copiesOf(n) : 0),
      runeSlots: 5,
      runes: RUNES.filter(nsk).filter(noSolo),
      musPairs: null,
      musAvail: (n) => ptInv.status("min", n) !== "skip",
    });
  }
  return {
    buffs: buffSet(scn),
    perfect,
    streak: perfect && pageState.streak,
    sun: pageState.sun,
    nomad: pageState.nomad,
    trkMax: false,
    night: nightOn(),
    avail: owned ? (n) => owns(n) || canMakeNow(n) : (n) => owns(n) || canGet(n),
    availEn: (n) =>
      (!needEn || n === needEn || !SHOVEL_ENCHANTS.has(n)) &&
      (ownsEnchant(n) || (!owned && canGetEnchant(n))),
    detail: (n) => (owns(n) ? detailOf(n) : null),
    countOf: (n) => (owns(n) ? copiesOf(n) : 0),
    canNew: owned ? canMakeNow : canGet,
    reforge: pageState.reforge,
    topRoll: rollPick(),
    muts: mutsOn().length ? mutsOn() : ["None"],
    ringSlots: +prog.rings || 8,
    runeSlots: Math.max(0, +prog.runes ?? 5),
    runes: RUNES.filter(allowRune).filter(noSolo),
    lock,
    museum: true,
    musPairs: owned ? ownedPairs() : null,
    musAvail: owned ? null : canGetMin,
    reqs,
    useful,
    musUseful: useful,
    keepN:
      pageState.goal === "shards"
        ? SHARD_EQUIPMENT.map((x) => x.n)
        : pageState.goal === "treasure"
          ? TREASURE_MAP_EQUIPMENT.map((x) => x.n).concat([...SLOW_EQUIPMENT])
          : tombGoal()
            ? [...VEIN_STAT.keys()]
            : null,
    lowRoll: pageState.goal === "treasure" ? SLOW_EQUIPMENT : null,
    tieW: currentWeights(),
    plainMus: !!pageState.plain,
    tidyMods: 0.001,
    treasured: treasuredOk(),
    skip: ptSkipSet(),
    // parts that do nothing for the goal show as "Any"
    goalOnly: true,
    curShovel: !owned && pageState.budget !== "all" && countWorn() && setupState ? setupState.shovel : "",
    // the shard score is stretched for the search (shardTune), so its random steps are too
    ...(pageState.goal === "shards" ? { t0: 0.4, t1: 0.004, t2: 0.16 } : {}),
    // dredge and luck cap: very different builds come out nearly the same, so each search takes longer
    ...(pageState.goal === "dredge" || pageState.goal === "luckcap" ? { n: 80000 } : {}),
    // luck only breaks ties for walk speed, so it doesn't keep a part
    ...(pageState.goal === "walk" ? { anyTol: 3e-4 } : {}),
  };
}
const RUNES_MARKED = () => RUNES.some((r) => ptInv.status("item", r));

// ---- form ----
// the Simple page: the common goals in plain words
const SIMPLE_GOALS = [
  [
    "onetap",
    "Find rare minerals",
    "The most rare finds per minute: lots of luck, a big pan and fast digging. Good for most players.",
  ],
  ["money", "Make money", "The most money per minute from everything you pan."],
  [
    "items",
    "Get lots of minerals",
    "As many minerals per minute as possible, for crafting materials and Dredge Master requests.",
  ],
  [
    "modifier",
    "Get modifiers",
    "The highest Modifier Boost, for more and rarer modifiers like Mutated and Perfect.",
  ],
  [
    "shards",
    "Farm shards",
    "The most pans per minute for Meteor Shards, with the Frostbound Band if you marked it in What I have or picked everything in the game. Best during a Meteor Shower.",
  ],
  [
    "treasure",
    "Hunt treasure",
    "The most treasure chests per minute from maps you dig up.",
  ],
  ["tomb", "Farm the tomb", "The most rare finds from each vein in the Pharaoh's Tomb. Speed and totems don't count in there."],
  ["hybrid", "Fill my museum", "Heavy, rare finds with good modifiers, for strong museum displays."],
  ["sell", "Sell for more", "The highest Sell Boost. Put it on just before you sell, then switch back."],
];
// settings from All options that still change the result on the Simple page
function hiddenOn() {
  const o = [];
  if ((pageState.must || []).length) o.push("items you must use");
  if (pageState.gear && Object.values(pageState.locks || {}).some(Boolean)) o.push("pieces you keep");
  if ((pageState.lims || []).some((l) => l.min !== "" || l.max !== "")) o.push("stat limits");
  if (pageState.rNoStr || pageState.rRings || pageState.rOneTap) o.push("rules");
  if (editOf()) o.push("changed stat weights");
  if (pageState.pick) o.push("consumables the advisor picks");
  if (pageState.musMax !== "Exotic") o.push("a museum limit");
  if (onlyMod() && !pageState.plain) o.push("only " + onlyMod());
  if (pageState.treasured && !onlyMod() && !pageState.plain) o.push("Treasured minerals");
  if (!pageState.craft) o.push("crafting is off");
  if (pageState.gear && !pageState.reforge) o.push("no reforging of gear you own");
  return o;
}
function drawMode() {
  document.querySelector(".wrap").classList.toggle("simple", !!pageState.simple);
  byId("mode").innerHTML = [
    [1, "Simple"],
    [0, "All options"],
  ]
    .map(
      ([k, l]) =>
        `<button type="button" class="chip" data-mode="${k}" aria-pressed="${!!k === !!pageState.simple}">${l}</button>`,
    )
    .join("");
  const h = pageState.simple ? hiddenOn() : [];
  byId("hidOn").hidden = !h.length;
  byId("hidOn").textContent = h.length ? `Still counted from All options: ${h.join(", ")}.` : "";
}
function drawForm() {
  drawMode();
  const GL = pageState.simple
    ? SIMPLE_GOALS.concat(
        SIMPLE_GOALS.some((g) => g[0] === pageState.goal) ? [] : GOALS.filter((g) => g[0] === pageState.goal),
      )
    : GOALS;
  byId("goal").innerHTML = GL.map(
    ([k, l]) =>
      `<button type="button" class="chip" data-g="${k}" aria-pressed="${pageState.goal === k}">${l}</button>`,
  ).join("");
  byId("goalTxt").textContent = (GL.find((g) => g[0] === pageState.goal) || GL[0])[2];
  byId("custom").hidden = false;
  byId("wHint").textContent =
    pageState.goal === "custom"
      ? "How much each stat matters, 0 to 5. Doubling a stat on weight 2 counts twice as much as on weight 1."
      : "What this preset really weighs at your build in My setup: how much each stat moves its score (the biggest is 5). Move a slider up to lean the preset towards that stat, or down to make it count less (0 ignores it); it keeps its own score.";
  byId("kgFld").hidden = pageState.goal !== "size";
  byId("minFld").hidden =
    (pageState.simple &&
      (pageState.goal === "money" || pageState.goal === "hybrid" || pageState.goal === "hybmod")) ||
    pageState.goal === "sell" ||
    pageState.goal === "custom" ||
    pageState.goal === "dredge" ||
    pageState.goal === "luckcap" ||
    pageState.goal === "shards" ||
    pageState.goal === "treasure" ||
    pageState.goal === "geode" ||
    pageState.goal === "walk";
  byId("drRow").hidden = pageState.goal !== "dredge";
  byId("lcFld").hidden = pageState.goal !== "luckcap";
  byId("lcap").innerHTML = LUCK_CAPS.map(
    (n) =>
      `<button type="button" class="chip" data-lcap="${n}" aria-pressed="${pageState.capLuck === n}">${formatNumber(n, 0)}</button>`,
  ).join("");
  byId("drMode").innerHTML = [
    ["capped", "Capped luck loadout"],
    ["uncapped", "Uncapped loadout"],
  ]
    .map(
      ([k, l]) =>
        `<button type="button" class="chip" data-drm="${k}" aria-pressed="${pageState.drMode === k}">${l}</button>`,
    )
    .join("");
  if (document.activeElement !== byId("drLuck")) byId("drLuck").value = pageState.drLuck;
  {
    const f = pageState.goal === "dredge" ? goalFns() : null;
    byId("drLuckFld").hidden = pageState.drMode !== "capped" || !!(f && f.DRM.length);
    byId("drWhich").innerHTML =
      f && f.DR.length
        ? f.DR.map(
            (d) => `<span class="tg">${escapeHtml(d.m.n)}: ${f.needsCap(d) ? "capped" : "uncapped"}</span>`,
          ).join(" ")
        : "";
  }
  const mm = targetMineral();
  byId("musKg").textContent = "";
  (pageState.dr || []).forEach((d, i) => {
    const q = byId("dq" + i),
      c = byId("dc" + i);
    if (q && document.activeElement !== q) q.value = d.n || "";
    if (c && document.activeElement !== c) c.value = d.c || 1;
  });
  byId("bzFld").hidden = !(pageState.goal === "money" || pageState.goal === "persell");
  byId("bestZone").checked = pageState.bestZone !== false;
  byId("capFld").hidden = !["onetap", "exotics", "items", "size", "tomb", "tombhy", "modifier"].includes(pageState.goal);
  byId("modFld").hidden = pageState.goal !== "modifier";
  byId("mod").innerHTML = HUNT_MODIFIERS.map(
    ([k, l]) => `<option value="${k}"${pageState.mod === k ? " selected" : ""}>${l}</option>`,
  ).join("");
  byId("modTxt").textContent =
    pageState.mod === "Voidtorn"
      ? "Counts the 5% from the Void Touched shovel enchant. Galactic tools give some too, but how many isn't known."
      : pageState.mod === "Crystalline"
        ? "Counts the 10% from the Crystal Touch shovel enchant. Every mineral from a geode is Crystalline too."
        : pageState.mod === "Lunar"
          ? "Only at night, so this counts as playing at night."
          : "All of these want the same build: the highest Modifier Boost.";
  byId("minWhy").textContent =
    pageState.goal === "modifier"
      ? "Pick the mineral you need it on. Leave it empty for any mineral."
      : pageState.simple && pageState.goal !== "money"
        ? "Looking for one mineral? Pick it here. Leave it empty for all of them."
        : pageState.goal === "money"
          ? "Not needed: money uses the zone's whole mix."
          : "With a target, extra luck is only worth what it adds to that mineral's odds (too much can even push you past it).";
  byId("mq").value = pageState.min;
  byId("kg").value = pageState.kg;
  byId("useCap").checked = !!pageState.useCap;
  const p = progress();
  const fz = farmZone(),
    az = (!fz && zoneInfo().z) || autoZone();
  byId("farm").innerHTML =
    `<option value="">Pick for me${az && !(pageState.goal === "money" || pageState.goal === "persell" || tombGoal()) ? ` (${escapeHtml(az)})` : ""}</option>` +
    ptAreas()
      .concat("Limited time")
      .map((a) => {
        const zs = LOCS.filter((l) => l.rg === a && (a === "Limited time" || reached(l.n)));
        return zs.length
          ? `<optgroup label="${escapeHtml(a)}">${zs.map((l) => `<option${fz === l.n ? " selected" : ""}>${escapeHtml(l.n)}</option>`).join("")}</optgroup>`
          : "";
      })
      .join("");
  const li = ptLastIdx();
  const allG = pageState.budget === "all";
  byId("areas").innerHTML =
    ptAreas()
      .map(
        (r, i) =>
          `<button type="button" class="area${!allG && i < li ? " in" : ""}" data-area="${escapeHtml(r)}" aria-pressed="${!allG && i === li}"><b>${escapeHtml(r)}</b>${ptAreaList(r) ? `<small>${escapeHtml(ptAreaList(r))}</small>` : ""}</button>`,
      )
      .join("") +
    `<button type="button" class="area" data-area="*" aria-pressed="${allG}"><b>Everything in the game</b><small>Limited-time gear too</small></button>`;
  byId("topTxt").textContent = allG
    ? "Uses every pan, shovel, piece of equipment and mineral in the game."
    : li < 0
      ? ""
      : `Uses gear and minerals up to ${ptAreas()[li]}. Nothing from later areas${pageState.gear ? ", unless you own or want it" : ""}.`;
  byId("voidOk").checked = ptVoidOk();
  byId("rings").innerHTML = ptInv.ringOpts();
  byId("runeN").innerHTML = [0, 1, 2, 3, 4, 5]
    .map((n) => `<option${+p.runes === n ? " selected" : ""}>${n}</option>`)
    .join("");
  byId("play").value = p.play === "auto" ? "auto" : "manual";
  [
    "perfect",
    "streak",
    "mastered",
    "sun",
    "nomad",
    "night",
    "curOwned",
    "craft",
    "reforge",
    "rOneTap",
    "rNoStr",
    "rTough",
    "rRings",
    "pCheap",
  ].forEach((k) => (byId(k).checked = !!pageState[k]));
  byId("extras").checked = !pageState.plain;
  byId("perfectFld").hidden = p.play === "auto";
  byId("masteredFld").hidden = p.play !== "auto";
  byId("streak").disabled = p.play === "auto" || !pageState.perfect;
  if (pageState.goal === "onetap") {
    byId("rOneTap").checked = true;
    byId("rOneTap").disabled = true;
  } else byId("rOneTap").disabled = false;
  const Z = zoneInfo().z;
  byId("toughTxt").textContent = Z
    ? `${Z} needs Toughness ${toughOf(Z) || "-"}`
    : "Set the zone you farm first";
  // budget
  byId("gear").checked = !!pageState.gear;
  byId("gearBox").hidden = !pageState.gear;
  byId("lockFld").hidden = !pageState.gear;
  const BUD = [
    ["owned", "Only what I own"],
    ["few", "A few upgrades"],
    ["long", "Anything up to my area"],
  ];
  byId("budget").innerHTML = BUD.map(
    ([k, l]) =>
      `<button type="button" class="chip" data-bud="${k}" aria-pressed="${pageState.budget === k}">${l}</button>`,
  ).join("");
  byId("noConsFld").hidden = pageState.budget !== "all";
  byId("budget").hidden = pageState.budget === "all";
  byId("allNoCons").checked = !!pageState.allNoCons;
  byId("budgetTxt").textContent =
    pageState.budget === "owned"
      ? "Just the best way to use what you have."
      : pageState.budget === "few"
        ? "The best build with what you have, plus the few upgrades that help most."
        : pageState.budget === "all"
          ? "Your area is set to everything in the game, so your gear is only used to show what to change."
          : "The best build you can work towards without unlocking a new area.";
  byId("budgetN").hidden = pageState.budget !== "few";
  byId("nUp").innerHTML = [1, 2, 3, 4, 5, 6, 8, 10]
    .map((n) => `<option${+pageState.nUp === n ? " selected" : ""}>${n}</option>`)
    .join("");
  if (!pageState.musExV) {
    pageState.musMax = "Exotic";
    pageState.musExV = 1;
    save();
  } // the default became Exotic: switch everyone once
  byId("musMax").innerHTML = MUSEUM_RARITIES.slice()
    .reverse()
    .map((r) => `<option${pageState.musMax === r ? " selected" : ""}>${r}</option>`)
    .join("");
  byId("muts").innerHTML = MUTATION_NAMES.filter((m) => m !== "Sunforged" || sunforgedOk()).map(
    (m) =>
      `<button type="button" class="chip" data-m="${m}" aria-pressed="${mutsOn().includes(m)}">${m}</button>`,
  ).join("");
  byId("mutsTxt").textContent = mutsOn().length
    ? "It picks the best of these for each piece."
    : "None picked: every piece counts without a mutation.";
  const ban = bannedStats();
  byId("banS").innerHTML = BAN_STATS.map(
    (s) =>
      `<button type="button" class="chip" data-ban="${s}" aria-pressed="${ban.includes(s)}">${ban.includes(s) ? "✕ " : ""}${s}</button>`,
  ).join("");
  byId("banTxt").textContent = ban.length
    ? "Leaves out every piece, passive, enchant, rune, trinket, museum mineral and modifier that raises it. A pan's and shovel's own stats don't count. Boosts you turn on yourself, Must use items and parts you keep stay."
    : "Pick a stat and the build won't use anything that raises it.";
  byId("onlyModFld").hidden = !!pageState.plain;
  byId("onlyU").innerHTML =
    '<option value="">Any, whichever is best</option>' +
    ONLY_MODS.map((u) => `<option value="${escapeHtml(u)}">Only ${escapeHtml(u)}</option>`).join("");
  byId("onlyU").value = onlyMod();
  byId("treFld").hidden = !!pageState.plain || !!onlyMod();
  byId("treOn").checked = !!pageState.treasured;
  drawSkips();
  const roll = rollPick();
  byId("stars").innerHTML = ["5", "6"]
    .map(
      (l) =>
        `<button type="button" class="chip" data-stars="${l}" aria-pressed="${roll.l === l}">${l}★</button>`,
    )
    .join("");
  byId("rollQ").innerHTML = [50, 75, 90, 100]
    .map(
      (q) =>
        `<button type="button" class="chip" data-rollq="${q}" aria-pressed="${roll.q === q}">${q}%</button>`,
    )
    .join("");
  if (document.activeElement !== byId("rollN")) byId("rollN").value = roll.q;
  byId("reforgeFld").hidden = !pageState.gear;
  byId("gearSum").textContent = `Uses gear at ${rollTxt()}, ${mutsOn().filter((m) => m !== "None").join(" or ") || "no mutations"}.${ban.length ? ` Nothing that gives ${ban.join(" or ")}.` : ""}`;
  drawBuffs();
  // rules
  byId("must").innerHTML =
    (pageState.must || [])
      .map(
        (n) =>
          `<button type="button" class="chip" data-unmust="${escapeHtml(n)}" aria-label="Remove ${escapeHtml(n)}">${escapeHtml(n)} ×</button>`,
      )
      .join("") || '<span class="hint">Nothing yet</span>';
  drawLocks();
  byId("lims").innerHTML = (pageState.lims || [])
    .map(
      (l, i) =>
        `<div class="limr"><select data-ls="${i}" aria-label="Stat">${WEIGHT_STATS.map((s) => `<option${l.s === s ? " selected" : ""}>${s}</option>`).join("")}</select><input type="number" min="0" data-lmin="${i}" value="${l.min ?? ""}" placeholder="min" aria-label="Minimum"><input type="number" min="0" data-lmax="${i}" value="${l.max ?? ""}" placeholder="max" aria-label="Maximum"><button type="button" class="lnk" data-ldel="${i}">Remove</button></div>`,
    )
    .join("");
  byId("pSome").value = pageState.pSome;
  byId("pSomeTxt").textContent =
    +pageState.pSome > 0
      ? `Occasional buffs count ${Math.round(pageState.pSome * 100)}% in the ranking.`
      : "Only buffs you keep up always count. Builds that need occasional buffs are shown separately.";
  drawHave();
  drawWeights();
  drawEditNote();
  formulaWeights();
}
// the advisor picks consumables: which kinds
const PICK_KINDS = [
  ["tot", "Totems"],
  ["money", "Money potions"],
  ["other", "Other potions"],
  ["relic", "Relics"],
];
function drawPick() {
  byId("pick").checked = !!pageState.pick;
  byId("showCons").checked = pageState.showCons !== false;
  byId("pickK").hidden = !pageState.pick;
  byId("pickK").innerHTML = PICK_KINDS.map(
    ([k, l]) =>
      `<button type="button" class="chip" data-pk="${k}" aria-pressed="${!!(pageState.pickK || {})[k]}">${l}</button>`,
  ).join("");
}
byId("pick").addEventListener("change", () => {
  pageState.pick = byId("pick").checked;
  save();
  drawPick();
});
byId("showCons").addEventListener("change", () => {
  pageState.showCons = byId("showCons").checked;
  save();
  if (typeof LAST !== "undefined" && LAST) showResult();
});
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-pk]");
  if (b) {
    pageState.pickK = Object.assign({}, pageState.pickK, {
      [b.dataset.pk]: !(pageState.pickK || {})[b.dataset.pk],
    });
    save();
    drawPick();
  }
});
// buffs: one chip each, tap to go Off → Always → Sometimes → Off; each group can be set at once
const BUFF_NEXT = { never: "always", always: "some", some: "never" };
const BUFF_LABEL = { always: "Always", some: "Sometimes", never: "Off" };
function drawBuffs() {
  drawPick();
  const rows = buffRows();
  const chip = (r) => {
    const st = buffState(r.k);
    return `<button type="button" class="bchip" data-bcyc="${escapeHtml(r.k)}" data-st="${st}" title="${escapeHtml(r.fx || "")}"><b>${window.ptIc ? (r.ic ? ptIc(r.ic[0], r.ic[1]) : ptIc(r.n, "Consumable")) : ""}${escapeHtml(r.n)}</b><small>${BUFF_LABEL[st]}${r.price ? ` · <span class="bprice">${escapeHtml(r.price)}</span>` : ""}</small></button>`;
  };
  const grps = [];
  rows.forEach((r) => {
    let g = grps.find((x) => x.n === r.grp);
    if (!g) grps.push((g = { n: r.grp, rows: [] }));
    g.rows.push(r);
  });
  const on = rows.filter((r) => buffState(r.k) !== "never");
  const skipped =
    (extraData.potions || []).filter((p) => isBuffSkipped("pot:" + p.n)).length +
    consumableList.filter((c) => isBuffSkipped("cons:" + c.n)).length +
    BUFF_BOOSTS.filter(([k]) => isBuffSkipped(k)).length;
  const setAll = (gi) =>
    `<span class="bset">${["always", "some", "never"].map((v) => `<button type="button" class="lnk" data-bgrp="${gi}" data-bv="${v}">${v === "never" ? "All off" : "All " + BUFF_LABEL[v].toLowerCase()}</button>`).join("")}</span>`;
  byId("buffs").innerHTML =
    `<p class="bon">${on.length ? `<b>On:</b> ${on.map((r) => `<button type="button" class="bx" data-boff="${escapeHtml(r.k)}" title="Turn off">${escapeHtml(r.n)}${buffState(r.k) === "some" ? " <small>(sometimes)</small>" : ""} ×</button>`).join(" ")}` : "Nothing on. Tap a boost below: once for Always, twice for Sometimes, three times for Off."}</p>` +
    grps
      .map(
        (g, gi) =>
          `<div class="bgrp"><div class="bgh">${escapeHtml(g.n)}${g.n === "Potions" ? ` <button type="button" class="lnk" id="allPots">${pageState.allPots ? "Only money potions and mine" : "Show all potions"}</button> <button type="button" class="lnk" data-mpot="always">Money potions always</button>` : ""}${setAll(gi)}</div><div class="bchips">${g.rows.map(chip).join("")}</div></div>`,
      )
      .join("") +
    (skipped
      ? `<p class="hint">${skipped} boost${skipped === 1 ? "" : "s"} you skipped ${skipped === 1 ? "isn't" : "aren't"} shown and never count${skipped === 1 ? "s" : ""}. To use one again, click it under Skip things.</p>`
      : "");
  drawBuffs.grps = grps;
}
document.addEventListener("click", (e) => {
  const c = e.target.closest("[data-bcyc]");
  if (c) {
    const k = c.dataset.bcyc;
    pageState.buffs[k] = BUFF_NEXT[buffState(k)];
    save();
    drawBuffs();
    return;
  }
  const o = e.target.closest("[data-boff]");
  if (o) {
    pageState.buffs[o.dataset.boff] = "never";
    save();
    drawBuffs();
    return;
  }
  const g = e.target.closest("[data-bgrp]");
  if (g) {
    const gr = (drawBuffs.grps || [])[+g.dataset.bgrp];
    if (gr) gr.rows.forEach((r) => (pageState.buffs[r.k] = g.dataset.bv));
    save();
    drawBuffs();
  }
});
function drawHave() {
  const c = ptInv.counts();
  byId("haveSum").textContent =
    c.own || c.want || c.skip
      ? `In your profile: ${c.own} things you have, ${c.want} you want, ${c.skip} skipped.`
      : "Nothing marked yet. Mark what you have in My setup › What I have, or keep “Count what's in My setup as owned” on.";
  const ea = emptyAreas();
  byId("emptySum").innerHTML = ea.length
    ? `<b>Nothing selected for:</b> ${ea.map(escapeHtml).join(", ")}. These count as nothing unlocked. <button type="button" class="lnk" data-editinv>Mark them in What I have</button>`
    : "";
  byId("emptySum").hidden = !ea.length;
  byId("startSum").textContent =
    "The build is compared with what's in My setup now. To start from a build sheet, load it into My setup first.";
}
// pieces of your current build you can keep fixed
async function drawLocks() {
  let snap = null;
  try {
    const cw = await parentWin.ptCalcWin();
    snap = cw.ptAdv.snapshot();
  } catch (e) {}
  if (!snap) {
    byId("locks").innerHTML = '<span class="hint">Open My setup once to see your pieces.</span>';
    return;
  }
  const parts = [
    ["pan", snap.pan + (snap.panEn ? ", " + snap.panEn : "")],
    ["shovel", snap.shovel + (snap.shEn ? ", " + snap.shEn : "")],
    ["trinket", snap.trinket || ""],
  ]
    .concat(
      Object.entries(snap.slots || {})
        .filter(([, v]) => v && v.n)
        .map(([k, v]) => ["slot:" + k, v.n]),
    )
    .concat([
      ["museum", "Museum"],
      ["runes", "Runes"],
    ])
    .filter((x) => x[1]);
  byId("locks").innerHTML = parts
    .map(
      ([k, l]) =>
        `<button type="button" class="chip" data-lock="${escapeHtml(k)}" aria-pressed="${!!(pageState.locks || {})[k]}">${escapeHtml(l)}</button>`,
    )
    .join("");
}
// custom weights
byId("weights").innerHTML = WEIGHT_STATS.concat(DERIVED_WEIGHTS)
  .map(
    (s) =>
      `${s === DERIVED_WEIGHTS[0] ? `<span class="wsep">Per minute, from your digs and shakes</span>` : ""}<label class="wt" data-row="${s}"><span>${s}</span><input type="range" min="0" max="5" step="0.1" data-w="${s}" aria-label="${s} weight"><input type="number" class="wn" min="0" max="5" step="0.1" data-w="${s}" aria-label="${s} weight, exact"></label>`,
  )
  .join("");
const roundWeight = (v) => Math.round(Math.min(5, Math.max(0, +v || 0)) * 10) / 10;
// roughly how each preset weighs the stats, shown on the sliders (moving one turns it into Custom)
const PRESET_WEIGHTS = {
  onetap: { "Rare finds per minute": 5 },
  money: { Luck: 1, Capacity: 1, "Size Boost": 1, "Modifier Boost": 1, "Sell Boost": 1 },
  sell: { "Sell Boost": 5 },
  persell: { "Size Boost": 2, "Modifier Boost": 2, "Sell Boost": 2, Luck: 0.5, Capacity: 0.3 },
  hybrid: { "Rare finds per minute": 3.5, "Modifier Boost": 5, "Size Boost": 2.5 },
  hybmod: { "Rare finds per minute": 0.6, "Modifier Boost": 5, "Size Boost": 2 },
  size: { "Size Boost": 5, Luck: 0.1 },
  items: { "Minerals per minute": 5 },
  shards: { "Dig Speed": 5, "Shake Speed": 4, "Shake Strength": 2, "Dig Strength": 2 },
  modifier: { "Modifier Boost": 5 },
  dredge: { "Minerals per minute": 3, Luck: 1, Capacity: 1, "Dig Strength": 1 },
  luckcap: { "Minerals per minute": 3, Luck: 1, Capacity: 1, "Dig Strength": 1 },
  exotics: { Luck: 1, Capacity: 0.6 },
  tomb: { Luck: 1, Capacity: 0.6 },
  tombhy: { "Modifier Boost": 5, "Size Boost": 2.5, Luck: 3.5, Capacity: 2 },
  geode: { Luck: 5, "Size Boost": 5 },
  walk: { "Walk Speed": 5 },
  treasure: { Capacity: 3 },
};
// what each stat really weighs in a preset: how much the score moves when the stat moves, at your build in My setup
// (the same scale as Custom: score ∝ (1 + stat)^weight), scaled so the biggest is 5
let presetWeights = { key: "", w: null };
async function formulaWeights() {
  if (pageState.goal === "custom") return;
  let tot = null,
    st = null;
  try {
    const cw = await parentWin.ptCalcWin();
    tot = cw.ptAdv.totals();
    st = cw.ptAdv.snapshot();
  } catch (e) {}
  if (!tot || !st) return;
  const key =
    pageState.goal +
    "|" +
    JSON.stringify(tot) +
    "|" +
    (pageState.min || "") +
    "|" +
    (pageState.kg || "") +
    "|" +
    (zoneInfo().z || "") +
    "|" +
    pageState.drMode +
    "|" +
    pageState.capLuck +
    "|" +
    pageState.bestZone +
    "|" +
    pageState.mod;
  if (presetWeights.key === key && presetWeights.w) return;
  let g;
  try {
    g = goalFns(true).g;
  } catch (e) {
    return;
  }
  const t0 = Object.assign({}, tot);
  const v0 = g.val(t0, st);
  if (!(v0 > 0) || !isFinite(v0)) return;
  const e = {};
  WEIGHT_STATS.forEach((s2) => {
    // % stats move as a multiplier (1 + x%), the rest as (1 + x)
    const x = +t0[s2] || 0,
      pc = PCT_STATS.includes(s2),
      x1 = pc ? (100 + x) * 1.05 - 100 : (1 + x) * 1.05 - 1,
      t1 = Object.assign({}, t0, { [s2]: x1 });
    let v1;
    try {
      v1 = g.val(t1, st);
    } catch (er) {
      return;
    }
    const el = Math.log(v1 / v0) / Math.log(1.05);
    if (isFinite(el) && el > 0.02) e[s2] = el;
  });
  const mx = Math.max(0, ...Object.values(e));
  const w = {};
  Object.entries(e).forEach(([k, v]) => (w[k] = mx > 0 ? (v / mx) * 5 : 0));
  presetWeights = { key, w, flat: mx < 0.05 };
  drawWeights();
  drawEditNote();
  if (presetWeights.flat && !editOf())
    byId("wHint").textContent =
      "At your build in My setup, no stat moves this goal's score much any more, so these weights are relative and small changes don't matter. Move a slider to lean the preset towards that stat.";
}
const baseWeights = () =>
  presetWeights.w && presetWeights.key.startsWith(pageState.goal + "|")
    ? presetWeights.w
    : PRESET_WEIGHTS[pageState.goal] || {};
const editOf = () =>
  pageState.goal !== "custom" &&
  pageState.adj &&
  pageState.adj[pageState.goal] &&
  pageState.adj[pageState.goal].w &&
  Object.keys(pageState.adj[pageState.goal].w).length
    ? pageState.adj[pageState.goal]
    : null;
const currentWeights = () =>
  pageState.goal === "custom" ? pageState.w : Object.assign({}, baseWeights(), (editOf() || {}).w || {});
function drawWeights(skip) {
  const W = currentWeights();
  WEIGHT_STATS.concat(DERIVED_WEIGHTS).forEach((s) => {
    const v = roundWeight(W[s]);
    document.querySelectorAll(`[data-w="${s}"]`).forEach((i) => {
      if (i !== skip) i.value = i.type === "number" ? v.toFixed(1) : v;
    });
    document.querySelector(`[data-row="${s}"]`).classList.toggle("off", !(v > 0));
  });
}
// "Edited" line with a reset, under the sliders of a preset you changed
function drawEditNote() {
  const ed = editOf(),
    el = byId("wEdit");
  if (!el) return;
  el.hidden = !ed;
  if (ed)
    el.innerHTML = `<b>Edited preset.</b> It still uses its own score, leaned by your changes: ${
      Object.entries(ed.w)
        .filter(([k, v]) => roundWeight(v) !== roundWeight(ed.base[k]))
        .map(
          ([k, v]) => `${escapeHtml(k)} ${roundWeight(ed.base[k]).toFixed(1)} → ${roundWeight(v).toFixed(1)}`,
        )
        .join(", ") || "no changes"
    }. <button type="button" class="lnk" data-wreset>Reset to the preset</button>`;
}
document.addEventListener("click", (e) => {
  if (e.target.closest("[data-wreset]")) {
    if (pageState.adj) delete pageState.adj[pageState.goal];
    save();
    drawWeights();
    drawEditNote();
  }
});
byId("weights").addEventListener("input", (e) => {
  const t = e.target.closest("[data-w]");
  if (!t) return;
  // a preset stays itself: the slider tilts its score (its own score and museum share still show in the result)
  if (pageState.goal !== "custom") {
    pageState.adj = pageState.adj || {};
    const a =
      pageState.adj[pageState.goal] ||
      (pageState.adj[pageState.goal] = { base: Object.assign({}, baseWeights()), w: {} });
    a.w[t.dataset.w] = roundWeight(t.value);
    save();
    drawWeights(t);
    drawEditNote();
    return;
  }
  pageState.w[t.dataset.w] = roundWeight(t.value);
  save();
  drawWeights(t);
});

makeAutocomplete({
  inp: byId("mq"),
  free: true,
  strict: "pick",
  items: MINS.map((m) => ({ n: m.n, tag: m.r, ic: m.ic, col: rarityColor(m.r) })),
  icon: () => {
    const m = targetMineral();
    return m && m.ic;
  },
  pick: (x) => {
    pageState.min = x.n;
    save();
    drawForm();
  },
});
// Dredge Master: which loadout, and the luck to reach
document.addEventListener("click", (e) => {
  const lc = e.target.closest("[data-lcap]");
  if (lc) {
    pageState.capLuck = +lc.dataset.lcap;
    save();
    drawForm();
    return;
  }
  const b = e.target.closest("[data-drm]");
  if (b) {
    pageState.drMode = b.dataset.drm;
    save();
    drawForm();
  }
});
byId("drLuck").addEventListener("change", () => {
  pageState.drLuck = Math.max(1, +byId("drLuck").value || 75000);
  save();
  drawForm();
});
// Dredge Master: three requests
[0, 1, 2].forEach((i) => {
  makeAutocomplete({
    inp: byId("dq" + i),
    free: true,
    strict: "pick",
    items: MINS.map((m) => ({ n: m.n, tag: m.r, ic: m.ic, col: rarityColor(m.r) })),
    icon: () => {
      const m = MINS.find((x) => x.n === (pageState.dr[i] || {}).n);
      return m && m.ic;
    },
    pick: (x) => {
      pageState.dr[i] = Object.assign({ c: 1 }, pageState.dr[i], { n: x.n });
      save();
      drawForm();
    },
  });
  byId("dq" + i).addEventListener("change", () => setTimeout(drawForm, 0));
  byId("dq" + i).addEventListener("change", () => {
    if (!byId("dq" + i).value.trim()) {
      pageState.dr[i] = { n: "", c: 1 };
      save();
    }
  });
  byId("dc" + i).addEventListener("change", () => {
    pageState.dr[i] = Object.assign({ n: "" }, pageState.dr[i], {
      c: Math.max(1, +byId("dc" + i).value || 1),
    });
    save();
  });
});
byId("mq").addEventListener("change", () => {
  if (!byId("mq").value.trim()) {
    pageState.min = "";
    save();
    drawForm();
  }
});
makeAutocomplete({
  inp: byId("skQ"),
  free: true,
  strict: "pick",
  keep: true,
  get items() {
    return skipItems();
  },
  off: (x) => (isSkipped(x.k) ? x.n + " is already skipped" : ""),
  pick: (x) => {
    byId("skQ").value = "";
    setSkip(x.k, true);
  },
});
makeAutocomplete({
  inp: byId("mustQ"),
  cur: () => "",
  items: gameData.equip
    .map((x) => ({
      n: x.n,
      tag: x.r + " " + x.slot,
      ic: gameData.eimg && gameData.eimg[x.img],
      col: rarityColor(x.r),
    }))
    .concat(
      gameData.gear.pans.map((x) => ({ n: x.name, tag: "Pan" })),
      gameData.gear.shovels.map((x) => ({ n: x.name, tag: "Shovel" })),
      (extraData.trinkets || []).map((t) => ({ n: t.n, tag: "Trinket" })),
      RUNES.map((n) => ({ n, tag: "Rune" })),
    ),
  pick: (x) => {
    if (!pageState.must.includes(x.n)) pageState.must.push(x.n);
    byId("mustQ").value = "";
    save();
    drawForm();
  },
});
document.addEventListener("click", (e) => {
  const g = e.target.closest("[data-g]");
  if (g) {
    pageState.goal = g.dataset.g;
    save();
    drawForm();
    return;
  }
  const bn = e.target.closest("[data-ban]");
  if (bn) {
    const s = bn.dataset.ban,
      on = bannedStats();
    pageState.ban = on.includes(s) ? on.filter((x) => x !== s) : on.concat([s]);
    save();
    drawForm();
    return;
  }
  const sq = e.target.closest("[data-stars],[data-rollq]");
  if (sq) {
    if (sq.dataset.stars) pageState.stars = sq.dataset.stars;
    else pageState.rollQ = +sq.dataset.rollq;
    save();
    drawForm();
    return;
  }
  const bd = e.target.closest("[data-bud]");
  if (bd) {
    pageState.budget = bd.dataset.bud;
    save();
    drawForm();
    return;
  }
  const m = e.target.closest("[data-m]");
  if (m) {
    const n = m.dataset.m,
      on = pageState.plain ? [] : pageState.muts;
    pageState.muts = on.includes(n) ? on.filter((x) => x !== n) : on.concat([n]);
    pageState.plain = false;
    save();
    drawForm();
    return;
  }
  const mp = e.target.closest("[data-mpot]");
  if (mp) {
    MONEY_POTS.forEach((n) => (pageState.buffs["pot:" + n] = mp.dataset.mpot));
    save();
    drawBuffs();
    return;
  }
  const b = e.target.closest("[data-bk]");
  if (b) {
    pageState.buffs[b.dataset.bk] = b.dataset.bv;
    save();
    drawBuffs();
    return;
  }
  if (e.target.closest("#allPots")) {
    pageState.allPots = !pageState.allPots;
    save();
    drawBuffs();
    return;
  }
  const um = e.target.closest("[data-unmust]");
  if (um) {
    pageState.must = pageState.must.filter((x) => x !== um.dataset.unmust);
    save();
    drawForm();
    return;
  }
  const lk = e.target.closest("[data-lock]");
  if (lk) {
    pageState.locks = pageState.locks || {};
    pageState.locks[lk.dataset.lock] = !pageState.locks[lk.dataset.lock];
    save();
    lk.setAttribute("aria-pressed", String(!!pageState.locks[lk.dataset.lock]));
    return;
  }
  const ld = e.target.closest("[data-ldel]");
  if (ld) {
    pageState.lims.splice(+ld.dataset.ldel, 1);
    save();
    drawForm();
    return;
  }
});
byId("limAdd").onclick = () => {
  pageState.lims.push({ s: "Luck", min: "", max: "" });
  save();
  drawForm();
};
byId("lims").addEventListener("change", (e) => {
  const t = e.target;
  const i = +(t.dataset.ls ?? t.dataset.lmin ?? t.dataset.lmax);
  if (!pageState.lims[i]) return;
  if (t.dataset.ls != null) pageState.lims[i].s = t.value;
  if (t.dataset.lmin != null) pageState.lims[i].min = t.value;
  if (t.dataset.lmax != null) pageState.lims[i].max = t.value;
  // a lowest above the highest can't be met by any build: the box you didn't just fill in is emptied
  const l = pageState.lims[i];
  if (l.min !== "" && l.max !== "" && +l.min > +l.max) {
    if (t.dataset.lmin != null) l.max = "";
    else l.min = "";
    ptSay("The minimum can't be above the maximum");
    save();
    drawForm();
    return;
  }
  save();
});
[
  "perfect",
  "streak",
  "mastered",
  "sun",
  "nomad",
  "night",
  "curOwned",
  "craft",
  "reforge",
  "rOneTap",
  "rNoStr",
  "rTough",
  "rRings",
  "pCheap",
  "useCap",
].forEach((k) =>
  byId(k).addEventListener("change", () => {
    pageState[k] = byId(k).checked;
    if (k === "mastered") ptInv.set("en", "Mastered", pageState.mastered ? "own" : "");
    save();
    drawForm();
  }),
);
byId("rollN").addEventListener("input", () => {
  if (byId("rollN").value === "") return;
  pageState.rollQ = Math.round(Math.min(100, Math.max(0, +byId("rollN").value || 0)));
  save();
  drawForm();
});
byId("rollN").addEventListener("blur", () => (byId("rollN").value = rollPick().q));
byId("bestZone").addEventListener("change", () => {
  pageState.bestZone = byId("bestZone").checked;
  save();
});
byId("mod").addEventListener("change", () => {
  pageState.mod = byId("mod").value;
  save();
  drawForm();
});
byId("kg").addEventListener("change", () => {
  pageState.kg = byId("kg").value;
  save();
});
byId("allNoCons").addEventListener("change", () => {
  pageState.allNoCons = byId("allNoCons").checked;
  save();
  drawForm();
});
byId("treOn").addEventListener("change", () => {
  pageState.treasured = byId("treOn").checked;
  save();
  drawForm();
});
byId("onlyU").addEventListener("change", () => {
  pageState.onlyMod = byId("onlyU").value;
  save();
  drawForm();
});
byId("musMax").addEventListener("change", () => {
  pageState.musMax = byId("musMax").value;
  save();
});
byId("nUp").addEventListener("change", () => {
  pageState.nUp = +byId("nUp").value;
  save();
});
byId("pSome").addEventListener("input", () => {
  pageState.pSome = +byId("pSome").value;
  save();
  byId("pSomeTxt").textContent =
    +pageState.pSome > 0
      ? `Occasional buffs count ${Math.round(pageState.pSome * 100)}% in the ranking.`
      : "Only buffs you keep up always count. Builds that need occasional buffs are shown separately.";
});
byId("voidOk").addEventListener("change", () => {
  ptInv.setProg({ void: byId("voidOk").checked });
  drawForm();
});
// step 1: the newest area you've unlocked, or the whole game
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-area]");
  if (!b) return;
  const a = b.dataset.area;
  if (a === "*") pageState.budget = "all";
  else {
    if (pageState.budget === "all") pageState.budget = "long";
    ptInv.setProg({ top: a });
  }
  save();
  drawForm();
  const n = document.querySelector(`[data-area="${CSS.escape(a)}"]`);
  if (n) n.focus({ preventScroll: true });
});
byId("gear").addEventListener("change", () => {
  pageState.gear = byId("gear").checked;
  if (!pageState.gear && pageState.budget !== "all") pageState.budget = "long";
  save();
  drawForm();
});
// plain: no mutations and no museum modifiers
byId("extras").addEventListener("change", () => {
  pageState.plain = !byId("extras").checked;
  save();
  drawForm();
});
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-plain]");
  if (!b || byId("run").disabled) return;
  pageState.plain = b.dataset.plain === "1";
  save();
  drawForm();
  byId("run").click();
});
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-mode]");
  if (!b) return;
  pageState.simple = b.dataset.mode === "1";
  save();
  drawForm();
  drawFolds();
  if (LAST) showResult();
});
[
  ["farm", "farm"],
  ["rings", "rings"],
  ["runeN", "runes"],
  ["play", "play"],
].forEach(([id, k]) =>
  byId(id).addEventListener("change", () => {
    ptInv.setProg({ [k]: k === "rings" || k === "runes" ? +byId(id).value : byId(id).value });
    drawForm();
  }),
);
document.addEventListener("click", (e) => {
  if (e.target.closest("[data-editinv]")) byId("editInv").click();
});
byId("editInv").onclick = () => {
  try {
    parentWin.ptCallTool("calc", "ptOpenInventory");
  } catch (e) {}
};
byId("fromSetup").onclick = () => {
  try {
    parentWin.show("calc");
  } catch (e) {}
};
byId("fromSheet").onclick = () => {
  try {
    parentWin.ptPickBuild();
  } catch (e) {}
};
window.ptInvChanged = () => {
  if (!document.activeElement || !document.activeElement.closest(".step")) drawForm();
  else drawHave();
};
window.ptRefresh = () => {
  drawLocks();
  drawHave();
};
(async () => {
  try {
    const cw = await parentWin.ptCalcWin();
    consumableList = cw.ptConsumables ? cw.ptConsumables() : [];
  } catch (e) {}
  drawForm();
})();
drawForm();

// every step folds down to its title line: click the title, or Collapse all
const STEPS = () => [...document.querySelectorAll("section.step")];
function drawFolds() {
  if (pageState.foldV !== 4) {
    pageState.fold = [];
    pageState.foldV = 4;
    save();
  } // the steps were regrouped: start unfolded
  const f = pageState.fold || [];
  STEPS().forEach((sec, i) => {
    const h = sec.querySelector("h2");
    const rb = sec.querySelector("#rulesBox");
    if (rb) {
      if (!rb.dataset.wired) {
        rb.dataset.wired = "1";
        rb.addEventListener("toggle", () => {
          pageState.fold = pageState.fold || [];
          pageState.fold[i] = !rb.open;
          save();
          drawFoldBtn();
        });
      }
      rb.open = !f[i];
      return;
    }
    sec.classList.toggle("folded", !!f[i] && !pageState.simple);
    if (pageState.simple) {
      h.removeAttribute("role");
      h.removeAttribute("tabindex");
      h.removeAttribute("aria-expanded");
      return;
    }
    h.setAttribute("role", "button");
    h.setAttribute("tabindex", "0");
    h.setAttribute("aria-expanded", String(!f[i]));
  });
  drawFoldBtn();
}
const allFolded = () => STEPS().every((_, i) => (pageState.fold || [])[i]);
const drawFoldBtn = () => (byId("foldAll").textContent = allFolded() ? "Expand all" : "Collapse all");
const toggleStep = (i) => {
  if (pageState.simple) return;
  pageState.fold = pageState.fold || [];
  pageState.fold[i] = !pageState.fold[i];
  save();
  drawFolds();
};
document.addEventListener("click", (e) => {
  const h = e.target.closest("section.step > h2");
  if (!h || e.target.closest("button,a,input,select,label")) return;
  toggleStep(STEPS().indexOf(h.parentElement));
});
document.addEventListener("keydown", (e) => {
  const h = e.target.closest && e.target.closest("section.step > h2");
  if (h && (e.key === "Enter" || e.key === " ")) {
    e.preventDefault();
    toggleStep(STEPS().indexOf(h.parentElement));
  }
});
byId("foldAll").onclick = () => {
  const v = !allFolded();
  pageState.fold = STEPS().map(() => v);
  save();
  drawFolds();
};
drawFolds();
