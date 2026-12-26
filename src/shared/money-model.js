// ---- the money and drop model, shared by the Build advisor and Money maker ----
// drop model (same as Luck odds / Best luck cap): each mineral's chance per pick at a given luck
const CAP_EFF = 0.56,
  CAPS = [1, 5, 10, 25, 50, 100, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000];
const LOCATION_DROPS = {};
gameData.mins.forEach((m) =>
  (m.ch || []).forEach((c) => {
    const l = c[0];
    const p = parseFloat(String(c[1]).replace(/[%,]/g, "")) / 100;
    if (!(p > 0)) return;
    (LOCATION_DROPS[l] = LOCATION_DROPS[l] || []).push({ m, p });
  }),
);
function fullList(loc) {
  const b = baseLoc(loc);
  const own = LOCATION_DROPS[loc] || [];
  let out;
  if (b !== loc && LOCATION_DROPS[b])
    out = LOCATION_DROPS[b].filter((x) => !own.some((y) => y.m === x.m)).concat(own);
  else if (own.length < 2) {
    const seen = new Set();
    out = [];
    Object.keys(LOCATION_DROPS)
      .filter((v) => v !== loc && baseLoc(v) === loc)
      .forEach((v) =>
        LOCATION_DROPS[v].concat(own).forEach((x) => {
          if (!seen.has(x.m)) {
            seen.add(x.m);
            out.push(x);
          }
        }),
      );
  } else out = [...own];
  return out.length < 2 ? [] : out;
}
function effectiveShare(loc, m) {
  const list = fullList(loc).sort((a, b) => a.p - b.p);
  const tot = list.reduce((s, x) => s + x.p, 0);
  const x = list.find((y) => y.m === m);
  if (!x) return null;
  const [lo, hi, sn] = tieSpan(list, x, tot),
    rb = rareBand(tot / x.p);
  const f = (l) => Math.pow(1 - lo, l) - Math.pow(1 - hi, l);
  return (L) =>
    ((0.2891 * f(1) +
      0.028 * f(Math.max(1, 0.04317 * L)) +
      0.1905 * f(Math.max(1, 0.40579 * L)) +
      0.4924 * f(Math.max(1, 1.74153 * L))) /
      sn) *
    rb;
}
const MINS = gameData.mins
  .filter((m) => Object.keys(LOCATION_DROPS).some((l) => fullList(l).some((x) => x.m === m)))
  .sort((a, b) => a.n.localeCompare(b.n));
const zonesOf = (m) =>
  Object.keys(LOCATION_DROPS).filter(
    (l) => fullList(l).some((x) => x.m === m) && (LOCATION_DROPS[l].length > 1 || baseLoc(l) !== l),
  );
const LOCS = gameData.locs || [];
const toughnessCache = {},
  toughOf = (z) =>
    toughnessCache[z] !== undefined ? toughnessCache[z] : (toughnessCache[z] = computeToughness(z));
const computeToughness = (z) => {
  const l = LOCS.find((x) => x.n === z || x.n === baseLoc(z || ""));
  const t = l ? parseFloat(l.t) : NaN;
  return isFinite(t) ? t : 0;
};
// the zone the goal is worked out in: where you farm, or the best zone for your target mineral if it doesn't drop there
// a value that's slow to work out at every luck: worked out at fixed luck steps (2.5% apart) and drawn straight between them,
// so more luck always counts and the answer doesn't depend on which build was tried first
// (.at(x) takes the step itself, luckStep(L), for callers that read many curves at one luck)
const luckStep = (L) => Math.log(Math.max(1, L)) * 40;
const luckCurve = (f) => {
  const C = [],
    at = (k) => (C[k] !== undefined ? C[k] : (C[k] = f(Math.exp(k / 40)))),
    rd = (x) => {
      const k = Math.floor(x),
        a = at(k);
      return a + (at(k + 1) - a) * (x - k);
    },
    g = (L) => rd(luckStep(L));
  g.at = rd;
  return g;
};
// the richest of several zones at a luck: zs [{z, t, val}] (t = Toughness it needs, val = a luckCurve)
// (worked out at the same fixed luck steps, once per set of zones a shovel can dig)
const richestCache = new WeakMap();
const richest = (zs, L, tough) => {
  let R = richestCache.get(zs);
  if (!R) richestCache.set(zs, (R = { t: [...new Set(zs.map((x) => x.t))].sort((a, b) => a - b), at: [] }));
  let n = 0;
  while (n < R.t.length && R.t[n] <= tough) n++;
  const C = R.at[n] || (R.at[n] = []),
    at = (k) => {
      if (C[k]) return C[k];
      let z = "",
        v = 0;
      for (let i = 0; i < zs.length; i++) {
        if (zs[i].t > tough) continue;
        const y = zs[i].val.at(k);
        if (y > v) {
          v = y;
          z = zs[i].z;
        }
      }
      return (C[k] = { z, v });
    };
  const x = luckStep(L),
    k = Math.floor(x),
    a = at(k),
    b = at(k + 1);
  return { z: a.z, v: a.v + (b.v - a.v) * (x - k) };
};
// how a pan goes (same timing as Pan speed)
// (digs are an average when some of them crit: t.crit, from My setup's totals)
const digsOf = (t) => ptDigs(t.Capacity, t["Dig Strength"], t.crit);
const digsTxt = (n) => formatNumber(n, Math.abs(n - Math.round(n)) > 1e-6 ? 1 : 0);
const shakesOf = (t) =>
  Math.min(
    Math.ceil(Math.max(1, t.Capacity)),
    Math.ceil(Math.max(1, t.Capacity) / Math.max(1e-9, t["Shake Strength"])),
  );
