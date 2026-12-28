const byId = (id) => document.getElementById(id);
const ORDER = ["Exotic", "Mythic", "Legendary", "Epic", "Rare", "Uncommon", "Common"],
  SLOTS = { Exotic: 1, Mythic: 2, Legendary: 3, Epic: 3, Rare: 3, Uncommon: 3, Common: 3 };
// what a modifier adds in each rarity, in 0.0001 steps
const MULT = { Common: 51, Uncommon: 75, Rare: 125, Epic: 200, Legendary: 300, Mythic: 500, Exotic: 800 };
// the order the game lists them in
const STATS = [
  "Luck",
  "Dig Strength",
  "Capacity",
  "Dig Speed",
  "Shake Strength",
  "Shake Speed",
  "Modifier Boost",
  "Size Boost",
  "Sell Boost",
  "Walk Speed",
];
const DISPLAYS = 18;
let pageState = { t: {}, n: DISPLAYS, know: [], skip: [] }; // skip: "Mineral" or "Mineral|Modifier"
try {
  const s = JSON.parse(localStorage.getItem("pmg-s") || "null");
  if (s && s.t) pageState = Object.assign(pageState, s);
} catch (e) {}
const save = () => {
  try {
    localStorage.setItem("pmg-s", JSON.stringify(pageState));
  } catch (e) {}
};
const steps = (v) => Math.round(v * 1e4);
const MINS = gameData.mins.filter((m) => m.mu && m.mu.b && SLOTS[m.r]);
const MIN_BY = Object.fromEntries(MINS.map((m) => [m.n, m]));
if (!Array.isArray(pageState.know)) pageState.know = [];
if (!Array.isArray(pageState.skip)) pageState.skip = [];
// "isn't in it" is a skip now
pageState.know = pageState.know.filter((k) => {
  if (!k || !MIN_BY[k.n]) return false;
  if (k.k === "out") pageState.skip.push(k.n);
  return k.k !== "out";
});
pageState.skip = [...new Set(pageState.skip)].filter((x) => MIN_BY[String(x).split("|")[0]]);
const allowed = (n, u) => {
  try {
    return window.parent.ptModAllowed(n, u);
  } catch (e) {
    return true;
  }
};
const onlyMod = (n) => {
  try {
    return window.parent.ptModOnly(n);
  } catch (e) {
    return null;
  }
};
// Treasured and Entombed give the same, so they count as one
const doubled = (n) => ["Treasured", "Entombed"].filter((u) => allowed(n, u));
const MODS = gameData.mods
  .filter((m) => m[0] !== "Entombed")
  .map((m) => ({ n: m[0], v: STATS.map((s) => (m[1].includes(s) ? m[2] : 0)) }));
