// ---- Build advisor engine: the search behind the Build advisor (My build › Build advisor) ----
// It works on My setup's own state and compute(), so a build it finds shows the same stats when it's loaded here.
// c (from the advisor):
//   buffs {b, n, pots, cons}   boosts counted as always on (totems, potions, events…)
//   perfect, streak, sun, nomad, trkMax, night   what you can keep up
//   avail(name) -> bool        an item may be used (owned, or allowed by the grind budget)
//   availEn(name) -> bool      an enchant may be used
//   detail(name) -> {l,m,q}    a piece you own, as you own it (kept when reforging isn't allowed)
//   reforge                    new and owned pieces may be counted at 6★ with a 100% roll
//   topRoll {l,q}              the stars and roll to count pieces at, instead of 6★ and 100% (new ones always, owned ones with reforge)
//   newRoll {l,q}              how a new piece is counted when it isn't
//   muts [names]               mutations a piece may get
//   ringSlots, runeSlots       how many you have
//   runes [names] | null       runes you may use (null: keep My setup's)
//   ownRunes [names]           runes the stats don't show but the caller's own score counts
//   lock {pan, shovel, trinket, runes, museum, slots:{k:true}}
//   museum: true|false, musPairs: {rarity:[{m,u}]} (only these), musAvail(m) -> bool
//   reqs [{k:"stat",s,min,max} | {k:"onetap",noStr} | {k:"tough",v} | {k:"must",n} | {k:"rings",n}]
//   plainMus                   museum minerals without modifiers
//   tidyMods                   how much of the goal's score may go to have fewer different museum modifiers
//   modOk(u) -> bool           a museum modifier may be used
//   useful, musUseful          stats worth spending a slot on
//   goalOnly                   parts that only add stats the goal doesn't use become "Any"
//   anyTol                     a score change smaller than this counts as nothing when picking what becomes "Any"
//   curShovel                  the shovel you use now, kept when any shovel does (otherwise the stats count the best one)
//   keepN                      pieces the goal scores by more than their stats, never left out early
//   runs, n, again             how hard to look: random builds, changes tried on each, and times the best one is warmed up and improved again
(function () {
  const RUNE_FX = {
    Sunblessed: (st) => (st.b.sun = true),
    Abyssal: (st) => (st.b.sun = true),
    Solitude: (st) => (st.b.solo = true),
    Purity: (st) => (st.b.purity = true),
    Veteran: (st) => (st.b.vet = true),
  };
  const RUNE_LIST = [
    "Sunblessed",
    "Abyssal",
    "Solitude",
    "Purity",
    "Veteran",
    "Bunny",
    "Summit Seeker",
    "Speed I",
    "Mountain Climber",
    "Equalizer",
    "Volcanic",
    "Critical I",
    "Critical II",
  ];
  // the state with the advisor's boosts and conditions; c.runes replaces My setup's runes
  function advBase(c) {
    const base = clone(setup);
    base.only = null;
    base.b = Object.assign({}, base.b);
    base.n = Object.assign({}, base.n);
    if (c.buffs) {
      Object.assign(base.b, c.buffs.b || {});
      Object.assign(base.n, c.buffs.n || {});
      if (c.buffs.pots) base.pots = c.buffs.pots.slice();
      if (c.buffs.cons) base.cons = c.buffs.cons.slice();
    }
    if (c.night != null) base.b.night = !!c.night;
    if (c.perfect === false || c.streak === false) base.rhy = false;
    else delete base.rhy;
    if (c.sun === false) base.noSun = true;
    else delete base.noSun;
    if (c.nomad === false) base.nomadOff = true;
    else delete base.nomadOff;
    if (c.trkMax != null) base.trkMax = !!c.trkMax;
    if (c.runes) {
      ["sun", "solo", "purity", "vet"].forEach((k) => (base.b[k] = false));
      base.runes = [];
    }
    if (c.ringSlots != null)
      EQUIP_SLOTS.forEach(([k, , slot]) => {
        if (slot === "Ring" && +k.slice(1) >= c.ringSlots) delete base.slots[k];
      });
    return base;
  }
  // a state's runes go into its boosts
  function withRunes(st, list) {
    const o = Object.assign({}, st, {
      b: Object.assign({}, st.b, { sun: false, solo: false, purity: false, vet: false }),
      runes: [],
    });
    (list || []).forEach((r) => {
      if (RUNE_FX[r]) RUNE_FX[r](o);
      else o.runes.push(r);
    });
    o.advRunes = (list || []).slice();
    return o;
  }
  const noPerfOf = (c) => c.perfect === false;
  // ---- exactly My setup's numbers, but quickly (autopan luck is handled in the advisor's scoring, not here) ----
  // A search looks at hundreds of thousands of builds that mostly share their parts. Each part's share of the stats (a pan with its
  // enchant, a ring, a museum display, a set of boosts) is worked out once BY compute() ITSELF and kept, so a build is only a sum of
  // kept parts and can't drift from My setup when a stat or rule changes there. Only the few rules that need the whole build (trinkets
  // that read your Capacity, runes that read another stat, the last multiplication) are repeated in fastTot.
  const SI = Object.fromEntries(STATS.map((k, i) => [k, i])),
    NS = STATS.length;
  const iL = SI.Luck,
    iC = SI.Capacity,
    iM = SI["Modifier Boost"],
    iW = SI["Walk Speed"],
    iJ = SI["Jump Power"],
    iDS = SI["Dig Speed"],
    iSS = SI["Shake Speed"],
    iT = SI.Toughness,
    iI = SI["Inventory Size"],
    iDup = SI["Duplicate Chance"];
  const VEC = Symbol("stats");
  const bare = (o) =>
    Object.assign(
      {
        pan: "",
        shovel: "",
        panEn: "",
        shEn: "",
        trinket: "",
        slots: {},
        mus: "none",
        b: { trader: false },
        n: { friendTotem: -1 },
        pots: [],
        cons: [],
        runes: [],
      },
      o,
    );
  // only the stats that aren't 0: [index, value, index, value…]
  const sparse = (o) => {
    const a = [];
    STATS.forEach((k, i) => {
      if (o[k]) a.push(i, o[k]);
    });
    return a;
  };
  const PC = new Map(),
    kept = (key, f) => {
      let v = PC.get(key);
      if (v === undefined) {
        if (PC.size > 60000) PC.clear();
        PC.set(key, (v = f()));
      }
      return v;
    };
  const CANDY = "Candy Cane Trinket";
  const panPart = (p, e, cd) =>
    kept("p|" + p + "|" + e + "|" + cd, () => {
      const r = compute(bare({ pan: p, panEn: e, trinket: cd ? CANDY : "" }));
      return { b: sparse(Object.assign({}, r.base, { Toughness: 0 })), p: sparse(r.pile) };
    });
  const shPart = (s, e, cd, rhy) =>
    kept("s|" + s + "|" + e + "|" + cd + "|" + rhy, () => {
      const r = compute(bare({ shovel: s, shEn: e, trinket: cd ? CANDY : "", rhy: rhy ? undefined : false }));
      return { b: sparse(r.base), p: sparse(r.pile), tm: r.totemMult };
    });
  // Sun Blessing of a pan and shovel: its flat speed, and what the two only do together
  const pairPart = (p, s, ch) =>
    kept("ps|" + p + "|" + s + "|" + ch, () => {
      const o = { noSun: false, sunCh: ch },
        r = compute(bare(Object.assign({ pan: p, shovel: s }, o))),
        a = r.pile,
        b = compute(bare(Object.assign({ pan: p }, o))).pile,
        d = compute(bare(Object.assign({ shovel: s }, o))).pile;
      const x = {};
      STATS.forEach((k) => {
        const v = a[k] - b[k] - d[k];
        if (Math.abs(v) > 1e-12) x[k] = v;
      });
      return { p: sparse(x), f: sparse(r.flat) };
    });
  const trPart = (t, off) =>
    kept("t|" + t + "|" + off, () => {
      const r = compute(bare({ trinket: t, nomadOff: off }));
      return { b: sparse(r.base), lm: r.luckMult, roll: !!ROLLING_TRINKETS[t] };
    });
  const pieceVec = (v, night) => {
    const h = v[VEC];
    if (h && h.n === v.n && h.l === v.l && h.m === v.m && h.q === v.q && h.night === night) return h.a;
    const calc = () => sparse(compute(bare({ slots: { neck: v }, b: { trader: false, night } })).base);
    if (v.manualRoll) return kept("e|" + night + JSON.stringify(v), calc);
    const a = kept("g|" + v.n + "|" + v.l + "|" + v.m + "|" + v.q + "|" + night, calc);
    v[VEC] = { n: v.n, l: v.l, m: v.m, q: v.q, night, a };
    return a;
  };
  const musVec = (r, x) => {
    const h = x[VEC];
    if (h && h.m === x.m && h.u === x.u && h.r === r) return h.a;
    const a = kept("m|" + r + "|" + x.m + "|" + x.u, () =>
      sparse(musTotals({ mus: "custom", museumBoard: { [r]: [x] } }).t),
    );
    x[VEC] = { m: x.m, u: x.u, r, a };
    return a;
  };
  // boosts, quest luck, potions and runes; kept per set, found again by the object they're in
  const BC = new WeakMap();
  const boostPart = (st, tm) => {
    let h = BC.get(st.b);
    if (!h || h.n !== st.n || h.pots !== st.pots || h.cons !== st.cons || h.runes !== st.runes)
      BC.set(
        st.b,
        (h = {
          n: st.n,
          pots: st.pots,
          cons: st.cons,
          runes: st.runes,
          key: JSON.stringify([st.b, st.n, st.pots, st.cons, st.runes]),
          at: {},
        }),
      );
    return (
      h.at[tm] ||
      (h.at[tm] = kept("b|" + tm + "|" + h.key, () => {
        const RU = st.runes || [],
          r = compute(
            bare({
              b: st.b,
              n: st.n,
              pots: st.pots || [],
              cons: st.cons || [],
              runes: RU.filter((x) => x !== "Bunny" && x !== "Summit Seeker"),
              totemKeep: tm,
            }),
          );
        return {
          f: Float64Array.from(STATS, (k) => r.flat[k]),
          p: Float64Array.from(STATS, (k) => r.pile[k]),
          ev: r.ev,
          mbEv: !!st.b.mbEv,
          bunny: RU.includes("Bunny"),
          summit: RU.includes("Summit Seeker"),
          equal: RU.includes("Equalizer"),
          volc: RU.includes("Volcanic") && !st.b.purity,
          crit: ptCrit(RU, ""),
        };
      }))
    );
  };
  const B = new Float64Array(NS),
    PL_ = new Float64Array(NS),
    FL = new Float64Array(NS);
  const add = (to, a) => {
    for (let i = 0; i < a.length; i += 2) to[a[i]] += a[i + 1];
  };
  let LP = {},
    LS = {},
    LS2 = {},
    LT = {},
    LK = {}; // the parts used last (two shovels: a build can be scored with each)
  const iSH = SI["Shake Strength"],
    iDG = SI["Dig Strength"],
    iSZ = SI["Size Boost"],
    iSE = SI["Sell Boost"];
  function fastTot(st) {
    const tr = st.trinket || "",
      cd = tr === CANDY ? 1 : 0,
      night = !!st.b.night;
    const pn = st.pan || "",
      pe = st.panEn || "",
      sh = st.shovel || "",
      se = st.shEn || "",
      rh = st.rhy !== false,
      no = !!st.nomadOff;
    if (pn !== LP.n || pe !== LP.e || cd !== LP.c) LP = { n: pn, e: pe, c: cd, v: panPart(pn, pe, cd) };
    if (sh !== LS.n || se !== LS.e || cd !== LS.c || rh !== LS.r) {
      const o = LS;
      LS = LS2;
      LS2 = o;
    }
    if (sh !== LS.n || se !== LS.e || cd !== LS.c || rh !== LS.r)
      LS = { n: sh, e: se, c: cd, r: rh, v: shPart(sh, se, cd, rh) };
    if (tr !== LT.n || no !== LT.o) LT = { n: tr, o: no, v: trPart(tr, no) };
    const P_ = LP.v,
      S_ = LS.v,
      T_ = LT.v,
      C_ = boostPart(st, S_.tm);
    B.fill(0);
    PL_.set(C_.p);
    FL.set(C_.f);
    add(B, P_.b);
    add(B, S_.b);
    add(B, T_.b);
    add(PL_, P_.p);
    add(PL_, S_.p);
    if (!st.noSun) {
      if (pn !== LK.p || sh !== LK.s || st.sunCh !== LK.c)
        LK = { p: pn, s: sh, c: st.sunCh, v: pairPart(pn, sh, st.sunCh) };
      add(PL_, LK.v.p);
      add(FL, LK.v.f);
    }
    const sl = st.slots;
    for (let i = 0; i < EQUIP_SLOTS.length; i++) {
      const v = sl[EQUIP_SLOTS[i][0]];
      if (v && v.n) add(B, pieceVec(v, night));
    }
    if (st.mus === "custom") {
      const bd = st.museumBoard;
      if (bd)
        for (const r in bd) {
          const a = bd[r];
          if (a)
            for (let i = 0; i < a.length; i++) {
              const x = a[i];
              if (x && x.m) add(PL_, musVec(r, x));
            }
        }
    } else if (st.mus && st.mus !== "none")
      Object.entries(musTotals(st).t).forEach(([k, v]) => {
        if (k in SI) PL_[SI[k]] += v;
      });
    if (C_.bunny) FL[iM] += 5 * Math.max(0, B[iJ] + FL[iJ]);
    if (C_.summit) {
      const w = 5 * Math.max(0, B[iW] + FL[iW]);
      FL[iDS] += w;
      FL[iSS] += w;
    }
    if (T_.roll)
      B[iL] += trinketLuck(
        tr,
        (B[iC] + FL[iC]) * (1 + PL_[iC]),
        (B[iM] + FL[iM]) * (1 + PL_[iM]),
        !!st.trkMax,
      ).luck;
    for (let i = 0; i < NS; i++) B[i] = i === iT || i === iI || i === iDup ? B[i] + FL[i] : (B[i] + FL[i]) * (1 + PL_[i]);
    const t = {
      Luck: B[iL],
      Capacity: B[iC],
      "Shake Strength": B[iSH],
      "Shake Speed": B[iSS],
      "Dig Strength": B[iDG],
      "Dig Speed": B[iDS],
      "Size Boost": B[iSZ],
      "Modifier Boost": B[iM],
      "Sell Boost": B[iSE],
      "Inventory Size": B[iI],
      "Walk Speed": B[iW],
      "Jump Power": B[iJ],
      Toughness: B[iT],
      "Duplicate Chance": B[iDup],
      scorch: 0,
      volc: 0,
      crit: C_.crit + ptCrit(null, se),
    };
    t.Luck *= C_.ev * T_.lm;
    if (C_.mbEv) t["Modifier Boost"] *= 1.5; // Starfall or Sandstorm in its zones
    if (C_.equal) t["Dig Speed"] = t["Shake Speed"] = (t["Dig Speed"] + t["Shake Speed"]) / 2;
    t["Dig Speed"] = Math.max(10, t["Dig Speed"]); // the game doesn't let Dig Speed go below 10%
    if (C_.volc) {
      t.scorch = modChanceCalc("Scorching", t["Modifier Boost"], t.Luck);
      t.volc = 25 * (1 + PL_[iSZ]);
    }
    return t;
  }
  const totOf = (st) => (st.sunKeep || st.totemKeep || st.trkFix != null ? compute(st).tot : fastTot(st));
  // the same build with some boosts switched (for "with your occasional buffs" and "without the Strength Totem")
  // (the boosts are kept, so the same switch on the same boosts is the same object and its stats are only worked out once)
  const VB = new WeakMap();
  function variant(st, b, extra) {
    const e = extra || {},
      same = (h) =>
        h &&
        h.k === (b ? Object.values(b).join() + Object.keys(b).join() : "") &&
        h.en === e.n &&
        h.ep === e.pots &&
        h.ec === e.cons &&
        h.n === st.n &&
        h.pots === st.pots &&
        h.cons === st.cons;
    const L = VB.get(st.b) || [],
      hit = L.find(same);
    if (hit) return Object.assign({}, st, hit.o);
    const o = variant0(st, b, extra);
    if (L.length > 7) L.shift();
    L.push({
      k: b ? Object.values(b).join() + Object.keys(b).join() : "",
      en: e.n,
      ep: e.pots,
      ec: e.cons,
      n: st.n,
      pots: st.pots,
      cons: st.cons,
      o: { b: o.b, n: o.n, pots: o.pots, cons: o.cons },
    });
    VB.set(st.b, L);
    return o;
  }
  function variant0(st, b, extra) {
    const o = Object.assign({}, st, { b: Object.assign({}, st.b, b || {}) });
    if (extra) {
      if (extra.n) o.n = Object.assign({}, st.n, extra.n);
      if (extra.pots) o.pots = (st.pots || []).concat(extra.pots.filter((p) => !(st.pots || []).includes(p)));
      if (extra.cons) o.cons = (st.cons || []).concat(extra.cons.filter((p) => !(st.cons || []).includes(p)));
    }
    return o;
  }
  const RINGK = EQUIP_SLOTS.filter((d) => d[2] === "Ring").map((d) => d[0]);
  // how far a build is from meeting the requirements (0 = meets them all), and which ones it misses
  function checkReqs(st, t, c) {
    let v = 0;
    const fails = [];
    (c.reqs || []).forEach((r) => {
      if (r.k === "stat") {
        const x = +t[r.s] || 0;
        if (r.min != null && r.min !== "" && x < +r.min) {
          const d = (+r.min - x) / Math.max(1, Math.abs(+r.min));
          v += d;
          fails.push({ r, have: x, need: "at least " + formatNumber(+r.min, 0) });
        }
        if (r.max != null && r.max !== "" && x > +r.max) {
          const d = (x - +r.max) / Math.max(1, Math.abs(+r.max));
          v += d;
          fails.push({ r, have: x, need: "at most " + formatNumber(+r.max, 0) });
        }
      } else if (r.k === "onetap") {
        const tt = r.noStr ? totOf(variant(st, { strTotem: false }), c) : t;
        const ds = tt["Dig Strength"],
          cap = tt.Capacity,
          min = cap / digFill(1) / ptCritX(tt);
        if (ds < min) {
          v += (min - ds) / Math.max(1, min);
          fails.push({
            r,
            have: ds,
            min,
            need:
              "Dig Strength at least " +
              formatNumber(Math.ceil(min), 0) +
              (ptCritX(tt) > 1 ? " (Capacity ÷ 3, as every dig crits)" : " (Capacity ÷ 1.5)"),
          });
        }
      } else if (r.k === "tough") {
        if ((+t.Toughness || 0) < r.v) {
          v += (r.v - (+t.Toughness || 0)) / Math.max(1, r.v);
          fails.push({ r, have: +t.Toughness || 0, need: "Toughness " + r.v });
        }
      } else if (r.k === "must") {
        const has =
          st.pan === r.n ||
          st.shovel === r.n ||
          st.trinket === r.n ||
          Object.values(st.slots || {}).some((x) => x && x.n === r.n) ||
          (st.advRunes || []).includes(r.n);
        if (!has) {
          v += 1;
          fails.push({ r, need: "use " + r.n });
        }
      } else if (r.k === "rings") {
        const n = RINGK.filter((k) => st.slots[k] && st.slots[k].n).length;
        if (n < r.n) {
          v += (r.n - n) / r.n;
          fails.push({ r, have: n, need: r.n + " rings" });
        }
      }
    });
    return { v, fails };
  }
  // the same distance, without the list of what's missed (the search asks this for every build)
  function missBy(st, t, c) {
    const R = c.reqs;
    if (!R || !R.length) return 0;
    let v = 0;
    for (let i = 0; i < R.length; i++) {
      const r = R[i];
      if (r.k === "onetap") {
        const tt = r.noStr && st.b.strTotem ? totOf(variant(st, { strTotem: false })) : t,
          min = (tt.Capacity / digFill(1) / ptCritX(tt)) * (1 + 1e-12);
        if (tt["Dig Strength"] < min) v += (min - tt["Dig Strength"]) / Math.max(1, min);
      } else if (r.k === "stat") {
        const x = +t[r.s] || 0;
        if (r.min != null && r.min !== "" && x < +r.min) v += (+r.min - x) / Math.max(1, Math.abs(+r.min));
        if (r.max != null && r.max !== "" && x > +r.max) v += (x - +r.max) / Math.max(1, Math.abs(+r.max));
      } else if (r.k === "tough") {
        const x = +t.Toughness || 0;
        if (x < r.v) v += (r.v - x) / Math.max(1, r.v);
      } else if (r.k === "must") {
        const n = r.n;
        let has = st.pan === n || st.shovel === n || st.trinket === n || (st.advRunes || []).includes(n);
        if (!has)
          for (const k in st.slots) {
            const x = st.slots[k];
            if (x && x.n === n) {
              has = true;
              break;
            }
          }
        if (!has) v += 1;
      } else if (r.k === "rings") {
        let n = 0;
        for (let j = 0; j < RINGK.length; j++) {
          const x = st.slots[RINGK[j]];
          if (x && x.n) n++;
        }
        if (n < r.n) v += (r.n - n) / r.n;
      }
    }
    return v;
  }
  // ties: when a choice does nothing for the goal, the one with the most of the stats the goal weighs wins, then the most of every other stat
  const SEC = [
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
  function scorer(c, sf) {
    const score0 = (st) => sf(totOf(st, c), st);
    const full = (st) => {
      const t = totOf(st, c);
      const q = missBy(st, t, c);
      // tie-break: the goal's own stat weights first (c.tieW), then a little of every stat
      const TW = c.tieW || {};
      return (
        sf(t, st) -
        60 * q +
        1e-6 * SEC.reduce((a, k) => a + ((+TW[k] || 0) / 5 + 0.05) * Math.log(1 + Math.max(0, +t[k] || 0)), 0)
      );
    };
    return { score0, full };
  }
  // what each slot may hold
  function pools(c, base) {
    const skip = c.skip || { item: [], en: [], min: [] };
    const skI = new Set(skip.item || []),
      skE = new Set(skip.en || []),
      skM = new Set(skip.min || []);
    const ok = (n) => !skI.has(n) && (!c.avail || c.avail(n));
    const okE = (n) => !skE.has(n) && (!c.availEn || c.availEn(n));
    const EN = gameData.ench || { pan: [], shovel: [] };
    const noPerf = noPerfOf(c);
    const pans = GEAR.pans.filter((x) => ok(x.name)).map((x) => x.name);
    const shovels = GEAR.shovels.filter((x) => ok(x.name)).map((x) => x.name);
    if (!pans.includes(base.pan) && base.pan && !skI.has(base.pan) && c.keepCurrent) pans.push(base.pan);
    if (!shovels.includes(base.shovel) && base.shovel && !skI.has(base.shovel) && c.keepCurrent)
      shovels.push(base.shovel);
    const panEns = ["", ...EN.pan.map((x) => x.n).filter(okE)];
    const shEns = [
      "",
      ...EN.shovel.map((x) => x.n).filter((n) => okE(n) && (!noPerf || !STREAK[n] || c.streak !== false)),
    ];
    const TRN = ((gameData.x2 || {}).trinkets || []).map((t) => t.n).filter(ok);
    const POOL = {};
    ["Necklace", "Charm", "Ring"].forEach(
      (sl) =>
        (POOL[sl] = EQUIPMENT.filter((x) => x.slot === sl && EQUIP_BY_NAME[x.n] && ok(x.n)).map((x) => x.n)),
    );
    const RUN = c.runes
      ? c.runes.filter((r) => (RUNE_LIST.includes(r) || (c.ownRunes || []).includes(r)) && !skI.has(r))
      : null;
    const musUseful = c.musUseful || c.useful || ["Luck", "Capacity"];
    let MC;
    const AM = {};
    if (c.musPairs) MC = c.musPairs;
    else {
      const MODN0 = Object.keys(MODS).filter(
        (u) =>
          u === "None" ||
          (!c.plainMus && (!c.modOk || c.modOk(u)) && MODS[u][1].some((k) => musUseful.includes(k))),
      );
      // a modifier that another one beats or ties on every stat it gives is left out (Perfect gives Crystalline's Size Boost plus Luck and Capacity),
      // so ties go to the one with more stats rather than to rounding in the model
      const beats = (v, u) =>
        v !== u &&
        v !== "None" &&
        MODS[v][2] >= MODS[u][2] &&
        MODS[u][1].every((k) => MODS[v][1].includes(k)) &&
        (MODS[v][1].length > MODS[u][1].length || MODS[v][2] > MODS[u][2]);
      const okMod = (n, u) => {
        try {
          return window.parent.ptModAllowed ? window.parent.ptModAllowed(n, u) : true;
        } catch (e) {
          return true;
        }
      };
      // Treasured and Entombed only come from chests and the Tomb, never from panning, so they're left out, except on a mineral
      // already in your museum with one, or that comes with nothing else (Feather of Ma'at)
      const chestMod = (u) => u === "Treasured" || u === "Entombed";
      const shown = new Set(
        Object.values(musBoard(setup) || {})
          .flat()
          .filter((x) => x && x.m && chestMod(x.u))
          .map((x) => x.m + "|" + x.u),
      );
      const modsFor = (n) => {
        const a0 = MODN0.filter((u) => u === "None" || okMod(n, u)),
          a1 = a0.filter((u) => !chestMod(u) || shown.has(n + "|" + u)),
          al = a1.some((u) => u !== "None") ? a1 : a0;
        return al.filter((u) => u === "None" || !al.some((v) => beats(v, u)));
      };
      MC = {};
      MUSEUM_ORDER.forEach((r) => {
        const list = [];
        gameData.mins
          .filter(
            (m) =>
              m.r === r &&
              !skM.has(m.n) &&
              (!c.musAvail || c.musAvail(m.n)) &&
              m.mu &&
              m.mu.b &&
              m.mu.b.some(([k]) => musUseful.includes(k)),
          )
          .forEach((m) => modsFor(m.n).forEach((u) => list.push({ m: m.n, u })));
        MC[r] = list;
        // when no mineral left helps, any mineral of that rarity still brings a modifier
        const am = anyMods(r, (n) => !skM.has(n) && (!c.musAvail || c.musAvail(n))).filter(
          (u) => MODN0.includes(u) && !chestMod(u),
        );
        AM[r] = am.filter((u) => !am.some((v) => beats(v, u))).map((u) => ({ m: "Any", u }));
      });
    }
    return { pans, shovels, panEns, shEns, TRN, POOL, RUN, MC, AM, skI, skE, skM };
  }
  // modifiers that "Any <rarity>" can carry: at least as many minerals as that rarity has displays can roll it, so there's always one left
  function anyMods(r, avail) {
    const okMod = (n, u) => {
      try {
        return window.parent.ptModAllowed ? window.parent.ptModAllowed(n, u) : true;
      } catch (e) {
        return true;
      }
    };
    const L = gameData.mins.filter((m) => m.r === r && m.mu && (!avail || avail(m.n)));
    return Object.keys(MODS).filter(
      (u) => u !== "None" && L.filter((m) => okMod(m.n, u)).length >= MUSEUM_SLOTS[r],
    );
  }
  // the ways a piece can go in a slot: as you own it, or new (6★ and a 100% roll when reforging is allowed)
  // usedOwn: how many of your own copies other slots already use. You can only wear as many as you own;
  // more copies are new ones (when the budget allows: c.canNew)
  function pieceOpts(c, n, usedOwn) {
    const d = c.detail && c.detail(n);
    const have = c.countOf ? c.countOf(n) : d ? 1 : 0;
    const muts = c.muts && c.muts.length ? c.muts : ["None"];
    const top = c.topRoll || { l: "6", q: 100 };
    const out = [];
    // mutations can be changed whenever you like, so a piece you own can carry any of them
    if (d && have > (usedOwn || 0)) {
      muts.forEach((m) => out.push({ n, l: d.l || "6", m, q: d.q ?? 100, own: true }));
      if (c.reforge) muts.forEach((m) => out.push({ n, l: top.l, m, q: top.q, own: true, rf: true }));
    }
    if (!c.canNew || c.canNew(n)) {
      const nr = c.topRoll || c.reforge ? top : c.newRoll || { l: "5", q: 50 };
      muts.forEach((m) => out.push({ n, l: nr.l, m, q: nr.q }));
      // c.lowRoll: pieces whose worst roll helps the goal (a treasure build lowering Dig Speed)
      if (c.lowRoll && c.lowRoll.has(n) && nr.q !== 0) muts.forEach((m) => out.push({ n, l: nr.l, m, q: 0 }));
    }
    return out;
  }
  const ownUsed = (st, k, n) =>
    Object.entries(st.slots || {}).filter(([kk, v]) => kk !== k && v && v.n === n && v.own).length;
  // a board with no gaps (an empty display is "Any")
  const normBoard = (b) => {
    const o = {};
    MUSEUM_ORDER.forEach((r) => {
      const a = (b || {})[r] || [];
      o[r] = Array.from({ length: Math.max(a.length, 0) }, (_, i) =>
        a[i] && a[i].m ? { m: a[i].m, u: a[i].u || "None" } : { m: "Any", u: "None" },
      );
    });
    return o;
  };
  const slotsOf = (c) =>
    EQUIP_SLOTS.filter(([k, , slot]) => slot !== "Ring" || +k.slice(1) < (c.ringSlots ?? 8));

  // ---- the search ----
  // 1. A few random builds, each changed thousands of times: wildly at first (worse builds are often kept), then less and less
  //    (simulated annealing), so it can walk through a worse build to a better one.
  // 2. The best ones are improved one part at a time, trying everything in every slot, until no single swap helps.
  // 3. Then two parts at a time, with each part's most promising choices: for pairs that only pay off together
  //    (more Capacity with the Dig Strength to still fill it in one dig). Back to 2 after every gain.
  // c.runs, c.n: random builds and changes each (fewer when only a few parts are free). The same question always gives the same build.
  const breathe = () =>
    new Promise((r) => {
      const ch = new MessageChannel();
      ch.port1.onmessage = () => {
        ch.port1.close();
        r();
      };
      ch.port2.postMessage(0);
    });

  async function search(c, sf, onProg) {
    const base = advBase(c);
    const PL = pools(c, base);
    const { score0, full } = scorer(c, sf);
    const SL = slotsOf(c);
    const lock = c.lock || { slots: {} };
    lock.slots = lock.slots || {};
    // c.startSt: start from a build the advisor already has (for museum-only searches on it)
    const start = c.startSt ? clone(c.startSt) : clone(base);
    if (c.museum && !c.startSt) {
      start.museumBoard = clone(musBoard(base) || {});
      start.mus = "custom";
    }
    // parts you can't use come off before the search (locked parts stay)
    if (!lock.pan) {
      if (!PL.pans.includes(start.pan)) start.pan = PL.pans[0] || start.pan;
      if (!PL.panEns.includes(start.panEn || "")) start.panEn = "";
    }
    if (!lock.shovel) {
      if (!PL.shovels.includes(start.shovel)) start.shovel = PL.shovels[0] || start.shovel;
      if (!PL.shEns.includes(start.shEn || "")) start.shEn = "";
    }
    if (!lock.trinket && start.trinket && !PL.TRN.includes(start.trinket)) start.trinket = "";
    SL.forEach(([k, , slot]) => {
      const v = start.slots[k];
      if (lock.slots[k]) return;
      if (v && v.n && !PL.POOL[slot].includes(v.n)) delete start.slots[k];
      else if (v && v.n) {
        const o = pieceOpts(c, v.n, ownUsed(start, k, v.n));
        const ow = o.find((x) => x.own);
        if (ow) start.slots[k] = Object.assign({}, ow);
        else if (o.length) start.slots[k] = Object.assign({}, o[0]);
        else delete start.slots[k];
      }
    });
    const freeMus = c.museum && !lock.museum;
    if (freeMus) {
      start.mus = "custom";
      start.museumBoard = start.museumBoard || {};
      MUSEUM_ORDER.forEach((r) => {
        const a = (start.museumBoard[r] || []).slice(0, MUSEUM_SLOTS[r]);
        for (let i = 0; i < MUSEUM_SLOTS[r]; i++) {
          const x = a[i];
          a[i] =
            x && x.m && (x.m === "Any" || PL.MC[r].some((p) => p.m === x.m))
              ? { m: x.m, u: x.u || "None" }
              : { m: "Any", u: "None" };
        }
        start.museumBoard[r] = a;
      });
    }
    let st0 = PL.RUN && !lock.runes && !c.startSt ? withRunes(start, []) : start;
    if (lock.runes && c.runes && !c.startSt)
      st0 = withRunes(
        start,
        (setup.runes || []).concat(
          ["sun", "solo", "purity", "vet"]
            .filter((k) => setup.b[k])
            .map((k) => ({ sun: "Sunblessed", solo: "Solitude", purity: "Purity", vet: "Veteran" })[k]),
        ),
      );

    // ---- every part that may change, with everything it may be ----
    // set(o) puts a choice in, get() is what's in now; ok(o) says whether it's allowed next to the rest of the build
    let st = st0;
    const NONE = { m: "Any", u: "None" },
      OPT = {},
      V = [];
    ["Necklace", "Charm", "Ring"].forEach((sl) => {
      const L = [];
      PL.POOL[sl].forEach((n) => {
        const nw = pieceOpts(c, n, Infinity),
          all = pieceOpts(c, n, 0),
          have = all.length - nw.length ? (c.countOf ? c.countOf(n) : 1) : 0,
          one = ONE_ONLY.has(n);
        all.forEach((o) => L.push({ o, n, one, have: o.own ? have : 0 }));
      });
      OPT[sl] = L;
    });
    const tools = c.tools !== false;
    if (tools && !lock.pan && PL.pans.length)
      V.push({
        g: "pan",
        w: 3,
        L: PL.pans.flatMap((p) => PL.panEns.map((e) => ({ p, e }))),
        get: () => ({ p: st.pan, e: st.panEn || "" }),
        set: (o) => {
          st.pan = o.p;
          st.panEn = o.e;
        },
        same: (a, b) => a.p === b.p && a.e === b.e,
      });
    if (tools && !lock.shovel && PL.shovels.length)
      V.push({
        g: "shovel",
        w: 3,
        L: PL.shovels.flatMap((p) => PL.shEns.map((e) => ({ p, e }))),
        get: () => ({ p: st.shovel, e: st.shEn || "" }),
        set: (o) => {
          st.shovel = o.p;
          st.shEn = o.e;
        },
        same: (a, b) => a.p === b.p && a.e === b.e,
      });
    if (c.trinket !== false && !lock.trinket)
      V.push({
        g: "trinket",
        w: 1,
        L: ["", ...PL.TRN].map((n) => ({ n })),
        get: () => ({ n: st.trinket || "" }),
        set: (o) => {
          st.trinket = o.n;
        },
        same: (a, b) => a.n === b.n,
      });
    SL.forEach(([k, , sl]) => {
      if (lock.slots[k] || !OPT[sl].length) return;
      V.push({
        g: sl,
        w: 5,
        L: OPT[sl].concat([{ o: null, n: "", one: false, have: 0 }]),
        get: () => ({ o: st.slots[k] || null }),
        set: (x) => {
          if (x.o) st.slots[k] = x.o;
          else delete st.slots[k];
        },
        same: (a, b) =>
          a.o === b.o ||
          (!!a.o &&
            !!b.o &&
            a.o.n === b.o.n &&
            a.o.m === b.o.m &&
            a.o.l === b.o.l &&
            (a.o.q ?? 100) === (b.o.q ?? 100) &&
            !!a.o.own === !!b.o.own),
        ok: (x) => {
          if (!x.one && !x.have) return true;
          let u = 0;
          for (const kk in st.slots) {
            if (kk === k) continue;
            const v = st.slots[kk];
            if (v && v.n === x.n) {
              if (x.one) return false;
              if (v.own) u++;
            }
          }
          return !x.have || u < x.have;
        },
      });
    });
    if (PL.RUN && !lock.runes) {
      // the runes as a whole list: each set is kept, so the same runes are the same object
      const RS = new Map(),
        b0 = st0.b;
      const runesOf = (l) => {
        const key = l.join("|");
        let v = RS.get(key);
        if (!v) {
          const o = withRunes({ b: b0 }, l.filter(Boolean));
          RS.set(key, (v = { b: o.b, runes: o.runes, adv: o.advRunes }));
        }
        return v;
      };
      const n = Math.max(0, c.runeSlots ?? 5),
        cur = [];
      for (let i = 0; i < n; i++) cur.push((st0.advRunes || [])[i] || "");
      for (let i = 0; i < n; i++)
        V.push({
          g: "rune",
          w: 1,
          L: ["", ...PL.RUN].map((r) => ({ r })),
          get: () => ({ r: (st.rn || (st.rn = cur.slice()))[i] }),
          same: (a, b) => a.r === b.r,
          set: (o) => {
            const l = (st.rn || cur).slice();
            l[i] = o.r;
            const v = runesOf(l);
            st.rn = l;
            st.b = v.b;
            st.runes = v.runes;
            st.advRunes = v.adv;
          },
          ok: (o) => {
            if (!o.r) return true;
            const l = st.rn || cur;
            for (let j = 0; j < l.length; j++) if (j !== i && l[j] === o.r) return false;
            return true;
          },
        });
    }
    if (freeMus)
      MUSEUM_ORDER.forEach((r) => {
        const L = PL.MC[r].concat(PL.AM[r] || [], [NONE]).map((p) => ({ m: p.m, u: p.u }));
        if (L.length > 1)
          for (let i = 0; i < MUSEUM_SLOTS[r]; i++)
            V.push({
              g: "mus" + r,
              w: 2.2,
              L,
              get: () => st.museumBoard[r][i],
              set: (o) => {
                st.museumBoard[r][i] = o;
              },
              same: (a, b) => a.m === b.m && a.u === b.u,
              ok: (o) => {
                if (o.m === "Any") return true;
                const a = st.museumBoard[r];
                for (let j = 0; j < a.length; j++) if (j !== i && a[j].m === o.m) return false;
                return true;
              },
            });
      });
    const copy = (s) => {
      const o = Object.assign({}, s, { slots: Object.assign({}, s.slots) });
      if (freeMus) {
        o.museumBoard = {};
        MUSEUM_ORDER.forEach((r) => (o.museumBoard[r] = s.museumBoard[r].slice()));
      }
      return o;
    };
    const okV = (v, o) => !v.ok || v.ok(o);
    let tick = performance.now();
    const rest = async () => {
      if (performance.now() - tick > 45) {
        await breathe();
        tick = performance.now();
      }
    };

    // ---- what annealing draws from: choices that another choice beats on every stat the goal uses are left out ----
    // (only here: steps 2 and 3 try everything). More Capacity can cost a one-dig pan, so a choice with more of it only beats
    // another if it brings the Dig Strength for it too.
    const US = new Set(c.useful || STATS),
      RN = PL.RUN || [];
    if (RN.includes("Summit Seeker") && (US.has("Dig Speed") || US.has("Shake Speed"))) US.add("Walk Speed");
    if (RN.includes("Bunny") && US.has("Modifier Boost")) US.add("Jump Power");
    (c.reqs || []).forEach((r) => {
      if (r.k === "onetap") {
        US.add("Dig Strength");
        US.add("Capacity");
      } else if (r.k === "stat") US.add(r.s);
      else if (r.k === "tough") US.add("Toughness");
    });
    if (US.has("Luck")) ["Capacity", "Modifier Boost"].forEach((k) => US.add(k)); // some trinkets turn these into luck
    if (US.has("Capacity")) US.add("Duplicate Chance"); // duplicates are more minerals per pan, like capacity
    const UI = [...US].map((k) => SI[k]).filter((i) => i != null),
      tight = (c.reqs || []).some((r) => r.k === "onetap"),
      capped = new Set(
        (c.reqs || []).filter((r) => r.k === "stat" && r.max != null && r.max !== "").map((r) => SI[r.s]),
      );
    const dense = (...L) => {
      const a = new Float64Array(NS * L.length);
      L.forEach((x, j) => {
        for (let i = 0; i < x.length; i += 2) a[j * NS + x[i]] += x[i + 1];
      });
      return a;
    };
    const beats = (a, b) => {
      let more = false;
      for (let j = 0; j < a.length; j += NS) {
        for (let q = 0; q < UI.length; q++) {
          const i = j + UI[q],
            d = a[i] - b[i];
          if (d < -1e-12 || (d > 1e-12 && capped.has(UI[q]))) return false;
          if (d > 1e-12) more = true;
        }
        if (tight) {
          const d = a[j + iC] - b[j + iC];
          if (d > 1e-12 && digFill(1) * (a[j + iDG] - b[j + iDG]) < d) return false;
        }
      }
      return more ? 1 : 2; // 2: the same
    };
    // keeps what fewer than n others beat (of those that can stand in for it: by())
    const front = (L, vec, n, by) => {
      const A = L.map(vec);
      return L.filter((x, i) => {
        const S2 = new Set();
        for (let j = 0; j < L.length; j++) {
          if (j === i || !by(L[j], x)) continue;
          const w = beats(A[j], A[i]);
          if (w === 1 || (w === 2 && j < i)) {
            if (x.m !== undefined && L[j].m === x.m) return false;
            S2.add(L[j].m !== undefined ? L[j].m : j);
            if (S2.size >= n) return false;
          }
        }
        return true;
      });
    };
    const FR = {};
    const night = !!st0.b.night,
      set2 = (p) =>
        /sun blessing/i.test((p && (p.passive || "") + (p.description || "")) || "") || !!(p && p.emp);
    V.forEach((v) => {
      if (FR[v.g]) {
        v.A = FR[v.g];
        return;
      }
      let L = v.L;
      if (v.L[0] && v.L[0].o) {
        const one = v.L.filter((x) => x.o);
        L = front(
          one,
          (x) => dense(pieceVec(x.o, night)),
          1,
          (a, b) => (!a.one && !a.have) || a.n === b.n,
        );
        if (c.keepN)
          one.forEach((x) => {
            if (c.keepN.includes(x.n) && !L.includes(x)) L.push(x);
          });
      } else if (v.g === "pan") {
        const sp = new Set(GEAR.pans.filter(set2).map((x) => x.name));
        L = front(
          v.L,
          (x) => {
            const p = panPart(x.p, x.e, 0);
            return dense(p.b, p.p);
          },
          1,
          (a, b) => a.p === b.p || !sp.has(b.p),
        );
      } else if (v.g === "shovel") {
        const sp = new Set(
          GEAR.shovels.filter((x) => set2(x) || /totem/i.test(x.passive || "")).map((x) => x.name),
        );
        L = front(
          v.L,
          (x) => {
            const p = shPart(x.p, x.e, 0, st0.rhy !== false);
            return dense(p.b, p.p);
          },
          1,
          (a, b) => a.e === b.e && !sp.has(b.p),
        );
      } else if (/^mus/.test(v.g)) {
        const r = v.g.slice(3);
        L = front(
          v.L,
          (x) => dense(musVec(r, x)),
          MUSEUM_SLOTS[r],
          () => true,
        );
        if (!L.length) L = v.L;
      }
      v.A = FR[v.g] = L.length ? L : v.L;
    });

    // ---- 1: annealing ----
    const CRITS = 5,
      RUNS = V.length ? c.runs || 10 : 0,
      N0 = Math.round((c.n || 50000) * Math.min(1, V.length / 20)),
      AGAIN = V.length ? (c.again ?? 8) : 0,
      STEPS = RUNS + AGAIN + 1;
    const bag = [];
    V.forEach((v) => {
      for (let i = Math.round(v.w * 5); i > 0; i--) bag.push(v);
    });
    const BYN = {};
    Object.keys(OPT).forEach((sl) => {
      const L = FR[sl] || [];
      const m = (BYN[sl] = new Map());
      L.forEach((x) => {
        if (m.has(x.n)) m.get(x.n).push(x);
        else m.set(x.n, [x]);
      });
    });
    // Overdrive with both Critical runes crits on every dig, so a pan needs half the Dig Strength for one dig. One of the three alone
    // does far less, so a search rarely walks there by itself: a few runs keep all three on and change the rest
    const vShov = V.find((v) => v.g === "shovel"),
      vRunes = V.filter((v) => v.g === "rune"),
      critA = vShov ? vShov.A.filter((x) => x.e === "Overdrive") : [];
    const critSet =
      critA.length &&
      vRunes.length > 1 &&
      RN.includes("Critical I") &&
      RN.includes("Critical II") &&
      US.has("Dig Strength");
    const bagC = critSet ? bag.filter((v) => v !== vRunes[0] && v !== vRunes[1]) : bag,
      bagOf = (crit) => (crit ? bagC : bag);
    const anneal = async (seed, from, hot, N, crit) => {
      const bag = bagOf(crit),
        A_ = (v) => (crit && v === vShov ? critA : v.A);
      let rs = (seed + 1) * 7919 + 13;
      const R = () => (rs = (rs * 48271) % 2147483647) / 2147483647,
        pk = (a) => a[(R() * a.length) | 0];
      st = copy(from || st0);
      if (!from)
        V.forEach((v) => {
          for (let i = 0; i < 40; i++) {
            const o = pk(A_(v));
            if (okV(v, o)) {
              v.set(o);
              return;
            }
          }
        });
      if (!from && crit) {
        vRunes.forEach((v) => v.set({ r: "" }));
        vRunes[0].set({ r: "Critical I" });
        vRunes[1].set({ r: "Critical II" });
      }
      const pen = c.pen || 1;
      let ok = false;
      const val = () => {
        const t = totOf(st),
          q = missBy(st, t, c);
        ok = !(q > 0);
        return sf(t, st) - (ok ? 0 : pen * q + 0.02);
      };
      let cur = val(),
        feas = null,
        best = { v: cur, st: copy(st) };
      const uv = [null, null, null],
        uo = [null, null, null];
      const T0 = hot,
        T1 = c.t1 || 0.0008,
        cool = Math.pow(T1 / T0, 1 / N);
      for (let i = 0, T = T0; i < N; i++, T *= cool) {
        const x = R(),
          n = x < 0.62 ? 1 : x < 0.92 ? 2 : 3;
        let m = 0;
        for (let j = 0; j < n; j++) {
          const v = pk(bag),
            now = v.get();
          let o;
          // some of the time only the mutation or the enchant changes
          if (now.o && R() < 0.3) {
            const same = BYN[v.g].get(now.o.n);
            o = pk(same || v.A);
          } else if (now.p !== undefined && R() < 0.6) {
            o = R() < 0.5 ? { p: now.p, e: pk(A_(v)).e } : { p: pk(A_(v)).p, e: now.e };
          } else o = pk(A_(v));
          if (v.same(now, o) || !okV(v, o)) continue;
          uv[m] = v;
          uo[m++] = now;
          v.set(o);
        }
        if (!m) continue;
        const nv = val();
        if (nv >= cur || R() < Math.exp((nv - cur) / T)) {
          cur = nv;
          if (ok && (!feas || nv > feas.v + 1e-12)) feas = { v: nv, st: copy(st) };
          if (nv > best.v) best = { v: nv, st: ok ? feas.st : copy(st) };
        } else while (m--) uv[m].set(uo[m]);
        if (!(i & 255)) {
          await rest();
          if (c.onSub && !(i & 4095)) c.onSub(Math.min(seed, STEPS - 1), (6 * i) / N, STEPS);
        }
      }
      return (feas || best).st;
    };
    // ---- 2: the best choice for one part at a time, until nothing helps ----
    const climb = async (quick) => {
      let cur = full(st);
      for (let it = 0, moved = true; moved && it < 40; it++) {
        moved = false;
        for (const v of V) {
          const now = v.get();
          let bo = null,
            bv = cur + 1e-12;
          for (const o of quick ? v.A : v.L) {
            if (!okV(v, o)) continue;
            v.set(o);
            const x = full(st);
            if (x > bv) {
              bv = x;
              bo = o;
            }
          }
          v.set(bo || now);
          if (bo) {
            cur = bv;
            moved = true;
          }
          await rest();
        }
      }
      return cur;
    };
    // ---- 3: two parts at a time ----
    const pairs = async (cur, K) => {
      // each part's best choices on their own; parts that hold the same thing as another of their kind are tried once
      const cand = [],
        seen = {};
      for (const v of V) {
        const now = v.get(),
          L = [];
        const id =
          v.g +
          "|" +
          (now.o ? now.o.n + now.o.m + now.o.l + now.o.q : now.o === null ? "" : JSON.stringify(now));
        if (!/^mus/.test(v.g)) {
          seen[id] = (seen[id] || 0) + 1;
          if (seen[id] > 2) continue;
        }
        for (const o of v.L) {
          if (v.same(now, o)) continue;
          v.set(o);
          const t = totOf(st),
            q = missBy(st, t, c),
            y = sf(t, st);
          L.push({ o, x: y - 60 * q, y: y - 2 * q });
        }
        v.set(now);
        // the best that fit as they are, and the best that would if something else made room for them
        const pickL = new Set(
          L.sort((a, b) => b.x - a.x)
            .slice(0, Math.ceil(K / 2))
            .map((x) => x.o),
        );
        L.sort((a, b) => b.y - a.y);
        for (const x of L) {
          if (pickL.size >= K) break;
          pickL.add(x.o);
        }
        cand.push({ v, now, id, L: [...pickL].map((o) => ({ o })) });
        await rest();
      }
      let best = null,
        bv = cur + 1e-9;
      for (let i = 0; i < cand.length; i++)
        for (let j = i + 1; j < cand.length; j++) {
          const a = cand[i],
            b = cand[j],
            twin = a.id === b.id;
          for (let p = 0; p < a.L.length; p++) {
            a.v.set(a.L[p].o);
            for (let q = twin ? p : 0; q < b.L.length; q++) {
              b.v.set(b.L[q].o);
              const x = full(st);
              if (x > bv && okV(a.v, a.L[p].o) && okV(b.v, b.L[q].o)) {
                bv = x;
                best = [a.v, a.L[p].o, b.v, b.L[q].o];
              }
            }
            b.v.set(b.now);
          }
          a.v.set(a.now);
          await rest();
        }
      if (!best) return null;
      best[0].set(best[1]);
      best[2].set(best[3]);
      return bv;
    };
    const found = [];
    const keep = async () => {
      const sc = await climb(true);
      found.push({ sc, st });
    };
    for (let r = 0; r < RUNS; r++) {
      if (onProg) onProg(r, STEPS);
      await breathe();
      tick = performance.now();
      st = await anneal(r, null, c.t0 || 0.05, N0);
      await keep();
    }
    if (critSet && RUNS) {
      let b = null;
      for (let r = 0; r < CRITS; r++) {
        if (onProg) onProg(RUNS - 1, STEPS);
        await breathe();
        tick = performance.now();
        st = await anneal(100 + r, r < 3 ? null : b.st, r < 3 ? c.t0 || 0.05 : c.t2 || 0.02, N0, true);
        const s = copy(st),
          sc = full(s);
        if (!b || sc > b.sc) b = { sc, st: s };
      }
      st = copy(b.st);
      await keep();
    }
    // the best so far, warmed up a little and cooled again: looks around it without starting over
    for (let r = 0; r < AGAIN; r++) {
      if (onProg) onProg(RUNS + r, STEPS);
      await breathe();
      tick = performance.now();
      const b = found.reduce((a, x) => (x.sc > a.sc ? x : a));
      st = await anneal(RUNS + r, b.st, c.t2 || 0.02, Math.round(N0 * (c.n2 || 1)));
      await keep();
    }
    if (onProg) onProg(STEPS - 1, STEPS);
    // what you have now, improved, is always one of them
    st = copy(st0);
    await keep();
    found.sort((a, b) => b.sc - a.sc);
    let best = null;
    const K = c.pairK || 14,
      tried = [];
    for (const f of found) {
      if (tried.length >= (c.pairRuns || 1)) break;
      if (tried.some((x) => Math.abs(x - f.sc) < 1e-9)) continue; // the same build again
      tried.push(f.sc);
      st = f.st;
      let sc = await climb();
      for (let i = 0; i < 12; i++) {
        const p = await pairs(sc, K);
        if (p == null) break;
        sc = await climb();
      }
      if (!best || sc > best.sc + 1e-12) best = { sc, st };
    }
    best.st = clone(best.st);
    delete best.st.rn;
    // anything that adds nothing to the goal becomes "Any" (or comes off): museum slots, enchants, trinket, gear
    // (c.goalOnly: the stats the goal doesn't use don't save a part, so a trinket that only adds Luck is "Any trinket" for shards)
    const f = best.st,
      ref = c.goalOnly
        ? () => {
            const t = totOf(f, c);
            return sf(t, f) - 60 * missBy(f, t, c);
          }
        : () => full(f);
    let r0 = ref();
    const same = () => Math.abs(ref() - r0) < (c.anyTol || 1e-9);
    const any = (f.anyParts = { slots: {} });
    // c.tidyMods: as few different museum modifiers as possible, so there's less to hunt for. Displays move to one main modifier
    // while that costs next to nothing (all of them together at most c.tidyMods of the goal)
    if (c.tidyMods && freeMus && !c.musPairs) {
      const cells = MUSEUM_ORDER.flatMap((r) => (f.museumBoard[r] || []).map((_, i) => [r, i]));
      const kinds = () => {
        const n = {};
        cells.forEach(([r, i]) => {
          const u = f.museumBoard[r][i].u;
          if (u && u !== "None") n[u] = (n[u] || 0) + 1;
        });
        return Object.keys(n).sort((a, b) => n[b] - n[a]);
      };
      const b0 = clone(f.museumBoard);
      let bestB = null;
      const n0 = kinds().length;
      for (const main of n0 > 1 ? kinds() : []) {
        f.museumBoard = clone(b0);
        for (;;) {
          let pick = null,
            pv = r0 - c.tidyMods;
          for (const [r, i] of cells) {
            const a = f.museumBoard[r],
              o = a[i];
            if (!o.u || o.u === "None" || o.u === main) continue;
            for (const p of PL.MC[r].concat(PL.AM[r] || [])) {
              if (p.u !== main || (p.m !== "Any" && a.some((x, j) => j !== i && x.m === p.m))) continue;
              a[i] = { m: p.m, u: main };
              const v = ref();
              if (v > pv) {
                pv = v;
                pick = [r, i, a[i]];
              }
            }
            a[i] = o;
          }
          if (!pick) break;
          f.museumBoard[pick[0]][pick[1]] = pick[2];
        }
        const n = kinds().length,
          v = ref();
        if (n < n0 && (!bestB || n < bestB.n || (n === bestB.n && v > bestB.v)))
          bestB = { n, v, b: clone(f.museumBoard) };
      }
      f.museumBoard = bestB ? bestB.b : b0;
      r0 = ref();
    }
    const needRings = (c.reqs || []).some((r) => r.k === "rings");
    if (c.museum && !lock.museum)
      MUSEUM_ORDER.forEach((r) =>
        ((f.museumBoard || {})[r] || []).forEach((x, i, a) => {
          if (!x || x.m === "Any") return;
          const keep = x;
          a[i] = { m: "Any", u: "None" };
          if (same()) return;
          if (x.u && x.u !== "None" && !c.musPairs && anyMods(r, c.musAvail).includes(x.u)) {
            a[i] = { m: "Any", u: x.u };
            if (same()) return;
          }
          {
            a[i] = { m: x.m, u: "None" };
            if (!same()) a[i] = keep;
          }
        }),
      );
    if (c.tools !== false) {
      for (const k of ["panEn", "shEn"]) {
        if (!f[k] || lock[k === "panEn" ? "pan" : "shovel"]) continue;
        const keep = f[k];
        f[k] = "";
        if (same()) any[k] = true;
        else f[k] = keep;
      }
    }
    if (f.trinket && !lock.trinket) {
      const keep = f.trinket;
      f.trinket = "";
      if (same()) any.trinket = true;
      else f.trinket = keep;
    } else if (c.goalOnly && !f.trinket && !lock.trinket && c.trinket !== false) any.trinket = true;
    if (c.goalOnly && PL.RUN && !lock.runes)
      (f.advRunes || []).slice().forEach((r) => {
        const keep = { b: f.b, runes: f.runes, advRunes: f.advRunes },
          o = withRunes(
            { b: f.b },
            f.advRunes.filter((x) => x !== r),
          );
        f.b = o.b;
        f.runes = o.runes;
        f.advRunes = o.advRunes;
        if (r0 - ref() > 0.0005) Object.assign(f, keep);
        else r0 = ref();
      }); // a gain too small to show counts as none
    // a pan that does nothing for the goal is "Any pan", when every other pan does just as well
    if (c.goalOnly && c.tools !== false && !lock.pan && !f.panEn && PL.pans.length > 1) {
      const keep = f.pan;
      if (
        PL.pans.every((n) => {
          f.pan = n;
          return same();
        })
      )
        any.pan = true;
      f.pan = keep;
    }
    // a shovel that does next to nothing for the goal is "Any shovel", as long as it can dig there (any.shTough: the Toughness it needs)
    if (c.goalOnly && c.tools !== false && !lock.shovel && !f.shEn && PL.shovels.length > 1) {
      const keep = f.shovel,
        s0 = sf(totOf(f, c), f),
        good = [],
        low = [],
        tg = (n) => +(GEAR.shovels.find((x) => x.name === n) || {}).toughness || 0;
      const all = PL.shovels.every((n) => {
        f.shovel = n;
        const t = totOf(f, c),
          bad = checkReqs(f, t, c).fails;
        if (Math.abs(sf(t, f) - s0) > 0.002) return false;
        if (!bad.length) good.push(n);
        else if (bad.every((x) => x.r.k === "tough")) low.push(n);
        else return false;
        return true;
      });
      f.shovel = keep;
      const need = Math.min(...good.map(tg));
      if (all && good.length && low.every((n) => tg(n) < need)) {
        any.shovel = true;
        if (low.length) any.shTough = need;
        const str = (n) => +(GEAR.shovels.find((x) => x.name === n) || {}).strength || 0;
        f.shovel = good.includes(c.curShovel)
          ? c.curShovel
          : good.sort((a, b) => tg(b) - tg(a) || str(b) - str(a))[0];
        r0 = ref();
      }
    }
    if (!needRings)
      SL.forEach(([k]) => {
        const v = f.slots[k];
        if (!v || !v.n || lock.slots[k]) return;
        delete f.slots[k];
        if (same()) any.slots[k] = true;
        else f.slots[k] = v;
      });
    if (f.museumBoard) f.museumBoard = normBoard(f.museumBoard);
    const t = totOf(f, c);
    const q = checkReqs(f, t, c);
    return { st: f, sc: score0(f), tot: t, base, fails: q.fails, viol: q.v, museum: !!c.museum };
  }

  // one build's totals with the advisor's boosts (the build's own state already carries them)
  function evalBuild(st, c, extraB, extra) {
    const o = extraB || extra ? variant(st, extraB, extra) : st;
    return totOf(o, c);
  }

  // the same build with its rings in order of how much they help: the ring the goal would miss most goes first.
  // Missing a rule counts as much as it's missed by (10% short of one dig = 10% off the goal). Where a ring sits changes no stats.
  function orderRings(st, c, sf) {
    const { full } = scorer(Object.assign({}, c, { reqs: [] }), sf),
      slots = st.slots || {},
      any = (st.anyParts && st.anyParts.slots) || {};
    const val = (s) => full(s) - missBy(s, totOf(s, c), c),
      v0 = val(st);
    const L = RINGK.filter((k) => slots[k] && slots[k].n).map((k, i) => {
      const s = Object.assign({}, st, { slots: Object.assign({}, slots) });
      delete s.slots[k];
      return { v: slots[k], i, d: v0 - val(s) };
    });
    L.sort((a, b) => (Math.abs(b.d - a.d) > 1e-9 ? b.d - a.d : a.i - b.i));
    const o = Object.assign({}, st, { slots: Object.assign({}, slots) }),
      nAny = RINGK.filter((k) => any[k]).length;
    RINGK.forEach((k, i) => {
      if (L[i]) o.slots[k] = L[i].v;
      else delete o.slots[k];
    });
    if (nAny) {
      const a = Object.assign({}, any);
      RINGK.forEach((k, i) => {
        if (i >= L.length && i < L.length + nAny) a[k] = true;
        else delete a[k];
      });
      o.anyParts = Object.assign({}, st.anyParts, { slots: a });
    }
    return o;
  }

  // for each part, the best replacements with everything else kept as it is
  function rankParts(st, c, sf, K) {
    K = K || 5;
    const base = advBase(c);
    const PL = pools(Object.assign({}, c, { keepCurrent: true }), base);
    const { score0 } = scorer(c, sf);
    const sc = score0(st);
    const out = [];
    const tot0 = totOf(st, c);
    const row = (o, label, info) => {
      const t = totOf(o, c);
      const q = checkReqs(o, t, c);
      return Object.assign({ label, d: sf(t, o) - sc, tot: t, fails: q.fails, viol: q.v }, info || {});
    };
    const top = (alts) => alts.sort((a, b) => b.d - a.d || a.viol - b.viol).slice(0, K);
    const lab = (p, e) => p + (e ? ", " + e : "");
    if (c.tools !== false) {
      out.push({
        part: "Pan",
        key: "pan",
        cur: lab(st.pan, st.panEn),
        alts: top(
          PL.pans.filter((p) => p !== st.pan).map((p) => row(Object.assign({}, st, { pan: p }), p, { n: p })),
        ),
      });
      out.push({
        part: "Pan enchant",
        key: "panEn",
        cur: st.panEn || "No enchant",
        alts: top(
          PL.panEns
            .filter((e) => e !== (st.panEn || ""))
            .map((e) => row(Object.assign({}, st, { panEn: e }), e || "No enchant", { n: e })),
        ),
      });
      out.push({
        part: "Shovel",
        key: "shovel",
        cur: lab(st.shovel, st.shEn),
        alts: top(
          PL.shovels
            .filter((p) => p !== st.shovel)
            .map((p) => row(Object.assign({}, st, { shovel: p }), p, { n: p })),
        ),
      });
      out.push({
        part: "Shovel enchant",
        key: "shEn",
        cur: st.shEn || "No enchant",
        alts: top(
          PL.shEns
            .filter((e) => e !== (st.shEn || ""))
            .map((e) => row(Object.assign({}, st, { shEn: e }), e || "No enchant", { n: e })),
        ),
      });
    }
    if (c.trinket !== false)
      out.push({
        part: "Trinket",
        key: "trinket",
        cur: st.trinket || "No trinket",
        alts: top(
          ["", ...PL.TRN]
            .filter((n) => n !== (st.trinket || ""))
            .map((n) => row(Object.assign({}, st, { trinket: n }), n || "No trinket", { n })),
        ),
      });
    const seen = new Set();
    slotsOf(c).forEach(([k, l, slot]) => {
      const v0 = st.slots[k];
      const key = slot + "|" + (v0 ? v0.n + "|" + v0.m : "");
      if (seen.has(key) && v0) return;
      seen.add(key);
      const others = Object.entries(st.slots)
        .filter(([kk]) => kk !== k)
        .map(([, v]) => v && v.n);
      const alts = [];
      PL.POOL[slot].forEach((n) => {
        if (ONE_ONLY.has(n) && others.includes(n)) return;
        let bb = null;
        pieceOpts(c, n, ownUsed(st, k, n)).forEach((o) => {
          if (v0 && o.n === v0.n && o.m === v0.m && o.l === v0.l && (o.q ?? 100) === (v0.q ?? 100)) return;
          const s2 = Object.assign({}, st, { slots: Object.assign({}, st.slots, { [k]: o }) });
          const r = row(s2, n + (o.m && o.m !== "None" ? ` (${o.m})` : "") + (o.own ? ", yours" : ""), {
            n,
            piece: o,
            slot: k,
          });
          if (!bb || r.d > bb.d) bb = r;
        });
        if (bb) alts.push(bb);
      });
      if (v0) {
        const s2 = Object.assign({}, st, { slots: Object.assign({}, st.slots) });
        delete s2.slots[k];
        alts.push(row(s2, "Empty", { n: "", slot: k }));
      }
      out.push({
        part: slot === "Ring" ? "Ring" : l,
        key: "slot:" + k,
        slotKey: k,
        cur: v0 && v0.n ? v0.n + (v0.m && v0.m !== "None" ? ` (${v0.m})` : "") : "Empty",
        alts: top(alts),
      });
    });
    if (c.runes && (st.advRunes || []).length) {
      const curR = st.advRunes;
      curR.forEach((r0, i) => {
        const alts = ["", ...PL.RUN]
          .filter((r) => r !== r0 && !(r && curR.includes(r)))
          .map((r) => {
            const nl = curR.slice();
            nl[i] = r;
            return row(withRunes(st, nl.filter(Boolean)), r || "No rune", { n: r, runeIdx: i });
          });
        out.push({ part: "Rune", key: "rune:" + i, cur: r0, alts: top(alts) });
      });
    }
    return { sc, tot: tot0, parts: out };
  }

  // museum: for each display, the best replacements with the rest of the board kept; equal ones are marked as tied
  function museumSwaps(st, c, sf, K) {
    K = K || 5;
    const base = advBase(c);
    const PL = pools(c, base);
    const { score0 } = scorer(c, sf);
    const sc = score0(st);
    const brd = st.museumBoard || {};
    const used = new Set(
      Object.values(brd)
        .flat()
        .filter((x) => x && x.m && x.m !== "Any")
        .map((x) => x.m),
    );
    const out = [];
    MUSEUM_ORDER.forEach((r) => {
      for (let i = 0; i < MUSEUM_SLOTS[r]; i++) {
        const cur = (brd[r] || [])[i] || { m: "Any", u: "None" };
        const alts = [];
        PL.MC[r].concat(PL.AM[r] || [], [{ m: "Any", u: "None" }]).forEach((p) => {
          if (p.m === cur.m && p.u === cur.u) return;
          if (p.m !== "Any" && used.has(p.m) && p.m !== cur.m) return;
          const nb = clone(brd);
          nb[r] = (nb[r] || []).slice();
          nb[r][i] = { m: p.m, u: p.u };
          const o = Object.assign({}, st, { museumBoard: nb, mus: "custom" });
          const t = totOf(o, c);
          alts.push({ m: p.m, u: p.u, d: sf(t, o) - sc, tot: t });
        });
        alts.sort((a, b) => b.d - a.d || a.m.localeCompare(b.m));
        const list = alts.slice(0, K);
        // ties with the last one shown are shown too
        const last = list[list.length - 1];
        if (last)
          alts.slice(K).forEach((a) => {
            if (Math.abs(a.d - last.d) < 1e-9 && list.length < K + 6) list.push(a);
          });
        list.forEach(
          (a) => (a.tie = list.some((b) => b !== a && Math.abs(b.d - a.d) < 1e-9) || Math.abs(a.d) < 1e-9),
        );
        out.push({ r, i, cur, alts: list });
      }
    });
    return { sc, slots: out };
  }

  window.ptAdv = {
    search,
    evalBuild,
    orderRings,
    rankParts,
    museumSwaps,
    anyMods,
    checkReqs: (st, c) => checkReqs(st, totOf(st, c), c),
    base: (c) => advBase(c),
    withRunes,
    variant,
    runeList: () => RUNE_LIST.slice(),
    slotDefs: () => EQUIP_SLOTS.map(([k, l, slot]) => [k, l, slot]),
    morder: () => MUSEUM_ORDER.slice(),
    mslots: () => Object.assign({}, MUSEUM_SLOTS),
    mutNames: () => MUTS.map((m) => m[0]),
    musTotals: (st) => musTotals(st).t,
    // the build into My setup: gear, museum, runes and the boosts it was worked out with
    use: (st, opts) => {
      Object.assign(setup, {
        pan: st.pan,
        panEn: st.panEn || "",
        shovel: st.shovel,
        shEn: st.shEn || "",
        trinket: st.trinket || "",
        slots: clone(st.slots),
      });
      if (opts && opts.museum) {
        setup.mus = "custom";
        setup.museumBoard = normBoard(st.museumBoard);
      }
      if (opts && opts.runes) {
        setup.runes = clone(st.runes || []);
        ["sun", "solo", "purity", "vet"].forEach((k) => (setup.b[k] = !!st.b[k]));
      }
      if (opts && opts.buffs) {
        setup.b = Object.assign({}, setup.b, opts.buffs.b || {});
        setup.n = Object.assign({}, setup.n, opts.buffs.n || {});
        if (opts.buffs.pots) setup.pots = opts.buffs.pots.slice();
        if (opts.buffs.cons) setup.cons = opts.buffs.cons.slice();
      }
      if (st.rhy === false) setup.rhy = false;
      else delete setup.rhy;
      if (st.noSun) setup.noSun = true;
      else delete setup.noSun;
      if (st.nomadOff) setup.nomadOff = true;
      else delete setup.nomadOff;
      if (st.b && "night" in st.b) setup.b.night = !!st.b.night;
      save();
      fillAll();
    },
    // My setup's totals right now (to check a loaded build shows the same numbers)
    totals: () => compute(setup).tot,
    currentBoard: () => clone(musBoard(setup) || {}),
    snapshot: () => clone(setup),
  };
})();
