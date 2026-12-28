// ---- Build advisor: the search runs, the results, alternatives, museum options and hand-offs ----
let LAST = null;
const percentChange = (a, b) => (b > 0 ? (a / b - 1) * 100 : 0);
const percentText = (p) =>
  Math.abs(p) < 0.05
    ? "same"
    : p >= 1e6
      ? "over ×10,000"
      : p >= 1000
        ? "×" + formatNumber(p / 100 + 1, 0)
        : (p > 0 ? "+" : "") + formatNumber(p, Math.abs(p) < 10 ? 1 : 0) + "%";
const formatStatValue = (k, v) =>
  !isFinite(v)
    ? "-"
    : k === "Walk Speed"
      ? formatNumber(v, 1)
      : /Boost|Speed/.test(k)
        ? formatNumber(v, 0) + "%"
        : formatNumber(v, v < 10 ? 2 : 0);
// stats only shown when the goal or a stat limit uses them
const extraStats = () =>
  ["Walk Speed", "Inventory Size", "Toughness"].filter(
    (k) =>
      usefulOf().includes(k) || (pageState.lims || []).some((l) => l.s === k && (+l.min > 0 || +l.max > 0)),
  );
const itemLabel = (v) => (v && v.n ? v.n + (v.m && v.m !== "None" ? ` (${v.m})` : "") : "Empty");
const maxKg = (m) => (m ? 200 * (m.bw || 0) : 0);
// Have and Want tags (not with "Anything in the game", where what you own doesn't matter)
const statusTag = (k, n) => {
  if (pageState.budget === "all" || !pageState.gear || k === "en") return "";
  const s =
    k === "min"
      ? ownsMin(n)
        ? "own"
        : ptInv.status("min", n)
      : k === "en"
        ? ownsEnchant(n)
          ? "own"
          : ptInv.status("en", n)
        : owns(n)
          ? "own"
          : ptInv.status("item", n);
  return s === "own"
    ? '<span class="tg tg-own">Have</span>'
    : s === "want"
      ? '<span class="tg tg-want">Want</span>'
      : "";
};

const modifierPercent = (p) =>
  !(p > 0)
    ? "Never"
    : p >= 0.01
      ? formatNumber(p * 100, p < 0.1 ? 1 : 0) + "%"
      : "1 in " + formatNumber(1 / p, 0);
// Dig Strength to spare over what fills the pan in one dig (below 0: how much is missing)
// (with every dig a crit, half the Dig Strength does it)
const tapSpare = (t) => t["Dig Strength"] - t.Capacity / digFill(1) / ptCritX(t);
// one build's numbers under a set of buffs
function numbers(A, st, c, fns, both) {
  const sb = both ? buffSet("both") : null;
  const t = sb ? A.evalBuild(st, c, sb.b, { n: sb.n, pots: sb.pots, cons: sb.cons }) : A.evalBuild(st, c);
  const noStr = A.evalBuild(st, c, { strTotem: false });
  const v = fns.g.val(t, st);
  const r = {
    t,
    v,
    digs: digsOf(t),
    shakes: shakesOf(t),
    margin: tapSpare(t),
    marginNoStr: tapSpare(noStr),
    perMin: fns.perMin(t),
  };
  if (fns.each) {
    const e = fns.each(effectiveLuck(t, st));
    r.finds = e.p * panKept(panItems(t.Capacity) * ptDupMult(t), st && st.trinket) * fns.perMin(t);
    r.cap = e.cap;
  }
  r.mus = fns.musShare(t, st);
  if (pageState.goal === "modifier" && enchantHunt()) r.modP = modChance(pageState.mod, t, st, false);
  if (pageState.goal === "shards") r.shard = shardFind(st);
  if (pageState.goal === "treasure") {
    r.tm = treasureMapChance(st);
    r.th = st && st.shEn === "Treasure Hunter";
    r.gc = st && st.trinket === CHALICE;
  }
  if (pageState.goal === "hybrid" || pageState.goal === "hybmod" || pageState.goal === "tombhy") {
    r.musA = fns.musAvg(t, st);
  }
  if ((fns.Z || fns.useBest) && fns.mixN) {
    r.money = fns.moneyPerPan(t, st);
    r.sell1 = fns.perMineral(t, st);
    r.zone = fns.zoneFor(t, st).z;
  }
  return r;
}

// how good a build is for the search. scn "always": the buffs that are always on, with the ones you sometimes use counted by how often
// you do; "both": all of them on
function scorer(A, fns, c, scn) {
  const w = scn === "always" ? +pageState.pSome || 0 : 0,
    both = w > 0 && someOn() ? buffSet("both") : null;
  if (scn === "both") return (t, st) => goalLogScore(fns.g, t, st);
  return (t, st) => {
    let v = goalLogScore(fns.g, t, st);
    if (both) {
      const t2 = A.evalBuild(st, c, both.b, { n: both.n, pots: both.pots, cons: both.cons });
      v = (1 - w) * v + w * goalLogScore(fns.g, t2, st);
    }
    if (pageState.pCheap)
      Object.values(st.slots || {}).forEach((x) => {
        if (x && x.n && !owns(x.n)) {
          const e = EQUIP_BY_NAME[x.n];
          if (e && e.cur === "$") v -= 0.004 * Math.log10(1 + e.price / 1e4);
        }
      });
    return v;
  };
}
// the search on several threads (shell/js/21-search-team.js). Their answers are scored again here, and one that doesn't come out the same
// isn't used. Without threads it runs on the page
async function searchAll(A, kind, scn, c, sf, prog) {
  prog(0);
  let R = null;
  try {
    R = await parentWin.ptSearchTeam(
      { page: pageState, setup: setupState, hurt: [...hurtingBoosts], kind, scn },
      prog,
    );
  } catch (e) {}
  let best = null;
  (R || []).forEach((r) => {
    r.tot = A.evalBuild(r.st, c);
    const q = A.checkReqs(r.st, c);
    if (Math.abs(sf(r.tot, r.st) - r.sc) > 1e-3 || Math.abs(q.v - r.viol) > 1e-6) return;
    if (!best || r.viol < best.viol - 1e-9 || (r.viol < best.viol + 1e-9 && r.sc > best.sc)) best = r;
  });
  return best || A.search(c, sf, (i, n) => prog((i + 1) / n));
}
// one search, the way a thread runs it: this page's code with the settings of the page that asked
window.ptSearchJob = (A, job, prog) => {
  Object.keys(pageState).forEach((k) => delete pageState[k]);
  Object.assign(pageState, job.page);
  setupState = job.setup;
  hurtingBoosts = new Set(job.hurt);
  const c = Object.assign(searchConfig(job.kind, job.scn), job.how);
  return A.search(c, scorer(A, goalFns(), c, job.scn), prog);
};

// busy state: spinner next to the button; with a result already showing, it dims and a bar says it's being redone
const setProgress = (t) => {
  byId("prog").textContent = t;
  const on = !!t && byId("run").disabled,
    card = byId("resCard"),
    redo = on && !card.hidden;
  byId("runSpin").hidden = !on;
  card.classList.toggle("busy", redo);
  byId("busyBar").hidden = !redo;
  if (redo) byId("busyProg").textContent = t.replace(/^.*?…\s*/, "");
};
// a skip reruns the build: remember where you were scrolled so the new result doesn't jump you back to the top
let KEEP_POS = null;
const rerunHere = () => {
  let py = null;
  try {
    py = parent.scrollY;
  } catch (e) {}
  KEEP_POS = [scrollY, py];
  byId("run").click();
};
byId("run").onclick = async () => {
  const btn = byId("run");
  if (ptLastIdx() < 0 && pageState.budget !== "all") {
    ptToast("Pick your area first");
    byId("areas").scrollIntoView({ block: "center" });
    byId("areas").firstElementChild.focus({ preventScroll: true });
    return;
  }
  btn.disabled = true;
  setProgress("Loading My setup…");
  let cw = null;
  try {
    cw = await parentWin.ptCalcWin();
  } catch (e) {}
  if (!cw || !cw.ptAdv) {
    btn.disabled = false;
    setProgress("");
    ptToast("Couldn't load My setup");
    return;
  }
  const A = cw.ptAdv;
  setupState = A.snapshot();
  setupState.museumBoardCur = A.currentBoard();
  const fns = goalFns();
  // a boost that makes the goal worse (like Dig Strength for treasure) is left off: tried one at a time on your current build
  hurtingBoosts = new Set();
  // treasure: the Strength Totem means fewer digs per pan, so it is never part of a treasure build
  if (pageState.goal === "treasure") hurtingBoosts.add("strTotem");
  {
    const c0 = searchConfig("owned", "both"),
      s0 = A.base(Object.assign({}, c0, { runes: null })),
      v0 = goalLogScore(fns.g, A.evalBuild(s0, c0), s0),
      bs = c0.buffs;
    const tryOff = (k, mod) => {
      const s2 = clone(s0);
      mod(s2);
      if (goalLogScore(fns.g, A.evalBuild(s2, c0), s2) > v0 + 1e-6) hurtingBoosts.add(k);
    };
    Object.keys(bs.b)
      .filter((k) => bs.b[k])
      .forEach((k) =>
        tryOff(k, (s2) => {
          s2.b = Object.assign({}, s2.b, { [k]: false });
        }),
      );
    bs.pots.forEach((p) =>
      tryOff("pot:" + p, (s2) => {
        s2.pots = (s2.pots || []).filter((x) => x !== p);
      }),
    );
    bs.cons.forEach((p) =>
      tryOff("cons:" + p, (s2) => {
        s2.cons = (s2.cons || []).filter((x) => x !== p);
      }),
    );
  }
  if ((pageState.goal === "money" || pageState.goal === "persell") && !fns.Z && !fns.useBest) {
    btn.disabled = false;
    setProgress("");
    ptToast("Pick the zone you farm first (under How do you pan?)");
    return;
  }
  const some = someOn();
  const prog = (lab) => (x) => setProgress(`${lab}… ${Math.min(99, Math.round(x * 100))}%`);
  const cO = searchConfig("owned", "always"),
    sfO = scorer(A, fns, cO, "always");
  const O = pageState.gear ? await searchAll(A, "owned", "always", cO, sfO, prog("With what you own")) : null;
  let U = null,
    cU = null,
    sfU = null,
    UB = null,
    nUB = 0;
  if (pageState.budget !== "owned") {
    cU = searchConfig("up", "always");
    sfU = scorer(A, fns, cU, "always");
    U = await searchAll(A, "up", "always", cU, sfU, prog(pageState.gear ? "With upgrades" : "Finding your build"));
    if (pageState.budget === "few") {
      setProgress("Picking the upgrades that help most…");
      await new Promise((r) => setTimeout(r, 10));
      const ups = upgradeOrder(A, O.st, U.st, cU, sfU);
      nUB = Math.min(+pageState.nUp || 3, ups.length);
      UB = nUB < ups.length ? ups[nUB - 1] : U.st;
    }
  }
  // with your occasional buffs on, is a different build better?
  let B = null,
    cB = null;
  if (some) {
    const kind = pageState.budget === "owned" ? "owned" : "up";
    cB = searchConfig(kind, "both");
    B = await searchAll(A, kind, "both", cB, scorer(A, fns, cB, "both"), prog("With your occasional buffs"));
  }
  const cNow = Object.assign({}, cO, { runes: null });
  const nowSt = A.base(cNow);
  btn.disabled = false;
  setProgress("");
  const chosen = U ? UB || U.st : O.st;
  const keepSel = LAST && LAST.keepSel;
  LAST = {
    A,
    cw,
    fns,
    O,
    U,
    UB,
    nUB,
    B,
    cO,
    cU,
    cB,
    sfO,
    sfU,
    nowSt,
    sel: keepSel && (keepSel === "owned" ? O : U) ? keepSel : U ? "up" : "owned",
    builds: { owned: O && clone(O.st), up: clone(chosen) },
    some,
    highest: highestArea(fns),
    shot: shotName(fns),
    goal: pageState.goal,
  };
  const pos = KEEP_POS;
  KEEP_POS = null;
  showResult();
  if (pos) {
    scrollTo(0, pos[0]);
    try {
      if (pos[1] != null) parent.scrollTo(0, pos[1]);
    } catch (e) {}
  } else byId("resCard").scrollIntoView({ behavior: "smooth", block: "start" });
};
const clone = (o) => JSON.parse(JSON.stringify(o));
// a treasure build uses 1★ pieces to lower Dig Speed: say which 1★ roll is enough for the 10% minimum, the other pieces as they are
const ROLL_HEAD = "Make these 1★: you want their Dig Speed as low as it goes";
function rollNote(st, c) {
  if (pageState.goal !== "treasure" || !LAST) return null;
  const A = LAST.A;
  return (k, v) => {
    if (v.l !== "1") return "";
    const s = ((EQUIP_BY_NAME[v.n] || {}).st || []).find((x) => x[0] === "Dig Speed");
    if (!s) return "";
    const [lo, hi] = ptStarRange(s, "1");
    const ok = (m, q) => {
      const s2 = clone(st);
      s2.slots[k] = Object.assign({}, v, { m, q });
      return A.evalBuild(s2, c)["Dig Speed"] <= 10 + 1e-9;
    };
    // the highest roll that's still enough (100: any, null: none)
    const need = (m) => {
      if (!ok(m, 0)) return null;
      if (ok(m, 100)) return 100;
      let a = 0,
        b = 100;
      while (b - a > 0.5) {
        const q = (a + b) / 2;
        if (ok(m, q)) a = q;
        else b = q;
      }
      return a;
    };
    const pct = (q) => "−" + formatNumber(Math.abs(lo + ((hi - lo) * q) / 100), 1) + "%";
    const m = v.m && v.m !== "None" ? v.m : "",
      qm = need(m || "None"),
      q0 = m ? need("None") : qm;
    if (qm == null) return "the lower the better";
    const main = qm >= 100 ? "any roll works" : `a base roll of ${pct(qm)} or lower`;
    return (
      main +
      (q0 === qm
        ? ""
        : q0 == null
          ? ", but not without a mutation"
          : `, or ${pct(q0)} or lower without a mutation`)
    );
  };
}
// no zone or mineral picked: name your highest area instead of one zone ("" when that's the last one in the game). null: there is a zone to name
const highestArea = (fns) => {
  if (fns.m || fns.useBest || farmZone()) return null;
  const A = ptAreas(),
    i = ptLastIdx();
  return pageState.budget === "all" || i < 0 || i >= A.length - 1 ? "" : A[i];
};
const upTo = () =>
  pageState.budget === "all" ? "Anything in the game" : "Up to " + (ptAreas()[ptLastIdx()] || "my area");

