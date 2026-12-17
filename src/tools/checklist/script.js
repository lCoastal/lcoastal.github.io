const ORDER = ["Exotic", "Mythic", "Legendary", "Epic", "Rare", "Uncommon", "Common"];
const EQUIP_BY_NAME = Object.assign(
  Object.create(null),
  Object.fromEntries(gameData.equip.map((x) => [x.n.toLowerCase(), x])),
);
const byId = (id) => document.getElementById(id);
let pageState = { goals: [], extra: [], have: {}, hide: false };
const load = () => {
  try {
    const s = JSON.parse(localStorage.getItem("pc-list") || "null");
    if (s && Array.isArray(s.goals))
      pageState = Object.assign({ goals: [], extra: [], have: {}, hide: false }, s);
  } catch (e) {}
};
const save = () => {
  try {
    localStorage.setItem("pc-list", JSON.stringify(pageState));
  } catch (e) {}
};
load();
// best non-Void place for a mineral
const VOID_TIP = "The Void is left out: its loot pool keeps changing, so it isn't a reliable place to farm.";
// best place to farm, never the Void unless it's the only place
function whereInfo(n) {
  const m = MINERAL_BY_NAME[n.toLowerCase()];
  if (!m || !m.ch || !m.ch.length) return null;
  const all = [...m.ch].sort((a, b) => oneIn(a[2]) - oneIn(b[2]));
  const ch = all.filter((c) => !/Void/.test(c[0]));
  return { ch, voidOnly: !ch.length, hasVoid: all.length > ch.length, best: ch[0] || all[0] };
}
function where(n) {
  const w = whereInfo(n);
  if (!w) return "";
  const b = w.best;
  const odds = `<span class="mono">~1 in ${isFinite(oneIn(b[2])) ? oneIn(b[2]).toLocaleString("en-US") : "?"}</span>`;
  if (w.voidOnly)
    return `<span title="Only drops in The Void, whose loot pool keeps changing.">Only in <span class="lk" data-location="The Void">The Void</span> ${odds}</span>`;
  return `<span class="lk" data-location="${escapeHtml(baseLoc(b[0]))}">${escapeHtml(b[0])}</span> ${odds}${w.ch.length > 1 ? ` <span class="muted">+${w.ch.length - 1} more</span>` : ""}${w.hasVoid ? ` <span class="vx" title="${VOID_TIP}" tabindex="0" aria-label="${VOID_TIP}">Void excluded</span>` : ""}`;
}
function addGoal(name, crafts) {
  const x = EQUIP_BY_NAME[String(name).toLowerCase()];
  if (!x) return false;
  const star = crafts === 2 ? 6 : 5;
  const g = pageState.goals.find((g) => g.n === x.n && g.star === star);
  if (g) g.c++;
  else pageState.goals.push({ n: x.n, c: 1, star });
  save();
  render();
  return true;
}
window.reloadChecklist = () => {
  load();
  render();
};
window.addGoal = addGoal;
byId("addBtn").onclick = () => {
  if (!addGoal(byId("addIn").value.trim(), 1)) {
    byId("addIn").setCustomValidity("Pick an item from the list");
    byId("addIn").reportValidity();
    return;
  }
  byId("addIn").value = "";
};
// pickers with pictures: picking equipment adds it straight away, picking a mineral fills the box so you can set how many
makeAutocomplete({
  inp: byId("addIn"),
  free: true,
  strict: true,
  items: gameData.equip.map((x) => ({
    n: x.n,
    tag: (x.r + " " + x.slot).trim(),
    ic: gameData.eimg && gameData.eimg[x.img],
    col: rarityColor(x.r),
  })),
  pick: (x) => {
    byId("addIn").value = x.n;
    byId("addBtn").click();
  },
});
makeAutocomplete({
  inp: byId("addMin"),
  free: true,
  strict: true,
  items: gameData.mins.map((m) => ({ n: m.n, tag: m.r, ic: m.ic, col: rarityColor(m.r) })),
  pick: (x) => {
    byId("addMin").value = x.n;
    byId("addMinQ").focus();
    byId("addMinQ").select();
  },
});
byId("addIn").addEventListener("input", () => byId("addIn").setCustomValidity(""));
byId("addIn").addEventListener("keydown", (e) => {
  if (e.key === "Enter" && byId("addIn").value.trim()) byId("addBtn").click();
});
byId("addMinBtn").onclick = () => {
  const m = MINERAL_BY_NAME[byId("addMin").value.trim().toLowerCase()];
  if (!m) {
    byId("addMin").setCustomValidity("Pick a mineral from the list");
    byId("addMin").reportValidity();
    return;
  }
  const q = Math.max(1, parseInt(byId("addMinQ").value) || 1);
  const e = pageState.extra.find((e) => e.n === m.n);
  if (e) e.q += q;
  else pageState.extra.push({ n: m.n, q });
  byId("addMin").value = "";
  save();
  render();
};
byId("addMin").addEventListener("input", () => byId("addMin").setCustomValidity(""));
byId("clear").onclick = () => {
  if (!pageState.goals.length && !pageState.extra.length) return;
  pageState.goals = [];
  pageState.extra = [];
  save();
  render();
};
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-pm]");
  if (!b) return;
  pageState.pm = b.dataset.pm;
  save();
  summary();
});
byId("hideDone").onclick = () => {
  pageState.hide = !pageState.hide;
  save();
  render();
};

