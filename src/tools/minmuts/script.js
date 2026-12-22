const byId = (id) => document.getElementById(id);
// every modifier, from src/data/modInfo.js: [name, sell ×, 1 in N (0 = not from normal panning), museum stats,
// museum factor, how to get, appearance, colour, kind]
const MUTS = gameData.modInfo.map(([n, sell, one, stats, f, how, look, c, kind], i) => ({
  n,
  sell,
  one,
  stats,
  f,
  how,
  look,
  c,
  kind,
  i,
}));
const MULT = {
  Common: 0.0051,
  Uncommon: 0.0075,
  Rare: 0.0125,
  Epic: 0.02,
  Legendary: 0.03,
  Mythic: 0.05,
  Exotic: 0.08,
};
const RARITIES = ["Common", "Uncommon", "Rare", "Epic", "Legendary", "Mythic", "Exotic"];
const KINDS = ["Panning", "Special", "Event"];
const KIND_NOTE = {
  Panning: "Can roll on any mineral you pan",
  Special: "Only from certain tools, places or events",
  Event: "Seasonal and cosmetic: 1× sell, no museum boost",
};
let pageState = { min: "", kg: 1, rar: "Legendary", kind: "", sort: "rare", rev: false };
try {
  Object.assign(pageState, JSON.parse(localStorage.getItem("pmm-s") || "{}"));
} catch (e) {}
const save = () => {
  try {
    localStorage.setItem("pmm-s", JSON.stringify(pageState));
  } catch (e) {}
};
// weight is shared with the Sell value calculator in the mineral pop-up
const sharedKg = () => {
  try {
    const v = JSON.parse(localStorage.getItem("pt-sellcalc") || "{}").kg;
    return v === undefined ? null : v;
  } catch (e) {
    return null;
  }
};
const setKg = (v) => {
  try {
    const o = JSON.parse(localStorage.getItem("pt-sellcalc") || "{}");
    o.kg = Math.max(0, +v || 0);
    localStorage.setItem("pt-sellcalc", JSON.stringify(o));
  } catch (e) {}
};
{
  const k = sharedKg();
  if (k !== null) pageState.kg = k;
}
byId("rar").innerHTML = RARITIES.map((r) => `<option>${r}</option>`).join("");
byId("kinds").innerHTML = ["", ...KINDS]
  .map((k) => `<button type="button" class="chip" data-k="${k}">${k || "All"}</button>`)
  .join("");
