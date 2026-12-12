// ---- Build advisor engine: the search behind the Build advisor (My build › Build advisor) ----
// It works on My setup's own state and compute(), so a build it finds shows the same stats when it's loaded here.
// c (from the advisor):
//   buffs {b, n, pots, cons}   boosts counted as always on (totems, potions, events…)
//   perfect, streak, sun, nomad, trkMax, night   what you can keep up
//   avail(name) -> bool        an item may be used (owned, or allowed by the grind budget)
//   availEn(name) -> bool      an enchant may be used
//   detail(name) -> {l,m,q}    a piece you own, as you own it (kept when reforging isn't allowed)
//   reforge                    new and owned pieces may be counted at 6★ with a 100% roll
//   newRoll {l,q}              how a new piece is counted when it isn't
//   muts [names]               mutations a piece may get
//   ringSlots, runeSlots       how many you have
//   runes [names] | null       runes you may use (null: keep My setup's)
//   lock {pan, shovel, trinket, runes, museum, slots:{k:true}}
//   museum: true|false, musPairs: {rarity:[{m,u}]} (only these), musAvail(m) -> bool
//   reqs [{k:"stat",s,min,max} | {k:"onetap",noStr} | {k:"tough",v} | {k:"must",n} | {k:"rings",n}]
//   useful, musUseful          stats worth spending a slot on
//   anneal {runs, n}         instead of fresh starts: runs random builds, each changed n times, first wildly (worse builds are
//                              often kept) and then less and less; slower, but finds builds that need several changes at once
//   restarts, kicks         fresh starts, then how often the best build so far is shaken up (a few pieces and displays
//                              at random) and improved again, to get out of builds no single swap can better
(function () {
  const RUNE_FX = {
    Sunblessed: (st) => (st.b.sun = true),
    Abyssal: (st) => (st.b.sun = true),
    Solitude: (st) => (st.b.solo = true),
    Purity: (st) => (st.b.purity = true),
    Veteran: (st) => (st.b.vet = true),
  };
  const RUNE_LIST = ["Sunblessed", "Abyssal", "Solitude", "Purity", "Veteran", "Bunny", "Summit Seeker", "Speed I", "Mountain Climber", "Equalizer", "Volcanic"];
  // the state with the advisor's boosts and conditions; c.runes replaces My setup's runes
  function advBase(c) {
    const base = clone(S);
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
    if (c.ringSlots != null) SLOTDEF.forEach(([k, , slot]) => { if (slot === "Ring" && +k.slice(1) >= c.ringSlots) delete base.slots[k]; });
    return base;
  }
  // a state's runes go into its boosts
  function withRunes(st, list) {
    const o = Object.assign({}, st, { b: Object.assign({}, st.b, { sun: false, solo: false, purity: false, vet: false }), runes: [] });
    (list || []).forEach((r) => { if (RUNE_FX[r]) RUNE_FX[r](o); else o.runes.push(r); });
    o.advRunes = (list || []).slice();
    return o;
  }
  const noPerfOf = (c) => c.perfect === false;
  // exactly My setup's numbers (autopan luck is handled in the advisor's scoring, not here)
  function totOf(st, c) {
    return compute(st).tot;
  }
  // the same build with some boosts switched (for "with your occasional buffs" and "without the Strength Totem")
  function variant(st, b, extra) {
    const o = Object.assign({}, st, { b: Object.assign({}, st.b, b || {}) });
    if (extra) {
      if (extra.n) o.n = Object.assign({}, st.n, extra.n);
      if (extra.pots) o.pots = (st.pots || []).concat(extra.pots.filter((p) => !(st.pots || []).includes(p)));
      if (extra.cons) o.cons = (st.cons || []).concat(extra.cons.filter((p) => !(st.cons || []).includes(p)));
    }
    return o;
  }
  const RINGK = SLOTDEF.filter((d) => d[2] === "Ring").map((d) => d[0]);
  // how far a build is from meeting the requirements (0 = meets them all), and which ones it misses
  function checkReqs(st, t, c) {
    let v = 0;
    const fails = [];
    (c.reqs || []).forEach((r) => {
      if (r.k === "stat") {
        const x = +t[r.s] || 0;
        if (r.min != null && r.min !== "" && x < +r.min) { const d = (+r.min - x) / Math.max(1, Math.abs(+r.min)); v += d; fails.push({ r, have: x, need: "at least " + fmt(+r.min, 0) }); }
        if (r.max != null && r.max !== "" && x > +r.max) { const d = (x - +r.max) / Math.max(1, Math.abs(+r.max)); v += d; fails.push({ r, have: x, need: "at most " + fmt(+r.max, 0) }); }
      } else if (r.k === "onetap") {
        const tt = r.noStr ? totOf(variant(st, { strTotem: false }), c) : t;
        const ds = tt["Dig Strength"], cap = tt.Capacity, min = cap / digFill(1);
        if (ds < min) { v += (min - ds) / Math.max(1, min); fails.push({ r, have: ds, min, need: "Dig Strength at least " + fmt(Math.ceil(min), 0) + " (Capacity ÷ 1.5)" }); }
      } else if (r.k === "tough") {
        if ((+t.Toughness || 0) < r.v) { v += (r.v - (+t.Toughness || 0)) / Math.max(1, r.v); fails.push({ r, have: +t.Toughness || 0, need: "Toughness " + r.v }); }
      } else if (r.k === "must") {
        const has = st.pan === r.n || st.shovel === r.n || st.trinket === r.n || Object.values(st.slots || {}).some((x) => x && x.n === r.n) || (st.advRunes || []).includes(r.n);
        if (!has) { v += 1; fails.push({ r, need: "use " + r.n }); }
      } else if (r.k === "rings") {
        const n = RINGK.filter((k) => st.slots[k] && st.slots[k].n).length;
        if (n < r.n) { v += (r.n - n) / r.n; fails.push({ r, have: n, need: r.n + " rings" }); }
      }
    });
    return { v, fails };
  }
  // ties: when a choice does nothing for the goal, the one with the most of the stats the goal weighs wins, then the most of every other stat
  const SEC = ["Luck", "Capacity", "Size Boost", "Modifier Boost", "Sell Boost", "Dig Strength", "Shake Strength", "Dig Speed", "Shake Speed"];
  function scorer(c, sf) {
    const score0 = (st) => sf(totOf(st, c), st);
    const full = (st) => {
      const t = totOf(st, c);
      const q = checkReqs(st, t, c);
      // tie-break: the goal's own stat weights first (c.tieW), then a little of every stat
      const TW = c.tieW || {};
      return sf(t, st) - 60 * q.v + 1e-6 * SEC.reduce((a, k) => a + ((+TW[k] || 0) / 5 + 0.05) * Math.log(1 + Math.max(0, +t[k] || 0)), 0);
    };
    return { score0, full };
  }
  // what each slot may hold
  function pools(c, base) {
    const skip = c.skip || { item: [], en: [], min: [] };
    const skI = new Set(skip.item || []), skE = new Set(skip.en || []), skM = new Set(skip.min || []);
    const ok = (n) => !skI.has(n) && (!c.avail || c.avail(n));
    const okE = (n) => !skE.has(n) && (!c.availEn || c.availEn(n));
    const EN = P.ench || { pan: [], shovel: [] };
    const noPerf = noPerfOf(c);
    const pans = G.pans.filter((x) => ok(x.name)).map((x) => x.name);
    const shovels = G.shovels.filter((x) => ok(x.name)).map((x) => x.name);
    if (!pans.includes(base.pan) && base.pan && !skI.has(base.pan) && c.keepCurrent) pans.push(base.pan);
    if (!shovels.includes(base.shovel) && base.shovel && !skI.has(base.shovel) && c.keepCurrent) shovels.push(base.shovel);
    const panEns = ["", ...EN.pan.map((x) => x.n).filter(okE)];
    const shEns = ["", ...EN.shovel.map((x) => x.n).filter((n) => okE(n) && (!noPerf || !STREAK[n] || c.streak !== false))];
    const TRN = ((P.x2 || {}).trinkets || []).map((t) => t.n).filter(ok);
    const POOL = {};
    ["Necklace", "Charm", "Ring"].forEach((sl) => (POOL[sl] = EQ.filter((x) => x.slot === sl && EQB[x.n] && ok(x.n)).map((x) => x.n)));
    const RUN = c.runes ? c.runes.filter((r) => RUNE_LIST.includes(r) && !skI.has(r)) : null;
    const musUseful = c.musUseful || c.useful || ["Luck", "Capacity"];
    let MC;
    const AM = {};
    if (c.musPairs) MC = c.musPairs;
    else {
      const MODN0 = Object.keys(MODS).filter((u) => u === "None" || MODS[u][1].some((k) => musUseful.includes(k)));
      // a modifier that another one beats or ties on every stat it gives is left out (Perfect gives Crystalline's Size Boost plus Luck and Capacity),
      // so ties go to the one with more stats rather than to rounding in the model
      const beats = (v, u) => v !== u && v !== "None" && MODS[v][2] >= MODS[u][2] && MODS[u][1].every((k) => MODS[v][1].includes(k)) && (MODS[v][1].length > MODS[u][1].length || MODS[v][2] > MODS[u][2]);
      const okMod = (n, u) => { try { return window.parent.ptModAllowed ? window.parent.ptModAllowed(n, u) : true; } catch (e) { return true; } };
      const modsFor = (n) => { const al = MODN0.filter((u) => u === "None" || okMod(n, u)); return al.filter((u) => u === "None" || !al.some((v) => beats(v, u))); };
      MC = {};
      MORDER.forEach((r) => {
        const list = [];
        P.mins.filter((m) => m.r === r && !skM.has(m.n) && (!c.musAvail || c.musAvail(m.n)) && m.mu && m.mu.b && m.mu.b.some(([k]) => musUseful.includes(k)))
          .forEach((m) => modsFor(m.n).forEach((u) => list.push({ m: m.n, u })));
        MC[r] = list;
        // when no mineral left helps, any mineral of that rarity still brings a modifier
        const am = anyMods(r, (n) => !skM.has(n) && (!c.musAvail || c.musAvail(n))).filter((u) => MODN0.includes(u));
        AM[r] = am.filter((u) => !am.some((v) => beats(v, u))).map((u) => ({ m: "Any", u }));
      });
    }
    return { pans, shovels, panEns, shEns, TRN, POOL, RUN, MC, AM, skI, skE, skM };
  }
  // modifiers that "Any <rarity>" can carry: at least as many minerals as that rarity has displays can roll it, so there's always one left
  function anyMods(r, avail) {
    const okMod = (n, u) => { try { return window.parent.ptModAllowed ? window.parent.ptModAllowed(n, u) : true; } catch (e) { return true; } };
    const L = P.mins.filter((m) => m.r === r && m.mu && (!avail || avail(m.n)));
    return Object.keys(MODS).filter((u) => u !== "None" && L.filter((m) => okMod(m.n, u)).length >= MSLOTS[r]);
  }
  // the ways a piece can go in a slot: as you own it, or new (6★ and a 100% roll when reforging is allowed)
  // usedOwn: how many of your own copies other slots already use. You can only wear as many as you own;
  // more copies are new ones (when the budget allows: c.canNew)
  function pieceOpts(c, n, usedOwn) {
    const d = c.detail && c.detail(n);
    const have = c.countOf ? c.countOf(n) : d ? 1 : 0;
    const muts = c.muts && c.muts.length ? c.muts : ["None"];
    const out = [];
    // mutations can be changed whenever you like, so a piece you own can carry any of them
    if (d && have > (usedOwn || 0)) {
      muts.forEach((m) => out.push({ n, l: d.l || "6", m, q: d.q ?? 100, own: true }));
      if (c.reforge) muts.forEach((m) => out.push({ n, l: "6", m, q: 100, own: true, rf: true }));
    }
    if (!c.canNew || c.canNew(n)) {
      const nr = c.reforge ? { l: "6", q: 100 } : c.newRoll || { l: "5", q: 50 };
      muts.forEach((m) => out.push({ n, l: nr.l, m, q: nr.q }));
    }
    return out;
  }
  const ownUsed = (st, k, n) => Object.entries(st.slots || {}).filter(([kk, v]) => kk !== k && v && v.n === n && v.own).length;
  // a board with no gaps (an empty display is "Any")
  const normBoard = (b) => { const o = {}; MORDER.forEach((r) => { const a = (b || {})[r] || []; o[r] = Array.from({ length: Math.max(a.length, 0) }, (_, i) => (a[i] && a[i].m ? { m: a[i].m, u: a[i].u || "None" } : { m: "Any", u: "None" })); }); return o; };
  const slotsOf = (c) => SLOTDEF.filter(([k, , slot]) => slot !== "Ring" || +k.slice(1) < (c.ringSlots ?? 8));
  const rnd0 = () => { let rs = 12345; return () => { rs = (rs * 1103515245 + 12345) % 2147483648; return rs / 2147483648; }; };

  // one random build, improved by simulated annealing (see c.anneal)
  const breathe = () => new Promise((r) => { const ch = new MessageChannel(); ch.port1.onmessage = () => { ch.port1.close(); r(); }; ch.port2.postMessage(0); });
  async function anneal(c, PL, SL, lock, sf, st0, seed, N) {
    let rs = (seed + 1) * 7919 + 13;
    const R = () => (rs = (rs * 48271) % 2147483647) / 2147483647, pk = (a) => a[Math.floor(R() * a.length)];
    const slots = SL.filter(([k, , sl]) => !lock.slots[k] && PL.POOL[sl].length);
    const mus = c.museum && !lock.museum, runes = PL.RUN && !lock.runes ? PL.RUN : null, nR = runes ? Math.min(runes.length, Math.max(0, c.runeSlots ?? 5)) : 0;
    const NONE = { m: "Any", u: "None" }, MP = {};
    if (mus) MORDER.forEach((r) => (MP[r] = PL.MC[r].concat(PL.AM[r] || []).length ? PL.MC[r].concat(PL.AM[r] || []) : [NONE]));
    const pen = seed % 2 ? 3 : 8;
    let feas = null;
    const val = (st) => { const t = totOf(st, c), q = checkReqs(st, t, c).v; return { v: sf(t, st) - (q > 0 ? pen * q + 0.02 : 0), ok: !(q > 0) }; };
    const piece = (st, k, sl) => { const n = pk(PL.POOL[sl]), o = pieceOpts(c, n, ownUsed(st, k, n)); return o.length ? Object.assign({}, pk(o)) : null; };
    // no one-only piece twice, no mineral on two displays
    const twice = (a) => new Set(a).size !== a.length;
    const legal = (st) => !twice(Object.values(st.slots).filter((x) => x && BF_UNIQ.has(x.n)).map((x) => x.n)) && !(mus && twice(Object.values(st.museumBoard).flat().filter((x) => x.m !== "Any").map((x) => x.m)));
    let st = clone(st0);
    slots.forEach(([k, , sl]) => { for (let i = 0; i < 40; i++) { const p = piece(st, k, sl); if (!p) continue; st.slots[k] = p; if (legal({ slots: st.slots, museumBoard: {} })) return; } delete st.slots[k]; });
    if (mus) { st.mus = "custom"; st.museumBoard = {}; MORDER.forEach((r) => { const a = []; for (let i = 0; i < MSLOTS[r]; i++) { let p = pk(MP[r]); for (let j = 0; j < 40 && p.m !== "Any" && a.some((x) => x.m === p.m); j++) p = pk(MP[r]); a.push(p.m !== "Any" && a.some((x) => x.m === p.m) ? NONE : { m: p.m, u: p.u }); } st.museumBoard[r] = a; }); }
    const tools = c.tools !== false;
    if (tools && !lock.pan && PL.pans.length) { st.pan = pk(PL.pans); st.panEn = pk(PL.panEns); }
    if (tools && !lock.shovel && PL.shovels.length) { st.shovel = pk(PL.shovels); st.shEn = pk(PL.shEns); }
    if (nR) st = withRunes(st, runes.slice().sort(() => R() - 0.5).slice(0, nR));
    const TR = ["", ...PL.TRN];
    const move = (s) => {
      let n = Object.assign({}, s);
      const x = R();
      if (x < 0.5 && slots.length) {
        n.slots = Object.assign({}, s.slots);
        for (let i = 1 + (R() < 0.35) + (R() < 0.12); i > 0; i--) {
          const [k, , sl] = pk(slots), cur = n.slots[k];
          if (cur && R() < 0.3) { const o = pieceOpts(c, cur.n, ownUsed(n, k, cur.n)); if (o.length) n.slots[k] = Object.assign({}, pk(o)); } else { const p = piece(n, k, sl); if (p) n.slots[k] = p; }
        }
      }
      if (x > 0.35 && x < 0.85 && mus) {
        n.museumBoard = Object.assign({}, s.museumBoard);
        for (let i = 1 + (R() < 0.3); i > 0; i--) { const r = pk(MORDER), a = n.museumBoard[r].slice(), p = pk(MP[r]); a[Math.floor(R() * a.length)] = { m: p.m, u: p.u }; n.museumBoard[r] = a; }
      }
      if (x > 0.85) {
        const y = R();
        if (y < 0.42) { if (tools && !lock.pan) { if (y < 0.22) n.pan = pk(PL.pans) || n.pan; else n.panEn = pk(PL.panEns); } }
        else if (y < 0.65) { if (tools && !lock.shovel) { if (y < 0.52) n.shovel = pk(PL.shovels) || n.shovel; else n.shEn = pk(PL.shEns); } }
        else if (y < 0.78) { if (c.trinket !== false && !lock.trinket) n.trinket = pk(TR); }
        else if (nR) { const l = (s.advRunes || []).slice(); l[Math.floor(R() * nR)] = pk(runes); if (!twice(l)) n = withRunes(n, l); }
      }
      return n;
    };
    let cur = val(st), best = { v: cur.v, st }, t0 = performance.now();
    for (let i = 0; i < N; i++) {
      const T = 0.6 * Math.pow(0.0008 / 0.6, i / N), n = move(st);
      if (legal(n)) {
        const v = val(n);
        if (v.v >= cur.v || R() < Math.exp((v.v - cur.v) / T)) { st = n; cur = v; if (v.ok && (!feas || v.v > feas.v)) feas = { v: v.v, st }; if (v.v > best.v) best = { v: v.v, st }; }
      }
      if (performance.now() - t0 > 60) { await breathe(); t0 = performance.now(); }
    }
    return clone((feas || best).st);
  }

  async function search(c, sf, onProg) {
    const base = advBase(c);
    const PL = pools(c, base);
    const { score0, full } = scorer(c, sf);
    const SL = slotsOf(c);
    const lock = c.lock || { slots: {} };
    lock.slots = lock.slots || {};
    // c.startSt: start from a build the advisor already has (for museum-only searches on it)
    const start = c.startSt ? clone(c.startSt) : clone(base);
    if (c.museum && !c.startSt) { start.museumBoard = clone(musBoard(base) || {}); start.mus = "custom"; }
    // parts you can't use come off before the search (locked parts stay)
    if (!lock.pan) { if (!PL.pans.includes(start.pan)) start.pan = PL.pans[0] || start.pan; if (!PL.panEns.includes(start.panEn || "")) start.panEn = ""; }
    if (!lock.shovel) { if (!PL.shovels.includes(start.shovel)) start.shovel = PL.shovels[0] || start.shovel; if (!PL.shEns.includes(start.shEn || "")) start.shEn = ""; }
    if (!lock.trinket && start.trinket && !PL.TRN.includes(start.trinket)) start.trinket = "";
    SL.forEach(([k, , slot]) => {
      const v = start.slots[k];
      if (lock.slots[k]) return;
      if (v && v.n && !PL.POOL[slot].includes(v.n)) delete start.slots[k];
      else if (v && v.n) { const o = pieceOpts(c, v.n, ownUsed(start, k, v.n)); const ow = o.find((x) => x.own); if (ow) start.slots[k] = Object.assign({}, ow); else if (o.length) start.slots[k] = Object.assign({}, o[0]); else delete start.slots[k]; }
    });
    if (c.museum && !lock.museum && start.museumBoard) MORDER.forEach((r) => (start.museumBoard[r] || []).forEach((x, i, a) => { if (x && x.m && x.m !== "Any" && !PL.MC[r].some((p) => p.m === x.m)) a[i] = { m: "Any", u: "None" }; }));
    let st0 = PL.RUN && !lock.runes && !c.startSt ? withRunes(start, []) : start;
    if (lock.runes && c.runes && !c.startSt) st0 = withRunes(start, (S.runes || []).concat(["sun", "solo", "purity", "vet"].filter((k) => S.b[k]).map((k) => ({ sun: "Sunblessed", solo: "Solitude", purity: "Purity", vet: "Veteran" })[k])));
    const rnd = rnd0();
    let best = null;
    const ANN = c.anneal && !c.musPairs ? c.anneal : null;
    const FRESH = ANN ? ANN.runs : c.restarts || 5, RESTARTS = FRESH + (c.kicks || 0);
    const pick = (a) => a[Math.floor(rnd() * a.length)];
    for (let rep = 0; rep < RESTARTS; rep++) {
      if (onProg) onProg(rep, RESTARTS);
      await new Promise((r) => setTimeout(r, 15));
      const kick = rep >= FRESH && !!best;
      let st = ANN && !kick ? await anneal(c, PL, SL, lock, sf, st0, rep, ANN.n) : clone(kick ? best.st : st0);
      const hit = kick ? new Set(Array.from({ length: 1 + Math.floor(rnd() * 4) }, () => pick(SL)[0])) : null;
      if (rep > 0 && (kick || !ANN)) SL.forEach(([k, , slot]) => {
        if (lock.slots[k] || (hit && !hit.has(k))) return;
        const pool = PL.POOL[slot];
        if (!pool.length) return;
        let n, tries = 0;
        const twice = () => BF_UNIQ.has(n) && Object.entries(st.slots).some(([kk, v]) => kk !== k && v && v.n === n);
        do { n = pool[Math.floor(rnd() * pool.length)]; } while (twice() && tries++ < 50);
        if (twice()) return; // only one-only rings left, all worn already: the slot stays as it is
        const o = pieceOpts(c, n, ownUsed(st, k, n));
        if (o.length) st.slots[k] = Object.assign({}, o[Math.floor(rnd() * o.length)]);
      });
      if (kick && c.museum && !lock.museum) for (let j = Math.floor(rnd() * 6); j > 0; j--) {
        const r = pick(MORDER), i = Math.floor(rnd() * MSLOTS[r]), used = new Set(Object.values(st.museumBoard).flat().filter(Boolean).map((x) => x.m));
        const l = PL.MC[r].filter((p) => !used.has(p.m));
        if (l.length) { while (st.museumBoard[r].length <= i) st.museumBoard[r].push({ m: "Any", u: "None" }); const p = pick(l); st.museumBoard[r][i] = { m: p.m, u: p.u }; }
      }
      let cur = full(st), changed = true, it = 0;
      const tryState = (o) => { const v = full(o); return v; };
      while (changed && it++ < 25) {
        changed = false;
        // let the page breathe between rounds; c.onSub (optional) gets how far this restart has got
        await new Promise((r) => setTimeout(r, 0)); if (c.onSub) c.onSub(rep, it, RESTARTS);
        if (c.tools !== false) {
          if (!lock.pan) { let bb = null; for (const p of PL.pans) for (const e of PL.panEns) { const v = tryState(Object.assign({}, st, { pan: p, panEn: e })); if (!bb || v > bb.v) bb = { v, p, e }; } if (bb && bb.v > cur + 1e-12) { st.pan = bb.p; st.panEn = bb.e; cur = bb.v; changed = true; } }
          if (!lock.shovel) { let bb = null; for (const p of PL.shovels) for (const e of PL.shEns) { const v = tryState(Object.assign({}, st, { shovel: p, shEn: e })); if (!bb || v > bb.v) bb = { v, p, e }; } if (bb && bb.v > cur + 1e-12) { st.shovel = bb.p; st.shEn = bb.e; cur = bb.v; changed = true; } }
          if (!lock.pan && !lock.shovel) { let bb = null; for (const p of PL.pans) for (const q of PL.shovels) { const v = tryState(Object.assign({}, st, { pan: p, shovel: q })); if (!bb || v > bb.v) bb = { v, p, q }; } if (bb && bb.v > cur + 1e-12) { st.pan = bb.p; st.shovel = bb.q; cur = bb.v; changed = true; } }
        }
        if (c.trinket !== false && !lock.trinket) { let bb = null; for (const n of ["", ...PL.TRN]) { const v = tryState(Object.assign({}, st, { trinket: n })); if (!bb || v > bb.v) bb = { v, n }; } if (bb && bb.v > cur + 1e-12) { st.trinket = bb.n; cur = bb.v; changed = true; } }
        for (const [k, , slot] of SL) {
          if (lock.slots[k]) continue;
          if (c.onSub) { await new Promise((r) => setTimeout(r, 0)); c.onSub(rep, it, RESTARTS); }
          const keep = st.slots[k];
          const others = Object.entries(st.slots).filter(([kk]) => kk !== k).map(([, v]) => v && v.n);
          let bb = null;
          for (const n of PL.POOL[slot]) {
            if (BF_UNIQ.has(n) && others.includes(n)) continue;
            for (const o of pieceOpts(c, n, ownUsed(st, k, n))) { st.slots[k] = o; const v = full(st); if (!bb || v > bb.v) bb = { v, o }; }
          }
          { delete st.slots[k]; const v = full(st); if (!bb || v > bb.v + 1e-9) bb = { v, o: null }; }
          st.slots[k] = keep;
          if (bb && bb.v > cur + 1e-12) { if (bb.o) st.slots[k] = Object.assign({}, bb.o); else delete st.slots[k]; cur = bb.v; changed = true; }
        }
        if (PL.RUN && !lock.runes) {
          const n = Math.max(0, c.runeSlots ?? 5);
          for (let i = 0; i < n; i++) {
            const curR = (st.advRunes || []).slice();
            let bb = null;
            for (const r of ["", ...PL.RUN]) {
              if (r && curR.includes(r) && curR[i] !== r) continue;
              const nl = curR.slice(); nl[i] = r;
              const o = withRunes(st, nl.filter(Boolean));
              const v = full(o);
              if (!bb || v > bb.v) bb = { v, o };
            }
            if (bb && bb.v > cur + 1e-12) { st = Object.assign(st, { b: bb.o.b, runes: bb.o.runes, advRunes: bb.o.advRunes }); cur = bb.v; changed = true; }
          }
        }
        if (c.museum && !lock.museum) {
          const brd = st.museumBoard;
          for (const r of MORDER) {
            brd[r] = (brd[r] || []).slice(0, MSLOTS[r]);
            for (let i = 0; i < MSLOTS[r]; i++) {
              const keep = brd[r][i];
              const used = new Set(Object.values(brd).flat().filter((x) => x && x.m && x.m !== "Any").map((x) => x.m));
              let bb = null;
              for (const p of PL.MC[r].concat(PL.AM[r] || [], [{ m: "Any", u: "None" }])) {
                if (p.m !== "Any" && used.has(p.m) && !(keep && keep.m === p.m)) continue;
                brd[r][i] = { m: p.m, u: p.u };
                const v = full(st);
                if (!bb || v > bb.v) bb = { v, p };
              }
              brd[r][i] = keep;
              if (bb && bb.v > cur + 1e-12) { brd[r][i] = { m: bb.p.m, u: bb.p.u }; cur = bb.v; changed = true; }
            }
          }
        }
      }
      if (!best || cur > best.sc + 1e-12) best = { sc: cur, st };
    }
    // anything that adds nothing to the goal becomes "Any" (or comes off): museum slots, enchants, trinket, gear
    const f = best.st, ref = () => full(f);
    let r0 = ref();
    const same = () => Math.abs(ref() - r0) < 1e-9;
    const any = (f.anyParts = { slots: {} });
    const needRings = (c.reqs || []).some((r) => r.k === "rings");
    if (c.museum && !lock.museum) MORDER.forEach((r) => ((f.museumBoard || {})[r] || []).forEach((x, i, a) => { if (!x || x.m === "Any") return; const keep = x; a[i] = { m: "Any", u: "None" }; if (same()) return; if (x.u && x.u !== "None" && !c.musPairs && anyMods(r, c.musAvail).includes(x.u)) { a[i] = { m: "Any", u: x.u }; if (same()) return; } { a[i] = { m: x.m, u: "None" }; if (!same()) a[i] = keep; } }));
    if (c.tools !== false) {
      for (const k of ["panEn", "shEn"]) { if (!f[k] || lock[k === "panEn" ? "pan" : "shovel"]) continue; const keep = f[k]; f[k] = ""; if (same()) any[k] = true; else f[k] = keep; }
    }
    if (f.trinket && !lock.trinket) { const keep = f.trinket; f.trinket = ""; if (same()) any.trinket = true; else f.trinket = keep; }
    if (!needRings) SL.forEach(([k]) => { const v = f.slots[k]; if (!v || !v.n || lock.slots[k]) return; delete f.slots[k]; if (same()) any.slots[k] = true; else f.slots[k] = v; });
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

  // for each part, the best replacements with everything else kept as it is
  function rankParts(st, c, sf, K) {
    K = K || 5;
    const base = advBase(c);
    const PL = pools(Object.assign({}, c, { keepCurrent: true }), base);
    const { score0 } = scorer(c, sf);
    const sc = score0(st);
    const out = [];
    const tot0 = totOf(st, c);
    const row = (o, label, info) => { const t = totOf(o, c); const q = checkReqs(o, t, c); return Object.assign({ label, d: sf(t, o) - sc, tot: t, fails: q.fails, viol: q.v }, info || {}); };
    const top = (alts) => alts.sort((a, b) => b.d - a.d || a.viol - b.viol).slice(0, K);
    const lab = (p, e) => p + (e ? ", " + e : "");
    if (c.tools !== false) {
      out.push({ part: "Pan", key: "pan", cur: lab(st.pan, st.panEn), alts: top(PL.pans.filter((p) => p !== st.pan).map((p) => row(Object.assign({}, st, { pan: p }), p, { n: p }))) });
      out.push({ part: "Pan enchant", key: "panEn", cur: st.panEn || "No enchant", alts: top(PL.panEns.filter((e) => e !== (st.panEn || "")).map((e) => row(Object.assign({}, st, { panEn: e }), e || "No enchant", { n: e }))) });
      out.push({ part: "Shovel", key: "shovel", cur: lab(st.shovel, st.shEn), alts: top(PL.shovels.filter((p) => p !== st.shovel).map((p) => row(Object.assign({}, st, { shovel: p }), p, { n: p }))) });
      out.push({ part: "Shovel enchant", key: "shEn", cur: st.shEn || "No enchant", alts: top(PL.shEns.filter((e) => e !== (st.shEn || "")).map((e) => row(Object.assign({}, st, { shEn: e }), e || "No enchant", { n: e }))) });
    }
    if (c.trinket !== false) out.push({ part: "Trinket", key: "trinket", cur: st.trinket || "No trinket", alts: top(["", ...PL.TRN].filter((n) => n !== (st.trinket || "")).map((n) => row(Object.assign({}, st, { trinket: n }), n || "No trinket", { n }))) });
    const seen = new Set();
    slotsOf(c).forEach(([k, l, slot]) => {
      const v0 = st.slots[k];
      const key = slot + "|" + (v0 ? v0.n + "|" + v0.m : "");
      if (seen.has(key) && v0) return;
      seen.add(key);
      const others = Object.entries(st.slots).filter(([kk]) => kk !== k).map(([, v]) => v && v.n);
      const alts = [];
      PL.POOL[slot].forEach((n) => {
        if (BF_UNIQ.has(n) && others.includes(n)) return;
        let bb = null;
        pieceOpts(c, n, ownUsed(st, k, n)).forEach((o) => {
          if (v0 && o.n === v0.n && o.m === v0.m && o.l === v0.l && (o.q ?? 100) === (v0.q ?? 100)) return;
          const s2 = Object.assign({}, st, { slots: Object.assign({}, st.slots, { [k]: o }) });
          const r = row(s2, n + (o.m && o.m !== "None" ? ` (${o.m})` : "") + (o.own ? ", yours" : ""), { n, piece: o, slot: k });
          if (!bb || r.d > bb.d) bb = r;
        });
        if (bb) alts.push(bb);
      });
      if (v0) { const s2 = Object.assign({}, st, { slots: Object.assign({}, st.slots) }); delete s2.slots[k]; alts.push(row(s2, "Empty", { n: "", slot: k })); }
      out.push({ part: slot === "Ring" ? "Ring" : l, key: "slot:" + k, slotKey: k, cur: v0 && v0.n ? v0.n + (v0.m && v0.m !== "None" ? ` (${v0.m})` : "") : "Empty", alts: top(alts) });
    });
    if (c.runes && (st.advRunes || []).length) {
      const curR = st.advRunes;
      curR.forEach((r0, i) => {
        const alts = ["", ...PL.RUN].filter((r) => r !== r0 && !(r && curR.includes(r))).map((r) => { const nl = curR.slice(); nl[i] = r; return row(withRunes(st, nl.filter(Boolean)), r || "No rune", { n: r, runeIdx: i }); });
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
    const used = new Set(Object.values(brd).flat().filter((x) => x && x.m && x.m !== "Any").map((x) => x.m));
    const out = [];
    MORDER.forEach((r) => {
      for (let i = 0; i < MSLOTS[r]; i++) {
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
        if (last) alts.slice(K).forEach((a) => { if (Math.abs(a.d - last.d) < 1e-9 && list.length < K + 6) list.push(a); });
        list.forEach((a) => (a.tie = list.some((b) => b !== a && Math.abs(b.d - a.d) < 1e-9) || Math.abs(a.d) < 1e-9));
        out.push({ r, i, cur, alts: list });
      }
    });
    return { sc, slots: out };
  }

  window.ptAdv = {
    search,
    evalBuild,
    rankParts,
    museumSwaps,
    anyMods,
    checkReqs: (st, c) => checkReqs(st, totOf(st, c), c),
    base: (c) => advBase(c),
    withRunes,
    variant,
    runeList: () => RUNE_LIST.slice(),
    slotDefs: () => SLOTDEF.map(([k, l, slot]) => [k, l, slot]),
    morder: () => MORDER.slice(),
    mslots: () => Object.assign({}, MSLOTS),
    mutNames: () => MUTS.map((m) => m[0]),
    musTotals: (st) => musTotals(st).t,
    // the build into My setup: gear, museum, runes and the boosts it was worked out with
    use: (st, opts) => {
      Object.assign(S, { pan: st.pan, panEn: st.panEn || "", shovel: st.shovel, shEn: st.shEn || "", trinket: st.trinket || "", slots: clone(st.slots) });
      if (opts && opts.museum) { S.mus = "custom"; S.museumBoard = normBoard(st.museumBoard); }
      if (opts && opts.runes) { S.runes = clone(st.runes || []); ["sun", "solo", "purity", "vet"].forEach((k) => (S.b[k] = !!st.b[k])); }
      if (opts && opts.buffs) { S.b = Object.assign({}, S.b, opts.buffs.b || {}); S.n = Object.assign({}, S.n, opts.buffs.n || {}); if (opts.buffs.pots) S.pots = opts.buffs.pots.slice(); if (opts.buffs.cons) S.cons = opts.buffs.cons.slice(); }
      if (st.rhy === false) S.rhy = false; else delete S.rhy;
      if (st.noSun) S.noSun = true; else delete S.noSun;
      if (st.nomadOff) S.nomadOff = true; else delete S.nomadOff;
      if (st.b && "night" in st.b) S.b.night = !!st.b.night;
      save();
      all();
    },
    // My setup's totals right now (to check a loaded build shows the same numbers)
    totals: () => compute(S).tot,
    currentBoard: () => clone(musBoard(S) || {}),
    snapshot: () => clone(S),
  };
})();