function calc() {
  const need = {},
    usedBy = {};
  let cost = 0;
  pageState.goals.forEach((g) => {
    const x = EQUIP_BY_NAME[g.n.toLowerCase()];
    if (!x) return;
    const crafts = g.c * (g.star === 6 ? 2 : 1);
    if (x.cur === "$" && x.price) cost += x.price * crafts;
    x.rec.forEach(([q, n]) => {
      need[n] = (need[n] || 0) + q * crafts;
      (usedBy[n] = usedBy[n] || new Set()).add(g.n);
    });
  });
  pageState.extra.forEach((e) => {
    need[e.n] = (need[e.n] || 0) + e.q;
    (usedBy[e.n] = usedBy[e.n] || new Set()).add("extra");
  });
  const rows = Object.entries(need)
    .map(([n, q]) => {
      const m = MINERAL_BY_NAME[n.toLowerCase()];
      const have = Math.max(0, +pageState.have[n] || 0);
      return { n, q, m, have, left: Math.max(0, q - have) };
    })
    .sort(
      (a, b) =>
        ORDER.indexOf(a.m ? a.m.r : "Common") - ORDER.indexOf(b.m ? b.m.r : "Common") ||
        b.left - a.left ||
        a.n.localeCompare(b.n),
    );
  const tot = rows.reduce((s, r) => s + r.q, 0),
    got = rows.reduce((s, r) => s + Math.min(r.q, r.have), 0),
    done = rows.filter((r) => !r.left).length;
  return { rows, tot, got, done, cost, usedBy };
}
// materials you can't pan (no drop anywhere, like Feather of Ma'at): listed on their own, left out of the chart, effort and route
const noPan = (r) => !!r.m && !(r.m.ch && r.m.ch.length);
// how hard one of a mineral is to get: its best (non-Void) drop odds, or a rarity guess if it has none
const RARITY_WEIGHT = {
  Common: 3,
  Uncommon: 10,
  Rare: 60,
  Epic: 400,
  Legendary: 5000,
  Mythic: 2e5,
  Exotic: 2e7,
  Ascended: 1e8,
};
function effort(n) {
  const w = whereInfo(n);
  const m = MINERAL_BY_NAME[n.toLowerCase()];
  if (w && !w.voidOnly) {
    const o = oneIn(w.best[2]);
    if (isFinite(o)) return o;
  }
  return RARITY_WEIGHT[m ? m.r : "Common"] || 3;
}
function summary() {
  const { rows, tot, got, done, cost } = calc();
  const mode = pageState.pm || "effort";
  const pr = rows.filter((r) => !noPan(r));
  const wt = pr.reduce((s, r) => s + r.q * effort(r.n), 0),
    wg = pr.reduce((s, r) => s + Math.min(r.q, r.have) * effort(r.n), 0);
  const pct = mode === "effort" ? (wt ? (wg / wt) * 100 : 0) : tot ? (got / tot) * 100 : 0;
  document
    .querySelectorAll("[data-pm]")
    .forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.pm === mode)));
  byId("pLab").textContent =
    `Progress ${mode === "effort" ? "by effort" : "by item count"}: ${pct >= 99.95 || pct === 0 ? formatNumber(pct, 0) : pct < 0.1 ? "<0.1" : formatNumber(pct, 1)}%`;
  byId("pbarW").setAttribute("aria-valuenow", pct.toFixed(1));
  byId("pNote").textContent =
    mode === "effort"
      ? "Rarer materials count for more, by drop odds."
      : "Every item counts the same, however rare it is.";
  byId("sum").innerHTML =
    `<div><span class="lab">Materials ready</span><b>${done} / ${rows.length}</b></div><div><span class="lab">Items collected</span><b>${formatNumber(got, 0)} / ${formatNumber(tot, 0)}</b></div><div><span class="lab">Crafting fees</span><b>$${formatNumber(cost, 0)}</b></div>`;
  byId("pbar").style.width = pct + "%";
  pieSvg(rows, mode);
  return rows;
}
const PALETTE = ["#2a9d8f", "#e76f51", "#7b61ff", "#e9b949", "#3a86ff", "#e05fa8", "#7fae6e", "#8d99a6"];
function arcPath(cx, cy, r, ri, a0, a1) {
  const p = (a, rr) => [cx + rr * Math.sin(a), cy - rr * Math.cos(a)];
  const lg = a1 - a0 > Math.PI ? 1 : 0;
  const [x0, y0] = p(a0, r),
    [x1, y1] = p(a1, r),
    [x2, y2] = p(a1, ri),
    [x3, y3] = p(a0, ri);
  return `M${x0.toFixed(2)} ${y0.toFixed(2)}A${r} ${r} 0 ${lg} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}L${x2.toFixed(2)} ${y2.toFixed(2)}A${ri} ${ri} 0 ${lg} 0 ${x3.toFixed(2)} ${y3.toFixed(2)}Z`;
}
function pieSvg(rows, mode) {
  const on = pageState.pie !== false;
  const btn = byId("pieBtn");
  btn.setAttribute("aria-pressed", String(on));
  btn.textContent = on ? "Hide chart" : "Show chart";
  const el = byId("pie");
  el.hidden = !on;
  if (!on) return;
  // which materials get their own slice and which colour each one has is fixed (ranked by effort left),
  // so switching between "By effort" and "By item count" only changes slice sizes, never colours
  let parts = pieParts(rows, mode);
  if (!parts.length) {
    el.innerHTML = `<p class="muted" data-lx="l-925a19">${rows.length ? "Nothing left to collect. Everything's ready to craft." : "Add something to craft to see what's left."}</p>`;
    return;
  }
  const tot = parts.reduce((s, x) => s + x.v, 0);
  let a = 0;
  const segs = parts
    .map((x, i) => {
      const sh = x.v / tot;
      const a0 = a,
        a1 = a + Math.max(sh * 2 * Math.PI, 0.0001);
      a = a1;
      const full = sh > 0.9999;
      const d = full
        ? `M95 10A85 85 0 1 1 94.99 10Z M95 46A49 49 0 1 0 95.01 46Z`
        : arcPath(95, 95, 85, 49, a0, a1);
      return `<path d="${d}" fill="${PALETTE[x.ci % PALETTE.length]}" fill-rule="evenodd" data-pi="${i}"><title>${escapeHtml(x.n)}: ${x.left} left, ${pctTxt(sh * 100)}%</title></path>`;
    })
    .join("");
  el.innerHTML = `<svg viewBox="0 0 190 190" role="img" aria-label="${escapeHtml(parts.map((x, i) => `${x.n} ${pctTxt((x.v / tot) * 100)}%`).join(", "))}">${segs}<text x="95" y="93" text-anchor="middle" class="ctr">${formatNumber(
    parts.reduce((s, x) => s + x.left, 0),
    0,
  )}</text><text x="95" y="109" text-anchor="middle" class="ctr2">items left</text></svg>
    <ul class="leg">${parts.map((x, i) => `<li data-pi="${i}"><i style="background:${PALETTE[x.ci % PALETTE.length]}"></i><span>${escapeHtml(x.n)}</span><span class="mono">${formatNumber(x.left, 0)} left</span><b>${pctTxt((x.v / tot) * 100)}%</b></li>`).join("")}</ul>
    <p class="muted" data-lx="l-ac0d14">${mode === "effort" ? "Slices show how much of the remaining effort each material is." : "Slices show how many of each material are left."}</p>`;
}
function pieParts(rows, mode) {
  const ranked = rows
    .filter((r) => r.left && !noPan(r))
    .map((r) => ({ n: r.n, left: r.left, eff: r.left * effort(r.n) }))
    .sort((a, b) => b.eff - a.eff || a.n.localeCompare(b.n));
  ranked.forEach((x, i) => (x.ci = ranked.length > 8 ? Math.min(i, 7) : i));
  let parts = ranked.map((x) => ({ n: x.n, left: x.left, ci: x.ci, v: mode === "effort" ? x.eff : x.left }));
  if (parts.length > 8) {
    const rest = parts.slice(7);
    parts = parts.slice(0, 7).concat([
      {
        n: `${rest.length} others`,
        left: rest.reduce((s, x) => s + x.left, 0),
        v: rest.reduce((s, x) => s + x.v, 0),
        ci: 7,
        other: true,
      },
    ]);
  }
  parts.sort((a, b) => (a.other ? 1 : 0) - (b.other ? 1 : 0) || b.v - a.v);
  return parts;
}
const pctTxt = (v) => (v >= 99.95 ? "100" : v < 0.1 ? "<0.1" : formatNumber(v, 1));
byId("pieBtn").onclick = () => {
  pageState.pie = pageState.pie === false;
  save();
  summary();
};
// hovering a slice or legend row highlights both
byId("pie").addEventListener("mouseover", (e) => {
  const t = e.target.closest("[data-pi]");
  const el = byId("pie");
  el.querySelectorAll("[data-pi]").forEach((x) =>
    x.classList.toggle("on", !!t && x.dataset.pi === t.dataset.pi),
  );
  el.classList.toggle("hl", !!t);
});
byId("pie").addEventListener("mouseleave", () => {
  const el = byId("pie");
  el.classList.remove("hl");
  el.querySelectorAll(".on").forEach((x) => x.classList.remove("on"));
});
function render() {
  byId("hideDone").setAttribute("aria-pressed", String(pageState.hide));
  // goals
  byId("goals").innerHTML =
    pageState.goals.length || pageState.extra.length
      ? pageState.goals
          .map((g, i) => {
            const x = EQUIP_BY_NAME[g.n.toLowerCase()];
            const img = x && gameData.eimg[x.img];
            return `<div class="goal"><div class="icon">${img ? `<img src="${img}" alt="" width="36" height="36">` : ""}</div>
      <div class="nm"><b>${escapeHtml(g.n)}</b><span class="rr" style="--rc:${rarityColor(x ? x.r : "common")}">${x ? x.r + " " + x.slot : ""}</span></div>
      <button type="button" class="x" data-rm="${i}" aria-label="Remove ${escapeHtml(g.n)}">Remove</button>
      <div class="ctl"><span class="step"><button type="button" data-d="${i}" data-v="-1" aria-label="One fewer">−</button><input type="number" min="1" step="1" value="${g.c}" data-c="${i}" aria-label="How many ${escapeHtml(g.n)}"><button type="button" data-d="${i}" data-v="1" aria-label="One more">+</button></span>
        <span class="seg" role="group" aria-label="Star level"><button type="button" data-star="${i}" data-s="5" aria-pressed="${g.star !== 6}">5★</button><button type="button" data-star="${i}" data-s="6" aria-pressed="${g.star === 6}">6★</button></span>
        <span class="muted" data-lx="l-ea8bbc">${g.c * (g.star === 6 ? 2 : 1)} craft${g.c * (g.star === 6 ? 2 : 1) === 1 ? "" : "s"}</span></div></div>`;
          })
          .join("") +
        pageState.extra
          .map((e, i) => {
            const m = MINERAL_BY_NAME[e.n.toLowerCase()];
            return `<div class="goal"><div class="icon">${m && m.ic ? `<img src="${m.ic}" alt="" width="36" height="36">` : ""}</div>
      <div class="nm" data-mineral="${escapeHtml(e.n)}"><b>${escapeHtml(e.n)}</b><span class="rr" style="--rc:${rarityColor(m ? m.r : "common")}">${m ? m.r : ""}, extra material</span></div>
      <button type="button" class="x" data-rmx="${i}" aria-label="Remove ${escapeHtml(e.n)}">Remove</button>
      <div class="ctl"><span class="step"><button type="button" data-dx="${i}" data-v="-1" aria-label="One fewer">−</button><input type="number" min="1" step="1" value="${e.q}" data-cx="${i}" aria-label="How many ${escapeHtml(e.n)}"><button type="button" data-dx="${i}" data-v="1" aria-label="One more">+</button></span></div></div>`;
          })
          .join("")
      : '<p class="muted" data-lx="l-m0">Nothing added yet. Add an item above, or open any item on the Equipment page and press “Add to crafting checklist”.</p>';
  const { rows, tot, got, done, cost, usedBy } = calc();
  summary();
  const visAll = rows.filter((r) => !pageState.hide || r.left),
    vis = visAll.filter((r) => !noPan(r)),
    np = visAll.filter(noPan);
  byId("mats").innerHTML = rows.length
    ? `<table class="mat"><thead><tr><th>Material</th><th data-lx="l-f6e3d7">Need</th><th data-lx="l-f6e3d7">Have</th><th data-lx="l-f6e3d7">Left</th><th>Best place to farm</th></tr></thead><tbody>
    ${vis
      .map(
        (
          r,
        ) => `<tr class="${r.left ? "" : "done"}"><td><div class="mn" data-mineral="${escapeHtml(r.n)}" title="Ctrl+click to open ${escapeHtml(r.n)}">${r.m && r.m.ic ? `<img src="${r.m.ic}" alt="" width="30" height="30" loading="lazy">` : ""}<span><b>${escapeHtml(r.n)}</b><span class="rr" style="--rc:${rarityColor(r.m ? r.m.r : "common")}">${r.m ? r.m.r : ""}</span> <span class="used">${[...usedBy[r.n]].filter((u) => u !== "extra").join(", ") || "extra"}</span></span></div></td>
      <td class="n" data-l="Need">${formatNumber(r.q, 0)}</td><td class="n" data-l="Have"><input type="number" min="0" step="1" value="${r.have}" data-have="${escapeHtml(r.n)}" aria-label="How many ${escapeHtml(r.n)} you have"></td>
      <td class="n st ${r.left ? "no" : "ok"}" data-l="Left">${r.left ? formatNumber(r.left, 0) : "✓ done"}</td><td class="w"><div class="where"${(whereInfo(r.n) || {}).hasVoid ? ` title="${VOID_TIP}"` : ""}>${where(r.n)}</div></td></tr>`,
      )
      .join(
        "",
      )}</tbody></table>${np.length ? `<h3 class="npH">Can't be panned</h3><p class="muted" data-lx="l-44968f">These don't drop from panning anywhere, so they're not in the chart or the route.</p><table class="mat"><thead><tr><th>Material</th><th data-lx="l-f6e3d7">Need</th><th data-lx="l-f6e3d7">Have</th><th data-lx="l-f6e3d7">Left</th><th>How to get</th></tr></thead><tbody>${np.map((r) => `<tr class="${r.left ? "" : "done"}"><td><div class="mn" data-mineral="${escapeHtml(r.n)}">${r.m && r.m.ic ? `<img src="${r.m.ic}" alt="" width="30" height="30" loading="lazy">` : ""}<span><b>${escapeHtml(r.n)}</b><span class="rr" style="--rc:${rarityColor(r.m.r)}">${escapeHtml(r.m.r)}</span></span></div></td><td class="n" data-l="Need">${formatNumber(r.q, 0)}</td><td class="n" data-l="Have"><input type="number" min="0" step="1" value="${r.have}" data-have="${escapeHtml(r.n)}" aria-label="How many ${escapeHtml(r.n)} you have"></td><td class="n st ${r.left ? "no" : "ok"}" data-l="Left">${r.left ? formatNumber(r.left, 0) : "✓ done"}</td><td class="w"><div class="where">${escapeHtml(r.m.how || r.m.src || "Not from panning")}</div></td></tr>`).join("")}</tbody></table>` : ""}${visAll.length < rows.length ? `<p class="muted" data-lx="l-9937eb">${rows.length - visAll.length} finished material${rows.length - visAll.length === 1 ? "" : "s"} hidden.</p>` : ""}`
    : '<div class="empty">Your materials will show up here.</div>';
}
document.addEventListener("click", (e) => {
  if (e.ctrlKey || e.metaKey) return;
  const t = e.target.closest("button");
  if (!t) return;
  if (t.dataset.rm != null) {
    pageState.goals.splice(+t.dataset.rm, 1);
  } else if (t.dataset.rmx != null) {
    pageState.extra.splice(+t.dataset.rmx, 1);
  } else if (t.dataset.d != null) {
    const g = pageState.goals[+t.dataset.d];
    g.c = Math.max(1, g.c + +t.dataset.v);
  } else if (t.dataset.dx != null) {
    const g = pageState.extra[+t.dataset.dx];
    g.q = Math.max(1, g.q + +t.dataset.v);
  } else if (t.dataset.star != null) {
    pageState.goals[+t.dataset.star].star = +t.dataset.s;
  } else return;
  save();
  render();
});
document.addEventListener("change", (e) => {
  const t = e.target;
  if (t.dataset.c != null) {
    pageState.goals[+t.dataset.c].c = Math.max(1, parseInt(t.value) || 1);
  } else if (t.dataset.cx != null) {
    pageState.extra[+t.dataset.cx].q = Math.max(1, parseInt(t.value) || 1);
  } else if (t.dataset.have != null) {
    pageState.have[t.dataset.have] = Math.max(0, parseInt(t.value) || 0);
    save();
    // update just this row so tabbing through the have-boxes keeps focus
    const r = summary().find((r) => r.n === t.dataset.have);
    const tr = t.closest("tr");
    if (r && tr) {
      tr.classList.toggle("done", !r.left);
      const c = tr.querySelector("td.st");
      c.className = "n st " + (r.left ? "no" : "ok");
      c.textContent = r.left ? formatNumber(r.left, 0) : "✓ done";
    }
    return;
  } else return;
  save();
  render();
});
// ---- save the checklist as an image: what you're crafting, then the materials (follows Hide finished) ----
byId("toImg").onclick = () => {
  if (!pageState.goals.length && !pageState.extra.length) {
    ptToast("Add something to craft first");
    return;
  }
  ptExportSave("Crafting checklist");
};
const RARITY_HEX = {
  Ascended: "#ffd36b",
  Exotic: "#f17ad6",
  Mythic: "#f0687f",
  Legendary: "#f2b53a",
  Epic: "#b880ee",
  Rare: "#68a6f0",
  Uncommon: "#6cc46e",
  Common: "#a3adb8",
};
// ---- farming route for what's left ----
let ROUTE = null;
function renderRoute() {
  const { rows } = calc();
  const left = rows.filter((r) => r.left > 0);
  if (!left.length) {
    byId("rtSum").innerHTML = "";
    byId("rtStops").innerHTML =
      `<div class="empty">${rows.length ? "Nothing left to farm. Everything's ready to craft." : "Add something to craft to get a route."}</div>`;
    byId("rtIssues").innerHTML = "";
    ROUTE = null;
    return;
  }
  const items = left.filter((r) => r.m && !noPan(r)).map((r) => ({ m: r.m, u: "None", c: r.left }));
  const R = routeKit.plan(items);
  ROUTE = R;
  byId("rtSum").innerHTML = routeKit.sumHTML(
    R,
    `<div><span class="lab">Materials to farm</span><b>${R.T.length}</b><span class="hint">${formatNumber(
      R.T.reduce((s, t) => s + t.c, 0),
      0,
    )} items in total</span></div>`,
  );
  byId("rtStops").innerHTML = routeKit.stopsHTML(R, { tick: false });
  if (!R.zones.length)
    byId("rtStops").innerHTML =
      '<div class="empty">Nothing on your list can be farmed with these settings yet. See below for where each item drops.</div>';
  const extra = left
    .filter((r) => !r.m)
    .map((r) => `<b>${escapeHtml(r.n)}</b>: not a mineral, so it isn't on the route.`)
    .concat(
      left.filter(noPan).map((r) => `<b>${escapeHtml(r.n)}</b>: can't be panned, so it isn't on the route.`),
    );
  byId("rtIssues").innerHTML = [...R.issues, ...extra].map((x) => `<li>${x}</li>`).join("");
}
byId("rtSet").innerHTML = routeKit.settingsHTML(false);
routeKit.bind(byId("rtSet"), renderRoute);
byId("copyRoute").onclick = async () => {
  if (!ROUTE) return;
  const txt = "Crafting farm route\n" + routeKit.routeText(ROUTE);
  let ok = false;
  ok = await ptCopyText(txt);
  const b = byId("copyRoute");
  const o = b.textContent;
  b.textContent = ok ? "Copied!" : "Couldn't copy";
  setTimeout(() => (b.textContent = o), 1500);
};

// refresh the route whenever the checklist changes (debounced so typing stays smooth)
{
  const base = render;
  let rt = null;
  render = function () {
    base.apply(this, arguments);
    clearTimeout(rt);
    rt = setTimeout(renderRoute, 200);
  };
}
render();
