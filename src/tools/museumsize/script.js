(() => {
  const $ = (id) => document.getElementById(id);
  let S = { sb: "", cap: "", wz: "", mag: false, eruption: false };
  try {
    Object.assign(S, JSON.parse(localStorage.getItem("ms-s") || "{}"));
  } catch (e) {}
  const youPush = ptYouLink(S, { sb: "sb", cap: "cap", mag: "mag" }, () => {
    fill();
    render();
  });
  const save = () => {
    try {
      localStorage.setItem("ms-s", JSON.stringify(S));
    } catch (e) {}
    youPush();
  };
  const NUM = ["sb", "cap"],
    TOG = ["mag", "eruption"];
  const fill = () => {
    NUM.forEach((k) => ($(k).value = S[k]));
    TOG.forEach((k) => ($(k).checked = !!S[k]));
  };
  // museum size = the weight that maxes the museum boost, as a multiple of base weight: one number for (nearly) every mineral
  const R = {};
  gameData.mins
    .filter((m) => m.bw > 0 && m.mu && m.mu.kg > 0)
    .forEach((m) => {
      const r = Math.round((m.mu.kg / m.bw) * 100) / 100;
      (R[r] = R[r] || []).push(m);
    });
  const RS = Object.keys(R)
      .map(Number)
      .sort((a, b) => R[b].length - R[a].length),
    MAIN = RS[0],
    ODD = RS.slice(1);
  const ERUPT = new Set(
    gameData.x2.events
      .find((e) => e.n === "Volcanic Eruption")
      .fx.filter((t) => /^\s{2}/.test(t))
      .map((t) => t.trim()),
  );
  const X = 1.5;
  const pct = (p) => (p <= 0 ? "0%" : p < 0.0001 ? "<0.01%" : formatNumber(p * 100, p < 0.01 ? 2 : 1) + "%");
  const sbT = (v) => formatNumber(v, v < 100 ? 1 : 0) + "%";
  const chance = (ratio, sb, o, md) =>
    md.sf(ratio / ((1 + sb / 100) * zoneSize(S.wz) * (o.mag ? X : 1) * (o.eruption ? X : 1)));
  function render() {
    $("wz").innerHTML = zoneSizeOpts(S.wz);
    const er = ERUPT.has(S.wz);
    $("eruption").disabled = !er;
    $("eruptionField").classList.toggle("ptoff", !er);
    $("erHint").hidden = er;
    const cap = +S.cap > 0 ? +S.cap : 4000,
      md = buildWeightModel(cap),
      o = { mag: S.mag, eruption: S.eruption && er };
    const has = S.sb !== "",
      sb = Math.max(0, +S.sb || 0),
      p = chance(MAIN, sb, o, md),
      items = panItems(cap) * (o.eruption ? 1.5 : 1),
      n = items * p;
    const tile = (l, v, s, c) =>
      `<div${c ? ` class="${c}"` : ""}><span class="lab">${l}</span><b>${v}</b>${s ? `<small>${s}</small>` : ""}</div>`;
    $("sum").innerHTML = has
      ? tile(
          "Finds that reach museum size",
          pct(p),
          p > 0 && p < 0.5
            ? "1 in " + formatNumber(1 / p, 1 / p < 10 ? 1 : 0)
            : p > 0
              ? ""
              : "even the heaviest roll is too light",
          "rec",
        ) +
        tile(
          "Per full pan",
          p > 0 ? "about " + formatNumber(n, n < 1 ? 2 : 1) : "0",
          "of " +
            formatNumber(items, 0) +
            " finds on average" +
            (o.eruption ? " (the eruption gives 1.5× items)" : ""),
        )
      : tile("Finds that reach museum size", "-", "Type your Size Boost");
    const z = S.wz,
      odd = ODD.flatMap((r) =>
        R[r]
          .filter((m) => !z || (m.ch || []).some((c) => baseLoc(c[0]) === z))
          .map(
            (m) =>
              `${m.n} needs less (${formatNumber(r, 0)}× base weight): ${pct(chance(r, sb, o, md))} of them.`,
          ),
      );
    $("note").textContent = [
      +S.cap > 0 ? "" : "No capacity typed, so 4,000 is used.",
      cap < WT_CAP_LO || cap > WT_CAP_HI
        ? "Your capacity is outside what the weights were checked on (1,000 to 11,500), so this is a rougher estimate."
        : "",
      has ? odd.join(" ") : "",
    ]
      .filter(Boolean)
      .join(" ");
    const steps = [1000, 1500, 2000, 3000, 5000, 7500, 10000].map((v) => [v, 0]);
    if (has && !steps.some((s) => Math.abs(s[0] - sb) < 0.5)) steps.push([sb, 1]);
    else
      steps.forEach((s) => {
        if (has && Math.abs(s[0] - sb) < 0.5) s[1] = 1;
      });
    $("tbl").innerHTML =
      `<table class="t uc"><tr><th>Size Boost</th><th>Museum size</th></tr>${steps
        .sort((a, b) => a[0] - b[0])
        .map(
          ([v, me]) =>
            `<tr${me ? ' class="on"' : ""}><td>${sbT(v)}${me ? " (yours)" : ""}</td><td>${pct(chance(MAIN, v, o, md))}</td></tr>`,
        )
        .join("")}</table>` +
      (o.mag || o.eruption
        ? `<p class="hint">With ${[o.mag ? "the Solar Magnifier or Solar Flare spot" : "", o.eruption ? "the Volcanic Eruption" : ""].filter(Boolean).join(" and ")} on.</p>`
        : "");
  }
  const atTxt = () =>
    `${sbT(+S.sb || 0)} Size Boost, ${formatNumber(+S.cap > 0 ? +S.cap : 4000, 0)} capacity${S.wz ? ", " + S.wz : ""}${S.mag ? ", Solar Magnifier" : ""}${S.eruption && ERUPT.has(S.wz) ? ", Volcanic Eruption" : ""}`;
  ptPageButtons(
    $("acts"),
    () => "Museum size chance: " + atTxt(),
    () => {
      const r = ptPageRead(null, [
        { h: "", el: $("sum") },
        { h: "At other Size Boosts", el: $("tbl") },
      ]);
      r.title = "Museum size chance";
      r.sub = [atTxt()];
      return r;
    },
    "Estimates from a fitted model, so actual results can differ.",
  );
  NUM.forEach((k) =>
    $(k).addEventListener("input", (e) => {
      S[k] = e.target.value;
      save();
      render();
    }),
  );
  $("wz").onchange = (e) => {
    S.wz = e.target.value;
    save();
    render();
  };
  TOG.forEach(
    (k) =>
      ($(k).onchange = (e) => {
        S[k] = e.target.checked;
        save();
        render();
      }),
  );
  $("fromCalc").onclick = async () => {
    let t = null;
    try {
      t = await window.parent.ptGetTotals();
    } catch (e) {}
    if (!t) return;
    S.sb = String(Math.round((t["Size Boost"] || 0) * 10) / 10);
    S.cap = String(Math.round(t.Capacity) || S.cap);
    fill();
    save();
    render();
  };
  fill();
  render();
})();
