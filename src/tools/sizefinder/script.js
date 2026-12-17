(() => {
  const $ = (id) => document.getElementById(id);
  let S = { min: "", kg: "", cap: "", sb: "", good: "0.1", mag: false, eruption: false, top: "" };
  try {
    Object.assign(S, JSON.parse(localStorage.getItem("sf-s") || "{}"));
  } catch (e) {}
  const youPush = ptYouLink(S, { sb: "sb", cap: "cap", mag: "mag" }, () => {
    ["sb", "cap"].forEach((k) => ($(k).value = S[k]));
    $("mag").checked = !!S.mag;
    render();
  });
  const save = () => {
    try {
      localStorage.setItem("sf-s", JSON.stringify(S));
    } catch (e) {}
    youPush();
  };
  ptPageButtons(
    $("acts"),
    () => "Size Boost for " + (String(S.min).trim() || "a mineral"),
    () =>
      ptPageRead($("head"), [
        { h: "", el: $("sum") },
        { h: "Chance per mineral at each Size Boost", el: $("tbl") },
      ]),
    "Estimates from a fitted model, so actual results can differ.",
  );
  const MINS = gameData.mins.filter((m) => m.bw > 0).sort((a, b) => a.n.localeCompare(b.n));
  const BY = Object.assign(Object.create(null), Object.fromEntries(MINS.map((m) => [m.n.toLowerCase(), m])));
  const pc = (v) => (!isFinite(v) ? "-" : formatNumber(Math.max(0, v), v < 100 ? 1 : 0) + "%");
  const oneIn = (p) =>
    p <= 0
      ? "never"
      : p >= 0.5
        ? formatNumber(p * 100, 1) + "%"
        : p >= 0.01
          ? formatNumber(p * 100, 1) + "% (1 in " + formatNumber(Math.round(1 / p), 0) + ")"
          : "1 in " + formatNumber(Math.round(1 / p), 0);

  ["kg", "cap", "sb"].forEach((k) => {
    $(k).value = S[k];
    $(k).addEventListener("input", (e) => {
      S[k] = e.target.value;
      save();
      render();
    });
  });
  // mineral picker with pictures, same as the rest of the toolkit
  const curMin = () => BY[String(S.min).trim().toLowerCase()];
  const AC = makeAutocomplete({
    inp: $("min"),
    items: MINS.map((m) => ({ n: m.n, tag: m.r, ic: m.ic, col: rarityColor(m.r) })),
    cur: () => {
      const m = curMin();
      return m ? m.n : "";
    },
    icon: () => {
      const m = curMin();
      return m && m.ic;
    },
    pick: (x) => {
      $("min").value = x.n;
      $("min").dispatchEvent(new Event("input"));
    },
  });
  // registered after the picker so it can still tell typed text from the current pick
  $("min").value = S.min;
  $("min").addEventListener("input", (e) => {
    S.min = e.target.value;
    save();
    render();
  });
  $("good").value = S.good;
  $("good").onchange = (e) => {
    S.good = e.target.value;
    save();
    render();
  };
  $("wz").onchange = (e) => {
    S.wz = e.target.value;
    save();
    render();
  };
  // Volcanic Eruption: ×1.5 weight, only in its zones
  const EV = ((gameData.x2 && gameData.x2.events) || []).find((e) => e.n === "Volcanic Eruption");
  const ERUPT = new Set(
    EV
      ? EV.fx.filter((t) => /^\s{2}/.test(t)).map((t) => t.trim())
      : ["Volcanic Sands", "Windswept Beach", "Volcanic Springs", "Magma Furnace", "Infernal Heart"],
  );
  const erupts = () => !!S.wz && ERUPT.has(baseLoc(S.wz));
  $("top").value = S.top;
  $("top").addEventListener("input", (e) => {
    S.top = e.target.value;
    save();
    render();
  });
  $("eruption").checked = !!S.eruption;
  $("eruption").onchange = (e) => {
    S.eruption = e.target.checked;
    save();
    render();
  };
  $("mag").checked = !!S.mag;
  $("mag").onchange = (e) => {
    S.mag = e.target.checked;
    save();
    render();
  };
  $("fromCalc").onclick = async () => {
    let t = null;
    try {
      t = await window.parent.ptGetTotals();
    } catch (e) {}
    if (!t) return;
    S.sb = String(Math.round((t["Size Boost"] || 0) * 10) / 10);
    S.cap = String(Math.round(t.Capacity) || S.cap);
    $("sb").value = S.sb;
    $("cap").value = S.cap;
    save();
    render();
  };

  // Size Boost (panel %) needed so a share p of the mineral reaches the weight
  // the heaviest roll: 15.5 unless you type another; the whole spread above 0.75 stretches to match
  const TOP = () => {
    const t = parseFloat(S.top);
    return t > WT_MIN ? t : WT_MAX;
  };
  const stretch = (k) => WT_MIN + ((k - WT_MIN) * (TOP() - WT_MIN)) / (WT_MAX - WT_MIN),
    unstretch = (k) => WT_MIN + ((k - WT_MIN) * (WT_MAX - WT_MIN)) / (TOP() - WT_MIN);
  const MODEL = (c) => {
    const md = buildWeightModel(c);
    return { q: (p) => stretch(md.q(p)), sf: (k) => md.sf(unstretch(k)), mean: md.mean };
  };
  const need = (w, B, M, k) => Math.max(0, (w / (B * M * k) - 1) * 100);
  // chance one mineral reaches the weight at a Size Boost
  const chance = (w, B, M, sb, model) => model.sf(w / (B * M * (1 + sb / 100)));

  function chart(w, B, M, model, lo, hi, rec, mine, goal) {
    const W = 480,
      H = 198,
      L = 38,
      R = 12,
      T = 20,
      bottom = 158;
    const xs = (s) => L + ((s - lo) / (hi - lo)) * (W - L - R);
    const ys = (p) => bottom - p * (bottom - T);
    const point = (s) => xs(s).toFixed(2) + "," + ys(chance(w, B, M, s, model)).toFixed(2);
    const curve = "M" + Array.from({ length: 201 }, (_, i) => point(lo + ((hi - lo) * i) / 200)).join(" L");
    const marker = (s, yours) => {
      const x = xs(s),
        y = ys(chance(w, B, M, s, model));
      return yours
        ? `<path class="current" d="M${x},${y - 2} l2,2 -2,2 -2,-2 Z"/>`
        : `<circle class="target" cx="${x}" cy="${y}" r="3"/>`;
    };
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Chance of reaching the target weight by Size Boost">
    <text class="axis-title" x="${L}" y="10">Chance (%)</text>
    <text class="axis-title" x="${(L + W - R) / 2}" y="191" text-anchor="middle">Size Boost (%)</text>
    ${[0, 0.25, 0.5, 0.75, 1].map((p) => `<line class="gridline" x1="${L}" x2="${W - R}" y1="${ys(p)}" y2="${ys(p)}"/><text x="${L - 6}" y="${ys(p) + 4}" text-anchor="end">${p * 100}%</text>`).join("")}
    <path class="shade" d="${curve} V${bottom} H${L} Z"/><path class="curve" d="${curve}"/>
    ${marker(rec, false)}${mine == null ? "" : marker(mine, true)}
    ${[0, 0.5, 1].map((f) => `<text x="${xs(lo + f * (hi - lo))}" y="${bottom + 18}" text-anchor="${f === 0 ? "start" : f === 1 ? "end" : "middle"}">${pc(lo + f * (hi - lo))}</text>`).join("")}
    </svg><div class="plotkey"><span>○ Recommended Size Boost <b>${pc(rec)}</b> · ${goal > 0 ? `Minimum boost for a ${pc(goal * 100)} chance per mineral to reach the target weight` : "Lowest Size Boost where the heaviest roll reaches the target weight"}</span>${mine == null ? "" : `<span>◆ Your Size Boost <b>${pc(mine)}</b></span>`}</div>`;
  }

  // nothing picked: every mineral at the weight that maxes its museum boost
  // "Possible at all" (0): the heaviest roll
  const qOf = (md, p) => (p > 0 ? md.q(p) : TOP());
  const RORD = ["Exotic", "Mythic", "Legendary", "Epic", "Rare", "Uncommon", "Common"];
  function all(cap, good, M) {
    const mine = S.sb === "" ? null : Math.max(0, +S.sb || 0),
      gl = escapeHtml($("good").selectedOptions[0].textContent);
    // every mineral maxes its museum boost at the same multiple of its base weight, so one answer covers them all
    const R = {};
    MINS.filter((m) => m.mu && m.mu.kg > 0).forEach((m) => {
      const r = Math.round((m.mu.kg / m.bw) * 100) / 100;
      (R[r] = R[r] || []).push(m.n);
    });
    const rs = Object.keys(R)
        .map(Number)
        .sort((a, b) => R[b].length - R[a].length),
      main = rs[0],
      odd = rs.slice(1);
    const caps = [...new Set([1000, 2000, 4000, 6000, 8000, 10000].concat(cap ? [cap] : []))].sort(
      (a, b) => a - b,
    );
    const row = (c, ratio) => {
      const md = MODEL(c),
        need2 = (k) => Math.max(0, (ratio / (M * k) - 1) * 100);
      return `<tr${c === cap ? ' class="on"' : ""}><td>${formatNumber(c, 0)}${c === cap ? " (yours)" : ""}${c < 1856 || c > 8700 ? " *" : ""}</td><td>${pc(need2(TOP()))}</td><td>${pc(need2(md.q(0.01)))}</td><td>${pc(need2(qOf(md, good)))}</td><td>${pc(need2(md.q(0.5)))}</td>${mine != null ? `<td>${oneIn(md.sf(ratio / (M * (1 + mine / 100))))}</td>` : ""}</tr>`;
    };
    const head = `<tr><th>Capacity</th><th>Possible at all</th><th>1 in 100</th><th>${gl}</th><th>Half of them</th>${mine != null ? `<th>Your chance at ${pc(mine)}</th>` : ""}</tr>`;
    $("uhead").innerHTML =
      `<div><b>Size Boost for a museum max-boost weight</b><br><span>Every mineral maxes its museum boost at ${formatNumber(main, 0)}× its base weight${odd.length ? ` (${odd.map((r) => R[r].join(", ") + " at " + formatNumber(r, 0) + "×").join("; ")})` : ""}, so the Size Boost it takes is the same for all of them. It depends only on capacity${S.mag ? ", the Solar Magnifier" : ""}${S.eruption && erupts() ? ", the eruption" : ""}${zoneSize(S.wz) !== 1 ? ` and the zone (×${zoneSize(S.wz).toFixed(2)})` : ""}.</span></div>`;
    $("utbl").innerHTML = `<table class="t uc">${head}${caps.map((c) => row(c, main)).join("")}</table>
    <p class="hint" data-lx="l-d43169">* Outside the capacities the weight model was fitted on (1,856 to 8,638), so a rougher estimate. Below about 2,000 capacity minerals come out lighter than the model says, so you\'ll need more Size Boost than shown. Pick a mineral above to work out any other weight for it.</p>`;
    // minerals that max out at another multiple: folded away under the main table
    $("uodd").hidden = !odd.length;
    $("uoddH").textContent = odd
      .map((r) => `${R[r].join(", ")} (${formatNumber(r, 0)}× base weight)`)
      .join("; ");
    $("uoddT").innerHTML = odd
      .map((r) => `<table class="t uc">${head}${caps.map((c) => row(c, r)).join("")}</table>`)
      .join("");
  }
  // the folded table is only in the image and the copied text while it's open
  $("uodd").addEventListener("toggle", () => $("uodd").toggleAttribute("data-noexport", !$("uodd").open));
  ptPageButtons(
    $("uacts"),
    () => "Size Boost for museum weights",
    () =>
      ptPageRead($("uhead"), [
        { h: "", el: $("utbl") },
        ...($("uodd").open ? [{ h: $("uoddH").textContent, el: $("uoddT") }] : []),
      ]),
    "Estimates from a fitted model, so actual results can differ.",
  );
  function render() {
    const m = BY[String(S.min).trim().toLowerCase()];
    syncWeightZone($("wz"), S, m);
    {
      const on = erupts(),
        l = $("eruptionField");
      $("eruption").disabled = !on;
      l.classList.toggle("ptoff", !on);
      l.title = on ? "" : "Volcanic Eruption doesn't happen in the zone you picked";
    }
    const cap = +S.cap || 0,
      good = S.good === "0" ? 0 : +S.good || 0.1,
      M = (S.mag ? 1.5 : 1) * (S.eruption && erupts() ? 1.5 : 1) * zoneSize(S.wz);
    // a mineral with no weight typed: use the weight that maxes its museum boost
    const auto = m && !(+S.kg > 0) && m.mu && m.mu.kg > 0,
      w = auto ? m.mu.kg : +S.kg || 0;
    $("uout").hidden = !!m;
    if (!m) {
      $("out").hidden = true;
      all(cap, good, M);
      return;
    }
    if (!(w > 0)) {
      $("out").hidden = true;
      return;
    }
    $("out").hidden = false;
    const model = MODEL(cap || 4000),
      B = m.bw;
    const minSB = need(w, B, M, TOP()),
      recSB = need(w, B, M, qOf(model, good)),
      halfSB = need(w, B, M, model.q(0.5));
    const mine = S.sb === "" ? null : Math.max(0, +S.sb || 0);
    $("head").innerHTML =
      `${m.ic ? `<img src="${m.ic}" alt="">` : ""}<div><b class="mlink" data-mineral="${escapeHtml(m.n)}" title="Open ${escapeHtml(m.n)}">${escapeHtml(m.n)} at ${formatNumber(w, 2)} kg</b>${S.mag ? '<span class="magnifier">Solar Magnifier</span>' : ""}${S.eruption && erupts() ? '<span class="magnifier">Volcanic Eruption</span>' : ""}</div>`;
    const tile = (l, v, s, c) =>
      `<div${c ? ` class="${c}"` : ""}><span class="lab">${l}</span><b>${v}</b>${s ? `<small>${s}</small>` : ""}</div>`;
    const goodTxt = $("good").selectedOptions[0].textContent;
    let h =
      tile(
        'Minimum Size Boost <span class="minimum-note">(not recommended)</span>',
        pc(minSB),
        minSB <= 0
          ? "no Size Boost needed to make it possible"
          : TOP() === WT_MAX
            ? "if 15.5× really is the top roll (best guess)"
            : "with your top roll of " + formatNumber(TOP(), 2) + "×",
      ) +
      tile(
        "Recommended",
        pc(recSB),
        good > 0 ? goodTxt + " reach it" : "only the heaviest roll reaches it",
        "rec",
      );
    if (mine != null)
      h += tile("Your chance now", oneIn(chance(w, B, M, mine, model)), "per " + m.n + " at " + pc(mine));
    $("sum").innerHTML = h;
    const hi = Math.max(recSB, halfSB, mine || 0, minSB) * 1.25 + 10,
      lo = Math.min(Math.max(0, minSB * 0.9), mine ?? Infinity);
    $("chart").innerHTML = chart(w, B, M, model, lo, hi, recSB, mine, good);
    $("tbl").innerHTML =
      `<table class="t"><tr><th>Reaches ${formatNumber(w, 2)} kg</th><th>Size Boost needed</th></tr>${[
        [1e-6, "Possible at all"],
        [0.001, "1 in 1,000"],
        [0.01, "1 in 100"],
        [0.05, "1 in 20"],
        [0.1, "1 in 10"],
        [0.25, "1 in 4"],
        [0.5, "Half of them"],
      ]
        .map(([p, l]) => `<tr><td>${l}</td><td>${pc(p < 1e-5 ? minSB : need(w, B, M, model.q(p)))}</td></tr>`)
        .join("")}</table>`;
  }
  render();
  window.ptOpenFor = (kind, name) => {
    if (kind !== "mineral") return;
    S.min = name;
    $("min").value = name;
    save();
    render();
    try {
      AC.sync();
    } catch (e) {}
  };
})();
