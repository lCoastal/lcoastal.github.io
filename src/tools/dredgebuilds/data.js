// used: what the four builds use when nothing is skipped (the first things offered to skip). names: everything a build could use
const DEFAULT_DATA = {
  "used": [
    "Accretion Disk",
    "Amethyst",
    "Ammonite Fossil",
    "Azuralite",
    "Blue Ice",
    "Borealite",
    "Canopic Gold",
    "Catseye",
    "Coral",
    "Critical I",
    "Critical II",
    "Depleted Shard",
    "Diamond",
    "Dredge Master's Ring",
    "Embalmer's Ring",
    "Emerald",
    "Excavating",
    "Feather of Ma'at",
    "Firefly Stone",
    "Flarebloom",
    "Frostshard",
    "Golden Pearl",
    "Guardian Pendant",
    "Luminum",
    "Mercury",
    "Meteor Core",
    "Meteoric Iron",
    "Mountain Climber",
    "Mystical",
    "Mythical",
    "Mythril",
    "Natron Salt",
    "Neodymium",
    "Nickel",
    "Nomad's Compass",
    "Peridot",
    "Pharaoh's Pan",
    "Pharaoh's Shovel",
    "Platinum",
    "Prismara",
    "Purity",
    "Pyrite",
    "Ring of Champions",
    "Ring of Ra",
    "Ring of the Stars",
    "Rose Gold",
    "Ruby",
    "Scarab Amber",
    "Seashell",
    "Seeker's Mark",
    "Smoky Quartz",
    "Solitude",
    "Starcrusher",
    "Starlight Wings",
    "Summit Seeker",
    "Sun's Gift",
    "Veteran",
    "Vortex Ring",
  ],
  "names": [
    "Abyssal",
    "Abyssal Pan",
    "Abyssal Shovel",
    "Accretion Disk",
    "Adamantine",
    "Aetherite",
    "Aetherium",
    "Agate",
    "Alchemist's Crucible",
    "Amber",
    "Amethyst",
    "Amethyst Pendant",
    "Ammonite Fossil",
    "Amulet of Life",
    "Annihilation I",
    "Annihilation II",
    "Annihilation III",
    "Antlers of Life",
    "Apocalypse Bringer",
    "Aquamarine",
    "Ashvein",
    "Astral Spore",
    "Aurora Pan",
    "Aurorite",
    "Azuralite",
    "Beach Umbrella",
    "Bismuth",
    "Blessed",
    "Blightflow Pan",
    "Bloodstone",
    "Blue Faience",
    "Blue Ice",
    "Bone",
    "Boosting",
    "Borealite",
    "Bunny",
    "Calibrator",
    "Canopic Gold",
    "Catseye",
    "Celestial Rings",
    "Celestium",
    "Chrysoberyl",
    "Cinnabar",
    "Clockwork",
    "Cobalt",
    "Copper",
    "Coral",
    "Cosmic",
    "Critical I",
    "Critical II",
    "Crown",
    "Cryogenic Preserver",
    "Cryonic Artifact",
    "Crystal Touch",
    "Cursed",
    "Depleted Shard",
    "Destructive",
    "Devouring",
    "Diamond",
    "Diamond Pan",
    "Diamond Shovel",
    "Dinosaur Skull",
    "Diopside",
    "Discovery",
    "Divine",
    "Divine Shovel",
    "Dragon Bone",
    "Dragon Claw",
    "Dragonflame Pan",
    "Dragonflame Shovel",
    "Dredge Master's Ring",
    "Duplicator",
    "Earthbreaker",
    "Electrum",
    "Embalmer's Ring",
    "Embalmer's Salt",
    "Emerald",
    "Equalizer",
    "Eternal Lotus",
    "Eternity",
    "Eternium",
    "Excalibur",
    "Excavating",
    "Explorer",
    "Eye of Fire",
    "Eye of the Sands",
    "Feather of Ma'at",
    "Fire Opal",
    "Firefly Stone",
    "Flarebloom",
    "Forceful",
    "Fossilized Crown",
    "Fossilized Pan",
    "Fossilized Shovel",
    "Frostbite Pan",
    "Frostshard",
    "Frostthorn Pendant",
    "Garden Glove",
    "Geothermal",
    "Gigantic",
    "Glacial Quartz",
    "Gloomberry",
    "Gloomcap",
    "Glowberry",
    "Glowing",
    "Glowmoss",
    "Gold",
    "Gold Ring",
    "Golden Chalice",
    "Golden Pan",
    "Golden Pearl",
    "Golden Shovel",
    "Gravity Coil",
    "Greedy",
    "Guardian Pendant",
    "Guiding Light",
    "Heart Scarab",
    "Heart of the Ocean",
    "Helm of the Round",
    "Hyperspeed",
    "Icebreaker",
    "Inferlume",
    "Infernal",
    "Iridium",
    "Iron Shovel",
    "Irregular",
    "Jade",
    "Jade Armband",
    "Jasper",
    "Key of Life",
    "Lapis Armband",
    "Lapis Lazuli",
    "Lava Lantern",
    "Lifetouched Pan",
    "Lifetouched Shovel",
    "Lightkeeper's Ring",
    "Lightshard",
    "Lucky",
    "Luminum",
    "Lunar Mask",
    "Magnetic Pan",
    "Malachite",
    "Mass Accumulator",
    "Mass Reactor",
    "Mastered",
    "Mercury",
    "Metal Pan",
    "Meteor Core",
    "Meteor Ring",
    "Meteoric Gold",
    "Meteoric Iron",
    "Meteoric Pan",
    "Meteoric Shovel",
    "Midas",
    "Moon Ring",
    "Moonstone",
    "Mountain Climber",
    "Mystical",
    "Mythical",
    "Mythril",
    "Mythril Ring",
    "Natron Salt",
    "Nebula Pan",
    "Nemes of the Pharaoh",
    "Neodymium",
    "Nickel",
    "Nomad's Compass",
    "Non Euclidean",
    "Obsidian",
    "Obsidian Pan",
    "Obsidian Shovel",
    "Onyx",
    "Opal",
    "Opal Amulet",
    "Osmium",
    "Otherworldly Ring",
    "Overdrive",
    "Painite",
    "Palladium",
    "Pearl",
    "Pearl Necklace",
    "Peridot",
    "Pharaoh's Pan",
    "Pharaoh's Shovel",
    "Phoenix Heart",
    "Phoenix Wings",
    "Pink Diamond",
    "Plastic Pan",
    "Platinum",
    "Prismara",
    "Prismatic",
    "Prismatic Star",
    "Purifying Ring",
    "Purity",
    "Pyrelith",
    "Pyrite",
    "Pyronium",
    "Radiant Gold",
    "Radium",
    "Red Beryl",
    "Reinforced Shovel",
    "Rhythmic",
    "Ring of Champions",
    "Ring of Ra",
    "Ring of Thorns",
    "Ring of the Stars",
    "Rose Gold",
    "Royal Federation Crown",
    "Ruby",
    "Ruby Ring",
    "Rusty Pan",
    "Rusty Shovel",
    "Sandsteel",
    "Sapphire",
    "Scarab Amber",
    "Scarab Signet",
    "Seashell",
    "Seeker's Mark",
    "Selenite",
    "Senet Die",
    "Silver",
    "Silver Clamshell",
    "Silver Pan",
    "Silver Shovel",
    "Singularity I",
    "Singularity II",
    "Singularium",
    "Sky Iron",
    "Smoke Ring",
    "Smoky Quartz",
    "Solar Ring",
    "Solarium",
    "Solitude",
    "Specterite",
    "Speed Coil",
    "Speed I",
    "Star Garnet",
    "Starcrusher",
    "Starlight Wings",
    "Starpiercer",
    "Starshine",
    "Starstruck",
    "Steel Shovel",
    "Strong",
    "Summit Seeker",
    "Sun's Gift",
    "Sunblessed",
    "Sunstone",
    "Swift",
    "Synergized",
    "Tempered",
    "The Excavator",
    "Timelocked Soul",
    "Titanic",
    "Titanium",
    "Titanium Ring",
    "Tombstone",
    "Topaz",
    "Topaz Necklace",
    "Toughened",
    "Tourmaline",
    "Treasure Hunter",
    "Umbrite",
    "Umbrite Ring",
    "Unstable",
    "Uranium",
    "Ushabti",
    "Venomshank",
    "Venomspade Shovel",
    "Veteran",
    "Vineheart",
    "Void Touched",
    "Volcanic",
    "Volcanic Core",
    "Volcanic Key",
    "Vortessence",
    "Vortex Ring",
    "Well Balanced",
    "Worldshaker",
    "Wormhole",
    "Zircon",
  ],
  "skip": [],
};
const HARNESS = `// Dredge analysis harness, run inside the Build advisor frame (uses the toolkit's own models)
(() => {
  const H = (window.H = {});
  H.ZONES = ["Rubble Creek Sands", "Rubble Creek Deposits", "Fortune River", "Fortune River Delta", "Sunset Beach", "Crystal Cavern River", "Azuralite Oasis", "Volcanic Sands", "Volcanic Springs", "Windswept Beach", "Magma Furnace", "Infernal Heart", "Frostbite River", "Frostbite Waterfall", "Frozen Peak", "Overgrown Grotto", "Deeproot Spring", "Enchanted Ruins", "Abyssal Depth", "Rotwood Swamp", "Fungal Marsh", "Timelocked Sanctuary", "Meteor Falls", "Starfall River", "Astral Caverns", "Sandstone Stream", "Mystic Floodplains", "Lifespring Oasis"];
  H.ASK = { Common: 7500, Uncommon: 10000, Rare: 7500, Epic: 5000, Legendary: 2500, Mythic: 500, Exotic: 25 };
  H.ORD = ["Exotic", "Mythic", "Legendary", "Epic", "Rare", "Uncommon", "Common"];
  // every mineral that drops in the allowed deposits (variant spots like "(inside …)" left out)
  const seen = new Map();
  H.ZONES.forEach((z) => fullList(z).forEach((x) => { if (!H.ASK[x.m.r]) return; if (!seen.has(x.m.n)) seen.set(x.m.n, { m: x.m, zs: [] }); seen.get(x.m.n).zs.push({ z, t: toughOf(z), f: effectiveShare(z, x.m) }); }));
  H.MIN = [...seen.values()].filter((x) => x.zs.some((y) => y.f));
  H.MIN.forEach((x) => { x.zs = x.zs.filter((y) => y.f); x.n = x.m.n; x.r = x.m.r; x.N = H.ASK[x.r]; });
  // chance per mineral at luck L with the best luck cap below L (a cap of c counts as c × 0.56)
  // the capped chances don't depend on the build, so each mineral's are worked out once: the best cap below any luck is a prefix maximum
  H.pcap = (f, L) => {
    let T = f._cap;
    if (!T) { const cs = CAPS.slice().sort((a, b) => a - b), pm = [], pc = []; let bp = 0, bc = 0; cs.forEach((c) => { const q = f(c * CAP_EFF); if (q > bp * (1 + 1e-9)) { bp = q; bc = c; } pm.push(bp); pc.push(bc); }); T = f._cap = { cs, pm, pc }; }
    let p = f(Math.max(1, L)), cap = 0, lo = 0, hi = T.cs.length;
    while (lo < hi) { const m = (lo + hi) >> 1; if (T.cs[m] < L) lo = m + 1; else hi = m; }
    if (lo > 0 && T.pm[lo - 1] > p * (1 + 1e-9)) { p = T.pm[lo - 1]; cap = T.pc[lo - 1]; }
    return { p, cap };
  };
  // shovel enchants the toolkit's stats don't cover, as multipliers on finds (see notes)
  H.enX = (st, r) => (st.shEn === "Excavating" && /^(Common|Uncommon|Rare)$/.test(r) ? 1 + 0.25 * 3 : 1) * (st.shEn === "Mythical" && /^(Mythic|Exotic)$/.test(r) ? 1.1 : 1);
  // game setup: furthest area, 8 rings (opt.rings in runAll2), 5 runes, hand panning; quests and experience
  H.setup = async (o) => {
    const cw = await parentWin.ptCalcWin();
    H.cw = cw; H.A = cw.ptAdv;
    if (o.fresh) { const S0 = cw.setupState; Object.keys(S0).forEach((k) => delete S0[k]); Object.assign(S0, { pan: "Rusty Pan", shovel: "Rusty Shovel", slots: {}, mus: "board", b: {}, n: { friendTotem: -1, friends: 0, mastery: 0, flatLuck: 0, flatDig: 0 }, owned: false }); }
    ptInv.setProg({ top: "Sunscorched Desert", rings: 8, runes: 5, play: o.auto ? "auto" : "manual" });
    cw.setupState.n.dredge = o.dredge ?? 500; cw.setupState.n.xp = o.xp ?? 10;
    Object.assign(cw.setupState.b, { lighthouse: true, ancient: true, spirits: true, trader: true });
    pageState.goal = "custom"; pageState.w = { Luck: 1, Capacity: 1, "Dig Strength": 1, "Shake Strength": 1, "Dig Speed": 1, "Shake Speed": 1 };
    pageState.budget = "all"; pageState.gear = true; pageState.perfect = !!o.perfect; pageState.streak = !!o.perfect; pageState.pick = false; pageState.buffs = {}; pageState.rOneTap = false; pageState.must = []; pageState.lims = []; pageState.locks = {};
    setupState = H.A.snapshot(); setupState.museumBoardCur = H.A.currentBoard();
  };
  // limited-time things are only used when asked (H.useLim)
  H.useLim = false;
  const LIMG = new Set(["Galactic Pan", "Pumpkin Pan", "Gingerbread Pan", "Rose Pan", "Galactic Shovel", "Pumpkin Shovel", "Candy Cane Shovel", "Cupid's Arrow", "Candy Cane Trinket"]);
  const limRegs = new Set(["Limited time"]);
  const minLimited = (n) => { if (H.useLim) return false; const m = gameData.mins.find((x) => x.n === n); if (!m) return false; const rg = (m.ch || []).map((c) => (gameData.locs.find((l) => l.n === c[0] || l.n === baseLoc(c[0])) || {}).rg); return rg.length > 0 && rg.every((r) => limRegs.has(r)); };
  H.limited = (n) => !H.useLim && (LIMG.has(n) || !!(EQUIP_BY_NAME[n] && EQUIP_BY_NAME[n].ev) || (GEAR_BY_NAME[n] && limRegs.has((gameData.locs.find((l) => l.n === GEAR_BY_NAME[n].location) || {}).rg)));
  H.minLimited = minLimited;
  // engine config: anything in the game (limited-time only when asked); money potions always; totems when asked
  // stats a museum boost can help these builds with
  H.MUSE = ["Luck", "Capacity", "Dig Strength", "Shake Strength", "Dig Speed", "Shake Speed", "Toughness"];
  H.cfg = (o) => {
    const c = searchConfig("up", "always");
    const sk = new Set(o.skip || []);
    const ok = (n) => !H.limited(n) && !sk.has(n);
    c.avail = ok; c.canNew = ok; c.availEn = o.en ? (n) => o.en.includes(n) && !sk.has(n) : (n) => !sk.has(n);
    c.musAvail = (n) => !minLimited(n) && !sk.has(n);
    c.ringSlots = H.nRings || 8; c.runeSlots = 5;
    c.runes = [...new Set([...RUNES, "Seeker's Mark", "Critical I", "Critical II"])].filter((r) => r !== "Bunny" && !sk.has(r));
    c.buffs = { b: { luckTotem: !!o.totems, strTotem: !!o.totems, lumTotem: !!o.totems }, n: { friendTotem: -1 }, pots: MONEY_POTS.slice(), cons: [] };
    c.perfect = !!o.perfect; c.streak = !!o.perfect;
    c.reqs = o.onetap ? [{ k: "onetap" }] : [];
    if (o.luckMin) c.reqs.push({ k: "stat", s: "Luck", min: o.luckMin, max: null });
    if (o.luckMax) c.reqs.push({ k: "stat", s: "Luck", min: null, max: o.luckMax });
    c.useful = ["Luck", "Capacity", "Dig Strength", "Shake Strength", "Dig Speed", "Shake Speed", "Toughness"];
    c.ownRunes = ["Seeker's Mark", "Critical I", "Critical II"];
    c.musUseful = H.MUSE;
    c.tieW = { Luck: 1, Capacity: 1, "Dig Strength": 1, "Shake Strength": 1, "Dig Speed": 1, "Shake Speed": 1 };
    if (o.hard) { c.runs = 16; c.n = 100000; c.again = 8; c.pairK = 20; c.pairRuns = 2; }
    c.lock = { slots: {} };
    // one enchanted pan and one enchanted shovel exist: a build either uses that piece (with its enchant) or another one with no enchant
    if (o.E) {
      const allow = [];
      if (o.lockPan) { c.lock.pan = true; H.cw.setupState.pan = o.E.pan; H.cw.setupState.panEn = o.E.panEn; allow.push(o.E.panEn); }
      if (o.lockSh) { c.lock.shovel = true; H.cw.setupState.shovel = o.E.shovel; H.cw.setupState.shEn = o.E.shEn; allow.push(o.E.shEn); }
      if (o.exc && !sk.has("Excavating")) allow.push("Excavating");
      c.availEn = (n) => allow.includes(n);
      c.avail = (n) => ok(n) && !(!o.lockPan && n === o.E.pan) && !(!o.lockSh && n === o.E.shovel);
      c.canNew = c.avail;
    }
    return c;
  };
  H.totals = (st, c) => { const t = H.A.evalBuild(st, c); const o = {}; ["Luck", "Capacity", "Dig Strength", "Shake Strength", "Dig Speed", "Shake Speed", "Toughness"].forEach((k) => (o[k] = t[k])); return o; };
  H._p = () => {}; H._stop = false;
  H._y = async (f) => { if (f != null) H._p(f); await new Promise((r) => setTimeout(r, 0)); if (H._stop) throw new Error("stopped"); };
  H.search = async (G, o) => { const c = H.cfg(o); c.onSub = (rep, it, n) => { if (H._stop) throw new Error("stopped"); H._p((rep + Math.min(0.95, it / 6)) / n); }; const R = await H.A.search(c, (t, st) => -Math.log(H.groupMinC(G, st, c, t)), (rep, n) => { H._p(rep / n); if (H._stop) throw new Error("stopped"); }); return { st: JSON.parse(JSON.stringify(R.st)), viol: R.viol || 0, c }; };
})();
(() => {
  const H = window.H;
  H.grp = (rs) => H.MIN.filter((x) => rs.includes(x.r));
  H.pick = (st) => ({ pan: st.pan, panEn: st.panEn || "", shovel: st.shovel, shEn: st.shEn || "", trinket: st.trinket || "", slots: st.slots, runes: st.advRunes || st.runes || [], mus: st.museumBoard || {} });
})();
// ---- corrected evaluation (things the toolkit's stats leave out) and a second search ----
(() => {
  const H = window.H;
  const SUNR = ["Sunblessed", "Abyssal"];
  const runesOf = (st) => st.advRunes || [];
  // Sunblessed only works in sunlight and Abyssal only at night: with one of them, half the time; with both, always
  // the same boosts with some of them changed, kept so the same boosts are the same object (the stats are worked out once for each)
  H.withB = (memo) => (b, ch) => { let o = memo.get(b); if (!o) memo.set(b, (o = Object.assign({}, b, ch))); return o; };
  const sunOff = H.withB(new WeakMap());
  H.tVariants = (st, c, t) => {
    const R = runesOf(st), n = SUNR.filter((r) => R.includes(r)).length;
    const on = t || H.A.evalBuild(st, c);
    if (n !== 1) return [[1, on]];
    const off = H.A.evalBuild(Object.assign({}, st, { b: sunOff(st.b, { sun: false }) }), c);
    return [[0.5, on], [0.5, off]];
  };
  // chance a dig hits for 2× strength: Overdrive 60%, Critical I 20%, Critical II 20%. The chances add up, so all three always crit
  H.critQ = (st) => { const R = runesOf(st); return ((st.shEn === "Overdrive" ? 6 : 0) + (R.includes("Critical I") ? 2 : 0) + (R.includes("Critical II") ? 2 : 0)) / 10; };
  // average dig strength with those crits
  H.dsX = (st) => 1 + H.critQ(st);
  // average digs to fill the pan when each dig is 1 or 2 units of strength
  // (DQ: digs for a pan that takes n ordinary ones, at each chance)
  const DQ = {}, dq = (q, n) => { const f = DQ[q] || (DQ[q] = [0, 1]); for (let i = f.length; i <= n; i++) f[i] = 1 + (1 - q) * f[i - 1] + (i > 2 ? q * f[i - 2] : 0); return f[n]; };
  H.expDigs = (t, st) => { const C = Math.max(1, t.Capacity), n = Math.ceil(C / digFill(t["Dig Strength"])), q = H.critQ(st); return Math.min(Math.ceil(C), q <= 0 ? n : dq(q, Math.min(n, 2000))); };
  H.panTime2 = (t, st) => H.expDigs(t, st) * 143.9 * Math.pow(Math.max(1, t["Dig Speed"]), -0.9324) + shakesOf(t) / ((23.514 * Math.max(1, t["Shake Speed"])) / (442.88 + Math.max(1, t["Shake Speed"]))) + 1.15;
  // Seeker's Mark: items for active quests 10% easier, counted as 10% more of them
  H.seekX = (st) => (runesOf(st).includes("Seeker's Mark") ? 1.1 : 1);
  // time-shared rate (sun rune half the time)
  H.rateC = (x, st, c, TV) => { TV = TV || H.tVariants(st, c); let r = 0, first = null; TV.forEach(([w, t]) => { const q = H.rate2(x, t, st); r += w * q.r; if (!first) first = q; }); return Object.assign({}, first, { r }); };
  // A group's score: minutes to finish every request in it (smaller is better). Same sums as rateC, but quick enough for the search:
  // each mineral's best chance is kept in a table by luck (luckCurve's steps, straight lines between them), and the best pan to stop at
  // is found once per build.
  const CS = CAPS.slice().sort((a, b) => a - b), CLS = { Common: 0, Uncommon: 0, Rare: 0, Epic: 1, Legendary: 1, Mythic: 2, Exotic: 2 }, GD = new WeakMap(), NL = 720;
  const tab = (y) => y.tab || (y.tab = Float64Array.from({ length: NL + 1 }, (_, k) => y.f(Math.exp(k / 40))));
  const groupData = (G) => {
    let m = GD.get(G); if (!m) GD.set(G, (m = {}));
    const key = H.noZ ? H.noZ.join("|") : ""; if (m[key]) return m[key];
    const X = G.map((x) => ({ N: x.N, c: CLS[x.r], zs: x.zs.filter((y) => !(H.noZ && H.noZ.includes(y.z))) }));
    const T = [...new Set(X.flatMap((x) => x.zs.map((y) => y.t)))].sort((a, b) => a - b);
    // a mineral's chance in the best of some zones: p at your own luck, pm[k] at the best of the k luck caps below it
    const best = (zs) => {
      const p = new Float64Array(NL + 1).fill(1e-12), pm = new Float64Array(CS.length + 1);
      zs.forEach((y) => { H.pcap(y.f, 2); const a = tab(y), q = y.f._cap.pm; for (let k = 0; k <= NL; k++) if (a[k] > p[k]) p[k] = a[k]; for (let k = 0; k < CS.length; k++) if (q[k] > pm[k + 1]) pm[k + 1] = q[k]; });
      return { p, pm };
    };
    X.forEach((x) => {
      x.upTo = T.map((t) => best(x.zs.filter((y) => y.t <= t)));
      x.at = T.map((t, i) => [i, x.zs.filter((y) => y.t === t)]).filter(([, zs]) => zs.length).map(([i, zs]) => Object.assign({ i }, best(zs)));
    });
    // minutes for a whole class of rarities at 1 find a second, by [class][caps below][luck]
    const sum = T.map((t, i) => [0, 1, 2].map((c) => { const Y = X.filter((x) => x.c === c).map((x) => [x.N, x.upTo[i]]); return Y.length ? Array.from({ length: CS.length + 1 }, (_, k) => Float64Array.from({ length: NL + 1 }, (_, l) => Y.reduce((a, [N, u]) => a + N / Math.max(u.p[l], u.pm[k]), 0))) : null; }));
    return (m[key] = { X, T, sum });
  };
  // finds a second at 1 find per item, for each multiplier on the items: the best of a full pan and every smaller one worth stopping at
  const pans = (t, st) => {
    const C = Math.max(1, t.Capacity), ds = digFill(t["Dig Strength"]), ss = Math.max(1e-9, t["Shake Strength"]), q = H.critQ(st), SS = Math.max(1, t["Shake Speed"]);
    const dt = 143.9 * Math.pow(Math.max(1, t["Dig Speed"]), -0.9324), sh = (442.88 + SS) / (23.514 * SS), I = [], S = [];
    const add = (cap) => { const U = Math.ceil(cap), n = Math.ceil(cap / ds); I.push(panItems(cap) * ptDupMult(t)); S.push(Math.min(U, q <= 0 ? n : dq(q, Math.min(n, 2000))) * dt + Math.min(U, Math.ceil(cap / ss)) * sh + 1.15); };
    add(C);
    for (let k = 1; k * ds < C && k <= 40; k++) add(Math.max(1, k * ds));
    for (let m = 1; m * ss < C && m <= 60; m++) add(Math.max(1, m * ss));
    const at = (x) => { let b = 0; for (let i = 0; i < I.length; i++) { const r = panKept(I[i] * x, st.trinket) / S[i]; if (r > b) b = r; } return b; };
    if (st.trinket === "Mass Reactor") return at;
    const one = at(1); return (x) => one * x;
  };
  H.groupMinC = (G, st, c, t0) => {
    const D = groupData(G), T = D.T, TV = H.tVariants(st, c, t0), sk = H.seekX(st), low = st.shEn === "Excavating" ? 1.75 : 1, hi = st.shEn === "Mythical" ? 1.1 : 1, tem = st.shEn === "Tempered";
    const W = TV.map(([w, t]) => {
      const tg = +t.Toughness || 0, P = pans(t, st), L = effectiveLuck(t, st), x = Math.min(NL - 1e-6, luckStep(L)), l = Math.floor(x);
      let k = -1, n = 0; while (k + 1 < T.length && T[k + 1] <= tg) k++; while (n < CS.length && CS[n] < L) n++;
      return { w, k, n, l, f: x - l, F: tem ? T.map((z) => P(sk * (1 + 0.05 * Math.min(5, Math.max(0, tg - z))))) : [P(sk * low), P(sk), P(sk * hi)] };
    });
    let v = 0;
    if (W.length === 1 && !tem) { const a = W[0]; if (a.k < 0) return 1e15; const S3 = D.sum[a.k]; for (let i = 0; i < 3; i++) if (S3[i]) { const q = S3[i][a.n], y = q[a.l]; v += (y + (q[a.l + 1] - y) * a.f) / a.F[i]; } return v / 60; }
    const X = D.X;
    for (let i = 0; i < X.length; i++) {
      const x = X[i]; let r = 0;
      for (let j = 0; j < W.length; j++) {
        const a = W[j]; if (a.k < 0) continue;
        if (!tem) { const u = x.upTo[a.k], y = u.p[a.l], p = y + (u.p[a.l + 1] - y) * a.f, q = u.pm[a.n]; r += a.w * (p > q ? p : q) * a.F[x.c]; continue; }
        let b = 0;
        for (let h = 0; h < x.at.length; h++) { const u = x.at[h]; if (u.i > a.k) break; const y = u.p[a.l], p = y + (u.p[a.l + 1] - y) * a.f, q = (p > u.pm[a.n] ? p : u.pm[a.n]) * a.F[u.i]; if (q > b) b = q; }
        r += a.w * b;
      }
      v += x.N / Math.max(1e-12, r * 60);
    }
    return v;
  };
})();
// ---- export: per build, per mineral, with the constants the spreadsheet needs to redo the chance ----
(() => {
  const H = window.H;
  // tieSpan pieces for a mineral in a zone (same as effectiveShare)
  H.consts = (z, m) => { const list = fullList(z).sort((a, b) => a.p - b.p); const tot = list.reduce((s, x) => s + x.p, 0); const x = list.find((y) => y.m === m); const [lo, hi, sn] = tieSpan(list, x, tot); return { lo, hi, sn, rb: rareBand(tot / x.p) }; };
  H.export = (st, o) => {
    const c = H.cfg(o);
    const TV = H.tVariants(st, c);
    const tOn = TV[0][1], tOff = (TV[1] || TV[0])[1];
    // luck per extra flat point: how luck moves with dredge quests / experience
    const st2 = Object.assign({}, st, { n: Object.assign({}, st.n, { dredge: (+st.n.dredge || 0) + 100 }) }); const M = (H.A.evalBuild(st2, c).Luck - tOn.Luck) / 300;
    const rows = H.MIN.map((x) => { const q = H.rateC(x, st, c, TV); const k = q.z ? H.consts(q.z, x.m) : {}; return { n: x.n, r: x.r, N: x.N, z: q.z, zt: q.z ? toughOf(q.z) : 0, cap: q.cap, p: q.p, items: q.items, sec: q.sec, r_: q.r, min: x.N / Math.max(1e-12, q.r), pans: x.N / Math.max(1e-12, q.p * q.items), k, digs: q.digs, shakes: q.shakes }; });
    return { st: H.pick(st), stFull: st, tOn: H.totals(st, c), tOff: TV[1] ? (() => { const o2 = {}; ["Luck"].forEach((k) => (o2[k] = tOff[k])); return o2; })() : null, M, flat: { dredge: H.cw.setupState.n.dredge, xp: H.cw.setupState.n.xp }, dsX: H.dsX(st), seekX: H.seekX(st), items: panItems(tOn.Capacity), tempX: st.shEn === "Tempered", rows };
  };
})();
// ---- polish: where two choices are equally good for the goal, keep the one with more of the other stats ----
(() => {
  const H = window.H;
  H.polish = async (G, st, o) => {
    const c = H.cfg(o), A = H.A, clone = (x) => JSON.parse(JSON.stringify(x));
    const sec = (t) => { return ["Luck", "Capacity", "Dig Strength", "Shake Strength", "Dig Speed", "Shake Speed"].reduce((a, k) => a + Math.log(1 + Math.max(0, t[k] || 0)), 0); };
    const UNIQ = new Set(gameData.equip.filter((x) => /only one can be worn/i.test(x.d || "")).map((x) => x.n));
    const MUTS = A.mutNames().filter((m) => m !== "Festive" || H.useLim);
    const useful = H.MUSE;
    const MODL = (gameData.mods || []).filter((m) => m[0] === "None" || (m[1] || []).some((k) => useful.includes(k))).map((m) => m[0]);
    const okMod = (n, u) => { try { return parentWin.ptModAllowed ? parentWin.ptModAllowed(n, u) : true; } catch (e) { return true; } };
    const MO = A.morder(), MS = A.mslots();
    const MC = {}; MO.forEach((r) => { MC[r] = []; gameData.mins.filter((m) => m.r === r && c.musAvail(m.n) && m.mu && m.mu.b && m.mu.b.some(([k]) => useful.includes(k))).forEach((m) => MODL.forEach((u) => { if (u !== "None" && okMod(m.n, u)) MC[r].push({ m: m.n, u }); })); A.anyMods(r, c.musAvail).filter((u) => MODL.includes(u)).forEach((u) => MC[r].push({ m: "Any", u })); });
    const POOL = {}; ["Necklace", "Charm", "Ring"].forEach((sl) => (POOL[sl] = gameData.equip.filter((x) => x.slot === sl && c.avail(x.n)).map((x) => x.n)));
    const SL = A.slotDefs().filter(([k, , s]) => s !== "Ring" || +k.slice(1) < (H.nRings || 8));
    const copy = (x) => Object.assign({}, x, { slots: Object.assign({}, x.slots), museumBoard: Object.fromEntries(Object.entries(x.museumBoard || {}).map(([r, a]) => [r, a.slice()])) });
    let cur = clone(st), g0, s0; { const t = A.evalBuild(cur, c); g0 = H.groupMinC(G, cur, c, t); s0 = sec(t); }
    const tryS = (s) => { const t = A.evalBuild(s, c), g = H.groupMinC(G, s, c, t), b = sec(t); if (g < g0 * (1 - 1e-9) || (g <= g0 * (1 + 1e-4) && b > s0 + 1e-9)) { cur = s; g0 = Math.min(g0, g); s0 = b; return true; } return false; };
    for (let pass = 0; pass < 3; pass++) {
      for (let si = 0; si < SL.length; si++) { const [sk, , sl] = SL[si]; await H._y((pass + (si / SL.length) * 0.8) / 3); for (const n of POOL[sl]) for (const m of MUTS) { if (UNIQ.has(n) && Object.entries(cur.slots).some(([k2, v]) => k2 !== sk && v && v.n === n)) continue; const s = copy(cur); s.slots[sk] = { n, l: "6", m, q: 100 }; tryS(s); } }
      await H._y((pass + 0.8) / 3);
      for (const r of MO) for (let i = 0; i < MS[r]; i++) for (const p of MC[r]) { const used = new Set(Object.values(cur.museumBoard).flat().map((x) => x.m)); if (p.m !== "Any" && used.has(p.m) && cur.museumBoard[r][i].m !== p.m) continue; const s = copy(cur); s.museumBoard[r][i] = { m: p.m, u: p.u }; tryS(s); }
      for (const n of ["", ...((gameData.x2 || {}).trinkets || []).map((t) => t.n).filter(c.avail)]) tryS(Object.assign(copy(cur), { trinket: n }));
    }
    return { st: cur, min: g0 };
  };
})();
// ---- everything in one go (used by the page too): three builds with skips, then the data the page shows ----
(() => {
  const H = window.H;
  H.fromPick = (b, o) => { const c = H.cfg(o), base = H.A.base(c); const st = Object.assign(JSON.parse(JSON.stringify(base)), { pan: b.pan, panEn: b.panEn, shovel: b.shovel, shEn: b.shEn, trinket: b.trinket, slots: b.slots, mus: "custom", museumBoard: b.mus }); return Object.assign(st, H.A.withRunes(st, b.runes)); };
})();
// ---- a build's museum, with a backup mineral and a backup modifier for each slot ----
(() => {
  const H = window.H;
  H.sharedMuseum = async (list) => {
    // list: [[st, o, G], ...]; every build gets the same board
    const A = H.A, clone = (x) => JSON.parse(JSON.stringify(x));
    const cs = list.map(([, o]) => H.cfg(o));
    const useful = H.MUSE;
    const MODL = (gameData.mods || []).filter((m) => (m[1] || []).some((k) => useful.includes(k))).map((m) => m[0]);
    const okMod = (n, u) => { try { return parentWin.ptModAllowed ? parentWin.ptModAllowed(n, u) : true; } catch (e) { return true; } };
    const MO = A.morder(), MS = A.mslots(), c0 = cs[0];
    const MC = {}; MO.forEach((r) => { MC[r] = []; gameData.mins.filter((m) => m.r === r && c0.musAvail(m.n) && m.mu && m.mu.b && m.mu.b.some(([k]) => useful.includes(k))).forEach((m) => MODL.forEach((u) => { if (okMod(m.n, u)) MC[r].push({ m: m.n, u }); })); A.anyMods(r, c0.musAvail).filter((u) => MODL.includes(u)).forEach((u) => MC[r].push({ m: "Any", u })); });
    const sts = list.map(([st]) => clone(st));
    let board = clone(sts[0].museumBoard);
    MO.forEach((r) => { board[r] = board[r] || []; while (board[r].length < MS[r]) board[r].push({ m: "Any", u: "None" }); });
    const cost = (b) => list.reduce((a, [, o, G], i) => { H.noZ = o.noZ || null; const s = sts[i]; s.museumBoard = b; const v = H.groupMinC(G, s, cs[i]); H.noZ = null; return a + v; }, 0);
    // the same without the penalty for missing the build's luck or one dig, and whether it misses it
    const real = (b) => list.reduce((a, [, o, G], i) => { const s = Object.assign({}, sts[i], { museumBoard: b }); return a + (G.pure ? G.pure(s, cs[i]) : H.groupMinC(G, s, cs[i])); }, 0);
    const brk = (b) => list.some(([, , G], i) => !!G.miss && G.miss(Object.assign({}, sts[i], { museumBoard: b }), cs[i]) > 0);
    let cur = cost(board);
    for (let pass = 0; pass < 4; pass++) {
      let moved = false;
      for (const r of MO) for (let i = 0; i < MS[r]; i++) {
        await H._y((pass + MO.indexOf(r) / MO.length) / 5);
        const used = new Set(Object.values(board).flat().map((x) => x.m));
        for (const p of [{ m: "Any", u: "None" }, ...MC[r]]) {
          if (p.m !== "Any" && used.has(p.m) && board[r][i].m !== p.m) continue;
          const b2 = clone(board); b2[r][i] = { m: p.m, u: p.u }; const v = cost(b2);
          if (v < cur * (1 - 1e-9)) { board = b2; cur = v; moved = true; }
        }
      }
      if (!moved) break;
    }
    // no slot stays empty: a filled slot is never slower now that a pan can stop short of full
    for (const r of MO) for (let i = 0; i < MS[r]; i++) {
      if (board[r][i].m !== "Any" || board[r][i].u !== "None") continue;
      const used = new Set(Object.values(board).flat().map((x) => x.m)); let best = null;
      for (const p of MC[r]) { if (p.m !== "Any" && used.has(p.m)) continue; const b2 = clone(board); b2[r][i] = { m: p.m, u: p.u }; const v = cost(b2); if (!best || v < best.v) best = { b2, v }; }
      if (best && best.v <= cur * (1 + 1e-9)) { board = best.b2; cur = Math.min(cur, best.v); }
    }
    // backups: for each slot, the next best modifier for the same mineral, and the best other mineral that isn't already on the board
    const bk = {}, cur1 = real(board), was = brk(board), off = (p) => +(100 * (real(p.b2) / cur1 - 1)).toFixed(2);
    for (const r of MO) { bk[r] = []; await H._y(0.8 + (0.2 * MO.indexOf(r)) / MO.length); for (let i = 0; i < MS[r]; i++) {
      const me = board[r][i], used = new Set(Object.values(board).flat().map((x) => x.m));
      let mod = null, alt = null;
      for (const p of MC[r]) {
        if (p.m === "Any" && me.m !== "Any") continue;
        const b2 = clone(board); b2[r][i] = { m: p.m, u: p.u }; const v = cost(b2);
        if (p.m === me.m) { if (p.u !== me.u && (!mod || v < mod.v)) mod = { u: p.u, v, b2 }; }
        else if (!used.has(p.m) && (!alt || v < alt.v)) alt = { m: p.m, u: p.u, v, b2 };
      }
      bk[r].push({ mod: mod && mod.u, modLoss: mod ? off(mod) : null, modBrk: !!mod && !was && brk(mod.b2), alt: alt && { m: alt.m, u: alt.u }, altLoss: alt ? off(alt) : null, altBrk: !!alt && !was && brk(alt.b2) });
    } }
    return { board, bk, min: cur };
  };
})();
// ---- four builds: 1 uncapped luck with totems (one dig fills the pan), 2 uncapped luck without totems, 3 for the 50k and 100k luck caps,
// 4 for caps of 25k and less (on a second shovel with Excavating for Commons to Rares, on the enchanted shovel for the rest) ----
(() => {
  const H = window.H;
  const g0 = H.groupMinC;
  // a "combo" group scores a build in its own way
  H.groupMinC = (G, st, c, t) => (G && G.combo ? G.f(st, c, t) : g0(G, st, c, t));
  H.withSh = (st, sh) => Object.assign({}, st, { shovel: sh.shovel, shEn: sh.shEn });
  // the luck cap a mineral is found best with when luck is no problem (0: no cap)
  H.capOf = (x) => { let b = null; x.zs.forEach((y) => { const q = H.pcap(y.f, 250000); if (!b || q.p > b.p * (1 + 1e-9)) b = q; }); return b ? b.cap : 0; };
  // how far a build is from what it has to do: its luck over the cap, or one dig filling the pan (0: it does it), sun runes off too
  H.missOf = (need, st, c, t) => {
    let m = 0;
    H.tVariants(st, c, t).forEach(([, v]) => {
      if (need.luck) m = Math.max(m, (need.luck + 1 - v.Luck) / need.luck);
      if (need.tap) { const ds = v.Capacity / digFill(1) / (H.critQ(st) >= 1 ? 2 : 1); m = Math.max(m, (ds * (1 - 1e-9) - v["Dig Strength"]) / Math.max(1, ds)); }
    });
    return m;
  };
  // pure: minutes for the requests. f: the same, made worse for a build that misses what it has to do
  H.group = (need, pure, miss) => { const ms = miss || ((st, c, t) => H.missOf(need, st, c, t)); return { combo: true, pure, miss: ms, f: (st, c, t) => { const m = ms(st, c, t); return pure(st, c, t) * (m > 0 ? 1.5 + 20 * m : 1); } }; };
  H.runAll2 = async (opt) => {
    H.useLim = !!opt.limited; H.nRings = opt.rings || 8;
    const say = opt.say || (() => {}), skip = opt.skip || [], out = { builds: {}, log: [], museums: {}, why: {}, short: {} };
    const low = /^(Common|Uncommon|Rare)$/, G1 = [], G2 = [], G3 = [], GL = [], GH = [];
    H.MIN.forEach((x) => { const cp = H.capOf(x); (cp > 25000 ? G3 : cp > 0 ? (low.test(x.r) ? GL : GH) : /^(Exotic|Mythic)$/.test(x.r) ? G1 : G2).push(x); });
    // progress: each step has a rough weight (seconds it took on a test run), so the bar moves at an even pace
    const th = !!opt.thorough, prog = opt.prog || (() => {});
    const W = (bi) => [["search", "searching gear", [4, 4, 4, 6][bi] * (th ? 4 : 1)], ["polish", "trying swaps", 0.2], ["museum", "museum and backups", 0.15], ["why", "working out backups", 0.12]];
    const plan = [0, 1, 2, 3].flatMap(W), N = W(0).length; let total = plan.reduce((a, x) => a + x[2], 0);
    const step = (i, k) => { const before = plan.slice(0, i).reduce((a, x) => a + x[2], 0), w = plan[i][2], lab = \`Build \${k}: \${plan[i][1]}\`; let last = 0;
      H._p = (f) => { f = Math.max(last, Math.min(1, +f || 0)); last = f; prog((before + w * f) / total, lab); }; H._p(0); say(lab); };
    const fin = async (k, G, o, base) => {
      step(base, k);
      const R = await H.search(G, Object.assign({ hard: th }, o)); let n = 1;
      step(base + n++, k);
      const P2 = await H.polish(G, R.st, o);
      step(base + n++, k);
      const M = await H.sharedMuseum([[P2.st, o, G]]); P2.st.museumBoard = M.board;
      // rings in order of how much slower the build would be without them
      const cR = H.cfg(o); P2.st = H.A.orderRings(P2.st, cR, (t, s) => -Math.log(H.groupMinC(G, s, cR, t)));
      H._p(1);
      out.log.push({ k, min: M.min });
      return { st: P2.st, bk: M.bk, min: M.min };
    };
    const done = (k, G, b, o) => { out.museums[k] = { bk: b.bk }; out.short[k] = G.miss(b.st, H.cfg(o)) > 0; };
    const one = async (k, G, o, base) => { const b = await fin(k, G, o, base); step(base + N - 1, k); out.why[k] = await H.why(G, b.st, o, [["", (s) => s, H.cfg(o)]], skip); done(k, G, b, o); return b; };
    const o1 = { totems: true, onetap: true, skip };
    const b1 = await one("1", H.group({ tap: true }, (st, c, t) => g0(G1, st, c, t)), o1, 0);
    // one enchanted pan and one enchanted shovel: the other builds use build 1's
    const E = { pan: b1.st.pan, panEn: b1.st.panEn, shovel: b1.st.shovel, shEn: b1.st.shEn };
    const o2 = { E, lockPan: true, lockSh: true, skip }, o3 = Object.assign({ luckMin: 100001 }, o2), o4 = Object.assign({ luckMin: 25001, exc: true }, o2);
    const b2 = await one("2", H.group({}, (st, c, t) => g0(G2, st, c, t)), o2, N);
    const b3 = await one("3", H.group({ luck: 100000 }, (st, c, t) => g0(G3, st, c, t)), o3, 2 * N);
    // build 4: Commons to Rares on a second shovel with Excavating, never Lifespring Oasis
    const shovels = gameData.gear.shovels.map((x) => x.name).filter((n) => n !== E.shovel && !H.limited(n) && !skip.includes(n));
    const XE = skip.includes("Excavating") ? "" : "Excavating"; let S2 = { shovel: "Starcrusher", shEn: XE }, b4base = 3 * N;
    if (!shovels.includes(S2.shovel)) S2.shovel = shovels[0];
    const L4 = { luck: 25000 };
    const mk4 = (S2) => H.group(L4, (st, c, t) => { H.noZ = ["Lifespring Oasis"]; const a = g0(GL, H.withSh(st, S2), c); H.noZ = null; return a + g0(GH, st, c, t); }, (st, c, t) => Math.max(H.missOf(L4, st, c, t), H.missOf(L4, H.withSh(st, S2), c)));
    let b4 = await fin("4", mk4(S2), o4, b4base);
    // which second shovel suits this build best
    const c4 = H.cfg(o4), tried = [S2.shovel];
    for (let i = 0; i < 2; i++) {
      let bestS = null;
      shovels.forEach((n) => { const s = { shovel: n, shEn: XE }; const v = mk4(s).f(b4.st, c4); if (!bestS || v < bestS.v * (1 - 1e-9)) bestS = { s, v }; });
      if (!bestS || tried.includes(bestS.s.shovel)) break;
      // a build made for that shovel, kept if it's faster
      tried.push(bestS.s.shovel);
      const at = plan.length; W(3).forEach((x) => plan.push(x)); total = plan.reduce((a, x) => a + x[2], 0);
      const b5 = await fin("4", mk4(bestS.s), o4, at), L = out.log;
      if (b5.min < b4.min) { b4 = b5; S2 = bestS.s; b4base = at; L.splice(L.length - 2, 1); } else { L.pop(); break; }
    }
    step(b4base + N - 1, "4"); const G4 = mk4(S2);
    out.why["4"] = await H.why(G4, b4.st, o4, [["Excavating shovel", (s) => H.withSh(s, S2), c4], ["enchanted shovel", (s) => s, c4]], skip, { S2, list: shovels, G: mk4 });
    done("4", G4, b4, o4);
    H._p = () => {}; prog(1, "Finishing");
    // the ways the four builds are used: build 4 has two, one for each shovel
    const per = { A: [b1.st, o1], B: [b2.st, o2], C: [b3.st, o3], D: [H.withSh(b4.st, S2), Object.assign({}, o4, { lockSh: false, noZ: ["Lifespring Oasis"] })], E: [b4.st, o4] }, KS = Object.keys(per);
    const ex = {};
    for (const k of KS) { H.noZ = per[k][1].noZ || null; ex[k] = H.export(per[k][0], per[k][1]); } H.noZ = null;
    for (const k of KS) { const e = ex[k], st = e.st; out.builds[k] = { pan: st.pan, panEn: st.panEn, shovel: st.shovel, shEn: st.shEn, trinket: st.trinket, slots: ["neck", "charm", "r0", "r1", "r2", "r3", "r4", "r5", "r6", "r7"].map((s) => st.slots[s] || null), runes: st.runes, mus: st.mus, t: e.tOn, M: e.M, digs: e.rows[0].digs, shakes: e.rows[0].shakes, sec: e.rows[0].sec, items: e.items, crit: H.critQ(e.stFull) }; }
    const grp = new Map([[G1, "A"], [G2, "B"], [G3, "C"], [GL, "D"], [GH, "E"]].flatMap(([g, k]) => g.map((x) => [x.n, k])));
    out.mins = H.MIN.map((x, i) => { const row = { n: x.n, r: x.r, N: x.N, g: grp.get(x.n) }; for (const k of KS) { const q = ex[k].rows[i]; row[k] = [q.z, q.zt, q.cap, q.items, q.sec, q.k.lo, q.k.hi, q.k.sn, q.k.rb]; } return row; });
    return out;
  };
})();
// ---- you can stop digging early and shake a pan that isn't full: more capacity never hurts ----
(() => {
  const H = window.H;
  // capacities worth stopping at: full, or exactly k digs / m shakes worth
  H.fills = (t) => {
    const C = Math.max(1, t.Capacity), ds = digFill(t["Dig Strength"]), ss = Math.max(1e-9, t["Shake Strength"]);
    const out = [C];
    for (let k = 1; k * ds < C && k <= 40; k++) out.push(k * ds);
    for (let m = 1; m * ss < C && m <= 60; m++) out.push(m * ss);
    return out;
  };
  H._fc = new WeakMap();
  H.rate2 = (x, t, st) => {
    // the pan-time options only depend on the stats and runes, so they're worked out once per set of stats, not once per mineral
    let K = H._fc.get(t); if (!K || K.st !== st) { K = { st, L: effectiveLuck(t, st), F: H.fills(t).map((cap) => { const t2 = cap === t.Capacity ? t : Object.assign({}, t, { Capacity: cap }); return { t2, sec: H.panTime2(t2, st), ed: H.expDigs(t2, st), sh: shakesOf(t2), pi: panItems(cap) * ptDupMult(t) }; }) }; H._fc.set(t, K); }
    const L = K.L, F = K.F;
    let b = null;
    x.zs.forEach((y) => { if (y.t > (t.Toughness || 0) || (H.noZ && H.noZ.includes(y.z))) return; const pc = H.pcap(y.f, L); const mult = temperedMultiplier(st, t, y.z) * H.enX(st, x.r) * H.seekX(st);
      F.forEach((f) => { const items = panKept(f.pi * mult, st && st.trinket); const r = (pc.p * items * 60) / f.sec; if (!b || r > b.r * (1 + 1e-9)) b = { r, z: y.z, cap: pc.cap, p: pc.p, items, sec: f.sec, digs: f.ed, shakes: f.sh }; }); });
    return b || { r: 1e-12, z: "", cap: 0, p: 0, items: 0, sec: H.panTime2(t, st), digs: 0, shakes: 0 };
  };
})();

// ---- why each piece was picked: the best swap for it, how much slower that is, and what changes ----
(() => {
  const H = window.H;
  H.why = async (G, st, o, vars, skip, ex) => {
    const c = H.cfg(o), A = H.A, clone = (x) => JSON.parse(JSON.stringify(x));
    const cost = (s) => H.groupMinC(G, s, c);
    const real = (s, g) => ((g || G).pure ? (g || G).pure(s, c) : H.groupMinC(g || G, s, c)), base = real(st), was = !!G.miss && G.miss(st, c) > 0, brk = (s, g) => !was && !!(g || G).miss && (g || G).miss(s, c) > 0;
    const stats = (s) => vars.map(([lab, f, cc]) => { const s2 = f(s); const t = H.totals(s2, cc); return { lab, L: t.Luck, C: t.Capacity, d: H.expDigs(t, s2), sh: shakesOf(t), sec: H.panTime2(t, s2), it: panKept(panItems(t.Capacity) * H.seekX(s2), s2.trinket), T: t.Toughness || 0 }; });
    const S0 = stats(st);
    const diff = (s2) => { const S1 = stats(s2); return { alt: null, loss: +(100 * (real(s2) / base - 1)).toFixed(2), brk: brk(s2), v: S0.map((a, i) => { const b = S1[i]; return { lab: a.lab, L: +(100 * (a.L / Math.max(1, b.L) - 1)).toFixed(1), C: +(100 * (a.C / Math.max(1, b.C) - 1)).toFixed(1), dd: +(b.d - a.d).toFixed(2), ds: b.sh - a.sh, sec: +(b.sec - a.sec).toFixed(3), sp: +(100 * (b.sec / a.sec - 1)).toFixed(1), it: +(100 * (a.it / Math.max(1e-9, b.it) - 1)).toFixed(1), T: Math.round(a.T - b.T) }; }) }; };
    const MUTS = A.mutNames().filter((m) => m !== "Festive" || H.useLim);
    const UNIQ = new Set(gameData.equip.filter((x) => /only one can be worn/i.test(x.d || "")).map((x) => x.n));
    const POOL = {}; ["Necklace", "Charm", "Ring"].forEach((sl) => (POOL[sl] = gameData.equip.filter((x) => x.slot === sl && c.avail(x.n)).map((x) => x.n)));
    const SL = A.slotDefs().filter(([k, , s]) => s !== "Ring" || +k.slice(1) < (H.nRings || 8));
    const out = { slots: {}, runes: {}, trinket: null };
    for (let si = 0; si < SL.length; si++) {
      const [sk, , sl] = SL[si]; await H._y(si / (SL.length + 6));
      const cur = st.slots[sk]; if (!cur || !cur.n) continue;
      let best = null, mut = null;
      for (const n of POOL[sl]) for (const m of MUTS) {
        if (UNIQ.has(n) && n !== cur.n && Object.entries(st.slots).some(([k2, v]) => k2 !== sk && v && v.n === n)) continue;
        if (n === cur.n && m === cur.m) continue;
        const s2 = clone(st); s2.slots[sk] = Object.assign({}, cur, { n, m }); const v = cost(s2);
        if (n === cur.n) { if (!mut || v < mut.v) mut = { n, m, v, s2 }; }
        else if (!best || v < best.v) best = { n, m, v, s2 };
      }
      out.slots[sk] = { alt: best && Object.assign(diff(best.s2, best.v), { alt: best.n, altM: best.m }), mut: mut && { m: mut.m, loss: +(100 * (real(mut.s2) / base - 1)).toFixed(2), brk: brk(mut.s2) } };
    }
    const R = (st.advRunes || []).slice(); while (R.length < 5) R.push("");
    const RUN = [...new Set([...(c.runes || []), "Seeker's Mark", "Critical I", "Critical II"])].filter((r) => !(skip || []).includes(r));
    for (let i = 0; i < 5; i++) {
      await H._y((SL.length + i) / (SL.length + 6));
      if (!R[i]) continue; let best = null;
      for (const r of RUN) { if (R.includes(r)) continue; const nl = R.slice(); nl[i] = r; const s2 = Object.assign({}, st, H.A.withRunes(st, nl.filter(Boolean))); const v = cost(s2); if (!best || v < best.v) best = { r, v, s2 }; }
      if (best) out.runes[R[i]] = Object.assign(diff(best.s2, best.v), { alt: best.r });
    }
    await H._y((SL.length + 5) / (SL.length + 6));
    { let best = null; for (const n of ["", ...((gameData.x2 || {}).trinkets || []).map((t) => t.n).filter(c.avail)]) { if (n === st.trinket) continue; const s2 = Object.assign(clone(st), { trinket: n }); const v = cost(s2); if (!best || v < best.v) best = { n, v, s2 }; }
      if (best && st.trinket) out.trinket = Object.assign(diff(best.s2, best.v), { alt: best.n || "No trinket" }); }
    // pan, shovel and their enchants: another pan or shovel keeps the enchant (you'd enchant whichever one you have)
    const cf = H.cfg({ skip, totems: o.totems }), EN = gameData.ench;
    const tools = (key, names) => { let best = null; for (const n of names) { if (n === st[key]) continue; const s2 = Object.assign(clone(st), { [key]: n }); const v = cost(s2); if (!best || v < best.v) best = { n, v, s2 }; } return best ? Object.assign(diff(best.s2, best.v), { alt: best.n || "No enchant" }) : null; };
    out.tools = {
      pan: tools("pan", gameData.gear.pans.map((x) => x.name).filter(cf.avail)),
      panEn: tools("panEn", ["", ...EN.pan.map((x) => x.n).filter(cf.availEn)]),
      shovel: o.lockSh || !ex ? tools("shovel", gameData.gear.shovels.map((x) => x.name).filter((n) => cf.avail(n) && (!ex || n !== ex.S2.shovel))) : null,
      shEn: tools("shEn", ["", ...EN.shovel.map((x) => x.n).filter((n) => cf.availEn(n) && !["Rhythmic", "Non Euclidean", "Excavating"].includes(n))]),
    };
    // build 2's second shovel: the next best shovel to put Excavating on
    if (ex) { let best = null; for (const n of ex.list) { if (n === ex.S2.shovel) continue; const g = ex.G({ shovel: n, shEn: ex.S2.shEn }), v = g.f(st, c); if (!best || v < best.v) best = { n, v, g }; }
      if (best) out.tools.exShovel = { alt: best.n, loss: +(100 * (real(st, best.g) / base - 1)).toFixed(2), brk: brk(st, best.g), v: [] }; }
    H._p(1);
    return out;
  };
})();
`;