const JOB_MINS = MINS.map((m) => ({
  n: m.n,
  r: m.r,
  b: STATS.map((s) => steps((m.mu.b.find((x) => x[0] === s) || [0, 0])[1])),
  only: !!onlyMod(m.n),
  dbl: doubled(m.n).length > 0,
}));
// Works out which museums give the boosts you see. Everything is counted in 0.0001 steps.
// J: lo/hi (what each stat's total can be), empty (displays without a mineral), mins, mods, know, ms (time limit)
// The minerals are searched from Exotic down; a branch stops as soon as the modifiers that are left can't fill the gap.
function guessMuseum(J) {
  const t0 = Date.now(),
    late = () => Date.now() - t0 > J.ms,
    N = 10,
    R = J.rar,
    { lo, hi, mods } = J,
    DBL = mods.findIndex((m) => m.v.some((x) => x > 1)),
    ALL = (1 << mods.length) - 1;
  const idx = Array.from({ length: N }, (_, i) => i);
  // ---- minerals: the ones with the same boosts are one group
  const know = Object.fromEntries((J.know || []).map((k) => [k.n, k]));
  let bad = false;
  const combos = R.map((r) => {
    const g = {};
    J.mins.forEach((m) => {
      if (m.r !== r.n) return;
      const k = know[m.n];
      let mask = m.only ? 1 << DBL : m.dbl ? ALL : ALL & ~(1 << DBL);
      mask &= ~(m.no || 0);
      if (k && k.mod != null) mask &= 1 << k.mod;
      if (!mask) {
        if (k) bad = true;
        return;
      }
      const key = m.b.join() + (k ? "|" + m.n : "") + (m.only ? "|o" : "") + (m.no ? "|x" + m.no : "");
      (g[key] = g[key] || { b: m.b, a: [], must: !!k }).a.push([m.n, mask]);
    });
    const G = Object.values(g).sort((x, y) => y.must - x.must);
    // the modifiers a group's minerals can have, the least restricted first
    G.forEach((x) => {
      x.a.sort((p, q) => ((q[1] >> DBL) & 1) - ((p[1] >> DBL) & 1));
      x.masks = x.a.map((p) => p[1]);
      x.id = x.b.join() + (x.must ? x.a[0][0] : "");
    });
    const out = [];
    const go = (i, left, v, p, sig) => {
      if (i === G.length || !left) {
        if (G.slice(i).some((x) => x.must)) return;
        if (left <= J.empty) out.push({ v, p, sig, e: left });
        return;
      }
      const x = G[i];
      for (let c = x.must ? 1 : 0; c <= Math.min(left, x.a.length); c++)
        go(i + 1, left - c, c ? v.map((y, q) => y + c * x.b[q]) : v, c ? p.concat([[c, x]]) : p, c ? sig.concat(x.masks.slice(0, c)) : sig);
    };
    go(0, r.slots, idx.map(() => 0), [], []);
    out.forEach((c) => (c.key = c.sig.slice().sort((a, b) => a - b).join()));
    return out;
  });
  if (bad || combos.some((c) => !c.length)) return { list: [], done: true, sets: 0 };
  // ---- modifiers: every mix a rarity's displays can have
  const own = (m) => (m === 0 ? 0.9 : mods[m].v.reduce((a, b) => a + b, 0) < 2 ? 0.35 : 0);
  const mixCache = {};
  const mixes = (ri, sigKey) => {
    const k = ri + "|" + sigKey;
    if (mixCache[k]) return mixCache[k];
    const sig = sigKey ? sigKey.split(",").map(Number) : [],
      b = R[ri].b,
      seen = new Map();
    const go = (i, ms) => {
      if (i === sig.length) {
        const s = ms.slice().sort((x, y) => x - y),
          kk = s.join();
        if (seen.has(kk)) return;
        const v = idx.map((q) => s.reduce((a, m) => a + mods[m].v[q] * b, 0));
        if (v.some((x, q) => x > cap[q])) return;
        const set = s.reduce((a, m) => a | (1 << m), 0);
        const d = new Set(s).size;
        seen.set(kk, { ms: s, v, set, c: s.reduce((a, m) => a + own(m), 0) + Math.max(0, d - 1) });
        return;
      }
      for (let m = 0; m < mods.length; m++) if ((sig[i] >> m) & 1) go(i + 1, ms.concat(m));
    };
    go(0, []);
    return (mixCache[k] = [...seen.values()].sort((x, y) => x.c - y.c));
  };
  // the most a modifier can add to a stat before it's over (minerals with a minus can make room)
  const cap = idx.map((q) => hi[q] - combos.reduce((a, c) => a + Math.min(...c.map((x) => x.v[q])), 0));
  // ---- bounds: for a weighting of the stats, no modifier gives more than `m` per display
  const need = idx.filter((q) => lo[q] > -1e8);
  const Y = [];
  {
    const L = J.luck;
    const go = (i, y) => {
      if (i === need.length) {
        if (!y.some((x) => x)) return;
        const m = Math.max(...mods.map((o) => o.v.reduce((a, x, q) => a + x * y[q], 0)));
        Y.push({ y, m, base: y.reduce((a, x, q) => a + (x ? x * lo[q] : 0), 0) });
        return;
      }
      const q = need[i];
      (q === L ? [0, 0.5, 1] : [0, 1]).forEach((w) => {
        const z = y.slice();
        z[q] = w;
        go(i + 1, z);
      });
    };
    go(0, idx.map(() => 0));
  }
  const nY = Y.length;
  const last = R.length;
  combos.forEach((L) =>
    L.forEach((c) => {
      c.y = new Float64Array(nY);
      for (let k = 0; k < nY; k++) {
        let s = 0;
        for (let q = 0; q < N; q++) s += Y[k].y[q] * c.v[q];
        c.y[k] = s;
      }
    }),
  );
  const sufY = [],
    sufMin = [],
    sufB = [];
  for (let i = last; i >= 0; i--) {
    if (i === last) {
      sufY[i] = new Float64Array(nY);
      sufMin[i] = idx.map(() => 0);
      sufB[i] = 0;
      continue;
    }
    sufB[i] = sufB[i + 1] + R[i].b * R[i].slots;
    sufMin[i] = idx.map((q) => sufMin[i + 1][q] + Math.min(...combos[i].map((c) => c.v[q])));
    sufY[i] = sufY[i + 1].slice();
    for (let k = 0; k < nY; k++) {
      let b = -Infinity;
      for (const c of combos[i]) if (c.y[k] > b) b = c.y[k];
      sufY[i][k] += b;
    }
  }
  const modSum = sufB[0];
  // ---- modifiers for one set of minerals: the simplest mix that fits, and whether another one fits too
  const solveMods = (v, picks) => {
    const opts = picks.map((c, i) => mixes(i, c.key).filter((o) => o.v.every((x, q) => v[q] + x <= hi[q])));
    if (opts.some((o) => !o.length)) return null;
    const mx = [];
    for (let i = last; i >= 0; i--)
      mx[i] = i === last ? idx.map(() => 0) : idx.map((q) => mx[i + 1][q] + opts[i].reduce((a, o) => Math.max(a, o.v[q]), 0));
    const remB = [];
    for (let i = last; i >= 0; i--) remB[i] = i === last ? 0 : remB[i + 1] + R[i].b * picks[i].sig.length;
    let best = null,
      other = false,
      steps = 0;
    const bits = (x) => {
      let n = 0;
      for (; x; x &= x - 1) n++;
      return n;
    };
    const cur = v.slice(),
      P = [];
    let hot = 0;
    const go = (i, set, cost) => {
      if (++steps > 40000) return;
      const now = cost + 2 * bits(set);
      if (best && other && now >= best.c) return;
      for (const q of need) if (cur[q] + mx[i][q] < lo[q]) return;
      for (let j = 0; j < nY; j++) {
        const k = (hot + j) % nY,
          y = Y[k];
        let s = y.base;
        for (const q of need) s -= y.y[q] * cur[q];
        if (s > y.m * remB[i] + 1e-6) {
          hot = k;
          return;
        }
      }
      if (i === last) {
        if (best) other = true;
        if (!best || now < best.c) best = { c: now, p: P.slice() };
        return;
      }
      for (const o of opts[i]) {
        if (best && other && now + o.c >= best.c) break;
        let ok = true;
        for (let q = 0; q < N; q++) {
          cur[q] += o.v[q];
          if (cur[q] > hi[q]) ok = false;
        }
        if (ok) {
          P[i] = o;
          go(i + 1, set | o.set, cost + o.c);
        }
        for (let q = 0; q < N; q++) cur[q] -= o.v[q];
      }
    };
    go(0, 0, 0);
    return best && Object.assign(best, { other: other || steps > 40000 });
  };
  // ---- minerals
  const found = [];
  let sets = 0,
    nodes = 0,
    budget = 0,
    cut = false,
    hotK = 0;
  const memo = new Map();
  const dead = (i, v, ys) => {
    for (let q = 0; q < N; q++) if (v[q] + sufMin[i][q] > hi[q]) return true;
    const s = sufY[i];
    for (let j = 0; j < nY; j++) {
      const k = j ? (j <= hotK ? j - 1 : j) : hotK;
      if (Y[k].base - ys[k] - s[k] > Y[k].m * modSum + 1e-6) {
        hotK = k;
        return true;
      }
    }
    return false;
  };
  const dfs = (i, v, ys, e, picks) => {
    if (cut) return;
    if (++nodes > budget || (nodes % 256 === 0 && late())) {
      cut = true;
      return;
    }
    if (dead(i, v, ys)) return;
    if (i === last) {
      if (e) return;
      const mk = v.join() + "/" + picks.map((c) => c.key).join("/");
      let m = memo.get(mk);
      if (m === undefined) memo.set(mk, (m = solveMods(v, picks)));
      if (m) {
        sets++;
        found.push({ picks: picks.slice(), m });
      }
      return;
    }
    for (const c of combos[i]) {
      if (c.e > e) continue;
      const w = new Array(N);
      for (let q = 0; q < N; q++) w[q] = v[q] + c.v[q];
      const y2 = new Float64Array(nY);
      for (let k = 0; k < nY; k++) y2[k] = ys[k] + c.y[k];
      picks.push(c);
      dfs(i + 1, w, y2, e - c.e, picks);
      picks.pop();
      if (cut) return;
    }
  };
  // every Exotic + Mythic start gets a small share first, then more, so nothing is left out when time runs out
  let heads = [];
  for (const a of combos[0])
    for (const b of combos[1]) {
      if (a.e + b.e > J.empty) continue;
      const v = idx.map((q) => a.v[q] + b.v[q]),
        ys = a.y.map((x, k) => x + b.y[k]);
      if (!dead(2, v, ys)) heads.push({ a, b, v, ys, f: [] });
    }
  let done = true;
  const all = [];
  for (let share = 3000; heads.length; share *= 6) {
    const next = [];
    for (const h of heads) {
      if (late()) {
        next.push(h);
        continue;
      }
      nodes = 0;
      budget = share;
      cut = false;
      found.length = 0;
      dfs(2, h.v, h.ys, J.empty - h.a.e - h.b.e, [h.a, h.b]);
      h.f = found.slice();
      if (cut) next.push(h);
      else all.push(...h.f);
    }
    heads = next;
    if (late()) break;
  }
  if (heads.length) {
    done = false;
    heads.forEach((h) => all.push(...h.f));
  }
  all.sort((x, y) => x.m.c - y.m.c);
  // minerals with the same boosts can be in two groups (when a modifier is skipped on one of them): that's still one museum
  const by = new Map();
  all.forEach((x) => {
    const k = x.picks.map((c) => c.p.flatMap(([n, g]) => Array(n).fill(g.id)).sort().join("/")).join("|"),
      o = by.get(k);
    if (!o) return by.set(k, x);
    if (x.m.other || x.m.p.some((q, i) => q.ms.join() !== o.m.p[i].ms.join())) o.m = Object.assign({}, o.m, { other: true });
  });
  all.splice(0, all.length, ...by.values());
  const always = R.map((r, i) => {
    if (!all.length) return [];
    const cnt = (x, id) => x.picks[i].p.reduce((a, [n, g]) => a + (g.id === id ? n : 0), 0),
      ids = new Map();
    combos[i].forEach((c) => c.p.forEach(([, g]) => ids.set(g.id, (ids.get(g.id) || new Set()).add(g))));
    return [...new Set(all[0].picks[i].p.map(([, g]) => g.id))]
      .map((id) => ({
        n: Math.min(...all.map((x) => cnt(x, id))),
        a: [...ids.get(id)].flatMap((g) => g.a.map((p) => p[0])),
      }))
      .filter((x) => x.n);
  });
  return { list: all.slice(0, J.keep || 10).map((x) => ({
      r: x.picks.map((c, i) => ({ g: c.p.map(([n, g]) => ({ n, a: g.a, b: g.b, id: g.id })), ms: x.m.p[i].ms, e: c.e })),
      other: x.m.other, c: x.m.c })), sets: all.length, done, ms: Date.now() - t0, always };
}
// In how many ways the modifiers can be split on one museum's minerals and still give the same boosts (Treasured and Entombed
// count as one). Rarity by rarity, splits that add up to the same are kept together. null: too many to go through
function countSplits(J, x) {
  const N = 10,
    { lo, hi, mods } = J,
    v0 = Array(N).fill(0);
  x.r.forEach((c) => c.g.forEach((g) => g.b.forEach((b, q) => (v0[q] += b * g.n))));
  const steps = x.r.map((c, i) => {
    let S = new Map([["", { v: Array(N).fill(0), n: 1 }]]);
    c.g.forEach((g) =>
      g.a.slice(0, g.n).forEach(([, mask]) => {
        const T = new Map();
        S.forEach((s) =>
          mods.forEach((m, k) => {
            if (!((mask >> k) & 1)) return;
            const v = s.v.map((y, q) => y + m.v[q] * J.rar[i].b);
            if (v.some((y, q) => v0[q] + y > hi[q])) return;
            const key = v.join(),
              o = T.get(key);
            if (o) o.n += s.n;
            else T.set(key, { v, n: s.n });
          }),
        );
        S = T;
      }),
    );
    return [...S.values()];
  });
  const rest = [Array(N).fill(0)],
    sum = [0];
  for (let i = steps.length - 1; i >= 0; i--) {
    rest.unshift(rest[0].map((y, q) => y + steps[i].reduce((a, s) => Math.max(a, s.v[q]), 0)));
    sum.unshift(sum[0] + steps[i].reduce((a, s) => Math.max(a, s.v.reduce((p, y, q) => p + (lo[q] > -1e8 ? y : 0), 0)), 0));
  }
  let S = new Map([["", { v: v0, n: 1 }]]);
  for (let i = 0; i < steps.length; i++) {
    const T = new Map();
    for (const s of S.values())
      for (const o of steps[i]) {
        let ok = true,
          gap = 0;
        const v = new Array(N);
        for (let q = 0; q < N; q++) {
          v[q] = s.v[q] + o.v[q];
          if (v[q] > hi[q] || v[q] + rest[i + 1][q] < lo[q]) {
            ok = false;
            break;
          }
          if (v[q] < lo[q]) gap += lo[q] - v[q];
        }
        if (!ok || gap > sum[i + 1]) continue;
        const key = v.join(),
          t = T.get(key);
        if (t) t.n += s.n * o.n;
        else T.set(key, { v, n: s.n * o.n });
      }
    if (T.size > 150000) return null;
    S = T;
  }
  let n = 0;
  for (const s of S.values()) n += s.n;
  return n;
}
// a mineral you know is in it, but not Treasured or Entombed
const notDoubled = (n) => pageState.know.some((k) => k.n === n && k.k === "not");
// the modifiers skipped on a mineral, one bit each
const skippedMods = (n) => MODS.reduce((a, m, i) => a | (pageState.skip.includes(n + "|" + m.n) || (m.n === "Treasured" && notDoubled(n)) ? 1 << i : 0), 0);
// every mineral that gives the same as this one and can have this modifier
const sameAs = (n, m) => {
  const me = JOB_MINS.find((x) => x.n === n),
    known = (x) => pageState.know.some((k) => k.n === x);
  if (known(n)) return [n];
  return JOB_MINS.filter(
    (x) =>
      x.r === me.r &&
      x.b.join() === me.b.join() &&
      !known(x.n) &&
      !pageState.skip.includes(x.n) &&
      !((skippedMods(x.n) >> m) & 1) &&
      (MODS[m].n === "Treasured" ? x.dbl : !x.only),
  ).map((x) => x.n);
};
// ---- what's typed in
const num = (v) => {
  const x = parseFloat(String(v == null ? "" : v).replace(",", "."));
  return isFinite(x) ? x : null;
};
const typed = (s) => num(pageState.t[s]);
function job() {
  const T = STATS.map(typed),
    n = Math.min(DISPLAYS, Math.max(1, Math.round(num(pageState.n) || DISPLAYS)));
  return {
    // shown boosts are rounded to 2 decimals; one that isn't listed is 1× or lower
    lo: T.map((t) => (t == null ? -1e9 : steps(t - 1) - 50)),
    hi: T.map((t) => (t == null ? 49 : steps(t - 1) + 50)),
    empty: DISPLAYS - n,
    rar: ORDER.map((r) => ({ n: r, slots: SLOTS[r], b: MULT[r] })),
    mins: JOB_MINS.filter((m) => !pageState.skip.includes(m.n)).map((m) => ({ ...m, no: skippedMods(m.n) })),
    mods: MODS,
    know: pageState.know.map((k) => ({
      n: k.n,
      mod: k.k === "in" || k.k === "not" ? null : Math.max(0, MODS.findIndex((m) => m.n === k.k)),
    })),
    luck: STATS.indexOf("Luck"),
    ms: 15000,
    keep: 10,
  };
}
// ---- the result: which mineral gets which modifier (one that boosts what the mineral boosts, where there's a choice)
function board(x) {
  let free = x.other;
  const b = {};
  x.r.forEach((c, i) => {
    const slots = c.g.flatMap((g, gi) => Array.from({ length: g.n }, (_, j) => ({ g, name: g.a[j][0], mask: g.a[j][1] })));
    let best = null;
    const ways = new Set();
    const go = (k, left, p, score) => {
      if (k === slots.length) {
        ways.add(slots.map((s, j) => s.g.id + ":" + p[j]).sort().join());
        if (!best || score > best.score) best = { p, score };
        return;
      }
      [...new Set(left)].forEach((m) => {
        if (!((slots[k].mask >> m) & 1)) return;
        const rest = left.slice();
        rest.splice(rest.indexOf(m), 1);
        const fit = MODS[m].v.reduce((a, v, q) => a + (v && slots[k].g.b[q] > 0 ? v : 0), 0);
        go(k + 1, rest, p.concat(m), score + fit);
      });
    };
    go(0, c.ms, [], 0);
    if (ways.size > 1) free = true;
    const out = [];
    slots.forEach((s, j) => {
      // the same mineral boosts and modifier: one line, with every mineral that could be there
      const m = best.p[j],
        o = out.find((y) => y.id === s.g.id && y.m === MODS[m].n);
      if (o) {
        o.n++;
        o.pick.push(s.name);
      } else out.push({ id: s.g.id, n: 1, pick: [s.name], a: sameAs(s.name, m), m: MODS[m].n });
    });
    b[ORDER[i]] = { rows: out, empty: c.e };
  });
  return { b, free };
}
const modText = (n, u) => (u === "Treasured" ? doubled(n).join(" / ") : u);
const both = (list, u) => (u === "Treasured" ? [...new Set(list.flatMap(doubled))].join(" / ") : u);
// one mineral per display, for the planner and the totals
function plain(B) {
  const o = {};
  ORDER.forEach((r) => {
    o[r] = B.b[r].rows.flatMap((x) => x.pick.map((n) => ({ m: n, u: x.m === "Treasured" ? doubled(n)[0] : x.m })));
    while (o[r].length < SLOTS[r]) o[r].push({ m: null, u: "None" });
  });
  return o;
}
function totals(p) {
  const t = STATS.map(() => 0);
  ORDER.forEach((r) =>
    p[r].forEach((x) => {
      if (!x.m) return;
      const j = JOB_MINS.find((m) => m.n === x.m),
        md = MODS.find((m) => m.n === (x.u === "Entombed" ? "Treasured" : x.u));
      STATS.forEach((_, q) => (t[q] += j.b[q] + (md ? md.v[q] * MULT[r] : 0)));
    }),
  );
  return t;
}
const showX = (v) => (Math.round(v * 100) / 100).toFixed(2).replace(/0$/, "").replace(/\.0$/, "") + "×";
// "Skip" on a mineral leaves it out; on a modifier it leaves out only that modifier on that mineral
const skipBtn = (n, u, what) =>
  `<button type="button" class="bkskip" data-gskip="${escapeHtml(n + (u && "|" + u))}" title="${escapeHtml(u ? `${n} doesn't have this? Look again without ${what} on it` : `${n} isn't in it? Look again without it`)}" aria-label="Skip ${escapeHtml(u ? `${what} on ${n}` : n)}">Skip</button>`;