const panTime = (t) =>
  digsOf(t) * 143.9 * Math.pow(Math.max(1, t["Dig Speed"]), -0.9324) +
  shakesOf(t) / ((23.514 * Math.max(1, t["Shake Speed"])) / (442.88 + Math.max(1, t["Shake Speed"]))) +
  1.15;
// what modifiers add to an average mineral's price, from the measured findings (same model as Modifier odds):
// the chance of any modifier at your Modifier Boost, which modifier it is (several rolls keeping the rarest, more with
// boost and luck), and each modifier's sell multiplier (src/data/modInfo.js)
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
const MODIFIER_MIX = [0.313, 0.127, 0.559],
  MODIFIER_PART = 0.172;
const MODIFIER_PRICE = Object.fromEntries((gameData.modInfo || []).map((m) => [m[0], m[1]]));
const modStrength = (mbx, luck) =>
  Math.max(1, 17.49 * Math.pow(Math.max(0, +mbx || 0), 0.838) + (0.49 * Math.max(0, +luck || 0)) / 1000);
function modShares(mb, luck, night) {
  const list = MODIFIER_WEIGHTS.filter(([k]) => night || k !== "Lunar"),
    tot = list.reduce((a, x) => a + x[1], 0);
  const f = (N) => {
    let a = 0;
    const o = {};
    list.forEach(([k, w]) => {
      const p = w / tot;
      o[k] = Math.pow(1 - a, N) - Math.pow(Math.max(0, 1 - a - p), N);
      a += p;
    });
    return o;
  };
  const L = modStrength(Math.max(1, mb) / 100, luck),
    parts = [f(1), f(Math.max(1, L * MODIFIER_PART)), f(L)],
    sh = {};
  list.forEach(
    ([k]) =>
      (sh[k] = MODIFIER_MIX[0] * parts[0][k] + MODIFIER_MIX[1] * parts[1][k] + MODIFIER_MIX[2] * parts[2][k]),
  );
  return sh;
}
// average price multiplier of one mineral: unmodified ones at ×1, modified ones at their modifier's multiplier
// (the same shares as modShares, summed straight into the price: a modifier's share is the difference between two powers,
// so each power is worked out once)
const modValueTableCache = {};
const modValueTable = (night) => {
  const list = MODIFIER_WEIGHTS.filter(([k]) => night || k !== "Lunar"),
    tot = list.reduce((a, x) => a + x[1], 0);
  let a = 0;
  return {
    left: list.map(([, w]) => Math.max(0, 1 - (a += w / tot))),
    pr: list.map(([k]) => MODIFIER_PRICE[k] || 1),
    k: list.map((x) => x[0]),
  };
};
const modValueTableFor = (night) =>
  modValueTableCache[night ? 1 : 0] || (modValueTableCache[night ? 1 : 0] = modValueTable(night));
