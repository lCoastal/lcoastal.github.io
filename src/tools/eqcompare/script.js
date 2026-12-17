const byId = (id) => document.getElementById(id);
const STORAGE_KEY = "eqc-s",
  MAX_ITEMS = 6;
let pageState = {
  items: [],
  star: "6",
  q: 100,
  mut: "None",
  diff: false,
  show: { cost: true, recipe: true, notes: true, niche: false },
};
try {
  Object.assign(pageState, JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}"));
} catch (e) {}
// stats that only matter in the Pharaoh's Tomb or for traps: hidden unless "Tomb & trap stats" is ticked
const NICHE = new Set(["Tomb Time", "Trap Ward", "Tomb Jar Finds", "Lockpick Zone"]);
// one switch for everything that isn't a main stat: craft cost, recipe, notes and the tomb stats
if (pageState.extra == null) pageState.extra = false;
pageState.show = {
  cost: pageState.extra,
  recipe: pageState.extra,
  notes: pageState.extra,
  niche: pageState.extra,
};
const save = () => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(pageState, ptSkipDraftRoll));
  } catch (e) {}
};
const EQUIPMENT = (gameData.equip || []).filter((x) => x.st && x.st.length),
  EQUIP_BY_NAME = Object.fromEntries(EQUIPMENT.map((x) => [x.n, x]));
pageState.items = (pageState.items || [])
  .map((x) => (typeof x === "string" ? { n: x, m: "" } : x))
  .filter((x) => x && EQUIP_BY_NAME[x.n])
  .slice(0, MAX_ITEMS);
const MINERAL_ICONS = {};
gameData.mins.forEach((m) => {
  MINERAL_ICONS[m.n] = m.ic;
});
const imageFor = (x) => (x && x.img ? (gameData.eimg || {})[x.img] || "" : "");
// same mutation table as My setup: [name, multiplier on every stat, flat stats it adds]
// equipment mutations come from the shared data (src/data/ench.js), with "None" first
const MUTS = [["None", 1, {}], ...gameData.ench.muts.map((x) => [x.n, x.x, x.a])];
const MUTATION_BY_NAME = Object.fromEntries(MUTS.map((m) => [m[0], m]));
const ONE_ONLY = (n) => /only one can be worn/i.test((EQUIP_BY_NAME[n] || {}).d || "");
// a stat line is [name, low 5★, high 5★, low 6★, high 6★, is-percent]; quality picks a point between low and high
const statRange = (s) => (pageState.star === "5" ? [s[1], s[2]] : [s[3], s[4]]);
const statVal = (s, mu) => {
  const [lo, hi] = statRange(s);
  return (lo + ((hi - lo) * pageState.q) / 100) * ptMutMul(s[0], mu[1]);
};
const isPct = new Set();
EQUIPMENT.forEach((x) =>
  x.st.forEach((s) => {
    if (s[5]) isPct.add(s[0]);
  }),
);
["Size Boost", "Sell Boost", "Modifier Boost", "Dig Speed", "Shake Speed"].forEach((n) => isPct.add(n));
const formatValue = (n, v) => {
  const a = Math.abs(v),
    t = isPct.has(n) ? formatNumber(a, a < 10 ? 1 : 0) + "%" : formatNumber(a, a < 10 ? 2 : 0);
  return (v < 0 ? "−" : "") + t;
};
const formatDiff = (n, v) =>
  Math.abs(v) < 1e-9 ? "same" : (v > 0 ? "+" : "−") + formatValue(n, Math.abs(v)).replace(/^−/, "");
const mutOf = (it) => it.m || pageState.mut;
function statsOf(x, mn) {
  const mu = MUTATION_BY_NAME[mn] || MUTS[0];
  const o = new Map();
  x.st.forEach((s) =>
    o.set(s[0], { v: statVal(s, mu), r: statRange(s).map((z) => z * ptMutMul(s[0], mu[1])) }),
  );
  Object.entries(mu[2]).forEach(([n, a]) => {
    const e = o.get(n);
    if (e) {
      e.v += a;
      e.r = e.r.map((z) => z + a);
    } else o.set(n, { v: a, r: [a, a] });
  });
  return o;
}
const price = (x) =>
  x.price == null
    ? "-"
    : x.cur === "$"
      ? "$" + formatNumber(x.price)
      : formatNumber(x.price) + " " + escapeHtml(x.cur);