// ---- A few upgrades: from the owned build to the upgrade build, best gain first; parts that only help together go together ----
// where a ring sits doesn't matter, so b's rings take the slots a has the same ones in: only real changes count
function alignRings(a, b) {
  const ks = ["r0", "r1", "r2", "r3", "r4", "r5", "r6", "r7"],
    A0 = a.slots || {},
    left = ks.map((k) => (b.slots || {})[k]).filter((x) => x && x.n),
    got = {};
  const eq = (x, y) => x.n === y.n && x.m === y.m && x.l === y.l && (x.q ?? 100) === (y.q ?? 100);
  [eq, (x, y) => x.n === y.n].forEach((f) =>
    ks.forEach((k) => {
      if (got[k] || !A0[k] || !A0[k].n) return;
      const i = left.findIndex((y) => f(A0[k], y));
      if (i >= 0) got[k] = left.splice(i, 1)[0];
    }),
  );
  // the others replace the rings that go; an empty slot is only used when there are more new rings than that
  const full = (k) => !!(A0[k] && A0[k].n),
    free = ks.filter((k) => !got[k]),
    old = free.filter(full);
  free
    .filter((k) => !full(k))
    .slice(0, Math.max(0, left.length - old.length))
    .concat(old)
    .forEach((k) => {
      if (left.length) got[k] = left.shift();
    });
  const s = Object.assign({}, b.slots);
  ks.forEach((k) => {
    if (got[k]) s[k] = got[k];
    else delete s[k];
  });
  return Object.assign({}, b, { slots: s });
}
// the same goes for the order of a museum row: minerals both have keep a's display
function alignMuseum(a, b) {
  const A0 = a.museumBoard || {},
    B0 = b.museumBoard;
  if (!B0) return b;
  const bd = Object.fromEntries(
    Object.entries(B0).map(([r, row]) => {
      const ra = A0[r] || [],
        left = (row || []).slice(),
        n = Math.max(ra.length, left.length),
        out = new Array(n).fill(null),
        got = new Array(n).fill(false);
      [(x, y) => x.m === y.m && (x.u || "None") === (y.u || "None"), (x, y) => x.m === y.m].forEach((f) =>
        ra.forEach((x, i) => {
          if (got[i] || !x || !x.m) return;
          const j = left.findIndex((y) => y && y.m && f(x, y));
          if (j >= 0) {
            out[i] = left.splice(j, 1)[0];
            got[i] = true;
          }
        }),
      );
      out.forEach((_, i) => {
        if (!got[i] && left.length) out[i] = left.shift();
      });
      return [r, out];
    }),
  );
  return Object.assign({}, b, { museumBoard: bd });
}
function diffParts(a, b) {
  b = alignMuseum(a, alignRings(a, b));
  const P0 = [];
  if (a.pan !== b.pan || (a.panEn || "") !== (b.panEn || ""))
    P0.push({
      apply: (s) => Object.assign(s, { pan: b.pan, panEn: b.panEn || "" }),
      txt: () =>
        (a.pan !== b.pan ? `Get the ${b.pan}` : "Pan enchant") +
        (b.panEn && b.panEn !== a.panEn ? ` with ${b.panEn}` : ""),
    });
  if (a.shovel !== b.shovel || (a.shEn || "") !== (b.shEn || ""))
    P0.push({
      apply: (s) => Object.assign(s, { shovel: b.shovel, shEn: b.shEn || "" }),
      txt: () =>
        (a.shovel !== b.shovel ? `Get the ${b.shovel}` : "Shovel enchant") +
        (b.shEn && b.shEn !== a.shEn ? ` with ${b.shEn}` : ""),
    });
  if ((a.trinket || "") !== (b.trinket || ""))
    P0.push({
      apply: (s) => Object.assign(s, { trinket: b.trinket || "" }),
      txt: () => (b.trinket ? `Use the ${b.trinket} trinket` : "Take the trinket off"),
    });
  const keys = [...new Set(Object.keys(a.slots || {}).concat(Object.keys(b.slots || {})))].sort();
  keys.forEach((k) => {
    const x = (a.slots || {})[k],
      y = (b.slots || {})[k];
    const same =
      (x && y && x.n === y.n && x.m === y.m && x.l === y.l && (x.q ?? 100) === (y.q ?? 100)) || (!x && !y);
    if (same) return;
    P0.push({
      apply: (s) => {
        s.slots = Object.assign({}, s.slots);
        if (y) s.slots[k] = Object.assign({}, y);
        else delete s.slots[k];
      },
      txt: () => {
        if (!y) return `Take off ${itemLabel(x)}`;
        if (x && x.n === y.n)
          return x.m !== y.m && x.l === y.l && (x.q ?? 100) === (y.q ?? 100)
            ? `Switch your ${y.n} to ${y.m}`
            : y.l === "1"
              ? `Use a 1★ ${y.n}`
              : `Reforge your ${y.n} to ${y.l}★ at ${y.q ?? 100}%`;
        return (
          (owns(y.n)
            ? `Put on your ${y.n}`
            : ptNeedsBp(EQUIP_BY_NAME[y.n]) && ptInv.bp(y.n) !== true
              ? `Get the ${y.n} blueprint and craft it`
              : `Craft ${y.n}`) +
          (y.m && y.m !== "None" ? `, ${y.m}` : "") +
          `, ${y.l}★${y.l === "1" ? "" : ` ${y.q ?? 100}%`}` +
          (x && x.n ? ` instead of ${itemLabel(x)}` : "")
        );
      },
    });
  });
  const ra = (a.advRunes || []).slice().sort().join(","),
    rb = (b.advRunes || []).slice().sort().join(",");
  if (ra !== rb)
    P0.push({
      apply: (s) =>
        Object.assign(s, {
          b: Object.assign({}, s.b, { sun: b.b.sun, solo: b.b.solo, purity: b.b.purity, vet: b.b.vet }),
          runes: (b.runes || []).slice(),
          advRunes: (b.advRunes || []).slice(),
        }),
      txt: () => `Runes: ${(b.advRunes || []).join(", ") || "none"}`,
    });
  const MB = b.museumBoard || {},
    MA = a.museumBoard || {};
  Object.keys(Object.assign({}, MA, MB)).forEach((r) => {
    const n = Math.max((MA[r] || []).length, (MB[r] || []).length);
    for (let i = 0; i < n; i++) {
      const x = (MA[r] || [])[i] || { m: "Any", u: "None" },
        y = (MB[r] || [])[i] || { m: "Any", u: "None" };
      if (x.m === y.m && (x.u || "None") === (y.u || "None")) continue;
      const mm = MINERAL_BY_EXACT_NAME[y.m];
      P0.push({
        apply: (s) => {
          s.museumBoard = clone(s.museumBoard || {});
          s.museumBoard[r] = (s.museumBoard[r] || []).slice();
          s.museumBoard[r][i] = { m: y.m, u: y.u };
          s.mus = "custom";
        },
        txt: () =>
          y.m === "Any"
            ? y.u && y.u !== "None"
              ? `Museum ${r} ${i + 1}: any ${r} mineral with ${y.u}`
              : `Empty ${r} display ${i + 1}`
            : `Museum ${r} ${i + 1}: ${y.m}${y.u && y.u !== "None" ? " (" + y.u + ")" : ""}` +
              (mm ? `, ${formatNumber(maxKg(mm), 1)} kg for the full boost` : ""),
      });
    }
  });
  return P0;
}
// the build after each upgrade, in that order
function upgradeOrder(A, from, to, c, sf) {
  const score = (st) => {
    const t = A.evalBuild(st, c);
    const q = A.checkReqs(st, c);
    return { v: sf(t, st) - 60 * q.v };
  };
  let cur = clone(from);
  let parts = diffParts(from, to);
  const out = [];
  let sc = score(cur);
  let guard = 0;
  while (parts.length && guard++ < 80) {
    let best = null;
    parts.forEach((p) => {
      const s2 = clone(cur);
      p.apply(s2);
      const r = score(s2);
      if (!best || r.v > best.r.v) best = { ps: [p], s2, r };
    });
    // nothing helps alone (or it breaks a rule): try two together
    if (best && best.r.v <= sc.v + 1e-9 && parts.length > 1) {
      let pair = null;
      const lim = parts.slice(0, 30);
      for (let i = 0; i < lim.length; i++)
        for (let j = i + 1; j < lim.length; j++) {
          const s2 = clone(cur);
          lim[i].apply(s2);
          lim[j].apply(s2);
          const r = score(s2);
          if (!pair || r.v > pair.r.v) pair = { ps: [lim[i], lim[j]], s2, r };
        }
      if (pair && pair.r.v > best.r.v + 1e-9) best = pair;
    }
    cur = best.s2;
    sc = best.r;
    out.push(clone(cur));
    parts = parts.filter((p) => !best.ps.includes(p));
  }
  return out;
}