function drawSkips() {
  byId("skips").innerHTML = pageState.skip.length
    ? `<div class="gskips"><span class="lab">Skipped</span>${pageState.skip
        .map((x) => {
          const [n, u] = x.split("|"),
            t = u ? `${n}: ${u === "None" ? "no modifier" : modText(n, u)}` : n;
          return `<button type="button" class="chip" data-gun="${escapeHtml(x)}" title="Put it back">${escapeHtml(t)} ✕</button>`;
        })
        .join("")}${pageState.skip.length > 1 ? '<button type="button" class="btn" data-gun="*">Unskip all</button>' : ""}</div>`
    : "";
}
let RES = null,
  cur = 0;
const some = (n, a) => (a.length > n ? (n > 1 ? n + " of " : "") + a.join(" / ") : a.join(", "));
// how many ways the modifiers can be split on the minerals shown (counted after the search, so it can come a moment later)
function splitText() {
  const w = RES.ways && RES.ways[cur];
  if (w === undefined) return "Counting how many ways the modifiers can be split…";
  if (w === null) return "The modifiers can be split in too many ways to count, all with these boosts. This is the simplest one.";
  return w > 1
    ? `The modifiers can be split in <b>${formatNumber(w, 0)}</b> ways that all give these boosts. This is the simplest one.`
    : "With exactly the minerals shown, the modifiers fit only this way.";
}
function draw() {
  const m = byId("msg"),
    o = byId("res");
  document.querySelectorAll(".acts .btn").forEach((b) => (b.disabled = !(RES && RES.list && RES.list.length)));
  if (!RES) {
    m.innerHTML = '<p class="empty">Type at least one boost.</p>';
    o.innerHTML = "";
    return;
  }
  if (RES.wait) {
    m.innerHTML = '<p class="hint">Looking for museums that fit…</p>';
    o.innerHTML = "";
    return;
  }
  if (!RES.list.length) {
    m.innerHTML = RES.done
      ? `<p class="empty">No museum gives exactly these boosts. Check the numbers${pageState.know.length || pageState.skip.length ? ", and what you added or skipped" : ""}. If that's all right, some minerals in it aren't heavy enough for their full boost yet, and then it can't be worked out.</p>`
      : '<p class="empty">Nothing found in 15 seconds. Add a mineral you know is in it, so it has less to go through.</p>';
    o.innerHTML = "";
    return;
  }
  cur = Math.min(cur, RES.list.length - 1);
  const B = board(RES.list[cur]),
    p = plain(B),
    t = totals(p),
    n = RES.sets,
    fmtN = formatNumber(n, 0);
  let h = "";
  if (n === 1 && RES.done)
    h += B.free
      ? `<p><b>Only these minerals fit.</b> ${splitText()} If one of them is wrong, press <b>Skip things</b> and skip it.</p>`
      : "<p><b>Only this museum fits.</b></p>";
  else {
    const sure = RES.always.flatMap((r) => r.map((x) => some(x.n, x.a)));
    h += `<p><b>${RES.done ? fmtN : "At least " + fmtN} sets of minerals fit.</b> ${n > RES.list.length ? `These are the ${RES.list.length} simplest. ` : "The simplest is first. "}To narrow it down, press <b>Skip things</b> and skip what isn't in it, or add a mineral you know is in it.</p>`;
    if (sure.length && RES.done) h += `<p class="hint">In all of them: ${escapeHtml(sure.join(", "))}</p>`;
    if (RES.list.length > 1)
      h += `<div class="gpick" role="group" aria-label="Museums that fit">${RES.list.map((_, i) => `<button type="button" class="chip" data-go="${i}" aria-pressed="${i === cur}">${i + 1}</button>`).join("")}</div>`;
    if (B.free) h += `<p>${splitText()}</p>`;
  }
  m.innerHTML = h;
  const hid = STATS.map((s, q) => [s, 1 + t[q] / 1e4]).filter(([s, v]) => typed(s) == null && v < 0.995);
  o.innerHTML =
    `<div class="pt-mus">${ORDER.map((r) => {
      const R = B.b[r],
        used = p[r].map((x) => x.m);
      let i = 0;
      const cells = R.rows.flatMap((x) =>
        Array.from({ length: x.n }, () => {
          const it = p[r][i++],
            mm = MIN_BY[it.m],
            alt = x.a.filter((y) => !used.includes(y));
          return `<div class="pt-mslot" data-mineral="${escapeHtml(it.m)}">${mm.ic ? `<img src="${mm.ic}" alt="" loading="lazy">` : ""}<div><b>${escapeHtml(it.m)}</b>${skipBtn(it.m, "", it.m)}${alt.length ? `<span class="galt">or ${escapeHtml(alt.join(", "))}</span>` : ""}<span class="pt-ml">${it.u === "None" ? "No modifier" : `<i class="pt-mmod" style="color:var(--m-${it.u.toLowerCase()},#d79a1c)">${escapeHtml(modText(it.m, x.m))}</i>`}${skipBtn(it.m, x.m, it.u === "None" ? "no modifier" : modText(it.m, x.m))}</span></div></div>`;
        }),
      );
      for (let k = 0; k < R.empty; k++) cells.push('<div class="pt-mslot"><div><b class="muted">Empty</b></div></div>');
      return `<div class="pt-mband" style="--rc:${rarityColor(r)};--n:${SLOTS[r]}"><h3>${r}</h3><div class="pt-mslots">${cells.join("")}</div></div>`;
    }).join("")}</div>` +
    (hid.length
      ? `<p class="hint">Below 1×, so the game doesn't list it: ${hid.map(([s, v]) => `${s} ${showX(v)}`).join(", ")}</p>`
      : "");
}
function asText() {
  const B = board(RES.list[cur]);
  return (
    ORDER.map(
      (r) =>
        r +
        ": " +
        B.b[r].rows
          .map((x) => {
            const u = x.m === "None" ? "" : ` (${both(x.a, x.m)})`;
            return x.a.length > x.n ? some(x.n, x.a) + u : x.a.map((n) => n + (u && ` (${modText(n, x.m)})`)).join(", ");
          })
          .concat(Array(B.b[r].empty).fill("empty"))
          .join(", "),
    ).join("\n") +
    "\n\nTotal: " +
    STATS.filter((s) => typed(s) != null)
      .map((s) => `${s} ${showX(typed(s))}`)
      .join(", ")
  );
}
// ---- the search runs beside the page, so typing stays smooth; a new number stops the old search
let worker = null,
  timer = 0,
  turn = 0;