function render() {
  document
    .querySelectorAll("[data-star]")
    .forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.star === pageState.star)));
  byId("extra").checked = !!pageState.extra;
  pageState.show = {
    cost: pageState.extra,
    recipe: pageState.extra,
    notes: pageState.extra,
    niche: pageState.extra,
  };
  byId("q").value = pageState.q;
  byId("qv").textContent = pageState.q + "%";
  byId("mut").value = pageState.mut;
  byId("diff").checked = !!pageState.diff;
  const items = pageState.items.map((it) => EQUIP_BY_NAME[it.n]);
  if (!items.length) {
    byId("out").innerHTML =
      `<div class="empty"><p>Add two or more pieces above to compare them.</p><p class="hint">Try: ${[
        "Ring of Ra",
        "Ring of Champions",
        "Sun's Gift",
      ]
        .filter((n) => EQUIP_BY_NAME[n])
        .map(
          (n) => `<button type="button" class="chip" data-quick="${escapeHtml(n)}">${escapeHtml(n)}</button>`,
        )
        .join(" ")}</p></div>`;
    return;
  }
  const measured = pageState.items.map((it) => ptEnteredStats(it, mutOf(it), pageState.star));
  const st = pageState.items.map((it, i) => {
    const stats = statsOf(items[i], mutOf(it));
    if (measured[i]) for (const [name, line] of stats) line.v = measured[i][name];
    return stats;
  });
  // every stat any of them has, in a sensible order (luck first, then by how many items have it)
  const ORDER = [
    "Luck",
    "Capacity",
    "Size Boost",
    "Modifier Boost",
    "Sell Boost",
    "Dig Strength",
    "Shake Strength",
    "Dig Speed",
    "Shake Speed",
    "Walk Speed",
    "Inventory Size",
    "Toughness",
  ];
  const allNames = [...new Set(st.flatMap((m) => [...m.keys()]))],
    hiddenN = allNames.filter((n) => NICHE.has(n) && !pageState.show.niche).length;
  const names = allNames
    .filter((n) => pageState.show.niche || !NICHE.has(n))
    .sort((a, b) => {
      const ia = ORDER.indexOf(a),
        ib = ORDER.indexOf(b);
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.localeCompare(b);
    });
  const head = items
    .map(
      (x, i) =>
        `<th class="it" scope="col"><div class="ih"><button type="button" class="rm" data-rm="${i}" aria-label="Remove ${escapeHtml(x.n)}" title="Remove">×</button>${imageFor(x) ? `<img src="${imageFor(x)}" alt="" loading="lazy">` : ""}<b style="color:${rarityColor(x.r)}">${escapeHtml(x.n)}</b><small>${measured[i] ? "Entered" : "Calculated"}</small><small>${escapeHtml(x.r)}, ${escapeHtml(x.slot)}${x.ev ? ", event" : ""}</small><select class="cm" data-cm="${i}" aria-label="Mutation for ${escapeHtml(x.n)}"><option value="">Top (${pageState.mut === "None" ? "none" : escapeHtml(pageState.mut)})</option>${MUTS.map((m) => `<option value="${m[0]}"${pageState.items[i].m === m[0] ? " selected" : ""}>${m[0] === "None" ? "No mutation" : m[0]}</option>`).join("")}</select><button type="button" class="cp" data-cp="${i}" title="Add a copy of this piece, to compare it with another mutation">+ Copy</button>${i > 0 ? `<span class="mv"><button type="button" data-mv="${i}" data-d="-1" aria-label="Move left" title="Move left">‹</button></span>` : ""}</div></th>`,
    )
    .join("");
  const rows = names
    .map((n) => {
      const vals = st.map((m) => (m.has(n) ? m.get(n).v : null));
      const have = vals.filter((v) => v != null);
      const best = have.length > 1 ? have.reduce((a, v) => (ptGood(n, v) > ptGood(n, a) ? v : a)) : null;
      return `<tr><th scope="row"><span class="sd" style="background:var(--pt-no-stat,${statHex(n)})"></span>${escapeHtml(n)}</th>${vals
        .map((v, i) => {
          if (v == null) return `<td class="na">-</td>`;
          const r = st[i].get(n).r,
            isBest =
              best != null &&
              Math.abs(v - best) < 1e-9 &&
              have.filter((z) => Math.abs(z - best) < 1e-9).length < have.length;
          const main =
            pageState.diff && i > 0
              ? vals[0] == null
                ? `<span class="dn">new</span> ${formatValue(n, v)}`
                : `<span class="${ptGood(n, v - vals[0]) > 1e-9 ? "up" : ptGood(n, v - vals[0]) < -1e-9 ? "dn" : ""}">${formatDiff(n, v - vals[0])}</span>`
              : formatValue(n, v);
          return `<td class="${isBest ? "best" : ""}"><b>${main}</b><small>${formatValue(n, r[0])} – ${formatValue(n, r[1])}</small></td>`;
        })
        .join("")}</tr>`;
    })
    .join("");
  const recipe = (x) =>
    (x.rec || []).length
      ? `<div class="rec">${x.rec.map(([q, m]) => `<span>${MINERAL_ICONS[m] ? `<img src="${MINERAL_ICONS[m]}" alt="" loading="lazy">` : ""}${q}× ${escapeHtml(m)}</span>`).join("")}</div>`
      : "-";
  const notes = (x) =>
    [
      ONE_ONLY(x.n) ? "Only one can be worn" : "",
      x.bp ? escapeHtml(x.bp) : "",
      x.ev ? "Event or limited-time item" : "",
    ]
      .filter(Boolean)
      .map((t) => `<div>${t}</div>`)
      .join("") || "-";
  byId("out").innerHTML =
    `<div class="tw"><table class="cmp"><thead><tr><th class="corner" scope="col"><span>${items.length} of ${MAX_ITEMS}</span><small>${pageState.star}★, ${pageState.q}% calculated quality</small></th>${head}</tr></thead>
    <tbody>${rows}
    ${[
      pageState.show.cost
        ? `<th scope="row">Craft cost</th>${items.map((x) => `<td><b>${price(x)}</b></td>`).join("")}`
        : "",
      pageState.show.recipe
        ? `<th scope="row">Recipe</th>${items.map((x) => `<td class="tl">${recipe(x)}</td>`).join("")}`
        : "",
      pageState.show.notes
        ? `<th scope="row">Notes</th>${items.map((x) => `<td class="tl nt">${notes(x)}</td>`).join("")}`
        : "",
    ]
      .filter(Boolean)
      .map((r, i) => `<tr${i === 0 ? ' class="sep"' : ""}>${r}</tr>`)
      .join("")}
    </tbody></table></div>
    <p class="hint">${measured.some(Boolean) ? "Entered values include mutations." : "Values include each column’s mutation at " + pageState.q + "% quality."} The range below each value is for ${pageState.star}★. The best value in each row is highlighted.${hiddenN ? ` ${hiddenN} tomb stat${hiddenN > 1 ? "s are" : " is"} hidden.` : ""}${items.length < 2 ? " Add another piece to compare." : ""}</p>`;
}