const modAverage = (N, T) => {
  let p = 1,
    s = 0;
  for (let i = 0; i < T.left.length; i++) {
    const q = N === 1 ? T.left[i] : Math.pow(T.left[i], N);
    s += (p - q) * T.pr[i];
    p = q;
  }
  return s;
};
// (kept as a curve over the modifier strength, at steps of 0.5%)
const modPriceCurve = [0, 1].map((n) => {
  const C = [];
  return (k) => {
    if (C[k] !== undefined) return C[k];
    const T = modValueTableFor(!!n),
      L = Math.exp(k / 200);
    return (C[k] =
      MODIFIER_MIX[0] * modAverage(1, T) +
      MODIFIER_MIX[1] * modAverage(Math.max(1, L * MODIFIER_PART), T) +
      MODIFIER_MIX[2] * modAverage(L, T));
  };
});
const modValue = (mb, luck, night) => {
  const q = ptAnyMod(mb),
    x = Math.log(modStrength(Math.max(1, mb) / 100, luck || 0)) * 200,
    k = Math.floor(x),
    C = modPriceCurve[night ? 1 : 0],
    a = C(k);
  return 1 - q + q * (a + (C(k + 1) - a) * (x - k));
};
// the chance that a modified find has one of the n rarest modifiers (n counted in MODIFIER_WEIGHTS's order)
const modTopChance = (mb, luck, night, last) => {
  const T = modValueTableFor(night),
    l = T.left[T.k.indexOf(last)],
    L = modStrength(Math.max(1, mb) / 100, luck || 0);
  return (
    1 -
    MODIFIER_MIX[0] * l -
    MODIFIER_MIX[1] * Math.pow(l, Math.max(1, L * MODIFIER_PART)) -
    MODIFIER_MIX[2] * Math.pow(l, L) -
    (1 - MODIFIER_MIX[0] - MODIFIER_MIX[1] - MODIFIER_MIX[2])
  );
};
// the chance that one find has this modifier: one of the panning ones, "Any", "Cosmic+" (Cosmic or rarer), or the two an enchant gives
// at a known rate (Void Touched 5% Voidtorn, Crystal Touch 10% Crystalline). Galactic tools give Voidtorn too, but not at a known rate
const MODIFIER_ENCHANTS = { Voidtorn: ["Void Touched", 0.05], Crystalline: ["Crystal Touch", 0.1] };
const modChance = (k, t, st, night) => {
  if (st && st.b && st.b.purity) return 0;
  const en = MODIFIER_ENCHANTS[k];
  if (en) return st && st.shEn === en[0] ? en[1] : 0;
  const mb = t["Modifier Boost"],
    q = ptAnyMod(mb);
  if (k === "Any") return q;
  const n = night || k === "Lunar";
  if (k === "Cosmic+") return q * modTopChance(mb, t.Luck, n, "Cosmic");
  const i = modValueTableFor(n).k.indexOf(k);
  if (i < 0) return 0;
  return (
    q *
    Math.max(
      0,
      modTopChance(mb, t.Luck, n, k) - (i ? modTopChance(mb, t.Luck, n, modValueTableFor(n).k[i - 1]) : 0),
    )
  );
};
// Volcanic rune: +25% Size Boost on Scorching ores, before the multipliers (museum, XP Cookie). Set by My setup's totals:
// t.scorch = the share of ores that are Scorching (0 without the rune), t.volc = the Size Boost they get after the multipliers
// how much bigger a Scorching ore is than the others, and the average over all ores
const scorchingFactor = (t) => 1 + (t.volc || 0) / Math.max(1, 100 + (+t["Size Boost"] || 0));
const scorchingSize = (t) => 1 + (scorchingFactor(t) - 1) * (t.scorch || 0);
const effectiveSizeBoost = (t) => (+t["Size Boost"] || 0) + (t.volc || 0) * (t.scorch || 0);
// its effect on the average price: Scorching ores also sell for more, so they weigh more in the average
const scorchingMoney = (t, mod) =>
  1 + ((scorchingFactor(t) - 1) * (t.scorch || 0) * (MODIFIER_PRICE.Scorching || 1)) / Math.max(1e-9, mod);
// the same for a build: the Purity rune stops modifiers, so every ore sells at ×1
const modValueForBuild = (t, st, night) =>
  st && st.b && st.b.purity ? 1 : modValue(t["Modifier Boost"], t.Luck, night);
// weight model, kept per capacity step. Its sf reads from a table (filled on first use), as builds are scored with it millions of times
const weightModelCache = {};
const weightModelFor = (cap) => {
  const k = Math.round(Math.max(1, cap) / 50) * 50;
  return weightModelCache[k] || (weightModelCache[k] = tabledWeightModel(k));
};
function tabledWeightModel(cap) {
  const model = buildWeightModel(cap),
    N = 590, // steps of 0.025, so the bend at 1.875 falls on one
    step = (WT_MAX - WT_MIN) / N;
  let table = null;
  const sf = (x) => {
    if (x <= WT_MIN) return 1;
    if (x >= WT_MAX) return 0;
    if (!table) table = Float64Array.from({ length: N + 2 }, (_, i) => model.sf(WT_MIN + i * step));
    const at = (x - WT_MIN) / step,
      i = Math.floor(at);
    return table[i] + (table[i + 1] - table[i]) * (at - i);
  };
  return { ...model, sf };
}
const price = (m) => parseFloat(String(m.v || "0").replace(/,/g, "")) || 0;
// Pharaoh's Tomb zones (limited pans, so never a farming zone)
const isTomb = (z) =>
  /tomb/i.test(z) ||
  /tomb/i.test(((gameData.locs || []).find((l) => l.n === z || l.n === baseLoc(z)) || {}).rg || "");
// zones a Volcanic Eruption covers (it makes minerals 1.5× heavier)
const ERUPTION_EVENT = ((gameData.x2 && gameData.x2.events) || []).find((e) => e.n === "Volcanic Eruption");
const ERUPT_ZONES = new Set(
  ERUPTION_EVENT
    ? ERUPTION_EVENT.fx.filter((t) => /^\s{2}/.test(t)).map((t) => t.trim())
    : ["Volcanic Sands", "Windswept Beach", "Volcanic Springs", "Magma Furnace", "Infernal Heart"],
);
const ERUPTION_WEIGHT_MULT = 1.5;
// Tempered (shovel enchant): +5% minerals per pan for every point of Toughness above the zone's, up to +25%
const temperedMultiplier = (st, t, z) =>
  st && st.shEn === "Tempered"
    ? 1 + 0.05 * Math.min(5, Math.max(0, (+t.Toughness || 0) - toughOf(z || "")))
    : 1;