byId("min").value = pageState.min;
byId("kg").value = pageState.kg;
byId("rar").value = pageState.rar;
byId("sort").value = pageState.sort;
const currentMineral = () => MINERAL_BY_NAME[(pageState.min || "").trim().toLowerCase()] || null;
// money is rounded to 2 decimals and shortened: K thousand, M million, B billion, T trillion, Qa, Qi, then e+ notation
const SUFFIXES = ["", "K", "M", "B", "T", "Qa", "Qi"];
// full dollar amounts; the Short numbers setting shortens big ones everywhere
const money = (v) => {
  if (!isFinite(v)) return "-";
  const neg = v < 0;
  v = Math.abs(v);
  return (
    (neg ? "-$" : "$") +
    (v >= 100 ? Math.round(v) : Number(v.toFixed(2))).toLocaleString("en-US", { maximumFractionDigits: 2 })
  );
};
// rarity order: most common first is "ascending"; non-panning ones go after, rarest-feeling by sell value
const rareKey = (m) => (m.one ? m.one : 1e9 + (100 - m.sell));
// the modifiers the filters and sort currently show (the page and the saved image use the same list)
function shownMuts() {
  const t = byId("q").value.trim().toLowerCase();
  let rows = MUTS.filter(
    (x) =>
      (!pageState.kind || x.kind === pageState.kind) &&
      (!t ||
        (x.n + " " + x.how + " " + x.look + " " + x.stats.join(" ") + " " + x.kind)
          .toLowerCase()
          .includes(t)),
  );
  const cmp = {
    rare: (a, b) => rareKey(b) - rareKey(a) || b.sell - a.sell,
    sell: (a, b) => b.sell - a.sell || a.i - b.i,
    name: (a, b) => a.n.localeCompare(b.n),
  }[pageState.sort];
  rows.sort(cmp);
  if (pageState.rev) rows.reverse();
  return rows;
}
function render() {
  const m = currentMineral();
  const kg = Math.max(0, +pageState.kg || 0);
  const per = m ? parseNum(m.v) : null;
  [...byId("kinds").children].forEach((b) =>
    b.setAttribute("aria-pressed", String(b.dataset.k === pageState.kind)),
  );
  const nat = pageState.sort === "name" ? 1 : pageState.sort === "sell" ? -1 : -1;
  const d = nat * (pageState.rev ? -1 : 1);
  byId("dir").innerHTML = d > 0 ? "<b>↑</b> Ascending" : "<b>↓</b> Descending";
  byId("dir").title = "Click to sort " + (d > 0 ? "descending" : "ascending");
  byId("pinfo").innerHTML = m
    ? `<span data-mineral="${escapeHtml(m.n)}" class="lk">${escapeHtml(m.n)}</span> is ${escapeHtml(m.r)} and sells for ${money(per)} per kg, so ${formatNumber(kg, 2)} kg is ${money(per * kg)} with no modifier. Museum values below follow its rarity.`
    : pageState.min
      ? "No mineral by that name. Pick one from the list."
      : "Pick a mineral to see sell prices. Museum values follow the rarity on the right.";
  const rows = shownMuts();
  const card = (x) => {
    const mv = MULT[pageState.rar] * x.f;
    return `<article class="m" style="--mc:var(--m-${String(x.n).toLowerCase()},var(--pt-no-modifier,${x.c}))"><div class="mh"><b>${escapeHtml(x.n)}</b><span class="tag">${escapeHtml(x.kind)}</span></div>
    <div class="nums"><div><span class="lab">Sells for</span><b>${formatNumber(x.sell, 2)}×</b></div><div><span class="lab">${m ? escapeHtml(formatNumber(kg, 2)) + " kg " + escapeHtml(m.n) : "Chance"}</span><b>${m ? money(per * kg * x.sell) : x.one ? "~1 in " + formatNumber(x.one, 0) : "-"}</b></div></div>
    ${m && x.one ? `<p class="row"><span class="lab">Chance</span>~1 in ${formatNumber(x.one, 0)} per mineral</p>` : ""}
    <div class="mus">${x.stats.length ? x.stats.map((s) => `<span${window.ptK && ptK(s) ? ` style="--kc:${ptK(s)}"` : ""}>${escapeHtml(s)} <em>+${+mv.toFixed(4)}×</em></span>`).join("") : '<span data-lx="l-d16c8e">No museum boost</span>'}</div>
    <p class="row"><span class="lab">How to get</span>${escapeHtml(x.how)}</p>
    ${x.look ? `<p class="look">${escapeHtml(x.look)}</p>` : ""}</article>`;
  };
  if (!rows.length) {
    byId("list").innerHTML = '<div class="empty">No modifiers match.</div>';
    return;
  }
  byId("list").innerHTML =
    pageState.sort === "rare" && !pageState.kind
      ? (pageState.rev ? [...KINDS].reverse() : KINDS)
          .map((k) => {
            const g = rows.filter((x) => x.kind === k);
            return g.length
              ? `<p class="grp">${k}, ${escapeHtml(KIND_NOTE[k])}</p><div class="grid">${g.map(card).join("")}</div>`
              : "";
          })
          .join("")
      : `<div class="grid">${rows.map(card).join("")}</div>`;
}
// mineral picker with pictures: pick from the list, or keep typing
makeAutocomplete({
  inp: byId("min"),
  items: gameData.mins.map((m) => ({ n: m.n, tag: m.r, ic: m.ic, col: rarityColor(m.r) })),
  cur: () => {
    const m = currentMineral();
    return m ? m.n : "";
  },
  icon: () => {
    const m = currentMineral();
    return m && m.ic;
  },
  pick: (x) => {
    byId("min").value = x.n;
    byId("min").dispatchEvent(new Event("input"));
  },
});
byId("min").addEventListener("input", () => {
  pageState.min = byId("min").value;
  const m = currentMineral();
  if (m && RARITIES.includes(m.r)) {
    pageState.rar = m.r;
    byId("rar").value = m.r;
  }
  save();
  render();
});
byId("kg").addEventListener("input", () => {
  pageState.kg = byId("kg").value;
  setKg(pageState.kg);
  save();
  render();
});
window.addEventListener("storage", (e) => {
  if (e.key !== "pt-sellcalc") return;
  const k = sharedKg();
  if (k !== null && +k !== +pageState.kg && document.activeElement !== byId("kg")) {
    pageState.kg = k;
    byId("kg").value = k;
    save();
    render();
  }
});
byId("rar").onchange = () => {
  pageState.rar = byId("rar").value;
  save();
  render();
};
byId("kinds").onclick = (e) => {
  const b = e.target.closest("[data-k]");
  if (!b) return;
  pageState.kind = b.dataset.k;
  save();
  render();
};
byId("sort").onchange = () => {
  pageState.sort = byId("sort").value;
  pageState.rev = false;
  save();
  render();
};
byId("dir").onclick = () => {
  pageState.rev = !pageState.rev;
  save();
  render();
};
byId("q").oninput = render;
byId("toImg").onclick = () => {
  const rows = shownMuts();
  if (!rows.length) {
    ptToast("No modifiers match, nothing to save");
    return;
  }
  const m = currentMineral();
  ptExportSave(m ? `${m.n} modifiers` : "Mineral modifiers", {
    subtitle: `${rows.length} modifier${rows.length === 1 ? "" : "s"} · museum values for ${pageState.rar}`,
  });
};
window.ptFind = (n) => {
  byId("q").value = n;
  pageState.kind = "";
  render();
};
byId("toOdds").onclick = () => {
  try {
    window.parent.show("mododds");
  } catch (e) {}
};
render();
