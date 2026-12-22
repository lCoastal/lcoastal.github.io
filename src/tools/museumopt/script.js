(() => {
  const $ = (id) => document.getElementById(id);
  const ORDER = ["Exotic", "Mythic", "Legendary", "Epic", "Rare", "Uncommon", "Common"],
    SLOTS = { Exotic: 1, Mythic: 2, Legendary: 3, Epic: 3, Rare: 3, Uncommon: 3, Common: 3 };
  const MULT = {
    Common: 0.0051,
    Uncommon: 0.0075,
    Rare: 0.0125,
    Epic: 0.02,
    Legendary: 0.03,
    Mythic: 0.05,
    Exotic: 0.08,
  };
  const STATS = [
    "Luck",
    "Size Boost",
    "Sell Boost",
    "Capacity",
    "Modifier Boost",
    "Dig Strength",
    "Shake Strength",
    "Dig Speed",
    "Shake Speed",
    "Walk Speed",
  ];
  const MINS = gameData.mins.filter((m) => m.mu && m.mu.b);
  const MIN = Object.assign(Object.create(null), Object.fromEntries(MINS.map((m) => [m.n.toLowerCase(), m])));
  const MODS = gameData.mods;
  const MOD = Object.fromEntries(MODS.map((m) => [m[0], m]));
  const MA = (n, u) => {
    try {
      return window.parent.ptModAllowed(n, u);
    } catch (e) {
      return true;
    }
  };
  const MO = (n) => {
    try {
      return window.parent.ptModOnly(n);
    } catch (e) {
      return null;
    }
  };
  const r4 = (v) => Math.round(v * 10000) / 10000,
    fxT = (v) => r4(1 + v) + "×",
    sg = (v) => (v < 0 ? "−" : "+") + r4(Math.abs(v)),
    arr = (v) => (v > 0 ? "↑" : "↓") + " " + r4(Math.abs(v));
  const ic = (n) => {
    const m = MIN[String(n).toLowerCase()];
    return m && m.ic ? `<img src="${m.ic}" alt="">` : "";
  };
  const rc = (r) => "var(--c-" + r.toLowerCase() + ")";
  // what one display gives: the mineral's museum boost plus its modifier on every stat that modifier touches
  function gainOf(r, s) {
    const g = new Array(10).fill(0);
    if (!s || !s.m) return g;
    const m = MIN[String(s.m).toLowerCase()];
    if (m)
      m.mu.b.forEach(([k, v]) => {
        const i = STATS.indexOf(k);
        if (i >= 0) g[i] += v;
      });
    const md = MOD[s.u || "None"];
    if (md)
      md[1].forEach((k) => {
        const i = STATS.indexOf(k);
        if (i >= 0) g[i] += MULT[r] * md[2];
      });
    return g;
  }
  const totalsOf = (b) => {
    const t = new Array(10).fill(0);
    ORDER.forEach((r) => (b[r] || []).forEach((s) => gainOf(r, s).forEach((v, i) => (t[i] += v))));
    return t;
  };
  const blank = () =>
    Object.fromEntries(
      ORDER.map((r) => [r, Array.from({ length: SLOTS[r] }, () => ({ m: null, u: "None" }))]),
    );

  // ================= the search (pure functions: these also run inside a Web Worker) =================
  // Small exact solver: two-phase simplex (Bland's rule) + branch and bound for 0/1 variables.
  // lp(c,rows,n): maximise c·x, x>=0, rows=[{a:{j:v},t:"<="|">="|"=",b}]
  function lp(c, rows, n) {
    const m = rows.length;
    const R = rows.map((r) => ({ a: Object.assign({}, r.a), t: r.t, b: r.b }));
    R.forEach((r) => {
      if (r.b < 0) {
        for (const j in r.a) r.a[j] = -r.a[j];
        r.b = -r.b;
        r.t = r.t === "<=" ? ">=" : r.t === ">=" ? "<=" : "=";
      }
    });
    let ns = 0,
      na = 0;
    R.forEach((r) => {
      if (r.t !== "=") ns++;
      if (r.t !== "<=") na++;
    });
    const N = n + ns + na,
      W = N + 1,
      T = new Float64Array((m + 1) * W),
      basis = new Int32Array(m);
    let si = n,
      ai = n + ns;
    const art = [];
    R.forEach((r, i) => {
      const o = i * W;
      for (const j in r.a) T[o + +j] = r.a[j];
      T[o + N] = r.b;
      if (r.t === "<=") {
        T[o + si] = 1;
        basis[i] = si++;
      } else if (r.t === ">=") {
        T[o + si] = -1;
        si++;
        T[o + ai] = 1;
        basis[i] = ai;
        art.push(ai++);
      } else {
        T[o + ai] = 1;
        basis[i] = ai;
        art.push(ai++);
      }
    });
    const z = m * W,
      EPS = 1e-9;
    const pivot = (pr, pc) => {
      const po = pr * W,
        pv = T[po + pc];
      for (let j = 0; j < W; j++) T[po + j] /= pv;
      for (let i = 0; i <= m; i++) {
        if (i === pr) continue;
        const o = i * W,
          f = T[o + pc];
        if (Math.abs(f) < 1e-15) continue;
        for (let j = 0; j < W; j++) T[o + j] -= f * T[po + j];
      }
      basis[pr] = pc;
    };
    // most negative reduced cost (fast); after many pivots without progress fall back to Bland's rule so it can't cycle
    const run = (allowed) => {
      let stall = 0,
        last = Infinity;
      for (let it = 0; it < 20000; it++) {
        let pc = -1;
        if (stall < 50) {
          let mn = -EPS;
          for (let j = 0; j < N; j++) {
            if (T[z + j] < mn && allowed(j)) {
              mn = T[z + j];
              pc = j;
            }
          }
        } else
          for (let j = 0; j < N; j++) {
            if (!allowed(j)) continue;
            if (T[z + j] < -EPS) {
              pc = j;
              break;
            }
          }
        const zv = T[z + N];
        if (Math.abs(zv - last) < 1e-12) stall++;
        else stall = 0;
        last = zv;
        if (pc < 0) return 0;
        let pr = -1,
          best = Infinity;
        for (let i = 0; i < m; i++) {
          const a = T[i * W + pc];
          if (a > EPS) {
            const q = T[i * W + N] / a;
            if (q < best - 1e-12 || (Math.abs(q - best) <= 1e-12 && basis[i] < basis[pr])) {
              best = q;
              pr = i;
            }
          }
        }
        if (pr < 0) return 2;
        pivot(pr, pc);
      }
      return 3;
    };
    // phase 1: minimise the artificials
    if (art.length) {
      const isA = new Uint8Array(N);
      art.forEach((j) => (isA[j] = 1));
      for (let j = 0; j < W; j++) T[z + j] = 0;
      art.forEach((j) => (T[z + j] = 1));
      for (let i = 0; i < m; i++)
        if (isA[basis[i]]) {
          const o = i * W;
          for (let j = 0; j < W; j++) T[z + j] -= T[o + j];
        }
      run(() => true);
      if (-T[z + N] > 1e-7) return { status: "infeasible" };
      for (let i = 0; i < m; i++)
        if (isA[basis[i]]) {
          const o = i * W;
          let pc = -1;
          for (let j = 0; j < n + ns; j++)
            if (Math.abs(T[o + j]) > EPS) {
              pc = j;
              break;
            }
          if (pc >= 0) pivot(i, pc);
        }
      for (let i = 0; i <= m; i++) art.forEach((j) => (T[i * W + j] = 0));
    }
    for (let j = 0; j < W; j++) T[z + j] = 0;
    for (let j = 0; j < n; j++) T[z + j] = -(c[j] || 0);
    for (let i = 0; i < m; i++) {
      const b = basis[i];
      if (b < n && c[b]) {
        const o = i * W,
          f = c[b];
        for (let j = 0; j < W; j++) T[z + j] += f * T[o + j];
      }
    }
    const st = run((j) => j < n + ns);
    if (st === 2) return { status: "unbounded" };
    const x = new Float64Array(n);
    for (let i = 0; i < m; i++) if (basis[i] < n) x[basis[i]] = T[i * W + N];
    return { status: "ok", x, z: T[z + N] };
  }
  // Pick exactly one column per group so every constraint total reaches its target, with the highest value.
  // cols: [{grp, v, a:[...per constraint]}], need: [...targets]. Branch and bound on the LP, with a rounding step at
  // every node: try every mix of the columns the LP split between, which usually finds a good answer straight away.
  function mckp(cols, ngrp, need, opt) {
    opt = opt || {};
    const n = cols.length,
      K = need.length,
      deadline = Date.now() + (opt.ms || 6000),
      TOL = 1e-7;
    const rows = [];
    for (let g = 0; g < ngrp; g++) {
      const a = {};
      cols.forEach((c, j) => {
        if (c.grp === g) a[j] = 1;
      });
      rows.push({ a, t: "=", b: 1 });
    }
    for (let k = 0; k < K; k++) {
      const a = {};
      cols.forEach((c, j) => {
        if (c.a[k]) a[j] = c.a[k];
      });
      rows.push({ a, t: ">=", b: need[k] });
    }
    const c = cols.map((x) => x.v);
    let best = opt.start || null,
      nodes = 0;
    const tryRound = (x) => {
      const per = [];
      for (let g = 0; g < ngrp; g++) per.push([]);
      x.forEach((v, j) => {
        if (v > 1e-6) per[cols[j].grp].push(j);
      });
      let combos = 1;
      per.forEach((p) => (combos *= p.length));
      if (combos > 512)
        per.forEach((p, g) => {
          p.sort((a, b) => x[b] - x[a]);
          per[g] = p.slice(0, 2);
        });
      const pick = new Array(ngrp);
      const rec = (g) => {
        if (g === ngrp) {
          let v = 0;
          const s = new Array(K).fill(0);
          pick.forEach((j) => {
            v += cols[j].v;
            for (let k = 0; k < K; k++) s[k] += cols[j].a[k] || 0;
          });
          if (s.every((t, k) => t >= need[k] - 1e-9) && (!best || v > best.z + TOL))
            best = { pick: pick.slice(), z: v };
          return;
        }
        per[g].forEach((j) => {
          pick[g] = j;
          rec(g + 1);
        });
      };
      rec(0);
    };
    const heap = [];
    const push = (ex, bound) => {
      heap.push({ ex, bound });
      let i = heap.length - 1;
      while (i) {
        const p = (i - 1) >> 1;
        if (heap[p].bound >= heap[i].bound) break;
        [heap[p], heap[i]] = [heap[i], heap[p]];
        i = p;
      }
    };
    const pop = () => {
      const top = heap[0],
        last = heap.pop();
      if (heap.length) {
        heap[0] = last;
        let i = 0;
        for (;;) {
          const l = 2 * i + 1,
            r = l + 1;
          let m = i;
          if (l < heap.length && heap[l].bound > heap[m].bound) m = l;
          if (r < heap.length && heap[r].bound > heap[m].bound) m = r;
          if (m === i) break;
          [heap[m], heap[i]] = [heap[i], heap[m]];
          i = m;
        }
      }
      return top;
    };
    push([], Infinity);
    while (heap.length && Date.now() < deadline) {
      const nd = pop();
      if (best && nd.bound <= best.z + TOL) continue;
      nodes++;
      const r = lp(c, rows.concat(nd.ex), n);
      if (r.status !== "ok") continue;
      if (best && r.z <= best.z + TOL) continue;
      tryRound(r.x);
      // branch on the group whose LP choice is most split: one side keeps its biggest column, the other drops it
      let bg = -1,
        bj = -1,
        bm = 1;
      for (let g = 0; g < ngrp; g++) {
        let mx = 0,
          mj = -1;
        r.x.forEach((v, j) => {
          if (cols[j].grp === g && v > mx) {
            mx = v;
            mj = j;
          }
        });
        if (mx < 1 - 1e-6 && mx < bm) {
          bm = mx;
          bg = g;
          bj = mj;
        }
      }
      if (bg < 0) continue;
      push(nd.ex.concat([{ a: { [bj]: 1 }, t: "<=", b: 0 }]), r.z);
      push(nd.ex.concat([{ a: { [bj]: 1 }, t: ">=", b: 1 }]), r.z);
    }
    return { best, nodes, done: !heap.length || heap.every((h) => best && h.bound <= best.z + TOL) };
  }

  // J = {opts:{rarity:[{n,u,g}]}, slots:{rarity:k}, order:[...], need:[10], W:[10], start, ms}
  function solveMuseum(J) {
    const t0 = Date.now(),
      K = 10,
      EPS = 1e-12;
    const val = (g) => {
      let s = 0;
      for (let k = 0; k < K; k++) s += g[k] * J.W[k];
      return s;
    };
    const neg = new Array(K).fill(false);
    J.order.forEach((r) =>
      J.opts[r].forEach((o) =>
        o.g.forEach((v, k) => {
          if (v < 0) neg[k] = true;
        }),
      ),
    );
    const CS = [];
    for (let k = 0; k < K; k++) if (Math.abs(J.need[k]) > 1e-12 || neg[k]) CS.push(k);
    const dom = (a, b) => {
      for (const k of CS) if (a[k] < b[k] - EPS) return false;
      return val(a) >= val(b) - EPS;
    };
    let exact = true;
    const cols = [];
    J.order.forEach((r, gi) => {
      let os = J.opts[r].map((o) => Object.assign({ v: val(o.g) }, o));
      const k = J.slots[r];
      // a modifier beaten by another modifier on the same mineral is never needed
      os.forEach((o) => {
        if (o.keep) o.v += J.keepBonus || 0;
      });
      const domO = (a, b) => {
        for (const k of CS) if (a.g[k] < b.g[k] - EPS) return false;
        return a.v >= b.v - EPS;
      };
      os = os.filter(
        (o, i) => !os.some((p, j) => j !== i && p.n === o.n && domO(p, o) && (!domO(o, p) || j < i)),
      );
      // an option beaten by at least k other minerals is never needed either
      os = os.filter((o, i) => {
        const ms = new Set();
        os.forEach((p, j) => {
          if (p.n !== o.n && domO(p, o) && (!domO(o, p) || j < i)) ms.add(p.n);
        });
        return ms.size < k;
      });
      if (os.length > 48) {
        exact = false;
        os.sort((a, b) => b.v - a.v);
        const keep = new Set(os.slice(0, 36));
        CS.forEach((c) =>
          os
            .slice()
            .sort((a, b) => b.g[c] - a.g[c])
            .slice(0, 4)
            .forEach((o) => keep.add(o)),
        );
        os = [...keep];
      }
      // every set of k different minerals for this rarity, then only the sets nothing else beats
      const out = [],
        g = new Array(K).fill(0),
        pick = [],
        used = new Set();
      let vv = 0;
      const rec = (st, left) => {
        if (!left) {
          out.push({ g: g.slice(), v: vv, pick: pick.slice() });
          return;
        }
        for (let i = st; i < os.length; i++) {
          const o = os[i];
          if (used.has(o.n)) continue;
          used.add(o.n);
          for (let q = 0; q < K; q++) g[q] += o.g[q];
          vv += o.v;
          pick.push({ n: o.n, u: o.u });
          rec(i + 1, left - 1);
          pick.pop();
          vv -= o.v;
          for (let q = 0; q < K; q++) g[q] -= o.g[q];
          used.delete(o.n);
        }
      };
      if (os.length < k) return;
      rec(0, k);
      out.sort((a, b) => b.v - a.v);
      const keep = [];
      for (const x of out) {
        let d = false;
        for (const y of keep)
          if (domO(y, x)) {
            d = true;
            break;
          }
        if (!d) keep.push(x);
      }
      keep.forEach((x) => cols.push({ grp: gi, v: x.v, a: CS.map((c) => x.g[c]), pick: x.pick, g: x.g }));
    });
    const res = mckp(
      cols,
      J.order.length,
      CS.map((c) => J.need[c] - 1e-9),
      { ms: J.ms, start: J.start },
    );
    const out = {
      done: res.done && exact,
      capped: !exact,
      finished: res.done,
      nodes: res.nodes,
      cols: cols.length,
      ms: Date.now() - t0,
      z: res.best ? res.best.z : null,
      picks: null,
    };
    if (res.best && res.best.pick) {
      out.picks = {};
      res.best.pick.forEach((j, gi) => (out.picks[J.order[gi]] = cols[j].pick));
    }
    return out;
  }
  // ================= page =================
  let S = {
    src: "A",
    paste: "",
    mods: ["None", "Perfect", "Treasured", "Entombed"],
    own: false,
    skip: [],
    priority: [],
    lose: {},
  };
  try {
    Object.assign(S, JSON.parse(localStorage.getItem("mo-s") || "{}"));
  } catch (e) {}
  if (!Array.isArray(S.priority)) S.priority = [];
  if (!S.lose || typeof S.lose !== "object") S.lose = {};
  if (S.goal && STATS.includes(S.goal) && !S.priority.length) S.priority = [S.goal];
  delete S.goal;
  S.priority = S.priority.filter((s) => STATS.includes(s));
  S.paste = String(S.paste || "");
  S.src = String(S.src || "A");
  S.skip = [...new Set(Array.isArray(S.skip) ? S.skip : [])].filter((n) => MINS.some((m) => m.n === n));
  S.mods = (Array.isArray(S.mods) ? S.mods : ["None"]).filter((u) => MODS.some((m) => m[0] === u));
  const save = () => {
    try {
      localStorage.setItem("mo-s", JSON.stringify(S));
    } catch (e) {}
  };
  const getLS = (k) => {
    try {
      return JSON.parse(localStorage.getItem(k) || "null");
    } catch (e) {
      return null;
    }
  };
  const validBoard = (b) => b && ORDER.every((r) => Array.isArray(b[r]));
  function parseSetup(txt) {
    const b = blank();
    let n = 0;
    const fill = {};
    ORDER.forEach((r) => (fill[r] = 0));
    String(txt)
      .split(/\r?\n/)
      .forEach((line) => {
        const m = line.match(/^\s*([A-Za-z]+)\s*:\s*(.+)$/);
        if (!m || /^total/i.test(m[1])) return;
        m[2].split(/,(?![^()]*\))/).forEach((part) => {
          const p = part.trim().match(/^(.+?)\s*(?:\(([^)]+)\))?$/);
          if (!p) return;
          const mm = MIN[p[1].trim().toLowerCase()];
          if (!mm) return;
          const r = mm.r;
          if (b[r].some((s) => s.m === mm.n)) return;
          if (!SLOTS[r] || fill[r] >= SLOTS[r]) return;
          b[r][fill[r]++] = { m: mm.n, u: MOD[(p[2] || "None").trim()] ? (p[2] || "None").trim() : "None" };
          n++;
        });
      });
    return n ? b : null;
  }
  function sources() {
    const L = (getLS("mp-loadouts") || []).filter((o) => o && o.name && validBoard(o.board));
    const o = [["A", "Museum planner board"]];
    if (filled(getLS("mp-board-b"))) o.push(["B", "Museum planner: Museum B (compare)"]);
    L.forEach((x, i) => o.push(["L:" + x.name, "Saved: " + x.name]));
    o.push(["paste", "Paste a setup"]);
    return o;
  }
  function curBoard() {
    if (S.src === "A") return getLS("mp-board");
    if (S.src === "B") return getLS("mp-board-b");
    if (S.src === "paste") return parseSetup(S.paste);
    if (S.src.startsWith("L:")) {
      const x = (getLS("mp-loadouts") || []).find((o) => o && o.name === S.src.slice(2));
      return x && x.board;
    }
    return null;
  }
  const filled = (b) => (b ? ORDER.reduce((a, r) => a + (b[r] || []).filter((x) => x && x.m).length, 0) : 0);
  function drawInputs() {
    const so = sources();
    if (!so.some((x) => x[0] === S.src)) S.src = "A";
    $("src").innerHTML = so
      .map(
        ([v, l]) =>
          `<option value="${escapeHtml(v)}"${v === S.src ? " selected" : ""}>${escapeHtml(l)}</option>`,
      )
      .join("");
    $("pasteBox").hidden = S.src !== "paste";
    $("paste").value = S.paste;
    $("mods").innerHTML = MODS.map(
      (m) =>
        `<label class="ck"><input type="checkbox" data-mod="${escapeHtml(m[0])}"${S.mods.includes(m[0]) ? " checked" : ""}><span>${m[0] === "None" ? "No modifier" : escapeHtml(m[0])}${m[1].length ? ` <small>${escapeHtml(m[1].join(", "))}${m[2] > 1 ? " ×" + m[2] : ""}</small>` : ""}</span></label>`,
    ).join("");
    $("ownOnly").checked = !!S.own;
    $("skips").innerHTML = S.skip
      .map(
        (n) =>
          `<button type="button" class="chip" data-unskip="${escapeHtml(n)}" title="Put ${escapeHtml(n)} back">${escapeHtml(n)} ✕</button>`,
      )
      .join("");
    const b = curBoard(),
      t = b && totalsOf(b);
    // priority chips (click order = rank)
    $("prio").innerHTML = STATS.map((s) => {
      const idx = S.priority.indexOf(s);
      return `<button type="button" class="pchip${idx >= 0 ? " on" : ""}" data-stat="${escapeHtml(s)}">${idx >= 0 ? `<i>${idx + 1}</i>` : ""}${escapeHtml(s)}</button>`;
    }).join("");
    // can-afford-to-lose sliders, one per boosted stat, flat value 0..current
    const boosted = STATS.map((s, i) => [s, i]).filter(([, i]) => t && Math.abs(t[i]) > 1e-9);
    $("lose").innerHTML = boosted.length
      ? boosted
          .map(([s, i]) => {
            const mx = r4(Math.max(0, t[i])),
              val = r4(Math.max(0, Math.min(mx, +(S.lose[s] || 0))));
            return `<div class="lrow" data-stat="${escapeHtml(s)}"><span class="ls">${escapeHtml(s)}</span><input type="range" class="lrng" min="0" max="${mx}" step="any" value="${val}" aria-label="${escapeHtml(s)} you can lose"><input type="number" class="lnum" min="0" max="${mx}" step="any" value="${val || ""}" placeholder="0"><span class="lmax" title="Your museum now, and the lowest you allow">${fxT(t[i])}${val ? ` → ${fxT(t[i] - val)}` : ""}</span></div>`;
          })
          .join("")
      : `<p class="hint" data-lx="l-m0">Fill your museum to set loss limits.</p>`;
    $("curSum").innerHTML =
      b && filled(b)
        ? STATS.map((s, i) => (Math.abs(t[i]) > 1e-9 ? `<span>${s} <b>${fxT(t[i])}</b></span>` : "")).join(
            "",
          ) + `<span>${filled(b)} of 18 displays</span>`
        : `<p class="hint">${S.src === "paste" ? "Paste a setup above." : "That museum is empty. Fill it in the Museum planner first."}</p>`;
  }
  $("src").onchange = (e) => {
    S.src = e.target.value;
    save();
    drawInputs();
  };
  $("paste").oninput = (e) => {
    S.paste = e.target.value;
    save();
    drawInputs();
  };
  $("mods").addEventListener("change", (e) => {
    const m = e.target.dataset.mod;
    if (!m) return;
    S.mods = e.target.checked ? [...new Set([...S.mods, m])] : S.mods.filter((x) => x !== m);
    save();
  });
  $("ownOnly").onchange = (e) => {
    S.own = e.target.checked;
    save();
  };
  $("prio").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-stat]");
    if (!btn) return;
    const s = btn.dataset.stat,
      i = S.priority.indexOf(s);
    if (i >= 0) S.priority.splice(i, 1);
    else S.priority.push(s);
    save();
    drawInputs();
  });
  $("lose").addEventListener("input", (e) => {
    const row = e.target.closest(".lrow");
    if (!row) return;
    const s = row.dataset.stat,
      mx = +e.target.max || 0;
    let v = Math.max(0, Math.min(mx, +e.target.value || 0));
    if (+e.target.value > mx) e.target.value = mx;
    const rng = row.querySelector(".lrng"),
      num = row.querySelector(".lnum");
    if (e.target === rng) num.value = v || "";
    else rng.value = v;
    const cur = mx;
    row.querySelector(".lmax").textContent = fxT(cur) + (v ? " → " + fxT(cur - v) : "");
    if (v > 0) S.lose[s] = v;
    else delete S.lose[s];
    save();
  });
  $("skips").addEventListener("click", (e) => {
    const b = e.target.closest("[data-unskip]");
    if (!b) return;
    S.skip = S.skip.filter((x) => x !== b.dataset.unskip);
    save();
    drawInputs();
  });
  makeAutocomplete({
    inp: $("skipIn"),
    free: true,
    strict: "pick",
    items: MINS.filter((m) => m.mu).map((m) => ({ n: m.n, tag: m.r, ic: m.ic, col: rc(m.r) })),
    pick: (x) => {
      if (!S.skip.includes(x.n)) S.skip.push(x.n);
      $("skipIn").value = "";
      save();
      drawInputs();
    },
  });

  // run the search in a Web Worker so the page stays responsive; fall back to running it here
  let worker = null;
  function runSearch(J) {
    return new Promise((res) => {
      try {
        if (!worker) {
          const src =
            [lp, mckp, solveMuseum].map((f) => f.toString()).join("\n") +
            "\nonmessage=e=>postMessage(solveMuseum(e.data));";
          worker = new Worker(URL.createObjectURL(new Blob([src], { type: "text/javascript" })));
        }
        worker.onmessage = (e) => res(e.data);
        worker.onerror = () => {
          worker = null;
          setTimeout(() => res(solveMuseum(J)), 20);
        };
        worker.postMessage(J);
      } catch (e) {
        setTimeout(() => res(solveMuseum(J)), 20);
      }
    });
  }

  let LAST = null;
  $("go").onclick = async () => {
    const b = curBoard();
    if (!b || !filled(b)) {
      $("out").innerHTML =
        '<p class="hint">That museum is empty. Fill it in the Museum planner or paste a setup first.</p>';
      return;
    }
    const cur = totalsOf(b);
    const own = (() => {
      try {
        return window.parent.ptStore.all();
      } catch (e) {
        return {};
      }
    })();
    const onBoard = new Set();
    ORDER.forEach((r) => (b[r] || []).forEach((s) => s && s.m && onBoard.add(s.m)));
    // priority queue -> tiered weights (first pick dominates, then the next…); empty queue improves every boosted stat evenly
    const PQ = S.priority.filter((s) => STATS.includes(s));
    const W = STATS.map((s, i) => {
      const base = 1 / (1 + Math.max(0, cur[i]));
      const idx = PQ.indexOf(s);
      if (idx >= 0) return base * Math.pow(100, Math.min(4, PQ.length - 1 - idx));
      return PQ.length ? base * 0.01 : Math.abs(cur[i]) > 1e-9 ? base : base * 0.01;
    });
    // can-afford-to-lose: drop each stat's floor by the amount set (flat, clamped to its current value)
    const need = cur.map((v, k) => {
      const lose = Math.max(0, Math.min(Math.max(0, v), +(S.lose[STATS[k]] || 0)));
      return v - lose;
    });
    const opts = {};
    ORDER.forEach((r) => {
      opts[r] = [];
      MINS.filter((m) => m.r === r).forEach((m) => {
        if (!onBoard.has(m.n) && (S.skip.includes(m.n) || (S.own && !(own[m.n] || {}).own))) return;
        const only = MO(m.n);
        const mods = only ? [only] : S.mods.filter((u) => MOD[u] && MA(m.n, u));
        // whatever is on the board now always counts as possible
        ORDER.forEach((rr) =>
          (b[rr] || []).forEach((s) => {
            if (s && s.m === m.n && s.u && MOD[s.u] && !mods.includes(s.u)) mods.push(s.u);
          }),
        );
        mods.forEach((u) =>
          opts[r].push({
            n: m.n,
            u,
            g: gainOf(r, { m: m.n, u }),
            keep: ORDER.some((rr) => (b[rr] || []).some((s) => s && s.m === m.n && (s.u || "None") === u)),
          }),
        );
      });
    });
    const KB = 1e-5,
      curVal = cur.reduce((a, v, i) => a + v * W[i], 0) + KB * filled(b);
    $("out").innerHTML = '<div class="busy"><div class="spin"></div>Checking every combination…</div>';
    $("go").disabled = true;
    const res = await runSearch({
      opts,
      slots: SLOTS,
      order: ORDER,
      need,
      W,
      keepBonus: KB,
      start: { z: curVal + 1e-6, pick: null },
      ms: 9000,
    });
    $("go").disabled = false;
    LAST = { b, cur, res, W, opts };
    show();
    if (window.innerWidth < 880) $("out").scrollIntoView({ behavior: "smooth", block: "start" });
  };

  function placed(b, picks) {
    // put the new minerals in the displays where the same mineral already is, the rest in order
    const nb = blank();
    ORDER.forEach((r) => {
      const now = (b[r] || []).map((s) => s || { m: null, u: "None" }),
        nw = (picks[r] || []).slice(),
        out = new Array(SLOTS[r]).fill(null);
      now.forEach((s, i) => {
        const j = nw.findIndex((x) => x.n === s.m);
        if (j >= 0) {
          out[i] = { m: nw[j].n, u: nw[j].u };
          nw.splice(j, 1);
        }
      });
      for (let i = 0; i < SLOTS[r]; i++)
        if (!out[i]) out[i] = nw.length ? ((x) => ({ m: x.n, u: x.u }))(nw.shift()) : { m: null, u: "None" };
      nb[r] = out;
    });
    return nb;
  }
  const mineHTML = (n, u) =>
    n
      ? `<span class="mn mlink" data-mineral="${escapeHtml(n)}" title="Open ${escapeHtml(n)}">${ic(n)}<span>${escapeHtml(n)}<small>${escapeHtml(u || "None")}</small></span></span>`
      : '<span class="mn"><span>Empty</span></span>';
  function statTable(a, b2) {
    const rows = STATS.map((s, i) => [s, a[i], b2[i]]).filter(
      ([, x, y]) => Math.abs(x) > 1e-9 || Math.abs(y) > 1e-9,
    );
    return `<table class="t"><tr><th>Stat</th><th>Now</th><th>After</th><th>Change</th></tr>${rows
      .map(([s, x, y]) => {
        const d = y - x,
          z = Math.abs(d) < 1e-9;
        return `<tr><td>${s}</td><td>${fxT(x)}</td><td>${fxT(y)}</td><td class="${z ? "same" : d > 0 ? "up" : "down"}">${z ? "=" : arr(d)}</td></tr>`;
      })
      .join("")}</table>`;
  }
  let NEWB = null;
  function show() {
    const { b, cur, res, W, opts } = LAST;
    const o = $("out");
    const proof = res.done
      ? "Every combination was checked, so this is the best possible."
      : !res.finished
        ? `Stopped after ${Math.round(res.ms / 1000)}s, so this is the best it found, not proven best. Untick modifiers you don't need to make it faster.`
        : "With this many modifiers ticked it only checked the strongest options for each rarity, so this is very likely but not proven best. Untick modifiers you don't need for a full check.";
    if (res.picks) {
      NEWB = placed(b, res.picks);
      const nt = totalsOf(NEWB);
      const ch = [];
      ORDER.forEach((r) =>
        NEWB[r].forEach((s, i) => {
          const was = (b[r] || [])[i] || { m: null, u: "None" };
          if (was.m !== s.m || (was.u || "None") !== (s.u || "None")) ch.push({ r, was, s });
        }),
      );
      const up = STATS.filter((s, i) => nt[i] > cur[i] + 1e-9).length,
        down = STATS.filter((s, i) => nt[i] < cur[i] - 1e-9).length;
      const gist = down
        ? `raise ${up} stat${up === 1 ? "" : "s"} and lower ${down} you allowed to drop`
        : `raise ${up} stat${up === 1 ? "" : "s"} without lowering any`;
      o.innerHTML = `<div class="verdict yes"><div><b>Yes, it can be improved</b><span>${ch.length} swap${ch.length === 1 ? "" : "s"} ${gist}. ${proof}</span></div></div>
      <h3 class="sec">Swaps</h3><div class="swaps">${ch.map((c) => `<div class="sw" style="--rc:${rc(c.r)}"><span class="rr">${c.r}</span><span class="old">${mineHTML(c.was.m, c.was.u)}</span><span class="ar">→</span>${mineHTML(c.s.m, c.s.u)}</div>`).join("")}</div>
      <h3 class="sec">What it does</h3>${statTable(cur, nt)}
      <div class="acts"><button type="button" class="btn pri" id="toCmp">Compare in the Museum planner</button><button type="button" class="btn" id="toPl">Open in the Museum planner</button><button type="button" class="btn" id="toRoute">Open in Farm route</button><button type="button" class="btn" id="cpTxt">Copy as text</button><button type="button" class="btn" id="toImg">Save as image</button></div>`;
      $("toImg").onclick = () => ptExportSave("Museum improvement", { els: o });
      $("toCmp").onclick = () => {
        try {
          window.parent.ptSendMuseum("compare", NEWB, "Improved");
        } catch (e) {}
      };
      $("toRoute").onclick = () => {
        try {
          window.parent.ptSendMuseum("route", NEWB);
        } catch (e) {}
      };
      $("toPl").onclick = () => {
        try {
          window.parent.ptSendMuseum("planner", NEWB, "Improved museum");
        } catch (e) {}
      };
      $("cpTxt").onclick = () => {
        const t = totalsOf(NEWB);
        const txt =
          ORDER.map(
            (r) =>
              r +
              ": " +
              NEWB[r]
                .map((x) => (x.m ? x.m + (x.u && x.u !== "None" ? " (" + x.u + ")" : "") : "empty"))
                .join(", "),
          ).join("\n") +
          "\n\nTotal: " +
          STATS.map((s, i) => (Math.abs(t[i]) > 1e-9 ? s + " " + fxT(t[i]) : ""))
            .filter(Boolean)
            .join(", ");
        try {
          navigator.clipboard.writeText(txt).then(() => ptToast && ptToast("Copied"));
        } catch (e) {}
      };
      return;
    }
    // nothing beats it on every stat: list the single swaps with the most gain, and what each costs
    const val = (g) => g.reduce((a, v, i) => a + v * W[i], 0);
    const onBoard = new Set();
    ORDER.forEach((r) => (b[r] || []).forEach((s) => s && s.m && onBoard.add(s.m)));
    const T = [];
    ORDER.forEach((r) =>
      (b[r] || []).forEach((s, i) => {
        const g0 = gainOf(r, s);
        opts[r].forEach((op) => {
          if (op.n !== s.m && onBoard.has(op.n)) return;
          if (op.n === s.m && op.u === (s.u || "None")) return;
          const d = op.g.map((v, k) => v - g0[k]);
          const v = val(d);
          // only real gains: what it adds has to be more than what it takes away (no even swaps like -0.5 Luck for +0.5 Size Boost)
          const net = d.reduce((a, x) => a + x, 0);
          if (v > 1e-9 && net > 1e-6) T.push({ r, i, s, op, d, v });
        });
      }),
    );
    T.sort((x, y) => y.v - x.v);
    const seen = new Set(),
      from = {},
      top = [];
    for (const t of T) {
      const k = t.r + t.i;
      if (seen.has(t.op.n) || (from[k] || 0) >= 2) continue;
      seen.add(t.op.n);
      from[k] = (from[k] || 0) + 1;
      top.push(t);
      if (top.length >= 8) break;
    }
    const fxl = (d) =>
      STATS.map((s, i) =>
        Math.abs(d[i]) > 1e-9 ? `<span class="${d[i] > 0 ? "up" : "down"}">${s} ${arr(d[i])}</span>` : "",
      )
        .filter(Boolean)
        .join(", ");
    o.innerHTML = `<div class="verdict"><div><b>${res.done ? "Your museum can't be improved" : "No improvement found"}</b><span>${res.done ? "Nothing beats it without lowering at least one stat, with the modifiers and minerals you allowed." : proof}</span></div></div>
    ${top.length ? `<h3 class="sec">Best trades if you're happy to lose a little</h3><p class="hint">One display changed at a time, and each adds more stats in total than it takes away. Ranked by ${S.priority.length ? "your priorities (top: " + escapeHtml(S.priority[0]) + ")" : "total gain in the stats your museum boosts"}.</p><div class="acts" data-lx="l-53896a"><button type="button" class="btn" id="toImg">Save as image</button></div><div class="swaps" data-lx="l-9e3c4c">${top.map((t) => `<div class="trade" style="--rc:${rc(t.r)}"><div class="top"><span class="rr">${t.r}</span>${mineHTML(t.s.m, t.s.u)}<span class="ar">→</span>${mineHTML(t.op.n, t.op.u)}</div><div class="fx">${fxl(t.d)}</div></div>`).join("")}</div>` : '<p class="hint" data-lx="l-5371db">No single swap gains more than it loses either.</p>'}`;
    const ib = document.getElementById("toImg");
    if (ib) ib.onclick = () => ptExportSave("Museum trades", { els: o });
  }
  const IMGC = {
    Common: "#a3adb8",
    Uncommon: "#6cc46e",
    Rare: "#68a6f0",
    Epic: "#b880ee",
    Legendary: "#f2b53a",
    Mythic: "#f0687f",
    Exotic: "#f17ad6",
  };
  const loadImg = (src) =>
    new Promise((r) => {
      const i = new Image();
      i.onload = () => r(i);
      i.onerror = () => r(null);
      i.src = src;
    });
  function rr(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }
  function fit(c, t, max) {
    t = String(t);
    if (c.measureText(t).width <= max) return t;
    while (t.length > 1 && c.measureText(t + "…").width > max) t = t.slice(0, -1);
    return t + "…";
  }
  drawInputs();
  window.addEventListener("storage", () => drawInputs());
  window.ptStoreChanged = () => {};
})();