function run() {
  clearTimeout(timer);
  if (worker) worker.terminate();
  worker = null;
  const me = ++turn;
  cur = 0;
  if (!STATS.some((s) => typed(s) != null)) {
    RES = null;
    draw();
    return;
  }
  const J = job(),
    done = (r) => {
      if (me !== turn) return;
      clearTimeout(timer);
      RES = r;
      draw();
    },
    count = (i, n) => {
      if (me !== turn || !RES || !RES.list) return;
      (RES.ways = RES.ways || [])[i] = n;
      if (i === cur) draw();
    };
  RES = { wait: true };
  timer = setTimeout(draw, 250);
  const here = () =>
    setTimeout(() => {
      if (me !== turn) return;
      const r = guessMuseum(J);
      done(r);
      r.list.forEach((x, i) => setTimeout(() => me === turn && count(i, countSplits(J, x)), 20));
    }, 20);
  try {
    const url = URL.createObjectURL(
      new Blob(
        [
          guessMuseum.toString() +
            "\n" +
            countSplits.toString() +
            "\nonmessage=e=>{const r=guessMuseum(e.data);postMessage(r);r.list.forEach((x,i)=>postMessage({i,n:countSplits(e.data,x)}));};",
        ],
        { type: "text/javascript" },
      ),
    );
    worker = new Worker(url);
    worker.onmessage = (e) => (e.data.list ? done(e.data) : count(e.data.i, e.data.n));
    worker.onerror = here;
    worker.postMessage(J);
    URL.revokeObjectURL(url);
  } catch (e) {
    here();
  }
}
let wait = 0;
const later = () => {
  save();
  clearTimeout(wait);
  wait = setTimeout(run, 350);
};
// ---- inputs
byId("stats").innerHTML = STATS.map(
  (s) =>
    `<label class="gst"><b style="color:${statVar(s)}">${s}</b><input type="text" inputmode="decimal" autocomplete="off" data-s="${s}" placeholder="not listed" aria-label="${s}"></label>`,
).join("");
const fill = () => {
  document.querySelectorAll("[data-s]").forEach((i) => (i.value = pageState.t[i.dataset.s] || ""));
  byId("disp").value = pageState.n;
};
document.querySelectorAll("[data-s]").forEach((i) => {
  i.addEventListener("input", () => {
    // "x4.34" and "4.34×" are fine too
    pageState.t[i.dataset.s] = i.value.replace(/[x×\s]/gi, "");
    later();
  });
  // a whole list pasted into one box fills all of them ("Luck: x4.34" per line, with the game's short names)
  i.addEventListener("paste", (e) => {
    const txt = (e.clipboardData && e.clipboardData.getData("text")) || "",
      got = {};
    const NAMES = { digamount: "Dig Strength", shakeamount: "Shake Strength", modboost: "Modifier Boost" };
    STATS.forEach((s) => (NAMES[s.toLowerCase().replace(/ /g, "")] = s));
    for (const m of txt.matchAll(/([A-Za-z][A-Za-z ]*?)\s*:?\s*[x×]?\s*(\d+(?:[.,]\d+)?)/g)) {
      const s = NAMES[m[1].toLowerCase().replace(/ /g, "")];
      if (s) got[s] = m[2].replace(",", ".");
    }
    if (Object.keys(got).length < 2) return;
    e.preventDefault();
    pageState.t = got;
    fill();
    later();
  });
});
byId("disp").addEventListener("input", () => {
  pageState.n = byId("disp").value;
  later();
});
function drawKnow() {
  byId("know").innerHTML = pageState.know
    .map((k, i) => {
      const m = MIN_BY[k.n],
        one = onlyMod(k.n);
      const opt = (v, t) => `<option value="${escapeHtml(v)}"${k.k === v ? " selected" : ""}>${escapeHtml(t)}</option>`;
      const mods = one
        ? []
        : MODS.filter((x) => x.n !== "Treasured" || doubled(k.n).length).map((x) =>
            opt(x.n, x.n === "None" ? "No modifier" : modText(k.n, x.n)),
          );
      return `<div class="gk">${m.ic ? `<img src="${m.ic}" alt="">` : ""}<b style="color:${rarityColor(m.r)}">${escapeHtml(k.n)}</b><select data-k="${i}" data-native aria-label="Modifier on ${escapeHtml(k.n)}">${opt("in", "Any modifier")}${!one && doubled(k.n).length ? opt("not", `Not ${doubled(k.n).join(" / ")}`) : ""}${mods.join("")}</select><button type="button" class="btn" data-kx="${i}" aria-label="Remove ${escapeHtml(k.n)}">✕</button></div>`;
    })
    .join("");
}
byId("know").addEventListener("change", (e) => {
  if (e.target.dataset.k == null) return;
  const k = pageState.know[+e.target.dataset.k];
  k.k = e.target.value;
  pageState.skip = pageState.skip.filter((x) => x !== k.n + "|" + k.k);
  save();
  drawSkips();
  run();
});
byId("know").addEventListener("click", (e) => {
  const x = e.target.closest("[data-kx]");
  if (!x) return;
  pageState.know.splice(+x.dataset.kx, 1);
  save();
  drawKnow();
  run();
});
makeAutocomplete({
  inp: byId("kAdd"),
  free: true,
  items: MINS.map((m) => ({ n: m.n, tag: m.r, ic: m.ic, col: rarityColor(m.r) })),
  pick: (x) => {
    byId("kAdd").value = "";
    if (!pageState.know.some((k) => k.n === x.n)) pageState.know.push({ n: x.n, k: "in" });
    pageState.skip = pageState.skip.filter((y) => y !== x.n);
    drawSkips();
    save();
    drawKnow();
    run();
  },
});
document.addEventListener("click", (e) => {
  const s = e.target.closest("[data-gskip]"),
    u = e.target.closest("[data-gun]");
  if (!s && !u) return;
  e.stopPropagation();
  if (s) {
    const [n, m] = s.dataset.gskip.split("|");
    pageState.skip = [...new Set([...pageState.skip, s.dataset.gskip])];
    // what you said you know about it goes too
    if (m) pageState.know.forEach((k) => k.n === n && k.k === m && (k.k = "in"));
    else pageState.know = pageState.know.filter((k) => k.n !== n);
    drawKnow();
  } else pageState.skip = u.dataset.gun === "*" ? [] : pageState.skip.filter((x) => x !== u.dataset.gun);
  save();
  drawSkips();
  run();
});
byId("msg").addEventListener("click", (e) => {
  const g = e.target.closest("[data-go]");
  if (!g) return;
  cur = +g.dataset.go;
  draw();
  byId("msg").querySelector(`[data-go="${cur}"]`).focus();
});
function toast(t) {
  const d = document.createElement("div");
  d.className = "toast";
  d.setAttribute("role", "status");
  d.textContent = t;
  document.body.appendChild(d);
  setTimeout(() => d.remove(), 2200);
}
byId("cpTxt").onclick = async () => {
  toast((await ptCopyText(asText())) ? "Copied the museum as text" : "Couldn't copy here");
};
byId("toImg").onclick = () => ptExportSave("Museum", { toast });
byId("toPlanner").onclick = () => {
  try {
    window.parent.ptSendMuseum("planner", plain(board(RES.list[cur])), "Guessed museum");
  } catch (e) {
    toast("Couldn't reach the Museum planner");
  }
};
fill();
drawKnow();
drawSkips();
run();
