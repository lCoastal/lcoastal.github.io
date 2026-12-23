(() => {
  const $ = (id) => document.getElementById(id);
  let S = { cap: "", want: "", dv: "rows" };
  try {
    Object.assign(S, JSON.parse(localStorage.getItem("ps-s") || "{}"));
  } catch (e) {}
  const youPush = ptYouLink(S, { cap: "cap" }, () => {
    $("cap").value = S.cap;
    render();
  });
  const save = () => {
    try {
      localStorage.setItem("ps-s", JSON.stringify(S));
    } catch (e) {}
    youPush();
  };
  ptPageButtons(
    $("acts"),
    () => "Pan size " + (S.cap || ""),
    () => {
      const r = ptPageRead(null, [
        { h: "Minerals per pan", el: $("sum") },
        { h: "Capacity you need for " + (S.want || "") + " minerals", el: $("need") },
      ]);
      r.title = "Pan size";
      if (CHART && !$("distCard").hidden) r.chart = CHART;
      r.sub = [+S.cap > 0 ? "Capacity " + Number(S.cap).toLocaleString("en-US") : "Any capacity"];
      return r;
    },
    "Estimates from a fitted model, so actual results can differ.",
  );
  // fewest = ½√C and most = 2.5√C, both rounded down like in the game, average = shared panItems (the game's formula); the spread at your capacity comes from panSizeCdf
  const lo = (C) => Math.floor(0.5 * Math.sqrt(C)),
    hi = (C) => Math.max(1, Math.floor(2.5 * Math.sqrt(C) + 1e-9));
  // how common each pan size is: share of logged full pans (14,306 pans, capacity 5,600-10,500) by minerals ÷ √capacity,
  // in steps of 0.05 starting at 0.45. Turned back into mineral counts for the capacity you type.
  const SHAPE = [
    0.17, 1.84, 2.8, 3.24, 3.45, 3.21, 3.46, 3.6, 3.9, 4.35, 4.1, 4.15, 4.05, 4.4, 4.56, 4.1, 4.73, 4.41,
    4.75, 4.33, 4.57, 3.43, 2.61, 2.11, 1.85, 1.6, 1.36, 1.27, 1.1, 1.11, 0.82, 0.8, 0.79, 0.69, 0.5, 0.38,
    0.43, 0.37, 0.29, 0.18, 0.13, 0.01,
  ];
  const SH0 = 0.45,
    SHW = 0.05;
  let CHART = null;
  function shareOf(x0, x1) {
    let t = 0;
    SHAPE.forEach((v, i) => {
      const a = SH0 + i * SHW,
        b = a + SHW,
        o = Math.min(b, x1) - Math.max(a, x0);
      if (o > 0) t += (v * o) / SHW;
    });
    return t;
  }
  function dist(C, n) {
    const r = Math.sqrt(C),
      a = lo(C),
      b = hi(C),
      step = Math.max(1, Math.ceil((b - a + 1) / (n || 14))),
      rows = [];
    for (let s = a; s <= b; s += step) {
      const e = Math.min(b, s + step - 1);
      rows.push({ s, e, p: (panSizeCdf(C, (e + 1) / r) - panSizeCdf(C, s / r)) * 100 });
    }
    const tot = rows.reduce((t, x) => t + x.p, 0) || 1;
    rows.forEach((x) => (x.p = (x.p / tot) * 100));
    return rows;
  }
  const n0 = (v) => formatNumber(Math.round(v), 0);
  document.querySelectorAll("[data-dv]").forEach((b) =>
    b.addEventListener("click", () => {
      S.dv = b.dataset.dv;
      save();
      render();
    }),
  );
  $("capRows").addEventListener("click", (e) => {
    const r = e.target.closest("[data-c]");
    if (!r) return;
    S.cap = r.dataset.c;
    $("cap").value = S.cap;
    save();
    render();
  });
  ["cap", "want"].forEach((k) => {
    $(k).value = S[k];
    $(k).addEventListener("input", (e) => {
      S[k] = e.target.value;
      save();
      render();
    });
  });
  $("fromCalc").onclick = async () => {
    let t = null;
    try {
      t = await window.parent.ptGetTotals();
    } catch (e) {}
    if (!t || !t.Capacity) return;
    S.cap = String(Math.round(t.Capacity));
    $("cap").value = S.cap;
    save();
    render();
  };
  // the chart: in minerals for your capacity, or in multiples of √capacity when no capacity is typed
  function drawDist(C) {
    const pc = (p) => (p < 0.1 && p > 0 ? "<0.1" : formatNumber(p, 1)),
      H0 = "How common each pan size is";
    const row = (l, p, w, on) =>
      `<div class="dr${on ? " avg" : ""}"><span class="dl">${l}</span><span class="db"><i style="width:${w.toFixed(1)}%"></i></span><span class="dp">${pc(p)}%</span></div>`;
    const dv = ["rows", "cols", "atleast"].includes(S.dv) ? S.dv : "rows";
    document
      .querySelectorAll("[data-dv]")
      .forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.dv === dv)));
    $("distCard").hidden = false;
    if (!(C > 0)) {
      universal(dv, pc, row, H0);
      return;
    }
    const m = panItems(C);
    $("distHint").textContent =
      dv === "atleast"
        ? "Your chance that a full pan gives at least this many minerals."
        : dv === "cols"
          ? "Each column is a range of pan sizes; taller means more common. Hover or tap a column for its numbers."
          : "Share of full pans that land in each range at your capacity. Most pans spread evenly over the lower part; the top end is rare.";
    const D = dist(C),
      mx = Math.max(...D.map((d) => d.p)),
      rng = (d) => (d.s === d.e ? n0(d.s) : n0(d.s) + "–" + n0(d.e));
    if (dv === "rows") {
      $("dist").innerHTML = D.map((d) => row(rng(d), d.p, (d.p / mx) * 100, m >= d.s && m < d.e + 1)).join(
        "",
      );
      CHART = {
        h: H0,
        kind: "rows",
        bars: D.map((d) => ({ l: rng(d), p: d.p, t: pc(d.p) + "%", on: m >= d.s && m < d.e + 1 })),
      };
    } else if (dv === "atleast") {
      let left = 100;
      const bars = [];
      $("dist").innerHTML = D.map((d) => {
        const v = Math.max(0, left),
          on = m >= d.s && m < d.e + 1;
        bars.push({ l: "≥ " + n0(d.s), p: v, t: pc(v) + "%", on });
        const h = row("≥ " + n0(d.s), v, v, on);
        left -= d.p;
        return h;
      }).join("");
      CHART = { h: "Chance a pan gives at least", kind: "rows", bars };
    } else {
      const K = dist(C, 30),
        km = Math.max(...K.map((d) => d.p)),
        ai = K.findIndex((d) => m >= d.s && m < d.e + 1);
      $("dist").innerHTML =
        `<div class="cols">${K.map((d, i) => `<span class="cl${i === ai ? " avg" : ""}" tabindex="0" title="${rng(d)} minerals: ${pc(d.p)}% of pans"><i style="height:${((d.p / km) * 100).toFixed(1)}%"></i></span>`).join("")}</div>
        <div class="cax"><span>${n0(K[0].s)}</span><span style="left:${(((ai + 0.5) / K.length) * 100).toFixed(1)}%" class="mid">avg ${formatNumber(m, 1)}</span><span class="r">${n0(K[K.length - 1].e)}</span></div>
        <p class="hint ctip" id="ctip">&nbsp;</p>`;
      CHART = {
        h: H0,
        kind: "cols",
        bars: K.map((d, i) => ({ l: rng(d), p: d.p, t: pc(d.p) + "%", on: i === ai })),
        axis: [n0(K[0].s), "avg " + formatNumber(m, 1), (ai + 0.5) / K.length, n0(K[K.length - 1].e)],
      };
      $("dist")
        .querySelectorAll(".cl")
        .forEach((el) => {
          const show = () => {
            $("ctip").textContent = el.title;
          };
          el.addEventListener("mouseenter", show);
          el.addEventListener("focus", show);
          el.addEventListener("click", show);
        });
    }
    const t0 = (D.find((d) => d.s >= 2.2 * Math.sqrt(C)) || D[D.length - 1]).s,
      top = D.filter((d) => d.s >= t0).reduce((t, d) => t + d.p, 0);
    $("distNote").textContent =
      `The highlighted ${dv === "cols" ? "column" : "row"} holds the average. About ${formatNumber(top, 1)}% of pans reach ${n0(t0)} or more. From 14,306 logged pans at 5,600–10,500 capacity; at much lower or higher capacity the shape is a best guess.`;
    CHART.note = $("distNote").textContent;
  }
  // no capacity typed: the measured shape itself, as multiples of √capacity (works for any capacity)
  function universal(dv, pc, row, H0) {
    const B = SHAPE.slice();
    B[1] += B[0];
    B[B.length - 2] += B[B.length - 1];
    const K = B.slice(1, -1).map((p, i) => ({ a: 0.5 + i * 0.05, p })); // 0.5 to 2.5, steps of 0.05
    const f2 = (v) => v.toFixed(2).replace(/0$/, ""),
      R = [];
    for (let i = 0; i < K.length; i += 2)
      R.push({ a: K[i].a, b: K[i].a + 0.1, p: K[i].p + (K[i + 1] ? K[i + 1].p : 0) });
    const mx = Math.max(...R.map((d) => d.p)),
      U = " × √cap";
    $("distHint").textContent =
      (dv === "atleast"
        ? "Your chance that a full pan gives at least this many minerals, "
        : dv === "cols"
          ? "Taller columns are more common pan sizes, "
          : "Share of full pans in each range, ") +
      "shown as multiples of √capacity so it works for any capacity. Type your capacity above to see it in minerals.";
    if (dv === "rows") {
      $("dist").innerHTML = R.map((d) =>
        row(f2(d.a) + "–" + f2(d.b) + "×", d.p, (d.p / mx) * 100, false),
      ).join("");
      CHART = {
        h: H0 + " (any capacity)",
        kind: "rows",
        bars: R.map((d) => ({ l: f2(d.a) + "–" + f2(d.b) + U, p: d.p, t: pc(d.p) + "%" })),
      };
    } else if (dv === "atleast") {
      let left = 100;
      const bars = [];
      $("dist").innerHTML = R.map((d) => {
        const v = Math.max(0, left);
        bars.push({ l: "≥ " + f2(d.a) + U, p: v, t: pc(v) + "%" });
        const h = row("≥ " + f2(d.a) + "×", v, v, false);
        left -= d.p;
        return h;
      }).join("");
      CHART = { h: "Chance a pan gives at least (any capacity)", kind: "rows", bars };
    } else {
      const km = Math.max(...K.map((d) => d.p));
      $("dist").innerHTML =
        `<div class="cols">${K.map((d) => `<span class="cl" tabindex="0" title="${f2(d.a)}–${f2(d.a + 0.05)} × √capacity: ${pc(d.p)}% of pans"><i style="height:${((d.p / km) * 100).toFixed(1)}%"></i></span>`).join("")}</div>
      <div class="cax"><span>0.5×</span><span data-lx="l-0c8b7b" class="mid">1.5×</span><span class="r">2.5× √cap</span></div>
      <p class="hint ctip" id="ctip">&nbsp;</p>`;
      CHART = {
        h: H0 + " (any capacity)",
        kind: "cols",
        bars: K.map((d) => ({ l: f2(d.a), p: d.p, t: pc(d.p) + "%" })),
        axis: ["0.5 × √cap", "1.5 × √cap", 0.5, "2.5 × √cap"],
      };
      $("dist")
        .querySelectorAll(".cl")
        .forEach((el) => {
          const show = () => {
            $("ctip").textContent = el.title;
          };
          el.addEventListener("mouseenter", show);
          el.addEventListener("focus", show);
          el.addEventListener("click", show);
        });
    }
    const top = R.filter((d) => d.a >= 2.19).reduce((t, d) => t + d.p, 0);
    $("distNote").textContent =
      `Multiply by √capacity to get minerals: at 8,000 capacity √capacity is about 89, so 1× is 89 minerals and 2.5× is 224. About ${formatNumber(top, 1)}% of pans reach 2.2× or more. From 14,306 logged pans at 5,600–10,500 capacity.`;
    CHART.note = $("distNote").textContent;
  }
  const COMMON = [500, 1000, 2500, 5000, 7500, 10000, 15000, 20000, 30000, 50000];
  function render() {
    const C = +S.cap || 0;
    $("out").hidden = !(C > 0);
    $("capTab").hidden = C > 0;
    if (!(C > 0))
      $("capRows").innerHTML =
        `<table class="t"><tr><th>Capacity</th><th>Fewest</th><th>Average</th><th>Most</th></tr>${COMMON.map((c) => `<tr data-c="${c}" data-lx="l-b202c6" title="Use ${formatNumber(c, 0)} capacity"><td>${formatNumber(c, 0)}</td><td>${n0(lo(c))}</td><td>${formatNumber(panItems(c), 1)}</td><td>${n0(hi(c))}</td></tr>`).join("")}</table>`;
    if (C > 0) {
      const a = lo(C),
        m = panItems(C),
        b = hi(C);
      const tile = (l, v, s, c) =>
        `<div${c ? ` class="${c}"` : ""}><span class="lab">${l}</span><b>${v}</b>${s ? `<small>${s}</small>` : ""}</div>`;
      $("sum").innerHTML =
        tile("Fewest", n0(a), "½ × √capacity, rounded down") +
        tile("Average", formatNumber(m, 1), "what you get over many pans", "avg") +
        tile("Most", n0(b), "2.5 × √capacity, rounded down");
      const x = (v) => (((v - a) / (b - a)) * 100).toFixed(1);
      $("range").innerHTML =
        `<div class="track"></div><div class="mk" data-lx="l-27fc51"></div><div class="mk" style="left:${x(m)}%"></div><div class="mk" data-lx="l-7f0142"></div>
      <span class="lb l" data-lx="l-27fc51">${n0(a)}</span><span class="lb" style="left:${x(m)}%">avg ${formatNumber(m, 1)}</span><span class="lb r" data-lx="l-4a3a3a">${n0(b)}</span>`;
    }
    drawDist(C);
    const n = +S.want || 0;
    if (n > 0) {
      let lo2 = 1,
        hi2 = Math.max(1e9, 4 * n * n);
      for (let i = 0; i < 100; i++) {
        const m = (lo2 + hi2) / 2;
        if (panItems(m) < n) lo2 = m;
        else hi2 = m;
      }
      const avg = hi2,
        can = Math.pow(n / 2.5, 2),
        always = Math.pow(2 * n, 2);
      const tile = (l, v, s, c) =>
        `<div${c ? ` class="${c}"` : ""}><span class="lab">${l}</span><b>${v}</b>${s ? `<small>${s}</small>` : ""}</div>`;
      $("need").innerHTML =
        tile("Possible at all", n0(can), "capacity where the best pans reach it") +
        tile("On average", n0(avg), "capacity to average it", "avg") +
        tile("Every pan", n0(always), "capacity where even the fewest reach it");
    } else $("need").innerHTML = "";
  }
  render();
})();
