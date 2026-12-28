(() => {
  // every craftable piece with its reforge numbers, from the shared equipment data (src/data/equip.js).
  // Each stat there is [stat, 5★ min, 5★ max, 6★ min, 6★ max, is %, roll step]; here it becomes
  // [stat, min, 1★ max, roll step, step per star] (the top rises by one step per star, the bottom stays), stats A to Z
  const RF = gameData.equip
    .filter((e) => e.st && e.st.every((x) => x.length > 6))
    .map((e) => ({
      n: e.n,
      slot: e.slot,
      r: e.r,
      p: e.price,
      c: e.cur,
      lim: !!e.ev,
      st: e.st
        .map((x) => {
          const q = +(x[4] - x[2]).toFixed(9);
          return [x[0], x[1], +(x[2] - 4 * q).toFixed(9), x[6], q];
        })
        .sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)),
    }));
  const $ = (id) => document.getElementById(id);
  const EQ = {};
  (gameData.equip || []).forEach((x) => (EQ[x.n] = x));
  const eqImg = (n) => {
    const x = EQ[n];
    return x && x.img ? (gameData.eimg || {})[x.img] || "" : "";
  };
  const BY = {};
  RF.forEach((x) => (BY[x.n] = x));
  const ITEMS = RF.slice().sort((a, b) => a.n.localeCompare(b.n));
  let S = {
    item: "",
    done: "",
    goal: "max",
    pct: 95,
    bud: "",
    star: 5,
    mast: 0,
    cl: false,
    clm: "stat",
    floor: "",
    rise: 1,
  };
  try {
    Object.assign(S, JSON.parse(localStorage.getItem("rf-s") || "{}"));
  } catch (e) {}
  if (!BY[S.item]) S.item = "";
  const save = () => {
    try {
      localStorage.setItem("rf-s", JSON.stringify(S));
    } catch (e) {}
  };
  // at N stars a stat rolls from its minimum up to (1★ max + (N-1) × quality step), in roll steps; every value equally likely
  const bound = (s) => s[2] + (Math.min(6, Math.max(1, +S.star || 5)) - 1) * s[4];
  const steps = (s) => {
    const lo = s[1],
      hi = bound(s),
      rs = s[3];
    return rs > 0 && hi > lo ? Math.floor((hi - lo) / rs + 1e-6) + 1 : 1;
  };
  const topVal = (s) => s[1] + (steps(s) - 1) * s[3];
  // the Nth reforge (N done before it) costs Price × (1 + 0.5 × N^1.8), rounded
  const costN = (p, n) => Math.floor(p * (1 + 0.5 * Math.pow(n, 1.8)) + 0.5);
  // total cost of k reforges starting after r0 done: summed exactly when small, by the integral when huge
  function costK(p, r0, k) {
    if (!(k > 0)) return 0;
    if (k <= 2e5) {
      let t = 0;
      for (let n = r0; n < r0 + k; n++) t += costN(p, n);
      return t;
    }
    const F = (x) => x + (0.5 * Math.pow(Math.max(0, x), 2.8)) / 2.8;
    return p * (F(r0 + k - 0.5) - F(Math.max(0, r0 - 0.5)));
  }
  // average cost until it lands, with chance q each reforge
  function expCost(p, r0, q) {
    if (!(q > 0)) return Infinity;
    if (q >= 1) return costN(p, r0);
    if (1 / q < 1e5) {
      let t = 0,
        s = 1;
      for (let n = r0; s > 1e-12; n++) {
        t += s * costN(p, n);
        s *= 1 - q;
      }
      return t;
    }
    return p * (1 / q + 0.5 * 1.67649 * Math.pow(1 / q + r0, 1.8));
  }
  // chance of a roll % of at least X: every stat's position is spread evenly over its steps, roll % is their average
  // where one stat can land: [position 0..1 in its range, chance] for each value it can roll.
  // Mastery raises the floor (no value below that share of the range); Crafter's Luck per stat rolls twice and keeps the higher
  // The reforge floor: each reforge raises the lowest roll a stat can land on, up to 50% of its range.
  // Counted per stat like Crafting Mastery, which is added on top (50% floor + 25% mastery = 75%). How fast it rises isn't known: "rise" per reforge is a guess.
  const FLOOR_MAX = 50;
  const floorAt = (i) => Math.min(FLOOR_MAX, Math.max(0, +S.floor || 0) + i * Math.max(0, +S.rise || 0));
  const mastery = () => Math.min(25, Math.max(0, +S.mast || 0));
  // the lowest roll a stat can land on at a reforge floor, Crafting Mastery included
  const lowestRoll = (floor) => Math.min(100, floor + mastery());
  let FL = 0;
  function statDist(s) {
    const n = steps(s);
    if (n <= 1) return [[1, 1]];
    const f = lowestRoll(FL) / 100;
    const k0 = Math.min(n - 1, Math.ceil(f * (n - 1) - 1e-9)),
      m = n - k0;
    return Array.from({ length: m }, (_, j) => [
      (k0 + j) / (n - 1),
      S.cl && S.clm !== "item" ? (2 * j + 1) / (m * m) : 1 / m,
    ]);
  }
  // chance of every stat at its max, for one roll
  const pMax1 = (item) =>
    item.st.reduce((a, s) => {
      const d = statDist(s);
      return a * d[d.length - 1][1];
    }, 1);
  // chance of a roll % of at least X for one roll: roll % is the average of where each stat landed
  function pAtLeast1(item, x) {
    const st = item.st.filter((s) => steps(s) > 1);
    if (!st.length) return 1;
    const R = 2000;
    let dist = new Float64Array(st.length * R + 1);
    dist[0] = 1;
    let top = 0;
    st.forEach((s) => {
      const sd = statDist(s);
      const nd = new Float64Array(st.length * R + 1);
      for (let a = 0; a <= top; a++) {
        const v = dist[a];
        if (!v) continue;
        for (const [pos, pr] of sd) nd[a + Math.round(pos * R)] += v * pr;
      }
      top += R;
      dist = nd;
    });
    const need = Math.ceil((x / 100) * st.length * R - 1e-9);
    let p = 0;
    for (let a = need; a <= top; a++) p += dist[a];
    return Math.min(1, p);
  }
  // Crafter's Luck per item: two whole rolls, the better one kept, so it lands if either does
  const perItem = (p) => (S.cl && S.clm === "item" ? 1 - Math.pow(1 - p, 2) : p);
  // chance of the goal for one reforge at a floor (0–50)
  function qAt(it, floor, pc) {
    FL = floor;
    const q = perItem(S.goal === "max" ? pMax1(it) : pAtLeast1(it, pc));
    FL = 0;
    return q;
  }
  // the coming reforges: chance i reforges from now, as the floor rises (constant once it hits 50%)
  function plan(it, pc) {
    const C = {};
    const q = (i) => {
      const f = Math.round(floorAt(i) * 10) / 10;
      return C[f] != null ? C[f] : (C[f] = qAt(it, f, pc));
    };
    const rise = Math.max(0, +S.rise || 0),
      cap = rise > 0 ? Math.ceil((FLOOR_MAX - floorAt(0)) / rise) : 0;
    return { q, cap: Math.max(0, cap), qEnd: q(Math.max(0, cap)) };
  }
  // reforges needed for a chance c, with the chance changing each reforge
  function needKP(P, c) {
    if (P.qEnd >= 1 && P.cap === 0) return 1;
    let miss = 1;
    for (let i = 0; i <= P.cap; i++) {
      miss *= 1 - P.q(i);
      if (1 - miss >= c) return i + 1;
    }
    const qe = P.qEnd;
    if (!(qe > 0)) return Infinity;
    if (qe >= 1) return P.cap + 2;
    return P.cap + 1 + Math.ceil(Math.log((1 - c) / miss) / Math.log(1 - qe));
  }
  // average cost until it lands
  function expCostP(p, r0, P) {
    let t = 0,
      surv = 1;
    for (let i = 0; i <= P.cap && surv > 1e-12; i++) {
      t += surv * costN(p, r0 + i);
      surv *= 1 - P.q(i);
    }
    if (surv <= 1e-12) return t;
    const qe = P.qEnd;
    if (!(qe > 0)) return Infinity;
    const r1 = r0 + P.cap + 1;
    if (1 / qe < 1e5) {
      for (let n = r1; surv > 1e-12; n++) {
        t += surv * costN(p, n);
        surv *= 1 - qe;
      }
      return t;
    }
    return t + surv * expCost(p, r1, qe);
  }
  // chance of having it within k reforges
  function pWithin(P, k) {
    let miss = 1;
    const m = Math.min(k, P.cap + 1);
    for (let i = 0; i < m; i++) miss *= 1 - P.q(i);
    if (k > m) miss *= Math.pow(1 - P.qEnd, k - m);
    return 1 - miss;
  }
  const big = (v) => {
    if (!isFinite(v)) return "∞";
    const a = Math.abs(v);
    const U = [
      [1e33, "Dc"],
      [1e30, "No"],
      [1e27, "Oc"],
      [1e24, "Sp"],
      [1e21, "Sx"],
      [1e18, "Qi"],
      [1e15, "Qa"],
      [1e12, "T"],
      [1e9, "B"],
      [1e6, "M"],
      [1e3, "K"],
    ];
    if (a >= 1e36) return v.toExponential(1).replace("e+", "e");
    for (const [u, l] of U) if (a >= u) return formatNumber(v / u, a / u < 10 ? 2 : a / u < 100 ? 1 : 0) + l;
    return formatNumber(v, 0);
  };
  const money = (v, c) => (c === "$" ? "$" + big(v) : big(v) + " " + c);
  const oneIn = (q) =>
    q >= 1 ? "Every time" : q >= 0.5 ? formatNumber(q * 100, 1) + "%" : "1 in " + big(1 / q);
  // reforges needed for a chance c of having it
  const needK = (q, c) => (q >= 1 ? 1 : Math.ceil(Math.log(1 - c) / Math.log(1 - q)));
  // over this, it isn't something money can realistically reach
  const LIMIT = { "$": 1e12, Candy: 1e5, Ornaments: 1e5 };
  // money as typed: 5b, 2.5t, 300m or a plain number
  const parseMoney = (v) => {
    const m = String(v || "")
      .trim()
      .toLowerCase()
      .replace(/[$,\s]/g, "")
      .match(/^(\d*\.?\d+)(k|m|b|t|qa)?$/);
    if (!m) return NaN;
    return +m[1] * ({ k: 1e3, m: 1e6, b: 1e9, t: 1e12, qa: 1e15 }[m[2]] || 1);
  };
  // how many reforges a budget buys, starting after r0 done
  function affordable(p, r0, b) {
    let lo = 0,
      hi = 1;
    while (costK(p, r0, hi) <= b && hi < 1e12) hi *= 2;
    while (hi - lo > 1) {
      const m = Math.floor((lo + hi) / 2);
      costK(p, r0, m) <= b ? (lo = m) : (hi = m);
    }
    return lo;
  }
  makeAutocomplete({
    inp: $("item"),
    items: ITEMS.map((x) => ({ n: x.n, tag: x.r, ic: eqImg(x.n), col: rarityColor(x.r) })),
    cur: () => S.item,
    icon: () => eqImg(S.item),
    pick: (x) => {
      S.item = x.n;
      save();
      render();
    },
  });
  $("cl").addEventListener("change", () => {
    S.cl = $("cl").checked;
    save();
    render();
  });
  $("bud").addEventListener("input", () => {
    S.bud = $("bud").value;
    save();
    render();
  });
  $("bud").addEventListener("change", () => {
    if (!$("bud").value.trim() || parseMoney($("bud").value) > 0) return;
    $("bud").value = "";
    S.bud = "";
    save();
    render();
    ptSay("Write the budget as a number, like 50b or 2.5t");
  });
  $("done").addEventListener("input", () => {
    S.done = $("done").value;
    save();
    render();
  });
  $("pct").addEventListener("input", () => {
    S.pct = $("pct").value;
    save();
    render();
  });
  $("floor").addEventListener("input", () => {
    S.floor = $("floor").value;
    save();
    render();
  });
  $("rise").addEventListener("input", () => {
    S.rise = $("rise").value;
    save();
    render();
  });
  document.addEventListener("click", (e) => {
    const g = e.target.closest("[data-goal]");
    if (g) {
      S.goal = g.dataset.goal;
      save();
      render();
      return;
    }
    const ma = e.target.closest("[data-mast]");
    if (ma) {
      S.mast = +ma.dataset.mast;
      save();
      render();
      return;
    }
    const cm = e.target.closest("[data-clm]");
    if (cm) {
      S.clm = cm.dataset.clm;
      save();
      render();
      return;
    }
    const st = e.target.closest("[data-star]");
    if (st) {
      S.star = +st.dataset.star;
      save();
      render();
    }
  });
  function render() {
    const it = BY[S.item];
    $("item").value = S.item;
    if (document.activeElement !== $("done")) $("done").value = S.done;
    if (document.activeElement !== $("pct")) $("pct").value = S.pct;
    if (document.activeElement !== $("bud")) $("bud").value = S.bud;
    if (document.activeElement !== $("floor")) $("floor").value = S.floor;
    if (document.activeElement !== $("rise")) $("rise").value = S.rise;
    document
      .querySelectorAll("[data-goal]")
      .forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.goal === S.goal)));
    document
      .querySelectorAll("[data-mast]")
      .forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.mast === +S.mast)));
    document
      .querySelectorAll("[data-clm]")
      .forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.clm === S.clm)));
    $("cl").checked = !!S.cl;
    $("clmW")
      .querySelectorAll("button")
      .forEach((b) => (b.disabled = !S.cl));
    document
      .querySelectorAll("[data-star]")
      .forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.star === +S.star)));
    {
      const on = S.goal === "pct";
      $("pct").disabled = !on;
      $("pctF").classList.toggle("ptoff", !on);
    }
    if (!it) {
      $("res").innerHTML =
        '<p class="hint">Pick the ring, necklace or charm you want to reforge above to see your chances and what it costs.</p>';
      return;
    }
    const r0 = Math.max(0, Math.floor(+S.done || 0)),
      pc = Math.min(100, Math.max(0, +S.pct || 0));
    const all = it.st.reduce((a, s) => a * steps(s), 1),
      PL = plan(it, pc),
      q = PL.q(0);
    const goalTxt =
      S.goal === "max" ? "a 100% roll (every stat maxed)" : `a roll of ${formatNumber(pc, 1)}% or better`;
    const k50 = needKP(PL, 0.5),
      k90 = needKP(PL, 0.9),
      k99 = needKP(PL, 0.99);
    const c50 = costK(it.p, r0, k50),
      c90 = costK(it.p, r0, k90),
      c99 = costK(it.p, r0, k99),
      ce = expCostP(it.p, r0, PL);
    const kAvg = (() => {
      let t = 0,
        surv = 1;
      for (let i = 0; i <= PL.cap && surv > 1e-12; i++) {
        t += surv;
        surv *= 1 - PL.q(i);
      }
      return surv > 1e-12 && PL.qEnd > 0 ? t + surv / PL.qEnd : t;
    })();
    const bud = parseMoney(S.bud),
      hasB = isFinite(bud) && bud > 0,
      lim = hasB ? bud : LIMIT[it.c] || 1e12,
      ok = isFinite(c90) && c90 <= lim;
    const kb = hasB ? affordable(it.p, r0, bud) : 0,
      pb = hasB ? pWithin(PL, kb) : 0;
    const budLine = !hasB
      ? `<p class="hint">Type the money you can spend above to see your chance within it.</p>`
      : hasB
        ? `<p class="hint">With ${money(bud, it.c)} you can afford ${formatNumber(kb, 0)} reforge${kb === 1 ? "" : "s"}: about a ${pb >= 0.9995 ? "100" : pb < 0.001 && pb > 0 ? "<0.1" : formatNumber(pb * 100, 1)}% chance of ${goalTxt}.</p>`
        : "";
    const verdict =
      q >= 1
        ? `<div class="verdict ok"><b>Every reforge gets it</b>Nothing about this item can roll lower.</div>`
        : ok
          ? `<div class="verdict ok"><b>Recommended budget: ${money(c90, it.c)}</b>That's enough for about ${formatNumber(k90, 0)} reforge${k90 === 1 ? "" : "s"}, which gets ${goalTxt} 9 times out of 10. On average it takes ${formatNumber(kAvg, kAvg < 10 ? 1 : 0)} reforge${kAvg < 1.5 ? "" : "s"} and ${money(ce, it.c)}.</div>`
          : hasB
            ? `<div class="verdict no"><b>A 90% chance is over your budget</b>It takes about ${big(k90)} reforges and ${money(c90, it.c)}.</div>`
            : `<div class="verdict no"><b>Not realistic</b>Even a 50% chance of ${goalTxt} takes about ${big(k50)} reforges and ${money(c50, it.c)}, because each reforge costs more than the last.${S.goal === "max" ? " Try a lower roll % instead." : ""}</div>`;
    FL = floorAt(0);
    const rows = it.st
      .map((s) => {
        const n = steps(s);
        return `<tr><td>${escapeHtml(s[0])}</td><td class="n">${formatNumber(s[1], 3)} to ${formatNumber(topVal(s), 3)}</td><td class="n">${formatNumber(s[3], 3)}</td><td class="n">${formatNumber(n, 0)}</td><td class="n">${(() => {
          const d = statDist(s),
            pm = d[d.length - 1][1];
          return n > 1 && pm < 1 ? oneIn(pm) : "Always";
        })()}</td></tr>`;
      })
      .join("");
    FL = 0;
    $("res").innerHTML =
      `<div class="rh">${eqImg(it.n) ? `<img src="${eqImg(it.n)}" alt="">` : ""}<span><b style="color:${rarityColor(it.r)}">${escapeHtml(it.n)}</b><small>${S.star}★ ${escapeHtml(it.r)} ${escapeHtml(it.slot)}${+S.mast ? `, ${S.mast}% mastery` : ""}${S.cl ? `, Crafter's Luck (${S.clm === "item" ? "per item" : "per stat"})` : ""}, crafting price ${money(it.p, it.c)}${it.lim ? ", limited" : ""}</small></span></div>
    <div class="sum"><div><span class="lab">Chance each reforge</span><b>${oneIn(q)}</b><span class="hint">for ${goalTxt}</span></div>
      <div><span class="lab">Lowest roll now</span><b>${formatNumber(lowestRoll(floorAt(0)), 1)}%</b><span class="hint">${mastery() ? `${formatNumber(floorAt(0), 1)}% floor + ${mastery()}% mastery, ` : ""}${floorAt(0) >= FLOOR_MAX ? "at the max" : !(+S.rise > 0) ? "counted as fixed" : `${lowestRoll(FLOOR_MAX)}% in about ${formatNumber(PL.cap, 0)} reforge${PL.cap === 1 ? "" : "s"}`}</span></div>
      <div><span class="lab">Next reforge costs</span><b>${money(costN(it.p, r0), it.c)}</b><span class="hint">reforge #${formatNumber(r0 + 1, 0)}</span></div>
      <div><span class="lab">50% chance</span><b>${q >= 1 ? "1" : big(k50)}</b><span class="hint">reforges, ${money(c50, it.c)}</span></div>
      <div><span class="lab">90% chance</span><b>${q >= 1 ? "1" : big(k90)}</b><span class="hint">reforges, ${money(c90, it.c)}</span></div>
      <div><span class="lab">99% chance</span><b>${q >= 1 ? "1" : big(k99)}</b><span class="hint">reforges, ${money(c99, it.c)}</span></div></div>
    ${verdict}${budLine}
    <div class="tw"><table class="t"><tr><th>Stat</th><th class="n">Roll range (${S.star}★)</th><th class="n">Step</th><th class="n">Possible values</th><th class="n">Chance of max</th></tr>${rows}</table></div>
    <p class="hint">The chances above already count the reforge floor rising by ${formatNumber(+S.rise || 0, 1)}% each reforge until it reaches 50%${mastery() ? `, plus ${mastery()}% from Crafting Mastery` : ""}.</p><p class="hint">Percent stats are shown in %. All ${formatNumber(it.st.length, 0)} stats together can land ${big(all)} different ways.</p>`;
  }
  FL = 0;
  render();
})();