// controls
byId("mut").innerHTML = MUTS.map(
  (m) =>
    `<option value="${m[0]}">${
      m[0] === "None"
        ? "No mutation"
        : m[0] +
          " ×" +
          m[1] +
          (Object.keys(m[2]).length
            ? " + " +
              Object.entries(m[2])
                .map(([k, v]) => v + " " + k)
                .join(", ")
            : "")
    }</option>`,
).join("");
byId("mut").onchange = () => {
  pageState.mut = byId("mut").value;
  save();
  render();
};
byId("q").oninput = () => {
  pageState.q = +byId("q").value;
  save();
  render();
};
byId("extra").onchange = () => {
  pageState.extra = byId("extra").checked;
  save();
  render();
};
byId("diff").onchange = () => {
  pageState.diff = byId("diff").checked;
  save();
  render();
};
byId("clear").onclick = () => {
  pageState.items = [];
  save();
  render();
};
document.addEventListener("change", (e) => {
  const c = e.target.closest("[data-cm]");
  if (!c) return;
  pageState.items[+c.dataset.cm].m = c.value;
  save();
  render();
});
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-star],[data-rm],[data-mv],[data-quick],[data-cp]");
  if (!b) return;
  if (b.dataset.star) {
    pageState.star = b.dataset.star;
  } else if (b.dataset.rm != null) {
    pageState.items.splice(+b.dataset.rm, 1);
  } else if (b.dataset.mv != null) {
    const i = +b.dataset.mv,
      j = i + +b.dataset.d;
    if (j >= 0) {
      [pageState.items[i], pageState.items[j]] = [pageState.items[j], pageState.items[i]];
    }
  } else if (b.dataset.quick) {
    addItem(b.dataset.quick);
  } else if (b.dataset.cp != null) {
    if (pageState.items.length >= MAX_ITEMS) {
      ptToast(`You can compare up to ${MAX_ITEMS} at once`);
      return;
    }
    const i = +b.dataset.cp,
      it = pageState.items[i];
    // the copy gets the next mutation up, so the two columns differ straight away
    const used = new Set(pageState.items.filter((z) => z.n === it.n).map(mutOf)),
      cur = MUTS.findIndex((m) => m[0] === mutOf(it));
    let nx = MUTS.find((m, j) => j > cur && !used.has(m[0])) || MUTS.find((m) => !used.has(m[0])) || MUTS[0];
    pageState.items.splice(i + 1, 0, { n: it.n, m: nx[0] });
  }
  save();
  render();
});
function addItem(n) {
  if (!EQUIP_BY_NAME[n]) return;
  if (pageState.items.length >= MAX_ITEMS) {
    ptToast(`You can compare up to ${MAX_ITEMS} at once`);
    return;
  }
  pageState.items.push({ n, m: "" });
  save();
  render();
}
makeAutocomplete({
  inp: byId("add"),
  items: EQUIPMENT.map((x) => ({
    n: x.n,
    tag: (x.r + " " + x.slot).trim(),
    ic: imageFor(x),
    col: rarityColor(x.r),
  })),
  cur: () => "",
  icon: () => "",
  pick: (x) => {
    addItem(x.n);
    byId("add").value = "";
  },
});
render();

ptEquipmentEditor({
  tool: "eqcompare",
  entries: () =>
    pageState.items.map((item, i) => ({
      item,
      label: "Column " + (i + 1),
      mutation: mutOf(item),
      stars: pageState.star,
      stats: ptEquipmentFields(EQUIP_BY_NAME[item.n], MUTATION_BY_NAME[mutOf(item)], pageState.star),
    })),
  snapshot: () => ({ items: pageState.items, star: pageState.star, mut: pageState.mut, q: pageState.q }),
  restore: (data) => Object.assign(pageState, data),
  maximum: () => {
    pageState.q = 100;
  },
  refresh: () => {
    save();
    render();
  },
});