// ---- results ----
function curBuild() {
  return LAST.builds[LAST.sel];
}
function currentConfig() {
  return LAST.sel === "up" ? LAST.cU : LAST.cO;
}
function showResult() {
  const L = LAST;
  if (!L) {
    byId("resCard").hidden = true;
    return;
  }
  byId("resCard").hidden = false;
  const { A, fns } = L;
  // rings in order of how much they help the goal
  const gv = (t, st) => safeLog(fns.g.val(t, st));
  if (L.O) L.builds.owned = A.orderRings(L.builds.owned, L.cO, gv);
  if (L.U) L.builds.up = A.orderRings(L.builds.up, L.cU, gv);
  if (L.B) L.B.st = A.orderRings(L.B.st, L.cB, gv);
  // museum rows from the biggest boost to the smallest, "Any" last
  const us = usefulOf();
  [L.builds.owned, L.builds.up, L.B && L.B.st].forEach((b) => {
    if (b && b.museumBoard) b.museumBoard = ptSortBoard(b.museumBoard, us);
  });
  // every main stat, so nothing that matters is missing (the goal's own stats first)
  const MAIN = [
    "Luck",
    "Capacity",
    "Size Boost",
    "Modifier Boost",
    "Sell Boost",
    "Dig Strength",
    "Dig Speed",
    "Shake Strength",
    "Shake Speed",
  ].concat(extraStats());
  const keyStats = [
    ...new Set(
      usefulOf()
        .filter((k) => MAIN.includes(k))
        .concat(MAIN),
    ),
  ];
  // Now and With what you own can be hidden (With what you own only when there's another build to show)
  const hideOwn = !L.O || (pageState.showOwn === false && !!L.U);
  if (hideOwn && L.sel === "owned") L.sel = "up";
  const cols = [];
  if (L.O && pageState.showNow !== false) cols.push(["Now", L.nowSt, L.cO, "now"]);
  if (!hideOwn) cols.push(["With what you own", L.builds.owned, L.cO, "owned"]);
  if (L.U)
    cols.push([
      pageState.budget === "few" && L.UB ? `With ${L.nUB} upgrade${L.nUB === 1 ? "" : "s"}` : upTo(),
      L.builds.up,
      L.cU,
      "up",
    ]);
  const N = cols.map(([, st, c]) => numbers(A, st, c, fns, false));
  const NB = L.some ? cols.map(([, st, c]) => numbers(A, st, c, fns, true)) : null;
  const base = N[0].v;
  const zi = zoneInfo();
  const row = (lab, f, cls) =>
    `<tr${cls ? ` class="${cls}"` : ""}><th>${lab}</th>${N.map((n, i) => `<td>${f(n, i)}</td>`).join("")}</tr>`;
  const goalRow = (arr) =>
    `<tr class="goal"><th>${escapeHtml(fns.g.lab)}</th>${arr.map((n, i) => `<td><b>${fns.g.fmt(n.v)}</b>${i ? `<small class="${n.v > base * 1.0005 ? "pos" : n.v < base * 0.9995 ? "neg" : ""}">${percentText(percentChange(n.v, base))}${fns.g.time && n.v > base * 1.0005 ? " faster" : ""}</small>` : ""}</td>`).join("")}</tr>`;
  const tap = (m) =>
    m >= 0
      ? `<span class="pos">One dig</span> <small>+${formatNumber(m, 0)} spare</small>`
      : `<span class="neg">${formatNumber(-m, 0)} short</span>`;
  let tbl = `<table class="advt"><thead><tr><th></th>${cols.map(([l, , , k]) => `<th>${k !== "now" ? `<button type="button" class="lnk" data-sel="${k}"${L.sel === k ? ' aria-current="true"' : ""}>${escapeHtml(l)}</button>` : escapeHtml(l)}</th>`).join("")}</tr></thead><tbody>
    ${goalRow(N)}
    ${fns.each && pageState.goal !== "onetap" && pageState.goal !== "items" ? row(`${escapeHtml(fns.m.n)} per minute`, (n) => formatRate(n.finds)) : ""}
    ${fns.each ? row("Luck cap", (n) => (n.cap ? formatNumber(n.cap, 0) : "None")) : ""}
    ${fns.useBest ? row("Best zone", (n) => escapeHtml(n.zone || "-")) : ""}
    ${pageState.goal === "persell" && fns.mixN ? row("A full backpack (× Inventory Size)", (n) => (n.t["Inventory Size"] > 0 ? "$" + formatNumber(n.sell1 * n.t["Inventory Size"], 0) : "-")) : ""}
    ${pageState.goal === "modifier" && enchantHunt() ? row(`Chance a find is ${escapeHtml(pageState.mod)}`, (n) => modifierPercent(n.modP)) : ""}
    ${pageState.goal === "hybrid" || pageState.goal === "hybmod" || pageState.goal === "tombhy" ? row("Average museum boost of a find", (n) => formatNumber(n.musA * 100, 0) + "% of full") + row("Finds at museum weight", (n) => formatNumber(n.mus * 100, 1) + "%") : ""}
    ${(fns.Z || fns.useBest) && fns.mixN ? row("Money per pan (estimate)", (n) => "$" + formatNumber(n.money, 0)) : ""}
    ${keyStats.map((k) => row(escapeHtml(k), (n) => formatStatValue(k, n.t[k]))).join("")}
    ${pageState.goal === "shards" ? row("Shard Find", (n) => formatNumber(n.shard, 2) + "%") : ""}
    ${pageState.goal === "treasure" ? row("Treasure Map Chance", (n) => "+" + formatNumber(n.tm, 1) + "%" + (n.th ? " <small>× 2 (Treasure Hunter)</small>" : "")) + row("Chests per map", (n) => (n.gc ? "1.2 <small>Golden Chalice: 20% of maps give 2 chests</small>" : "1")) + row("Zones it can dig", (n) => `${Math.round(toughShare(n.t) * ZONE_TOUGHNESS.length)} of ${ZONE_TOUGHNESS.length} <small>Toughness ${formatNumber(+n.t.Toughness || 0, 0)}</small>`) + row("Dig Speed at the 10% minimum", (n) => (n.t["Dig Speed"] <= 10 ? '<span class="pos">Yes</span>' : `<span class="neg">No, ${formatNumber(n.t["Dig Speed"], 1)}%</span>`)) : ""}
    ${row("Digs and shakes per pan", (n) => `${digsTxt(n.digs)} / ${n.shakes}`)}
    ${row("One-tap margin", (n) => tap(n.margin))}
    ${
      pageState.goal === "shards"
        ? row("One-shake margin", (n) => {
            const m = n.t["Shake Strength"] - n.t.Capacity;
            return m >= 0
              ? `<span class="pos">One shake</span> <small>+${formatNumber(m, 0)} spare</small>`
              : `<span class="neg">${formatNumber(-m, 0)} short</span>`;
          })
        : ""
    }
    ${row("Without the Strength Totem", (n) => tap(n.marginNoStr), "sub")}
    ${row("Pans per minute", (n) => formatNumber(n.perMin, 2))}
  </tbody>${
    NB
      ? `<tbody class="both"><tr><th colspan="${cols.length + 1}">With your occasional buffs on too: ${escapeHtml(someNames().join(", "))}</th></tr>${goalRow(NB)}${keyStats
          .slice(0, 5)
          .map(
            (k) =>
              `<tr><th>${escapeHtml(k)}</th>${NB.map((n) => `<td>${formatStatValue(k, n.t[k])}</td>`).join("")}</tr>`,
          )
          .join(
            "",
          )}<tr><th>One-tap margin</th>${NB.map((n) => `<td>${tap(n.margin)}</td>`).join("")}</tr></tbody>`
      : ""
  }</table>`;
  const notes = [zi.note].filter(Boolean);
  const ea = emptyAreas();
  const emptyBox = ea.length
    ? `<p class="pt-emptybox"><b>Nothing selected for:</b> ${ea.map(escapeHtml).join(", ")}. These count as nothing unlocked, so the builds below leave them out. <button type="button" class="lnk" data-editinv>Mark them in What I have</button></p>`
    : "";
  const failsOf = (R) =>
    R && R.fails && R.fails.length
      ? `<div class="pt-warnbox"><b>No build meets every rule.</b> This is the closest. It misses: ${R.fails.map((f) => escapeHtml(failureText(f))).join("; ")}.</div>`
      : "";
  // the occasional-buff build, if it's a different build and clearly better with them on
  let bSec = "";
  if (L.B) {
    const cmpWith = L.U ? L.builds.up : L.builds.owned;
    const nb = numbers(A, L.B.st, L.cB, fns, true),
      nc = numbers(A, cmpWith, L.cB, fns, true);
    const nbA = numbers(A, L.B.st, L.cO, fns, false);
    if (nb.v > nc.v * 1.02) {
      const strSome = buffState("strTotem") === "some";
      const needStr = strSome && nb.margin >= 0 && nbA.margin < 0;
      let fb = "";
      if (needStr) {
        const rk = A.rankParts(
          L.B.st,
          Object.assign({}, searchConfig(pageState.budget === "owned" ? "owned" : "up", "always"), {
            reqs: [{ k: "onetap" }],
          }),
          (t, st) => safeLog(fns.g.val(t, st)),
          8,
        );
        let best = null;
        rk.parts.forEach((p) =>
          p.alts.forEach((a) => {
            if (!a.fails.some((f) => f.r.k === "onetap") && (!best || a.d > best.a.d)) best = { p, a };
          }),
        );
        fb = best
          ? `When it runs out, swap <b>${escapeHtml(best.p.cur)}</b> for <b>${escapeHtml(best.a.label)}</b> to keep one dig (${percentText((Math.exp(best.a.d) - 1) * 100)} for the goal).`
          : "No single swap keeps one dig without it.";
      }
      bSec = `<div class="advb"><h3 class="sec">A different build while your occasional buffs are on</h3>
        <p class="hint">With ${escapeHtml(someNames().join(", "))} active, this build scores ${percentText(percentChange(nb.v, nc.v))} more than the one above.${needStr ? ` It only fills the pan in one dig with the Strength Totem: <b>${formatNumber(nb.margin, 0)} spare</b> with it, <b>${formatNumber(-nbA.margin, 0)} short</b> once it runs out. ${fb}` : ""}</p>
        ${ptBuildCards(L.B.st, L.cw, { skip: false, rings: L.cB.ringSlots, stats: usefulOf() })}${(L.B.st.advRunes || []).length ? `<p><b>Runes:</b> ${escapeHtml(L.B.st.advRunes.join(", "))}</p>` : ""}
        <div class="acts"><button type="button" class="btn" data-usebuild="B">Load this one into My setup…</button><button type="button" class="btn" data-shot="B">Save as image</button></div></div>`;
    }
  }
  const sel = curBuild();
  // one line in plain words: how much better than what you wear now
  const easyLine = () => {
    const a = numbers(A, L.nowSt, L.cO, fns, false),
      b = numbers(A, sel, currentConfig(), fns, false),
      x = b.v / a.v,
      t = b.t;
    const gain =
      !L.O || !(x > 0) || !isFinite(x)
        ? ""
        : x >= 50
          ? "<b>Far better</b> for this goal than what's in My setup now. "
          : x >= 2
            ? `<b>${formatNumber(x, x < 10 ? 1 : 0)}× as good</b> for this goal as what's in My setup now. `
            : x > 1.005
              ? `<b>${formatNumber((x - 1) * 100, 0)}% better</b> for this goal than what's in My setup now. `
              : "About as good as what's in My setup now. ";
    const hunt =
      pageState.goal === "modifier" && enchantHunt()
        ? `${escapeHtml(fns.g.lab.replace(/ per minute$/, ""))}: <b>${fns.g.fmt(b.v)}${b.v >= 0.1 ? " per minute" : ""}</b>${fns.m ? `. One ${escapeHtml(fns.m.n)} in ${b.modP > 0 ? formatNumber(1 / b.modP, b.modP > 0.1 ? 1 : 0) : "-"} is ${escapeHtml(pageState.mod)}` : ""}. `
        : "";
    return `<p class="easy">${hunt}${gain}${(pageState.goal === "custom" && usefulOf().length ? usefulOf().slice(0, 3) : [...new Set((pageState.goal === "shards" ? ["Dig Speed", "Shake Speed"] : pageState.goal === "treasure" ? ["Dig Speed", "Capacity", "Toughness"] : pageState.goal === "geode" ? ["Luck", "Size Boost"] : pageState.goal === "walk" ? ["Walk Speed"] : pageState.goal === "sell" ? ["Sell Boost"] : pageState.goal === "size" ? ["Size Boost", "Capacity"] : pageState.goal === "modifier" && !enchantHunt() ? ["Modifier Boost", "Luck"] : ["hybrid", "hybmod", "tombhy"].includes(pageState.goal) ? ["Modifier Boost", "Size Boost", "Luck"] : ["Luck", "Capacity"]).concat(leanStats()))].slice(0, 4)).map((k) => `${k} ${formatStatValue(k, t[k])}`).join(", ")}, ${digsTxt(b.digs)} dig${digsTxt(b.digs) === "1" ? "" : "s"} and ${b.shakes} shake${b.shakes === 1 ? "" : "s"} per pan.</p>`;
  };
  const R = L.sel === "up" ? L.U : L.O;
  if (pageState.goal === "luckcap") {
    const l = steadyLuck(A.evalBuild(sel, currentConfig()), sel);
    if (l < pageState.capLuck * 0.995)
      notes.push(`This build only gets to ${formatNumber(l, 0)} luck, so it can't reach a ${formatNumber(pageState.capLuck, 0)} cap. Pick a lower one.`);
  }
  const head = `<div class="advhead">${L.sel === "up" && pageState.budget === "all" ? "" : `<h2>${L.sel === "up" ? (pageState.budget === "few" ? "Your build with a few upgrades" : "Your build: " + escapeHtml(upTo().replace(/^U/, "u"))) : "Your best build with what you own"}</h2>`}<div class="acts"><button type="button" class="btn" data-shot="sel">Save as image</button><button type="button" class="btn" id="copyTxt">Copy as text</button><button type="button" class="btn" data-shotpick aria-controls="shotPick" aria-expanded="${shotPickOpen}">Choose stats</button>${ptSkipModeBtn()}${pageState.simple ? "" : `<button type="button" class="btn" data-towhy>Why this build ↓</button>`}</div></div>`;
  byId("res").innerHTML =
    `${head}<label class="fld bname"><span class="lab">Build name (optional)</span><input type="text" id="bName" maxlength="60" autocomplete="off" placeholder="${escapeHtml(L.shot.title)}" value="${escapeHtml(ownName())}"></label>
    <div class="chips colsh" id="shotPick" role="group" aria-label="Stats in the picture"${shotPickOpen ? "" : " hidden"}>${shotPickHTML()}</div>
    ${emptyBox}
    ${notes.length ? `<p class="hint">${notes.map(escapeHtml).join(" ")}</p>` : ""}
    ${pageState.simple ? easyLine() + `<details class="advd"><summary><b>${L.O ? "Compare the numbers" : "See the numbers"}</b> <span class="hint">${L.O ? "every stat, now and with these builds" : "every stat of this build"}</span></summary>` : ""}
    ${!L.O ? "" : `<div class="chips colsh" role="group" aria-label="Columns to show"><span class="lab">Show</span><button type="button" class="chip" data-showcol="showNow" aria-pressed="${pageState.showNow !== false}">Now</button>${L.U ? `<button type="button" class="chip" data-showcol="showOwn" aria-pressed="${pageState.showOwn !== false}">With what you own</button>` : ""}</div>`}
    <div class="tw">${tbl}</div>
    ${L.O ? `<p class="hint">Click a column's name to see that build below. Every column uses the same zone and buffs, so they compare fairly.</p>` : ""}${pageState.simple ? "</details>" : ""}
    ${failsOf(R)}
    ${thinTap(A, sel, currentConfig(), fns)}
    ${pageState.plain ? `<p class="hint">This build has no mutations and no museum modifiers. <button type="button" class="lnk" data-plain="0">Show the best case with them</button></p>` : pageState.simple ? `<p class="hint"><b>This is the best case, so don't worry about matching all of it.</b> Mutations like Prismatic and museum modifiers like Perfect take a long time to get. The same pieces and minerals work without them, they just give less. <button type="button" class="lnk" data-plain="1">Show it without them</button></p>` : ""}
    ${L.U && !hideOwn ? `<div class="chips" role="group" aria-label="Which build"><button type="button" class="chip" data-sel="owned" aria-pressed="${L.sel === "owned"}">With what you own</button><button type="button" class="chip" data-sel="up" aria-pressed="${L.sel === "up"}">${pageState.budget === "few" ? "With upgrades" : escapeHtml(upTo())}</button></div>` : ""}
    ${ptBuildCards(sel, L.cw, { skip: true, unown: L.sel === "owned", rings: currentConfig().ringSlots, stats: usefulOf(), note: rollNote(sel, currentConfig()), noteHead: ROLL_HEAD }, boostsHTML(sel, currentConfig(), { skip: true, unown: L.sel === "owned" }))}
    <p class="hint">Rings are in order of how much they help this goal, the most important first.</p>
    <div id="picks"></div>
    ${L.O ? unownBar() : ""}
    ${pageState.simple ? checklistHTML() : whyHTML()}
    <div class="acts"><button type="button" class="btn pri" data-usebuild="sel">Load into My setup…</button><button type="button" class="btn" id="toSheet">Save as build sheet</button><button type="button" class="btn" id="toPlanner">Open its museum in Museum planner</button><button type="button" class="btn" id="toRoute">Open its museum in Farm route</button><button type="button" class="btn" id="cpMus">Copy its museum as text</button>${L.U ? `<button type="button" class="btn" id="toCheck">Add materials to the Crafting checklist</button>` : ""}</div>
    <div id="usePrev"></div>
    ${pageState.simple ? `<details class="advd"><summary><b>Why this build</b> <span class="hint">what each piece does for it</span></summary>${whyHTML()}</details>` + (bSec ? `<details class="advd"><summary><b>A better build while your totems are on</b></summary>${bSec}</details>` : "") : bSec + checklistHTML()}
    <details class="advd" id="altBox"><summary><b>Show alternatives</b> <span class="hint">the best swaps for every part, one at a time</span></summary><div id="alts"></div></details>
    <details class="advd" id="cmpBox"${compare.open ? " open" : ""}><summary><b>Compare other builds</b> <span class="hint">your build sheets or someone's share link, scored for this goal</span></summary><div id="cmp"></div></details>
    <details class="advd" id="musBox"><summary><b>Museum options</b> <span class="hint">whole boards and single displays</span></summary><div id="mus"></div></details>
    <details class="advd"><summary><b>What this assumes</b></summary>${assumeHTML()}</details>`;
  drawCompare();
  setTimeout(drawPicks, 0);
}
function failureText(f) {
  const r = f.r;
  if (r.k === "onetap")
    return (
      (r.noStr ? "one dig without the Strength Totem" : "one dig per pan") +
      ` (${formatNumber(Math.ceil(f.min - f.have), 0)} Dig Strength short)`
    );
  if (r.k === "tough") return `Toughness ${r.v} (has ${formatNumber(f.have, 0)})`;
  if (r.k === "must") return `using ${r.n}`;
  if (r.k === "rings") return `${r.n} rings (has ${f.have})`;
  if (r.k === "stat") return `${r.s} ${f.need} (has ${formatNumber(f.have, 0)})`;
  return f.need || "";
}
// why the main pieces were picked: what you'd lose by swapping each for its best alternative
function whyHTML() {
  const L = LAST,
    A = L.A;
  const c = currentConfig(),
    sf = (t, st) => safeLog(L.fns.g.val(t, st));
  const rk = A.rankParts(curBuild(), c, sf, 1);
  L.rank1 = rk;
  const rows = rk.parts
    .filter((p) => p.alts[0] && p.cur !== "Empty" && !(curBuild().anyParts || {})[p.key])
    .map((p) => ({ p, a: p.alts[0], loss: (Math.exp(p.alts[0].d) - 1) * 100 }))
    .sort((a, b) => a.loss - b.loss);
  const imp = rows.filter((r) => r.loss < -0.5);
  const free = rows.filter((r) => Math.abs(r.loss) <= 0.5).map((r) => r.p.cur);
  if (!imp.length && !free.length) return "";
  const runes0 = curBuild().advRunes || [];
  // Summit Seeker in the build both before and after the swap (a swap of Summit Seeker itself changes speed directly)
  const summit = (r) =>
    runes0.includes("Summit Seeker") && !(r.p.part === "Rune" && r.p.cur === "Summit Seeker");
  return `<div class="advwhy" id="whyBox"><h3 class="sec">Why this build</h3><p class="hint">Each piece is the best the advisor found for your goal (${escapeHtml(L.fns.g.lab)}). Below: what you'd lose by swapping it for the next best, the biggest first, and how the whole build's stats would change (including knock-on effects from other parts).</p><ul>${imp.map((r) => `<li><b>${escapeHtml(r.p.cur)}</b> (${escapeHtml(r.p.part.toLowerCase())}): the next best, ${escapeHtml(r.a.label)}, would be ${formatNumber(-r.loss, -r.loss < 10 ? 1 : 0)}% worse${keyDiff(r.a.tot, L.rank1.tot, summit(r), r.p.cur)}.</li>`).join("")}</ul>${free.length ? `<p class="hint">Near ties, so use whatever you have: ${free.map(escapeHtml).join(", ")}.</p>` : ""}</div>`;
}
// the stats a swap changes most. With Summit Seeker (+5% dig and shake speed per walk speed), a walk speed change is
// shown as that, instead of as speed changes the swapped piece doesn't have. When every stat shown goes up and the swap
// is still worse, the piece being replaced does something that isn't a stat (like Tempered's minerals per pan).
function keyDiff(t, t0, summit, cur) {
  const dv = (k) => (t[k] || 0) - (t0[k] || 0);
  const show = (k, d) =>
    `${k} ${(d > 0 ? "+" : "") + (Math.abs(d) >= 100 && !/Speed|Boost/.test(k) ? formatNumber(d, 0) : formatStatValue(k, d))}`;
  const dW = dv("Walk Speed"),
    viaWalk = summit && Math.abs(dW) > 1e-6 ? 5 * dW : 0;
  // speed changes that are only Summit Seeker's share of the walk speed change aren't listed on their own
  const own = (k) => (viaWalk && /^(Dig|Shake) Speed$/.test(k) ? dv(k) - viaWalk : dv(k));
  const ks = usefulOf()
    .filter((k) => Math.abs(own(k)) > (viaWalk && /Speed$/.test(k) ? 0.5 : 1e-6))
    .slice(0, 3);
  const parts = ks.map((k) => show(k, own(k)));
  if (viaWalk && Math.abs(viaWalk) >= 0.5)
    parts.push(
      `Walk Speed ${(dW > 0 ? "+" : "") + formatNumber(dW, 2)}, which Summit Seeker turns into Dig and Shake Speed ${(viaWalk > 0 ? "+" : "") + formatStatValue("Dig Speed", viaWalk)}`,
    );
  let s = parts.length ? ": " + parts.join(", ") : "";
  // a swap that only looks better because the fuller pan takes another dig or shake
  const d1 = digsOf(t),
    k1 = shakesOf(t);
  if (
    !["tomb", "tombhy", "exotics", "persell", "geode", "walk"].includes(pageState.goal) &&
    (d1 > digsOf(t0) + 1e-6 || k1 > shakesOf(t0))
  )
    s += ` (takes ${digsTxt(d1)} dig${d1 === 1 ? "" : "s"} and ${k1} shake${k1 === 1 ? "" : "s"} per pan)`;
  else if (ks.length && ks.every((k) => own(k) > 0) && !(viaWalk < 0))
    s += ` (all better, but it loses what ${cur} does that isn't a stat)`;
  return s;
}
// how to run the build
// (shot: in a saved picture the consumables have their own list)
function checklistHTML(st = curBuild(), c = currentConfig(), shot = false) {
  const L = LAST,
    fns = L.fns,
    n = numbers(L.A, st, c, fns, false);
  const items = [];
  if (pageState.goal === "dredge" && fns.DR && fns.DR.length) {
    const t = numbers(L.A, st, currentConfig(), fns, false).t;
    fns.DR.forEach((d) => {
      const b = fns.drBest(d, t, st);
      const cap = fns.needsCap(d);
      items.push(
        `${d.c}× ${d.m.n}: ${cap ? "capped" : "uncapped"} loadout, farm in ${b.z || "no zone your shovel can dig"}${b.cap ? ` with a luck cap of ${formatNumber(b.cap, 0)}` : ""}${b.z && cap === (pageState.drMode === "capped") ? ` (about ${fns.timeFmt(d.c / b.r)} with this build)` : ""}`,
      );
    });
  } else if (fns.useBest && n.zone) items.push(`Farm in ${n.zone} (the best zone for this build)`);
  else if (L.highest != null) {
    if (L.highest && pageState.goal !== "walk") items.push(`Farm in your highest area: ${L.highest}`);
  } else if (fns.Z && pageState.goal !== "walk")
    items.push(`Farm in ${fns.Z}` + (n.cap ? ` with a luck cap of ${formatNumber(n.cap, 0)}` : ""));
  if (progress().play === "auto")
    items.push(
      st.shEn === "Mastered"
        ? "Auto-pan with Mastered on the shovel"
        : "Auto-pan (about two thirds of your luck without Mastered)",
    );
  else if (pageState.perfect && /Rhythmic|Non Euclidean/.test(st.shEn || ""))
    items.push(`Keep your perfect-dig streak going for ${st.shEn}`);
  if (pageState.goal === "luckcap" && steadyLuck(n.t, st) >= pageState.capLuck * 0.995)
    items.unshift(`Set your luck cap to ${formatNumber(pageState.capLuck, 0)}`);
  if (pageState.goal === "shards") {
    items.push("Farm during Meteor Showers: shards drop more often then");
    if (!n.shard)
      items.push(
        ["own", "want"].includes(ptInv.status("item", "Frostbound Band"))
          ? "No Shard Find in this build: it does better without the Frostbound Band, whose Capacity would cost more digs or shakes"
          : "No Shard Find in this build: mark the Frostbound Band as owned or wanted in What I have to use it",
      );
  }
  if (
    pageState.goal === "shards" &&
    st.anyParts &&
    (st.anyParts.trinket || Object.keys(st.anyParts.slots || {}).length)
  )
    items.push(
      "Where it says Any, don't use something that adds Capacity: it could cost you a second dig or shake",
    );
  if (pageState.goal === "walk" && Object.keys((st.anyParts || {}).slots || {}).length) {
    const slower = gameData.equip
      .filter((e) => e.st.some((x) => x[0] === "Walk Speed" && x[3] < 0))
      .map((e) => e.n);
    if (slower.length)
      items.push(`Where it says Any, don't use ${slower.join(" or ")}: ${slower.length === 1 ? "it lowers" : "they lower"} Walk Speed`);
  }
  if (pageState.goal === "modifier" && pageState.mod === "Lunar")
    items.push("Only pan at night: Lunar can't drop during the day");
  const crit = n.t.crit || 0,
    critBy = [
      st.shEn === "Overdrive" ? "Overdrive" : "",
      (st.runes || []).includes("Critical I") && (st.runes || []).includes("Critical II")
        ? "both Critical runes"
        : (st.runes || []).some((r) => /^Critical/.test(r))
          ? "the Critical rune"
          : "",
    ]
      .filter(Boolean)
      .join(" and ");
  const oneCrit = digFill(n.t["Dig Strength"]) * 2 >= n.t.Capacity;
  if (n.margin < 0)
    items.push(
      crit
        ? `It takes ${digsTxt(n.digs)} digs on average to fill the pan: ${formatNumber(crit * 100, 0)}% of digs crit for 2× Dig Strength (${critBy})${oneCrit ? ", and a crit on the first one fills it" : ""}`
        : `It takes ${digsTxt(n.digs)} digs to fill the pan`,
    );
  else if (crit > 0.999 && digFill(n.t["Dig Strength"]) < n.t.Capacity)
    items.push(`Every dig crits for 2× Dig Strength (${critBy}), so one perfect dig fills the pan`);
  // why Toughened: it only adds Toughness, which counts for the zone's Toughness rule
  if (st.shEn === "Toughened" || st.panEn === "Toughened") {
    const zt = fns.Z ? toughOf(fns.Z) : 0,
      tt = +n.t.Toughness || 0;
    items.push(
      pageState.rTough && zt > 0
        ? `Toughened is there for ${fns.Z}'s Toughness ${zt}: you'd have ${formatNumber(tt - 2, 0)} without it`
        : "Toughened only adds Toughness, which this goal doesn't use: any other enchant does the same here",
    );
  }
  if (st.trinket === "Nomad's Compass") items.push("Stack Nomad's Compass before you start");
  if (/Pharaoh/.test(st.pan + st.shovel))
    items.push(
      pageState.goal === "treasure"
        ? "Don't charge Sun Blessing: it raises Dig Speed, and you want that low"
        : "Keep Sun Blessing charged",
    );
  return items.length
    ? `<div class="advrun"><h3 class="sec">${shot ? "Running it" : "How to use it"}</h3><ul>${items.map((x) => `<li>${escapeHtml(x)}</li>`).join("")}</ul></div>`
    : "";
}
function assumeHTML() {
  const L = LAST,
    p = progress(),
    out = [];
  const z = zoneInfo().z;
  if (z || pageState.goal !== "walk") out.push(z ? `Zone: ${z}` : "No farming zone set");
  out.push(
    pageState.budget === "all"
      ? "Gear and minerals from the whole game"
      : ptLastIdx() >= 0
        ? `Your newest area is ${ptAreas()[ptLastIdx()]}: pans, shovels, trinkets, runes, craftable equipment and museum minerals from later areas are left out${pageState.gear ? ", unless you own or want them" : ""}. Limited-time minerals count if The Void can drop them${ptVoidOk() ? ", and so do Voidstone and the Galactic tools" : ""}`
        : "No area picked, so only the first one counts",
  );
  out.push(`${p.rings} ring slots, ${p.runes} rune slots`);
  out.push(
    p.play === "auto"
      ? "Auto-pan" + (pageState.mastered ? " with Mastered available" : "")
      : pageState.perfect
        ? "Panning by hand with perfect digs" + (pageState.streak ? " and a full streak" : "")
        : "Panning by hand, no perfect digs",
  );
  out.push(
    !pageState.gear
      ? "Gear you already have isn't counted"
      : pageState.curOwned
        ? "Everything in My setup counts as owned"
        : "Only what you marked counts as owned",
  );
  if (pageState.gear && (pageState.unown || []).length)
    out.push(
      "You said you don't have: " + pageState.unown.map((x) => x.slice(x.indexOf("|") + 1)).join(", "),
    );
  out.push(
    pageState.craft
      ? pageState.gear
        ? "Equipment you can craft counts as available: anything that needs no blueprint, plus the blueprints you have"
        : "Equipment counts if its materials come from areas you've unlocked. Some of it needs a blueprint first"
      : "Crafting is off: only equipment in My setup and limited-time pieces you have",
  );
  emptyAreas().forEach((a) => out.push("Nothing selected for " + a + ": counted as nothing unlocked"));
  out.push(
    "New pieces at " + rollTxt(),
  );
  if (bannedStats().length) out.push("Nothing that gives " + bannedStats().join(" or "));
  if (pageState.treasured && !onlyMod() && !pageState.plain) out.push("Museum minerals can be Treasured, which only comes from chests");
  if (bannedMods().length && !pageState.plain)
    out.push(onlyMod() ? "Only " + onlyMod() + " in the museum" : "No " + bannedMods().join(" or ") + " in the museum");
  if (pageState.plain) out.push("No mutations on equipment and no modifiers on museum minerals");
  if (inTomb() && TOTEM_BOOSTS.some((k) => buffState(k) !== "never"))
    out.push("Totems aren't counted: they can't be placed in the Pharaoh's Tomb");
  if (pageState.goal === "treasure")
    out.push(
      "A dig has a 0.2% base chance at a map that goes up as Dig Speed goes down (from the wiki), until the 10% minimum. Digging and shaking times are the usual ones, so take the chests per minute as an estimate. Treasure Map Chance adds up from the pieces (Excalibur, Scarab Signet), and the Treasure Hunter shovel enchant doubles it. The Golden Chalice trinket makes 20% of maps a Legendary Treasure Chest worth 2 chests, so it counts as 1.2 chests per map. Pieces that lower Dig Speed count at 1★ with their highest Dig Speed roll, so any 1★ one is as good or better. Walking to the chests isn't counted",
    );
  {
    const z = zoneInfo().z,
      off = WEATHER_EVENTS.filter((w) => buffState(w.k) !== "never" && !weatherInZone(w, z)).map((w) => w.n);
    if (off.length)
      out.push(
        `${off.join(", ")} ${off.length === 1 ? "isn't" : "aren't"} counted: ${z ? z + " isn't one of " + (off.length === 1 ? "its" : "their") + " zones" : "no zone to farm is set"}`,
      );
  }
  if (pageState.goal === "geode")
    out.push(
      "Geode opening only counts Luck and Size Boost: speed and Capacity don't change what a geode gives",
    );
  if (pageState.goal === "tombhy")
    out.push(
      "Scored per vein, not per minute: a tomb vein only gives 7 pans (8 with the Ring of Ra), so speed doesn't matter",
    );
  if (pageState.goal === "shards")
    out.push(
      "Every pan counts as the same chance of shards, and Shard Find multiplies it: the game doesn't say how often they drop. Whether a mutation raises Shard Find isn't known, so it isn't counted. The Frostbound Band's 6★ numbers are an estimate",
    );
  out.push("Museum minerals at their full boost (the weight shown in Museum options)");
  out.push(
    "Luck, size, speed and money are estimates from the toolkit's fitted formulas (Formulas, How it works)",
  );
  out.push(
    "The search tries each part in turn from a few starting points, so it's the best build found, not every combination",
  );
  return `<ul class="bfas">${out.map((x) => `<li>${escapeHtml(x)}</li>`).join("")}</ul>`;
}

// ---- alternatives: every part, the best replacements with the rest kept ----
function altsHTML() {
  const L = LAST,
    A = L.A,
    c = currentConfig(),
    sf = (t, st) => safeLog(L.fns.g.val(t, st));
  const rk = A.rankParts(curBuild(), c, sf, 5);
  // every stat that any swap in a part changes, and only those (the goal's stats first)
  const ALL = [
    ...new Set(
      usefulOf().concat([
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
      ]),
    ),
  ];
  const dOf = (a, k) => (+a.tot[k] || 0) - (+rk.tot[k] || 0);
  const tap = tapSpare;
  const tapC = (t) => {
    const m = tap(t);
    return m >= 0
      ? `<span class="pos">+${formatNumber(m, 0)}</span>`
      : `<span class="neg">${formatNumber(m, 0)}</span>`;
  };
  return rk.parts
    .filter((p) => p.alts.length)
    .map((p) => {
      const ks = ALL.filter((k) => p.alts.some((a) => Math.abs(dOf(a, k)) > 1e-6));
      const tapChg = p.alts.some((a) => Math.abs(tap(a.tot) - tap(rk.tot)) > 1e-6);
      return `<div class="altp"><h4>${escapeHtml(p.part)}: <span class="hint">${escapeHtml(p.cur)}</span></h4><div class="tw"><table class="altt"><tr><th>Instead</th><th>Goal</th>${ks.map((k) => `<th>${escapeHtml(k)}</th>`).join("")}${tapChg ? "<th>One-tap margin</th>" : ""}</tr>${p.alts
        .map((a) => {
          const pc = (Math.exp(a.d) - 1) * 100;
          return `<tr><td>${escapeHtml(a.label)} ${a.n ? statusTag(p.key === "panEn" || p.key === "shEn" ? "en" : "item", a.n) : ""}${a.fails.length ? `<br><small class="neg">misses: ${escapeHtml(a.fails.map(failureText).join(", "))}</small>` : ""}</td><td class="${pc > 0.05 ? "pos" : pc < -0.05 ? "neg" : ""}">${percentText(pc)}</td>${ks
            .map((k) => {
              const d = dOf(a, k);
              return `<td class="${d > 1e-6 ? "pos" : d < -1e-6 ? "neg" : ""}">${Math.abs(d) < 1e-6 ? "" : (d > 0 ? "+" : "") + formatStatValue(k, d)}</td>`;
            })
            .join("")}${tapChg ? `<td>${tapC(a.tot)}</td>` : ""}</tr>`;
        })
        .join("")}</table></div></div>`;
    })
    .join("");
}
// ---- museum: whole boards, then single displays ----
async function museumHtml() {
  const L = LAST,
    A = L.A,
    c = currentConfig(),
    sf = (t, st) => safeLog(L.fns.g.val(t, st));
  const st = curBuild();
  const v0 = L.fns.g.val(A.evalBuild(st, c), st);
  const lockAll = {
    pan: true,
    shovel: true,
    trinket: true,
    runes: true,
    slots: Object.fromEntries(Object.keys(st.slots || {}).map((k) => [k, true])),
  };
  const BOARDS = [];
  const add = (lab, note, board) => {
    const s2 = Object.assign({}, st, { museumBoard: board, mus: "custom" });
    const t = A.evalBuild(s2, c);
    BOARDS.push({ lab, note, board, v: L.fns.g.val(t, s2), t });
  };
  add("This build's board", "", clone(st.museumBoard || {}));
  if (L.O)
    add("Your current museum", "From My setup", clone((setupState && setupState.museumBoardCur) || {}));
  const runBoard = async (lab, note, extra) => {
    const R = await A.search(Object.assign({}, c, { lock: lockAll, startSt: st }, extra), sf);
    add(lab, note, R.st.museumBoard || {});
  };
  byId("mus").innerHTML = '<p class="hint">Working out boards…</p>';
  if (L.O)
    await runBoard("Only minerals you own", "Cheapest: nothing to find", {
      musPairs: withoutBannedPairs(ownedPairs()),
      musAvail: null,
    });
  await runBoard("No Exotic or Mythic", "Easier to fill", {
    musPairs: null,
    musAvail: (n) =>
      canGetMin(n) &&
      (ownsMin(n) ||
        ["Common", "Uncommon", "Rare", "Epic", "Legendary"].includes((MINERAL_BY_EXACT_NAME[n] || {}).r)),
  });
  {
    const noMod = {};
    A.morder().forEach(
      (r) =>
        (noMod[r] = gameData.mins
          .filter((m) => m.r === r && m.mu && m.mu.b && canGetMin(m.n))
          .map((m) => ({ m: m.n, u: "None" }))),
    );
    await runBoard("No modifiers needed", "Any copy of each mineral will do", {
      musPairs: noMod,
      musAvail: null,
    });
  }
  // boards that come out the same as another (same stats) are one row: the build's board already meets those
  const sameT = (a, b) =>
    Math.abs(a.v - b.v) <= Math.abs(a.v) * 1e-9 &&
    [
      "Luck",
      "Capacity",
      "Size Boost",
      "Modifier Boost",
      "Sell Boost",
      "Dig Strength",
      "Shake Strength",
    ].every((k) => Math.abs((+a.t[k] || 0) - (+b.t[k] || 0)) < 1e-6);
  const U = [];
  BOARDS.forEach((b) => {
    const g = U.find((x) => sameT(x, b));
    if (g) (g.also = g.also || []).push(b.lab);
    else U.push(b);
  });
  BOARDS.length = 0;
  U.forEach((b) => BOARDS.push(b));
  BOARDS.sort((a, b) => b.v - a.v);
  const ks = usefulOf()
    .filter((k) => !/Speed/.test(k))
    .slice(0, 4);
  const alsoTxt = (b) =>
    b.also && b.also.length
      ? `<br><small class="hint">${b.lab === "This build's board" ? "Already" : "Also"}: ${b.also
          .map((x) =>
            x
              .replace(/^Only minerals you own$/, "only minerals you own")
              .replace(/^No Exotic or Mythic$/, "no Exotic or Mythic")
              .replace(/^No modifiers needed$/, "no modifiers needed")
              .replace(/^Your current museum$/, "same as your current museum"),
          )
          .map(escapeHtml)
          .join(", ")}</small>`
      : "";
  const boardsHTML = `<h4>Whole boards</h4><p class="hint">Other ways to fill the museum with the rest of the build kept, compared with this build's board. Ones that come out the same are shown once.</p><div class="tw"><table class="altt"><tr><th>Board</th><th>Goal</th>${ks.map((k) => `<th>${escapeHtml(k)}</th>`).join("")}<th></th></tr>${BOARDS.map(
    (b, i) => {
      const base = b.lab === "This build's board";
      return `<tr><td><b>${escapeHtml(b.lab)}</b>${b.note && !base ? `<br><small class="hint">${escapeHtml(b.note)}</small>` : ""}${alsoTxt(b)}</td><td>${base ? "" : percentText(percentChange(b.v, v0))}</td>${ks.map((k) => `<td>${formatStatValue(k, b.t[k])}</td>`).join("")}<td>${base ? "" : `<button type="button" class="btn sm" data-board="${i}">Use</button>`}</td></tr>`;
    },
  ).join("")}</table></div>`;
  L.boards = BOARDS;
  // single displays
  const sw = A.museumSwaps(st, c, sf, 4);
  const mrow = (a) => {
    const m = MINERAL_BY_EXACT_NAME[a.m];
    const sec = m && m.mu ? m.mu.b.map(([s, v]) => `${s} +${formatNumber(v, 2)}`).join(", ") : "";
    return `<tr><td>${a.m === "Any" ? (a.u && a.u !== "None" ? "Any " + escapeHtml(a.r) : "Empty") : escapeHtml(a.m)}${a.u && a.u !== "None" ? ` <small>(${escapeHtml(a.u)})</small>` : ""} ${a.m !== "Any" ? statusTag("min", a.m) : ""}${a.tie ? ' <span class="tg">tied</span>' : ""}</td><td class="${a.d > 1e-9 ? "pos" : a.d < -1e-9 ? "neg" : ""}">${percentText((Math.exp(a.d) - 1) * 100)}</td><td><small>${escapeHtml(sec)}</small></td><td>${m ? formatNumber(maxKg(m), 1) + " kg" : ""}</td><td>${m ? escapeHtml(m.r) : ""}</td><td>${a.m !== "Any" || (a.u && a.u !== "None") ? `<button type="button" class="btn sm" data-swap="${escapeHtml(JSON.stringify([a.r, a.i, a.m, a.u]))}">Swap</button>` : ""}</td></tr>`;
  };
  const slotsHTML = `<h4>Single displays</h4><p class="hint">Each display's best replacements with the rest of the board kept. Tied ones give the same boost for this goal: pick by weight, what you have, or the other stats. Swapping works the suggestions out again.</p>${sw.slots
    .filter((s) => s.alts.length)
    .map(
      (s) =>
        `<div class="altp"><h4>${escapeHtml(s.r)} ${s.i + 1}: <span class="hint">${s.cur.m === "Any" && !(s.cur.u && s.cur.u !== "None") ? "Empty" : (s.cur.m === "Any" ? "Any " + escapeHtml(s.r) : escapeHtml(s.cur.m)) + (s.cur.u && s.cur.u !== "None" ? ` (${escapeHtml(s.cur.u)})` : "")}</span></h4><div class="tw"><table class="altt"><tr><th>Instead</th><th>Goal</th><th>Its boost</th><th>Full boost at</th><th>Rarity</th><th></th></tr>${s.alts.map((a) => mrow(Object.assign({ r: s.r, i: s.i }, a))).join("")}</table></div></div>`,
    )
    .join("")}`;
  byId("mus").innerHTML = boardsHTML + slotsHTML;
}
document.addEventListener(
  "toggle",
  async (e) => {
    if (!LAST) return;
    if (e.target.id === "altBox" && e.target.open) {
      byId("alts").innerHTML = '<p class="hint">Working out…</p>';
      await new Promise((r) => setTimeout(r, 10));
      byId("alts").innerHTML = altsHTML();
    }
    if (e.target.id === "musBox" && e.target.open) museumHtml();
  },
  true,
);
document.addEventListener("click", async (e) => {
  if (!LAST) return;
  const L = LAST;
  const sc = e.target.closest("[data-showcol]");
  if (sc && LAST) {
    const k = sc.dataset.showcol;
    pageState[k] = pageState[k] === false;
    save();
    showResult();
    return;
  }
  const sl = e.target.closest("[data-sel]");
  if (sl) {
    L.sel = sl.dataset.sel;
    showResult();
    return;
  }
  const bd = e.target.closest("[data-board]");
  if (bd) {
    curBuild().museumBoard = clone(L.boards[+bd.dataset.board].board);
    curBuild().mus = "custom";
    showResult();
    byId("musBox").open = true;
    ptToast("Board swapped in");
    return;
  }
  const sw = e.target.closest("[data-swap]");
  if (sw) {
    const [r, i, m, u] = JSON.parse(sw.dataset.swap);
    const st = curBuild();
    st.museumBoard = clone(st.museumBoard || {});
    st.museumBoard[r] = (st.museumBoard[r] || []).slice();
    st.museumBoard[r][i] = { m, u };
    st.mus = "custom";
    showResult();
    byId("musBox").open = true;
    ptToast(`${m === "Any" ? `Any ${r} (${u})` : m} in ${r} ${i + 1}`);
    return;
  }
  const sh = e.target.closest("[data-shot]");
  if (sh) {
    sh.disabled = true;
    try {
      await saveShot(sh.dataset.shot);
    } finally {
      sh.disabled = false;
    }
    return;
  }
  const ub = e.target.closest("[data-usebuild]");
  if (ub) {
    const st = ub.dataset.usebuild === "B" ? L.B.st : curBuild();
    previewUse(st, ub.dataset.usebuild === "B" ? "both" : "always");
    return;
  }
  if (e.target.closest("#useApply")) {
    const st = L.pending;
    L.A.use(st.st, { museum: true, runes: true, buffs: buffSet(st.scn) });
    const t = L.A.totals(),
      t2 = L.A.evalBuild(
        st.st,
        currentConfig(),
        st.scn === "both" ? buffSet("both").b : null,
        st.scn === "both"
          ? { n: buffSet("both").n, pots: buffSet("both").pots, cons: buffSet("both").cons }
          : null,
      );
    const ok = ["Luck", "Capacity", "Dig Strength"].every(
      (k) => Math.abs((t[k] || 0) - (t2[k] || 0)) < 1e-6 * Math.max(1, Math.abs(t2[k] || 0)),
    );
    ptToast(ok ? "Loaded into My setup: same stats as shown here" : "Loaded into My setup");
    byId("usePrev").innerHTML = "";
    return;
  }
  if (e.target.closest("#useSheet") || e.target.closest("#toSheet")) {
    const st = e.target.closest("#useSheet") ? L.pending.st : curBuild();
    try {
      parentWin.ptCallTool("builds", "ptAddBuildText", sheetText(st));
      ptToast("Saved to Build sheets");
    } catch (err) {
      ptToast("Couldn't reach Build sheets");
    }
    byId("usePrev").innerHTML = "";
    return;
  }
  if (e.target.closest("#useCancel")) {
    byId("usePrev").innerHTML = "";
    return;
  }
  if (e.target.closest("#toRoute")) {
    try {
      parentWin.ptSendMuseum("route", curBuild().museumBoard);
    } catch (err) {
      ptToast("Couldn't reach Museum farm route");
    }
    return;
  }
  if (e.target.closest("#cpMus")) {
    ptCopyText(parentWin.ptMuseumText(curBuild().museumBoard)).then((ok) =>
      ptToast(ok ? "Copied the museum as text" : "Couldn't copy here"),
    );
    return;
  }
  if (e.target.closest("#toPlanner")) {
    const bd = curBuild().museumBoard || {},
      nm = ownName() || "Build advisor";
    try {
      parentWin.ptSaveLoadout(nm, bd);
      parentWin.ptSendMuseum("planner", bd, nm);
      ptToast(`Opened in Museum planner (also saved as “${nm}”)`);
    } catch (err) {
      ptToast("Couldn't reach Museum planner");
    }
    return;
  }
  if (e.target.closest("#toCheck")) {
    const st = curBuild();
    const need = Object.values(st.slots || {}).filter((x) => x && x.n && !owns(x.n));
    if (!need.length) {
      ptToast("Nothing to craft: you own every piece");
      return;
    }
    try {
      need.forEach((x) => parentWin.ptCallTool("checklist", "addGoal", x.n, x.l === "6" ? 2 : 1));
      parentWin.show("bestbuild");
      ptToast(`Added ${need.length} piece${need.length > 1 ? "s" : ""} to the Crafting checklist`);
    } catch (err) {
      ptToast("Couldn't reach the Crafting checklist");
    }
    return;
  }
});
// ---- a picture of one build, to share: what it's for, its stats, every part, its runes and how to run it ----
// (only that build: nothing about what you own or wear now). The name is taken when the search runs, not from the form as it is now.
function shotName(fns) {
  const g = GOALS.find((x) => x[0] === pageState.goal),
    dr = pageState.goal === "dredge";
  if (pageState.goal === "modifier")
    return {
      title: enchantHunt() ? pageState.mod + " build" : "Modifier Boost build",
      sub: [fns.m && fns.m.n, fns.Z && !fns.useBest && highestArea(fns) === null && "in " + fns.Z]
        .filter(Boolean)
        .join(" "),
      pk: pickedSet(),
      set: buffSet("both"),
      some: someNames(),
      state: Object.fromEntries(buffRows().map((r) => [r.k, buffState(r.k)])),
    };
  const sub = dr
    ? (fns.DR || []).map((d) => `${formatNumber(d.c, 0)}× ${d.m.n}`).join(", ")
    : [fns.m && fns.m.n, fns.Z && !fns.useBest && highestArea(fns) === null && "in " + fns.Z]
        .filter(Boolean)
        .join(" ");
  return {
    title:
      (g ? g[1] : "Best") +
      (dr ? (pageState.drMode === "capped" ? ", capped" : ", uncapped") : "") +
      (pageState.goal === "luckcap" ? " " + formatNumber(pageState.capLuck, 0) : "") +
      " build",
    sub,
    pk: pickedSet(),
    set: buffSet("both"),
    some: someNames(),
    state: Object.fromEntries(buffRows().map((r) => [r.k, buffState(r.k)])),
  };
}
// the stats a picture can show, in its order: [name, shown unless you change it]. S.shotSt keeps your own picks, for every build
const SHOT_MAIN = [
  "Luck",
  "Capacity",
  "Dig Strength",
  "Dig Speed",
  "Shake Strength",
  "Shake Speed",
  "Size Boost",
  "Modifier Boost",
  "Sell Boost",
];
const SHOT_DIGS = "Digs and shakes per pan",
  SHOT_PANS_PER_MIN = "Pans per minute",
  SHOT_GOAL = "Goal score";
const shotList = () => {
  const ex = extraStats();
  return [[SHOT_GOAL, true]].concat(
    ex.map((k) => [k, true]),
    SHOT_MAIN.map((k) => [k, true]),
    ["Walk Speed", "Inventory Size", "Toughness", "Jump Power"]
      .filter((k) => !ex.includes(k))
      .map((k) => [k, false]),
    [
      [SHOT_DIGS, true],
      [SHOT_PANS_PER_MIN, true],
    ],
  );
};
const shotShows = ([k, def]) => {
  const v = (pageState.shotSt || {})[k];
  return v == null ? def : v;
};
let shotPickOpen = false;
const shotPickHTML = () =>
  `<span class="lab">Stats in the picture</span>${shotList()
    .map(
      (x) =>
        `<button type="button" class="chip" data-shotst="${escapeHtml(x[0])}" aria-pressed="${shotShows(x)}">${escapeHtml(x[0])}</button>`,
    )
    .join(
      "",
    )}${shotList().some((x) => shotShows(x) !== x[1]) ? '<button type="button" class="lnk" data-shotreset>Reset</button>' : ""}`;
const drawShotPick = () => {
  const b = byId("shotPick");
  if (b) {
    b.hidden = !shotPickOpen;
    b.innerHTML = shotPickHTML();
  }
  document
    .querySelectorAll("[data-shotpick]")
    .forEach((x) => x.setAttribute("aria-expanded", String(shotPickOpen)));
};
document.addEventListener("click", (e) => {
  if (e.target.closest("[data-shotpick]")) {
    shotPickOpen = !shotPickOpen;
    drawShotPick();
    return;
  }
  const r = e.target.closest("[data-shotreset]"),
    c = e.target.closest("[data-shotst]");
  if (!r && !c) return;
  if (r) delete pageState.shotSt;
  else {
    const k = c.dataset.shotst,
      x = shotList().find((y) => y[0] === k),
      v = !shotShows(x);
    pageState.shotSt = Object.assign({}, pageState.shotSt, { [k]: v });
    if (v === x[1]) delete pageState.shotSt[k];
  }
  save();
  drawShotPick();
  // the chips were drawn again: keep the keyboard where it was
  const f = c
    ? [...document.querySelectorAll("[data-shotst]")].find((b) => b.dataset.shotst === c.dataset.shotst)
    : document.querySelector("[data-shotst]");
  if (f) f.focus({ preventScroll: true });
});
function shotHTML(st, c, both) {
  const L = LAST,
    fns = L.fns,
    n = numbers(L.A, st, c, fns, both);
  const tile = (k, v, cls) =>
    `<div${cls ? ` class="${cls}"` : ""}><span class="lab"${statKey(k) ? ` style="color:${statVar(k)}"` : ""}>${escapeHtml(k)}</span><b>${v}</b></div>`;
  const tiles = shotList()
    .filter(shotShows)
    .map(([k]) =>
      k === SHOT_GOAL
        ? tile(fns.g.lab, fns.g.fmt(n.v), "main")
        : k === SHOT_DIGS
          ? tile(k, `${digsTxt(n.digs)} / ${n.shakes}`)
          : k === SHOT_PANS_PER_MIN
            ? tile(k, formatNumber(n.perMin, 2))
            : tile(k, formatStatValue(k, n.t[k])),
    );
  const runes = st.advRunes || st.runes || [];
  return `${tiles.length ? `<div class="shstats">${tiles.join("")}</div>` : ""}
    ${ptBuildCards(st, L.cw, { skip: false, rings: c.ringSlots, stats: usefulOf(), note: rollNote(st, c), noteHead: ROLL_HEAD })}
    ${runes.length ? `<h3 class="sec">Runes</h3><div class="shrunes">${runes.map((r) => `<span>${ptBkPic(ptBkIC("Rune", r), r)}${escapeHtml(r)}</span>`).join("")}</div>` : ""}
    ${shotCons(st, c, both)}
    ${checklistHTML(st, c, true)}`;
}
// the consumables and boosts a build's numbers count on: on (counted), idle (picked by the advisor, but no help for the goal)
// and some (set to Sometimes, so not in these numbers)
function consumablesOf(st, c, both) {
  const L = LAST,
    SH = L.shot,
    bs = both ? SH.set : { b: st.b || {}, n: st.n || {}, pots: st.pots || [], cons: st.cons || [] };
  const picked = new Set(),
    PK = SH.pk;
  PK.b.forEach((k) => picked.add(buffName(k)));
  PK.pots.concat(PK.cons).forEach((n) => picked.add(n));
  const helps = new Set(picked.size ? consGains(L.A, st, c, L.fns, PK).map((u) => u.n) : []);
  const every = BUFF_BOOSTS.map(([k, n, fx]) => ({ k, n, fx })).concat(
    potList().map(([n, fx]) => ({ k: "pot:" + n, n, fx })),
    consumableList.map((x) => ({ k: "cons:" + x.n, n: x.n, fx: x.fx })),
  );
  const isOn = (x) =>
    x.k === "friendTotem"
      ? !!bs.n && bs.n.friendTotem >= 0
      : x.k.startsWith("pot:")
        ? bs.pots.includes(x.n)
        : x.k.startsWith("cons:")
          ? bs.cons.includes(x.n)
          : bs.b[x.k];
  const all = every.filter(isOn);
  const use = (x) =>
    !picked.has(x.n) || SH.state[x.k] === "always" || (both && SH.state[x.k] === "some") || helps.has(x.n);
  return {
    on: all.filter(use),
    idle: all.filter((x) => !use(x)),
    some: both ? [] : every.filter((x) => SH.state[x.k] === "some" && !isOn(x) && !hurtingBoosts.has(x.k)),
  };
}
// a boost's effect as text: stat names take their colour
function effectText(t) {
  // stat names start with a capital and take their colour; in "Dig and Shake Strength" Dig does too
  const ttl = (w) => w.replace(/\b[a-z]/g, (c) => c.toUpperCase()),
    col = (k, w) => `<span style="color:${statVar(k)}">${w}</span>`;
  return escapeHtml(String(t).replace(/ *\([^()]*\)$/, "")).replace(
    /\b(dig|shake) (and|&amp;) (dig|shake) (strength|speed)\b|\b(luck|capacity|(?:size|sell|modifier) boost|(?:dig|shake) (?:strength|speed)|walk ?speed|jump power|inventory size)\b/gi,
    (w, a, and, b, k) =>
      a ? `${col(a + " " + k, ttl(a))} ${and} ${col(b + " " + k, ttl(b + " " + k))}` : col(w, ttl(w)),
  );
}
// the runes and boosts of a build on the page, each with Skip like the gear (Don't have on a rune of the build you own)
function boostsHTML(st, c, o = {}) {
  const L = LAST,
    goal = L.fns.g,
    v0 = goal.val(L.A.evalBuild(st, c), st);
  const gain = (g) =>
    g > 0.0005
      ? `<small class="pos">${percentText(g * 100)} for this goal</small>`
      : '<small class="hint">No help for this goal</small>';
  const card = (lab, kind, n, fx, g, sk) =>
    `<div class="bk boost"><div class="ic">${ptBkPic(ptBkIC(kind, n), n)}</div><div><span class="lab">${lab}</span><b>${escapeHtml(n)}</b>${fx ? `<small>${effectText(fx)}</small>` : ""}${g == null ? "" : gain(g)}${sk}</div></div>`;
  const runes = st.advRunes || [],
    kept = !!(pageState.gear && (pageState.locks || {}).runes);
  const RB = Object.fromEntries((extraData.runes || []).map((r) => [r.n, r.d])),
    RW = Object.fromEntries((extraData.runes || []).map((r) => [r.n, r.where]));
  const rGain = (i) => {
    const s2 = L.A.withRunes(
      st,
      runes.filter((_, j) => j !== i),
    );
    const v = goal.val(L.A.evalBuild(s2, c), s2);
    return v0 > 0 ? v0 / Math.max(1e-300, v) - 1 : 0;
  };
  const rs = runes
    .map((r, i) => [r, rGain(i)])
    .sort((a, b) => b[1] - a[1])
    .map(([r, g]) =>
      card(RW[r] ? "Rune · " + escapeHtml(RW[r]) : "Rune", "Rune", r, RB[r], g, o.skip && !kept ? (o.unown ? ptUnownBtn : ptSkipBtn)("item", r) : ""),
    )
    .join("");
  const noRune =
    !c.runeSlots
        ? "You have no rune slots."
        : !(c.runes || []).length
          ? "No runes to pick from. Mark the ones you have in What I have."
          : "No rune you can use helps this goal.";
  let h = `<h3 class="sec">Runes</h3>${rs ? `<div class="bgrid2 runerow" style="--n:${runes.length}">${rs}</div>` : `<p class="hint">${noRune}</p>`}${rs && !kept && (c.runes || []).length > runes.length && runes.length < (c.runeSlots || 0) ? `<p class="hint">Nothing else helps this goal, so any rune can go in the other ${c.runeSlots - runes.length === 1 ? "slot" : c.runeSlots - runes.length + " slots"}.</p>` : ""}`;
  if (pageState.showCons === false) return h;
  const C = consumablesOf(st, c, false),
    gs = Object.fromEntries(
      consGains(L.A, st, c, L.fns, {
        b: C.on.filter((x) => !/^(pot|cons):|^friendTotem$/.test(x.k)).map((x) => x.k),
        pots: C.on.filter((x) => x.k.startsWith("pot:")).map((x) => x.n),
        cons: C.on.filter((x) => x.k.startsWith("cons:")).map((x) => x.n),
      }).map((u) => [u.n, u.g]),
    );
  const sk = (x) => (o.skip ? ptSkipBtn("item", x.n) : "");
  const on = C.on
    .slice()
    .sort((a, b) => (gs[b.n] || 0) - (gs[a.n] || 0))
    .map((x) =>
      card("In these stats", "Consumable", x.n, x.fx, x.k === "friendTotem" ? null : gs[x.n] || 0, sk(x)),
    )
    .join("");
  const so = C.some.map((x) => card("When you have it", "Consumable", x.n, x.fx, null, sk(x))).join("");
  const none =
    pageState.pick && !on
      ? C.idle.length
        ? "None of the consumables you ticked helps this goal."
        : pageState.budget === "all"
          ? "Tick at least one kind of consumable for the advisor to pick from."
          : "You don't own any of the consumables you ticked (mark them in What I have)."
      : !on && !so
        ? "None: these stats are without potions, totems or events."
        : "";
  h += `<h3 class="sec">Potions, totems and boosts</h3>${on || so ? `<div class="bgrid2">${on}${so}</div>` : ""}${none ? `<p class="hint">${none}</p>` : ""}${so ? '<p class="hint">“When you have it” boosts are set to Sometimes, so the main stats don\'t count them.</p>' : ""}${hurtingBoosts.size ? `<p class="hint">Left out, because they make this goal worse: ${escapeHtml([...hurtingBoosts].map((k) => (k.startsWith("pot:") || k.startsWith("cons:") ? k.replace(/^\w+:/, "") : buffName(k))).join(", "))}</p>` : ""}${C.idle.length ? `<p class="hint">Also counted, but no help for this goal: ${escapeHtml(C.idle.map((x) => x.n).join(", "))}</p>` : ""}${o.skip ? '<p><button type="button" class="lnk" data-toboosts>Change which boosts count</button></p>' : ""}`;
  return h;
}
function shotCons(st, c, both) {
  const L = LAST,
    { on, idle: idl } = consumablesOf(st, c, both),
    idle = idl.map((x) => x.n);
  const item = (x) => {
    const ic = ptBkIC("Consumable", x.n);
    return `<div>${ic ? `<img src="${ic}" alt="">` : '<span class="noimg" aria-hidden="true"></span>'}<span><b>${escapeHtml(x.n)}</b>${x.fx ? `<small>${effectText(x.fx)}</small>` : ""}</span></div>`;
  };
  const some = !both && L.some ? L.shot.some : [];
  return `<h3 class="sec">Consumables and boosts</h3>${on.length ? `<div class="shcons">${on.map(item).join("")}</div>` : '<p class="hint">None: these numbers are without potions, totems or events.</p>'}${idle.length ? `<p class="hint">Also counted in the stats, but no help for this goal: ${escapeHtml(idle.join(", "))}</p>` : ""}${some.length ? `<p class="hint">Not in these numbers, but use when you have them: ${escapeHtml(some.join(", "))}</p>` : ""}`;
}
// your own name for the build: one per goal, used for the picture, the build sheet and the museum planner. Empty: named after the goal
const ownName = () => ((pageState.names || {})[LAST.goal] || "").trim();
const buildName = () => ownName() || LAST.shot.title;
document.addEventListener("input", (e) => {
  if (e.target.id !== "bName" || !LAST) return;
  pageState.names = Object.assign({}, pageState.names, { [LAST.goal]: e.target.value });
  if (!e.target.value.trim()) delete pageState.names[LAST.goal];
  save();
});
async function saveShot(which) {
  const L = LAST,
    B = which === "B";
  const box = document.createElement("section");
  box.className = "card shot";
  box.innerHTML = shotHTML(B ? L.B.st : curBuild(), B ? L.cB : currentConfig(), B);
  // stat names on museum minerals take their stat colour
  box.querySelectorAll(".pt-mls .pt-ml").forEach((x) => {
    const t = x.firstChild,
      k = t && t.nodeType === 3 ? t.textContent.trim() : "";
    if (!statKey(k)) return;
    const s = document.createElement("span");
    s.style.color = statVar(k);
    s.textContent = k;
    t.replaceWith(s, " ");
  });
  await ptExportSave(buildName(), { els: box, subtitle: L.shot.sub });
}
// what loading changes in My setup, before it does
function previewUse(st, scn) {
  const L = LAST,
    now = L.nowSt;
  const ch = diffParts(now, st)
    .map((p) => p.txt())
    .slice(0, 30);
  const bs = buffSet(scn),
    on = buffRows()
      .filter((r) =>
        r.k.startsWith("pot:")
          ? bs.pots.includes(r.n)
          : r.k.startsWith("cons:")
            ? bs.cons.includes(r.n)
            : r.k === "friendTotem"
              ? bs.n.friendTotem >= 0
              : bs.b[r.k],
      )
      .map((r) => r.n);
  L.pending = { st, scn };
  byId("usePrev").innerHTML =
    `<div class="advprev"><b>Loading changes My setup:</b><ul>${ch.map((x) => `<li>${escapeHtml(x)}</li>`).join("") || "<li>Nothing in the gear</li>"}<li>Boosts set to: ${escapeHtml(on.join(", ") || "none")}</li></ul><div class="acts"><button type="button" class="btn pri" id="useApply">Apply to My setup</button><button type="button" class="btn" id="useSheet">Save as a build sheet instead</button><button type="button" class="btn" id="useCancel">Cancel</button></div></div>`;
  byId("usePrev").scrollIntoView({ block: "nearest" });
}
function sheetText(st) {
  const L = LAST;
  let txt = L.cw.ptBuildTextOf(st);
  const g = GOALS.find((x) => x[0] === pageState.goal);
  if (ownName()) txt = txt.replace(/^Title:[^\n]*/, () => "Title: " + ownName());
  return txt.replace(
    /^(Title:[^\n]*\n)/,
    (t) =>
      `${t}Subtitle: Build advisor: ${g ? g[1] : ""}${L.fns.m ? ", " + L.fns.m.n : ""}${L.fns.Z && !L.fns.useBest && L.highest == null ? " in " + L.fns.Z : ""}\n`,
  );
}
// the "Don't have" list: shown under the build, each one can be taken off again
function unownBar() {
  const u = pageState.unown || [];
  if (!u.length)
    return LAST && LAST.sel === "owned"
      ? "<p class=\"hint\">Something here you don't actually have? Press <b>Don't have</b> on it and the next best build you own is found.</p>"
      : "";
  return `<div class="skipbar"><span class="lab">Don't have</span>${u.map((x) => `<button type="button" class="chip" data-reown="${escapeHtml(x)}" title="I have it after all">${escapeHtml(x.slice(x.indexOf("|") + 1))} ×</button>`).join("")}<button type="button" class="lnk" data-reown="*">Clear</button></div>`;
}
document.addEventListener(
  "click",
  (e) => {
    const u = e.target.closest("[data-bunown]");
    if (u) {
      e.preventDefault();
      e.stopPropagation();
      pageState.unown = [...new Set((pageState.unown || []).concat([u.dataset.bunown]))];
      save();
      if (LAST) LAST.keepSel = "owned";
      rerunHere();
      return;
    }
    const r = e.target.closest("[data-reown]");
    if (r) {
      pageState.unown =
        r.dataset.reown === "*" ? [] : (pageState.unown || []).filter((x) => x !== r.dataset.reown);
      save();
      if (LAST) LAST.keepSel = LAST.sel;
      rerunHere();
    }
  },
  true,
);
// a skipped part reruns the search
const drawSkips = () => {
  const b = byId("skipBar");
  if (b) b.innerHTML = ptSkipBar();
};
drawSkips();
document.addEventListener("pt-skips", (e) => {
  drawSkips();
  drawForm();
  if (e.detail && e.detail.rerun && LAST && !byId("run").disabled) {
    LAST.keepSel = LAST.sel;
    rerunHere();
  }
});
// from the result to the boosts step (only All options has it)
document.addEventListener("click", (e) => {
  if (!e.target.closest("[data-toboosts]")) return;
  const sec = byId("buffs").closest("section.step");
  pageState.simple = false;
  pageState.fold = pageState.fold || [];
  pageState.fold[STEPS().indexOf(sec)] = false;
  save();
  drawForm();
  drawFolds();
  if (LAST) showResult();
  sec.scrollIntoView({ block: "start" });
});

// the picked consumables that help: the goal with each one taken off, best first
function consGains(A, st, c, fns, PK = pickedSet()) {
  const v0 = fns.g.val(A.evalBuild(st, c), st),
    out = [];
  if (!(v0 > 0)) return out;
  const test = (n, mod) => {
    const s2 = JSON.parse(JSON.stringify(st));
    mod(s2);
    const v = fns.g.val(A.evalBuild(s2, c), s2);
    const g = v0 / Math.max(1e-300, v) - 1;
    if (g > 0.001) out.push({ n, g });
  };
  PK.b.forEach((k) =>
    test((BUFF_BOOSTS.find((x) => x[0] === k) || [])[1], (s2) => {
      s2.b = Object.assign({}, s2.b, { [k]: false });
    }),
  );
  PK.pots.forEach((p) =>
    test(p, (s2) => {
      s2.pots = (s2.pots || []).filter((x) => x !== p);
    }),
  );
  PK.cons.forEach((p) =>
    test(p, (s2) => {
      s2.cons = (s2.cons || []).filter((x) => x !== p);
    }),
  );
  return out.sort((a, b) => b.g - a.g);
}

document.addEventListener("click", (e) => {
  if (e.target.closest("[data-towhy]")) {
    const w = byId("whyBox");
    if (w) w.scrollIntoView({ block: "start", behavior: "smooth" });
  }
});

// ---- compare other builds for this goal ----
// build sheets (yours, or someone else's share link) scored the same way as the advisor's build: same goal, zone, boosts and runes,
// with only the pan, shovel, enchants, trinket, equipment and museum taken from the sheet
const compare = { open: false, list: [] };
try {
  const s = JSON.parse(localStorage.getItem("pt-advcmp") || "null");
  if (s && Array.isArray(s.list)) compare.list = s.list.filter((x) => x && x.st).slice(0, 8);
  if (s && s.pending) compare.pending = s.pending;
} catch (e) {}
const saveCompare = () => {
  try {
    localStorage.setItem(
      "pt-advcmp",
      JSON.stringify({ list: compare.list, pending: compare.pending || null }),
    );
  } catch (e) {}
};
let compareBuilds = [];
async function compareSheets() {
  try {
    const bw = await window.parent.ptBuildsWin();
    compareBuilds = bw && bw.ptBuildsList ? bw.ptBuildsList() : [];
  } catch (e) {
    compareBuilds = [];
  }
}
function compareState(A, c, g) {
  const s = Object.assign(A.base(c), {
    pan: g.pan || "",
    panEn: g.panEn || "",
    shovel: g.shovel || "",
    shEn: g.shEn || "",
    trinket: g.trinket || "",
    slots: clone(g.slots || {}),
    mus: "custom",
    museumBoard: clone(g.museumBoard || {}),
  });
  // the advisor's runes too (and what they switch on), so only gear and museum differ
  const ref = curBuild();
  if (ref) {
    s.runes = clone(ref.runes || []);
    if (ref.advRunes) s.advRunes = clone(ref.advRunes);
    s.b = Object.assign({}, s.b);
    ["sun", "solo", "purity", "vet"].forEach((k) => (s.b[k] = !!(ref.b && ref.b[k])));
  }
  return s;
}
async function drawCompare() {
  const el = byId("cmp");
  if (!el || !LAST) return;
  await compareSheets();
  const L = LAST,
    A = L.A,
    fns = L.fns,
    c = currentConfig();
  // sheets added from here are read again each time, so edits to them show up; a sheet written from here is added once it has gear
  try {
    const bw = await window.parent.ptBuildsWin();
    const has = (g) => g && (g.pan || g.shovel || Object.values(g.slots || {}).some((v) => v && v.n));
    compare.list.forEach((x) => {
      if (x.src) {
        const g = bw.ptCalcStateAny(x.src);
        if (g) {
          x.st = g;
          const nm = (compareBuilds.find((b) => b.id === x.src) || {}).name;
          if (nm) x.name = nm;
        }
      }
    });
    if (compare.pending) {
      const g = bw.ptCalcStateAny(compare.pending);
      if (!g) compare.pending = null;
      else if (has(g)) {
        compare.list = compare.list.filter((x) => x.src !== compare.pending);
        compare.list.push({
          name: (compareBuilds.find((b) => b.id === compare.pending) || {}).name || "My build",
          st: g,
          src: compare.pending,
        });
        compare.pending = null;
        compare.open = true;
        const bx = byId("cmpBox");
        if (bx) bx.open = true;
      }
    }
    saveCompare();
  } catch (e) {}
  const rows = [{ name: "Advisor's build", st: curBuild(), me: true }];
  if (L.nowSt) rows.push({ name: "My setup now", st: L.nowSt });
  compare.list.forEach((x, i) => rows.push({ name: x.name, st: compareState(A, c, x.st), i }));
  const N = rows.map((r) => {
    try {
      return numbers(A, r.st, c, fns, false);
    } catch (e) {
      return null;
    }
  });
  const base = N[0] ? N[0].v : 0;
  const stats = [...new Set((GOAL_STATS[pageState.goal] || usefulOf()).concat(["Luck", "Capacity"]))].slice(
    0,
    5,
  );
  const best = N.reduce((b, n, i) => (n && (b < 0 || n.v > N[b].v) ? i : b), -1);
  el.innerHTML = `<p class="hint">Add your own build sheets, or paste a share link someone sent you. Each one is scored for <b>${escapeHtml(fns.g.lab)}</b> with the same zone, boosts and runes as the advisor's build, so only the gear and museum differ.</p>
    <div class="cmpadd"><select id="cmpSel" aria-label="Add one of your build sheets"><option value="">Add one of your build sheets…</option>${compareBuilds.map((b) => `<option value="${escapeHtml(b.id)}">${escapeHtml(b.name)}</option>`).join("")}</select>
    <input type="text" id="cmpLink" placeholder="…or paste a share link" aria-label="Share link of a build" autocomplete="off"><button type="button" class="btn" id="cmpGo">Add</button><button type="button" class="btn" id="cmpNew" title="Opens a blank build sheet. Fill in the gear, then come back here and it's in the table">Write a new build</button></div>
    ${compare.pending ? `<p class="hint">Your new build sheet shows up here once it has a pan, shovel or equipment. <button type="button" class="lnk" id="cmpOpen">Open it</button></p>` : ""}
    <div class="tw"><table class="advt cmpt"><thead><tr><th>Build</th><th>${escapeHtml(fns.g.lab)}</th><th>Compared</th>${stats.map((k) => `<th>${escapeHtml(k)}</th>`).join("")}<th>Digs / shakes</th><th></th></tr></thead><tbody>${rows
      .map((r, i) => {
        const n = N[i];
        if (!n)
          return `<tr><td>${escapeHtml(r.name)}</td><td colspan="${stats.length + 4}" class="neg">Couldn't score this build</td></tr>`;
        const p = percentChange(n.v, base);
        return `<tr${i === best ? ' class="win"' : ""}><td><b>${escapeHtml(r.name)}</b>${i === best ? ' <span class="tag">Best</span>' : ""}</td><td><b>${fns.g.fmt(n.v)}</b></td><td>${r.me ? "-" : `<span class="${p > 0.05 ? "pos" : p < -0.05 ? "neg" : ""}">${percentText(p)}</span>`}</td>${stats.map((k) => `<td>${formatStatValue(k, n.t[k])}</td>`).join("")}<td>${digsTxt(n.digs)} / ${n.shakes}</td><td>${r.i != null ? `<button type="button" class="x" data-cmprm="${r.i}" aria-label="Remove ${escapeHtml(r.name)}" title="Remove">×</button>` : ""}</td></tr>`;
      })
      .join("")}</tbody></table></div>
    <p class="hint">"Compared" is against the advisor's build. A build sheet's "Any" slots count as empty.</p>`;
  const toSheets = () => {
    try {
      window.parent.show("builds");
    } catch (err) {}
  };
  byId("cmpNew").onclick = async () => {
    let id = null;
    try {
      const bw = await window.parent.ptBuildsWin();
      id = bw.ptNewBlankBuild("My build");
    } catch (err) {}
    if (!id) {
      ptToast("Couldn't open Build sheets");
      return;
    }
    compare.pending = id;
    saveCompare();
    toSheets();
  };
  if (byId("cmpOpen"))
    byId("cmpOpen").onclick = async () => {
      try {
        const bw = await window.parent.ptBuildsWin();
        bw.ptOpenBuild && bw.ptOpenBuild(compare.pending);
      } catch (err) {}
      toSheets();
    };
  byId("cmpSel").onchange = async (e) => {
    const id = e.target.value;
    if (!id) return;
    let st = null;
    try {
      const bw = await window.parent.ptBuildsWin();
      st = bw.ptCalcStateAny(id);
    } catch (err) {}
    if (!st) {
      ptToast("Couldn't load that build");
      return;
    }
    compare.list.push({ name: (compareBuilds.find((b) => b.id === id) || {}).name || "Build", st, src: id });
    saveCompare();
    drawCompare();
  };
  const add = async () => {
    const s = byId("cmpLink").value.trim();
    if (!s) {
      ptToast("Paste a share link first");
      return;
    }
    let r = null;
    try {
      const bw = await window.parent.ptBuildsWin();
      r = await bw.ptCalcStateFromShare(s);
    } catch (err) {}
    if (!r) {
      ptToast("That doesn't look like a build share link");
      return;
    }
    compare.list.push(r);
    saveCompare();
    drawCompare();
  };
  byId("cmpGo").onclick = add;
  byId("cmpLink").onkeydown = (e) => {
    if (e.key === "Enter") add();
  };
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-cmprm]");
  if (!b) return;
  compare.list.splice(+b.dataset.cmprm, 1);
  saveCompare();
  drawCompare();
});
document.addEventListener(
  "toggle",
  (e) => {
    if (e.target.id === "cmpBox") compare.open = e.target.open;
  },
  true,
);
// back from Build sheets: pick up the new or edited build
{
  const r0 = window.ptRefresh;
  window.ptRefresh = () => {
    if (r0) r0();
    if (LAST && byId("cmp")) drawCompare();
  };
}

// ---- parts that give the same boost: "pick x from y" ----
// a swap counts as the same boost when the goal and every stat it uses come out exactly the same, and no rule is missed.
// Slots whose same-boost options overlap are one group: pick as many as the build has slots for, from all of them
let PICKS = null;
function pickGroups(st, c) {
  const L = LAST,
    A = L.A,
    sf = (t, s) => safeLog(L.fns.g.val(t, s));
  const KS = [...new Set(usefulOf().concat(GOAL_STATS[pageState.goal] || []))];
  const same = (a, b) =>
    KS.every((k) => Math.abs((+a[k] || 0) - (+b[k] || 0)) <= 1e-6 * Math.max(1, Math.abs(+b[k] || 0)));
  const merge = (items) => {
    const G = [];
    items.forEach((it) => {
      const hit = G.filter((g) => [...it.cands].some((x) => g.cands.has(x)));
      const g = { n: it.n, cands: new Set(it.cands) };
      hit.forEach((h) => {
        g.n += h.n;
        h.cands.forEach((x) => g.cands.add(x));
        G.splice(G.indexOf(h), 1);
      });
      G.push(g);
    });
    return G.filter((g) => g.cands.size > g.n);
  };
  const out = [];
  // gear and equipment
  const rk = A.rankParts(st, c, sf, 12),
    tot0 = rk.tot;
  const anyP = st.anyParts || {};
  const tied = (p) =>
    p.alts
      .filter(
        (a) => Math.abs(a.d) < 1e-9 && !(a.fails || []).length && a.label !== "Empty" && same(a.tot, tot0),
      )
      .map((a) => a.label.replace(/, yours$/, ""));
  const slotCount = (p) => {
    const v = st.slots[p.slotKey];
    if (!v || !v.n) return 1;
    return Object.values(st.slots).filter((x) => x && x.n === v.n && x.m === v.m).length;
  };
  const byPart = {};
  rk.parts.forEach((p) => {
    // parts already shown as "Any" aren't listed again
    if (anyP[p.key]) return;
    const tl = tied(p);
    if (!tl.length || p.cur === "Empty") return;
    (byPart[p.part] = byPart[p.part] || []).push({
      n: p.key.startsWith("slot:") ? slotCount(p) : 1,
      cands: new Set([p.cur, ...tl]),
    });
  });
  Object.entries(byPart).forEach(([part, items]) =>
    merge(items).forEach((g) =>
      out.push({ part: part === "Ring" ? "Rings" : part, n: g.n, cands: [...g.cands] }),
    ),
  );
  // museum displays
  const sw = A.museumSwaps(st, c, sf, 12),
    byR = {};
  const mlab = (x) => x.m + (x.u && x.u !== "None" ? ` (${x.u})` : "");
  sw.slots.forEach((s) => {
    if (!s.cur || s.cur.m === "Any") return;
    const tl = s.alts.filter((a) => a.m !== "Any" && Math.abs(a.d) < 1e-9 && same(a.tot, tot0)).map(mlab);
    if (!tl.length) return;
    (byR[s.r] = byR[s.r] || []).push({ n: 1, cands: new Set([mlab(s.cur), ...tl]) });
  });
  A.morder().forEach((r) =>
    (byR[r] ? merge(byR[r]) : []).forEach((g) =>
      out.push({ part: r + " museum", n: g.n, cands: [...g.cands] }),
    ),
  );
  return out;
}
// the same piece with different modifiers or mutations is one entry: "Rose Gold (Treasured or Entombed)"
const pickList = (cands) => {
  const M = new Map();
  cands.forEach((s) => {
    const m = s.match(/^(.*) \((.*)\)$/),
      k = m ? m[1] : s;
    if (!M.has(k)) M.set(k, []);
    if (m) M.get(k).push(m[2]);
    else M.get(k).push("");
  });
  return [...M].map(([k, v]) => {
    const u = v.filter(Boolean);
    return k + (u.length ? ` (${u.join(" or ")}${v.includes("") ? " or none" : ""})` : "");
  });
};
const pickText = (g) => {
  const L = pickList(g.cands);
  return L.length === 1
    ? L[0]
    : g.n === 1 && L.length === 2
      ? L.join(" or ")
      : `pick ${g.n} from ${L.join(", ")}`;
};
function picksFor(st, c) {
  const k = JSON.stringify([
    pageState.goal,
    pageState.capLuck,
    LAST.sel,
    st.pan,
    st.shovel,
    st.panEn,
    st.shEn,
    st.trinket,
    st.slots,
    st.museumBoard,
  ]);
  if (!PICKS || PICKS.k !== k) {
    let g = [];
    try {
      g = pickGroups(st, c);
    } catch (e) {}
    PICKS = { k, g };
  }
  return PICKS.g;
}
function drawPicks() {
  const el = byId("picks");
  if (!el || !LAST) return;
  const g = picksFor(curBuild(), currentConfig());
  el.innerHTML = g.length
    ? `<div class="advpick"><h3 class="sec">Same boost for this goal</h3><p class="hint">These give exactly the same stats for this goal, so use whichever you have.</p><ul>${g.map((x) => `<li><b>${escapeHtml(x.part)}:</b> ${escapeHtml(pickText(x))}</li>`).join("")}</ul></div>`
    : "";
}
// ---- copy as text: the build in plain words, to paste anywhere ----
function buildText() {
  const L = LAST,
    st = curBuild(),
    c = currentConfig(),
    n = numbers(L.A, st, c, L.fns, false),
    g = GOALS.find((x) => x[0] === pageState.goal);
  const it = (v) => {
    const ex = [v.m && v.m !== "None" ? v.m : "", v.l ? v.l + "★" : ""].filter(Boolean);
    return v.n + (ex.length ? " (" + ex.join(", ") + ")" : "");
  };
  const picks = picksFor(st, c),
    anyP = st.anyParts || {};
  const ttl = ownName() || L.shot.title,
    out = [
      ttl +
        (g && !ttl.toLowerCase().includes(g[1].toLowerCase()) ? " — " + g[1] : "") +
        (L.fns.m && !ttl.includes(L.fns.m.n) ? ", " + L.fns.m.n : ""),
    ];
  out.push(
    "Pan: " +
      [anyP.pan ? "Any" : st.pan, st.panEn].filter(Boolean).join(", ") +
      (st.trinket ? " | Trinket: " + st.trinket : ""),
  );
  out.push("Shovel: " + [anyP.shovel ? "Any" : st.shovel, st.shEn].filter(Boolean).join(", "));
  const sl = st.slots || {};
  if (sl.neck && sl.neck.n) out.push("Necklace: " + it(sl.neck));
  if (sl.charm && sl.charm.n) out.push("Charm: " + it(sl.charm));
  const rc = {};
  Object.keys(sl)
    .filter((k) => /^r\d/.test(k))
    .forEach((k) => {
      if (sl[k] && sl[k].n) {
        const s = it(sl[k]);
        rc[s] = (rc[s] || 0) + 1;
      }
    });
  if (Object.keys(rc).length)
    out.push(
      "Rings: " +
        Object.entries(rc)
          .map(([s, k]) => (k > 1 ? k + "× " : "") + s)
          .join(", "),
    );
  const runes = st.advRunes || st.runes || [];
  if (runes.length) out.push("Runes: " + runes.join(", "));
  const mb = st.museumBoard || {},
    rows = L.A.morder().filter((r) => (mb[r] || []).some((x) => x && x.m && x.m !== "Any"));
  if (rows.length) {
    out.push("Museum:");
    rows.forEach((r) =>
      out.push(
        `  ${r}: ${(mb[r] || [])
          .filter((x) => x && x.m && x.m !== "Any")
          .map((x) => x.m + (x.u && x.u !== "None" ? ` (${x.u})` : ""))
          .join(", ")}`,
      ),
    );
  }
  if (picks.length) {
    out.push("Same boost, use whichever you have:");
    picks.forEach((x) => out.push(`  ${x.part}: ${pickText(x)}`));
  }
  const MAIN = [...new Set((GOAL_STATS[pageState.goal] || []).concat(["Luck", "Capacity"]))].slice(0, 6);
  out.push(
    "Stats: " +
      MAIN.map((k) => k + " " + String(formatStatValue(k, n.t[k])).replace(/<[^>]*>/g, "")).join(" · "),
  );
  out.push(L.fns.g.lab + ": " + String(L.fns.g.fmt(n.v)).replace(/<[^>]*>/g, ""));
  out.push("Made with the Build advisor: https://lcoastal.github.io/#bestbuild");
  return out.join("\n");
}
document.addEventListener("click", async (e) => {
  if (!e.target.closest("#copyTxt") || !LAST) return;
  let ok = false;
  try {
    ok = await ptCopyText(buildText());
  } catch (err) {}
  ptToast(ok ? "Build copied as text" : "Couldn't copy, your browser blocked it");
});

// a build that fills the pan in one dig with almost nothing to spare: a slightly bigger pan (another pan enchant, a museum swap,
// Sun Blessing at full) and it takes two. Warn below 2% spare, and say how much more Dig Strength gives a safe margin (5%)
function thinTap(A, st, c, fns) {
  if (pageState.goal === "treasure") return "";
  const n = numbers(A, st, c, fns, false),
    need = n.t.Capacity / digFill(1) / ptCritX(n.t);
  if (!(need > 0) || n.margin < 0 || n.margin >= 0.02 * need) return "";
  const more = Math.max(0, Math.ceil(need * 1.05 - n.t["Dig Strength"]));
  return `<div class="pt-warnbox"><b>Only just one dig</b> (${formatNumber(n.margin, 0)} Dig Strength to spare). Any change that adds Capacity makes it two. Add about ${formatNumber(more, 0)} Dig Strength to be safe.</div>`;
}
