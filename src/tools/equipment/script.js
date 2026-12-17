const ORDER = ["Ascended", "Exotic", "Mythic", "Legendary", "Epic", "Rare", "Uncommon", "Common"];
const SLOTS = ["Ring", "Necklace", "Charm"];
const EQUIPMENT = gameData.equip.map((x, i) => ({
  ...x,
  i,
  img: gameData.eimg[x.img] || "",
  bp: x.bp || (ptNeedsBp(x) ? "Needs a blueprint" : ""),
}));
const EQUIP_BY_NAME = Object.fromEntries(EQUIPMENT.map((x) => [x.n.toLowerCase(), x]));
// values at 100% quality. p = 6★ Prismatic (×1.6), s = 6★ Sunforged (×1.5, plus +300 Luck and +30% Sell Boost on top)
const statAt = (s, l) =>
  l === "5" ? s[2] : l === "6" ? s[4] : +(s[4] * ptMutMul(s[0], l === "s" ? 1.5 : 1.6)).toFixed(3);
const SUNFORGED_BONUS = [
  ["Luck", 300, 0],
  ["Sell Boost", 30, 1],
];
const LEVEL_NAMES = { "5": "5★ max", "6": "6★ max", "p": "6★ Prismatic", "s": "6★ Sunforged" };
const LEVEL_SHORT = { "5": "5★", "6": "6★", "p": "Prismatic", "s": "Sunforged" };
const LEVEL_KEYS = Object.keys(LEVEL_NAMES);
// an item's stat rows at a level, as [name, value, isPct]; Sunforged adds Luck and Sell Boost even if the item has none
function statsAt(x, l) {
  const out = x.st.map((s) => [s[0], statAt(s, l), s[5] ? 1 : 0]);
  if (l === "s")
    SUNFORGED_BONUS.forEach(([n, a, p]) => {
      const o = out.find((r) => r[0] === n);
      if (o) o[1] = +(o[1] + a).toFixed(3);
      else out.push([n, a, p]);
    });
  return out;
}
const unit = (s) => (s[5] ? "%" : "");
const statText = (s, l) => {
  const v = statAt(s, l);
  return (v > 0 && s[0] !== "Status Timer Speed" ? "+" : "") + formatNumber(v) + unit(s);
};
const statRowText = (r) =>
  (r[1] > 0 && r[0] !== "Status Timer Speed" ? "+" : "") + formatNumber(r[1]) + (r[2] ? "%" : "");
let filters = {
  q: "",
  lvl: "6",
  sort: "rarity",
  rev: false,
  slot: "",
  rar: "",
  fav: false,
  own: false,
  ev: true,
  bpTag: true,
  bp: "",
};
try {
  Object.assign(filters, JSON.parse(localStorage.getItem("pe-f") || "{}"), { q: "" });
} catch (e) {}
const save = () => {
  try {
    localStorage.setItem("pe-f", JSON.stringify(filters));
  } catch (e) {}
};
// limited-time items: click to cycle Show → Separate area at the bottom → Hide
if (!filters.evMode) filters.evMode = filters.ev === false ? "hide" : "show";
const byId = (id) => document.getElementById(id);
// value levels shown in the list: pick as many as you like (always kept in 5★ → Sunforged order)
if (!Array.isArray(filters.lvls)) filters.lvls = [filters.lvl || "6"];
filters.lvls = LEVEL_KEYS.filter((k) => filters.lvls.includes(k));
if (!filters.lvls.length) filters.lvls = ["6"];
filters.lvl = filters.lvls[0];
byId("lvls").insertAdjacentHTML(
  "beforeend",
  `<button type="button" class="chip sm" data-lv="">All</button>` +
    LEVEL_KEYS.map(
      (k) => `<button type="button" class="chip sm" data-lv="${k}">${LEVEL_NAMES[k]}</button>`,
    ).join(""),
);
const drawLvls = () =>
  byId("lvls")
    .querySelectorAll("[data-lv]")
    .forEach((b) =>
      b.setAttribute(
        "aria-pressed",
        String(
          b.dataset.lv ? filters.lvls.includes(b.dataset.lv) : filters.lvls.length === LEVEL_KEYS.length,
        ),
      ),
    );
drawLvls();
byId("lvls").onclick = (e) => {
  const b = e.target.closest("[data-lv]");
  if (!b) return;
  const k = b.dataset.lv;
  if (!k) filters.lvls = filters.lvls.length === LEVEL_KEYS.length ? ["6"] : [...LEVEL_KEYS];
  else {
    const nx = filters.lvls.includes(k) ? filters.lvls.filter((x) => x !== k) : [...filters.lvls, k];
    if (!nx.length) return;
    filters.lvls = LEVEL_KEYS.filter((x) => nx.includes(x));
  }
  filters.lvl = filters.lvls[0];
  save();
  drawLvls();
  render();
};
byId("sort").value = filters.sort;
const STAT_COLORS = {
  "Luck": "luck",
  "Capacity": "cap",
  "Size Boost": "size",
  "Dig Strength": "digstr",
  "Dig Speed": "digspd",
  "Sell Boost": "sell",
  "Walk Speed": "walk",
  "Modifier Boost": "mod",
  "Shake Strength": "shkstr",
  "Shake Speed": "shkspd",
  "Inventory Size": "inv",
  "Jump Power": "jump",
};
const slotsEl = byId("slots"),
  rarsEl = byId("rars");
// type and stat filters: pick as many as you like
if (!Array.isArray(filters.slots)) filters.slots = filters.slot ? [filters.slot] : [];
if (!Array.isArray(filters.stats)) filters.stats = [];
if (!filters.match) filters.match = "all";
["", ...SLOTS].forEach((s) =>
  slotsEl.insertAdjacentHTML(
    "beforeend",
    `<button type="button" class="chip" data-slot="${s}">${s ? s + "s" : "All"}</button>`,
  ),
);
const STAT_ORDER = [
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
];
// only stats that 3 or more pieces have; rarer ones are easier to find with the search box
const STATCOUNT = {};
EQUIPMENT.forEach((x) =>
  new Set(x.st.map((s) => s[0])).forEach((n) => (STATCOUNT[n] = (STATCOUNT[n] || 0) + 1)),
);
const ALLSTATS = Object.keys(STATCOUNT)
  .filter((n) => STATCOUNT[n] >= 3)
  .sort((a, b) => {
    const i = STAT_ORDER.indexOf(a),
      j = STAT_ORDER.indexOf(b);
    return (i < 0 ? 99 : i) - (j < 0 ? 99 : j) || a.localeCompare(b);
  });
filters.stats = filters.stats.filter((n) => ALLSTATS.includes(n));
const statsEl = byId("stats");
statsEl.insertAdjacentHTML(
  "beforeend",
  `<button type="button" class="chip sm" data-stat="">Any</button>` +
    ALLSTATS.map(
      (n) =>
        `<button type="button" class="chip sm" data-stat="${escapeHtml(n)}" style="--kc:${STAT_COLORS[n] ? `var(--k-${STAT_COLORS[n]})` : "var(--fg)"}">${STAT_COLORS[n] ? `<span style="color:var(--k-${STAT_COLORS[n]})">${escapeHtml(n)}</span>` : escapeHtml(n)}</button>`,
    ).join(""),
);
function drawFilters() {
  slotsEl
    .querySelectorAll("[data-slot]")
    .forEach((b) =>
      b.setAttribute(
        "aria-pressed",
        String(b.dataset.slot ? filters.slots.includes(b.dataset.slot) : !filters.slots.length),
      ),
    );
  statsEl
    .querySelectorAll("[data-stat]")
    .forEach((b) =>
      b.setAttribute(
        "aria-pressed",
        String(b.dataset.stat ? filters.stats.includes(b.dataset.stat) : !filters.stats.length),
      ),
    );
  byId("matchRow")
    .querySelectorAll("[data-match]")
    .forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.match === filters.match)));
  const open = !!filters.moreF;
  byId("slots").hidden = !open;
  byId("stats").hidden = !open;
  byId("matchRow").hidden = !open;
  const act = filters.slots.length + filters.stats.length;
  const mb = byId("moreF");
  mb.setAttribute("aria-expanded", String(open));
  mb.setAttribute("aria-pressed", String(open || act > 0));
  mb.textContent = "Type & stat filters";
  mb.title = act && !open ? "Some type or stat filters are on. Click to see them." : "";
}
const toggleIn = (arr, v) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
byId("matchRow").onclick = (e) => {
  const m = e.target.closest("[data-match]");
  if (m) {
    filters.match = m.dataset.match;
    save();
    drawFilters();
    render();
  }
};
byId("moreF").onclick = () => {
  filters.moreF = !filters.moreF;
  save();
  drawFilters();
};
statsEl.onclick = (e) => {
  const b = e.target.closest("[data-stat]");
  if (!b) return;
  filters.stats = b.dataset.stat ? toggleIn(filters.stats, b.dataset.stat) : [];
  save();
  drawFilters();
  render();
};
// items you hid with the eye button
if (!Array.isArray(filters.hidden)) filters.hidden = [];
// rarities: pick as many as you like
if (!Array.isArray(filters.rars)) filters.rars = filters.rar ? [filters.rar] : [];
["", ...ORDER].forEach((r) =>
  rarsEl.insertAdjacentHTML(
    "beforeend",
    `<button type="button" class="chip r" style="--rc:${r ? rarityColor(r) : "var(--accent)"}" data-rar="${r}">${r || "All"}</button>`,
  ),
);
const drawRars = () =>
  rarsEl
    .querySelectorAll("[data-rar]")
    .forEach((b) =>
      b.setAttribute(
        "aria-pressed",
        String(b.dataset.rar ? filters.rars.includes(b.dataset.rar) : !filters.rars.length),
      ),
    );
drawRars();
const press = (sel, attr, val) =>
  document
    .querySelectorAll(sel)
    .forEach((b) => b.setAttribute("aria-pressed", String(b.dataset[attr] === val)));
slotsEl.onclick = (e) => {
  const b = e.target.closest("[data-slot]");
  if (!b) return;
  filters.slots = b.dataset.slot ? toggleIn(filters.slots, b.dataset.slot) : [];
  if (filters.slots.length === SLOTS.length) filters.slots = [];
  save();
  drawFilters();
  render();
};
drawFilters();
rarsEl.onclick = (e) => {
  const b = e.target.closest("[data-rar]");
  if (!b) return;
  const v = b.dataset.rar;
  filters.rars = v
    ? filters.rars.includes(v)
      ? filters.rars.filter((x) => x !== v)
      : [...filters.rars, v]
    : [];
  if (filters.rars.length === ORDER.length) filters.rars = [];
  save();
  drawRars();
  render();
};
[
  ["fFav", "fav"],
  ["fOwn", "own"],
  ["fBpTag", "bpTag"],
].forEach(([id, k]) => {
  byId(id).setAttribute("aria-pressed", String(filters[k]));
  byId(id).onclick = () => {
    filters[k] = !filters[k];
    byId(id).setAttribute("aria-pressed", String(filters[k]));
    save();
    render();
  };
});
byId("fEv").onclick = (e) => {
  const b = e.target.closest("[data-mode]");
  if (b) {
    filters.evMode = b.dataset.mode;
    save();
    render();
  }
};
byId("unhide").onclick = () => {
  const n = filters.hidden.length;
  filters.hidden = [];
  save();
  render();
  toast(`Unhid ${n} item${n === 1 ? "" : "s"}`);
};
byId("fBp").value = filters.bp;
byId("fBp").onchange = () => {
  filters.bp = byId("fBp").value;
  save();
  render();
};
const BLUEPRINT_ICON =
  '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.6" d="M2.5 2.5h8l3 3v8h-11z M5 6.5h6 M5 9h6 M5 11.5h4"/></svg>';
// rings you can only wear one of at a time (always shown, not hidden with the Blueprint tag toggle)
const ONE_ONLY = new Set(
  gameData.equip.filter((x) => /only one can be worn/i.test(x.d || "")).map((x) => x.n),
);
const oneTag = (x) =>
  ONE_ONLY.has(x.n)
    ? `<span class="one1" title="You can only wear one ${escapeHtml(x.n)} at a time, even with free ring slots">Only 1 can be worn</span>`
    : "";
// the quest(s) that give an item's blueprint, from the blueprint source text ("Quest “Name” from …")
const QUESTS = (gameData.x2 && gameData.x2.quests) || [];
function bpQuests(x) {
  const m = String(x.bp || "").match(/[“"]([^”"]+)[”"]/);
  if (!m) return [];
  const nz = (t) => t.toLowerCase().replace(/[‘’]/g, "'").trim();
  const n = nz(m[1]);
  return QUESTS.filter((q) => {
    const qn = nz(q.n);
    return qn === n || qn.startsWith(n + " [");
  });
}
// where the blueprint comes from, without repeating "Needs a blueprint" or the full stop
const bpText = (x) =>
  String(x.bp)
    .replace(/^Needs a blueprint\.\s*/, "")
    .replace(/\.$/, "");
function bpSection(x) {
  if (!x.bp) return "";
  const qs = bpQuests(x);
  return `<div class="psec" id="bpq"><h3><span>Blueprint</span>${qs.length ? `<button type="button" class="btn" data-qopen="${escapeHtml(qs[0].n.replace(/\s*\[\d+\]$/, ""))}" data-lx="l-433164">Open in Quests</button>` : ""}</h3>
    <p data-lx="l-11a525">${escapeHtml(bpText(x))}.</p>${!qs.length && /^Quest/.test(x.bp) ? `<p class="muted" data-lx="l-d34974">The quest's steps aren't in the Quests yet.</p>` : ""}
    ${qs
      .map(
        (
          q,
        ) => `<div class="bpq"><div class="bpqh"><b>${escapeHtml(q.n)}</b><span>${escapeHtml(q.npc || "")}${q.loc ? `, <span class="lk" data-location="${escapeHtml(q.loc)}">${escapeHtml(q.loc)}</span>` : ""}</span></div>
      ${q.steps && q.steps.length ? `<ol>${q.steps.map((t) => `<li>${escapeHtml(t)}</li>`).join("")}</ol>` : ""}
      ${q.rw ? `<div class="bprw"><span class="lab">Rewards</span> ${escapeHtml(q.rw)}</div>` : ""}</div>`,
      )
      .join("")}</div>`;
}
const limitedTag = (x) => (x.ev ? '<span class="limited">Limited time</span>' : "");
const bpTag = (x) =>
  x.bp ? `<span class="bp" title="${escapeHtml(x.bp)}">${BLUEPRINT_ICON}Blueprint</span>` : "";
byId("q").oninput = () => {
  filters.q = byId("q").value.trim().toLowerCase();
  render();
};
byId("sort").onchange = () => {
  filters.sort = byId("sort").value;
  filters.rev = false;
  save();
  render();
};
byId("dir").onclick = () => {
  filters.rev = !filters.rev;
  save();
  render();
};
const priceHtml = (x) =>
  x.price == null
    ? "-"
    : x.cur === "$"
      ? "$" + formatNumber(x.price)
      : `${formatNumber(x.price)}<small>${escapeHtml(x.cur)}</small>`;
const matHtml = ([q, n, kg], big) => {
  const m = MINERAL_BY_NAME[n.toLowerCase()];
  return `<span data-mineral="${escapeHtml(n)}" title="${escapeHtml(n)}${kg ? " (+" + escapeHtml(kg) + ")" : ""}, Ctrl+click to open">${m && m.ic ? `<img src="${m.ic}" alt="" width="18" height="18" loading="lazy">` : ""}<span class="q">${q}×</span>${escapeHtml(n)}${kg ? ` <span class="muted">+${escapeHtml(kg)}</span>` : ""}</span>`;
};
const statName = (n) =>
  STAT_COLORS[n]
    ? `<span class="sk" style="color:var(--k-${STAT_COLORS[n]})">${escapeHtml(n)}</span>`
    : escapeHtml(n);
const statsHtml = (x, hl) =>
  filters.lvls.length === 1
    ? statsAt(x, filters.lvl)
        .map(
          (r) =>
            `<span class="${r[1] < 0 ? "neg" : ""}${hl && r[0].toLowerCase().includes(hl) ? " hl" : ""}">${statName(r[0])} <em>${statRowText(r)}</em></span>`,
        )
        .join("")
    : multiHtml(x, hl);
// one row per stat, one column per picked level; Sunforged can add Luck and Sell Boost rows the item doesn't normally have
function multiRows(x) {
  const per = filters.lvls.map((l) => statsAt(x, l));
  const names = [];
  per.forEach((rs) =>
    rs.forEach((r) => {
      if (!names.includes(r[0])) names.push(r[0]);
    }),
  );
  return names.map((n) => ({ n, v: per.map((rs) => rs.find((r) => r[0] === n) || null) }));
}
const multiHtml = (x, hl) =>
  `<table class="mst"><tr><th></th>${filters.lvls.map((l) => `<th>${LEVEL_SHORT[l]}</th>`).join("")}</tr>${multiRows(
    x,
  )
    .map(
      ({ n, v }) =>
        `<tr${hl && n.toLowerCase().includes(hl) ? ' class="hl"' : ""}><td>${statName(n)}</td>${v.map((r) => (r ? `<td class="${r[1] < 0 ? "neg" : ""}">${statRowText(r)}</td>` : `<td class="na">-</td>`)).join("")}</tr>`,
    )
    .join("")}</table>`;

// rarity sort shows the rarest first, so it counts as descending
const RARITY_DIRECTION = -1;
let LAST = [];
function render() {
  const t = filters.q;
  const all = Store.all();
  byId("fEv")
    .querySelectorAll("[data-mode]")
    .forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mode === filters.evMode)));
  let rows = EQUIPMENT.filter(
    (x) =>
      (!filters.slots.length || filters.slots.includes(x.slot)) &&
      (!filters.stats.length ||
        (filters.match === "any"
          ? filters.stats.some((n) => x.st.some((s) => s[0] === n))
          : filters.stats.every((n) => x.st.some((s) => s[0] === n)))) &&
      (!filters.rars.length || filters.rars.includes(x.r)) &&
      !filters.hidden.includes(x.n) &&
      (filters.evMode !== "hide" || !x.ev) &&
      (!filters.fav || (all[x.n] || {}).fav) &&
      (!filters.own || (all[x.n] || {}).own) &&
      (!filters.bp || (filters.bp === "yes") === !!x.bp) &&
      (!t ||
        (x.n + " " + x.slot + " " + x.st.map((s) => s[0]).join(" ") + " " + x.rec.map((r) => r[1]).join(" "))
          .toLowerCase()
          .includes(t)),
  );
  const sorter = {
    rarity: (a, b) => a.i - b.i,
    type: (a, b) => ORDER.indexOf(a.r) - ORDER.indexOf(b.r) || a.i - b.i,
    price: (a, b) => (a.cur !== "$") - (b.cur !== "$") || (a.price ?? 0) - (b.price ?? 0),
    name: (a, b) => a.n.localeCompare(b.n),
  }[filters.sort];
  rows.sort(sorter);
  if (filters.rev) rows.reverse();
  {
    const d = (filters.rev ? -1 : 1) * (filters.sort === "rarity" ? RARITY_DIRECTION : 1);
    byId("dir").innerHTML = d > 0 ? "<b>↑</b> Ascending" : "<b>↓</b> Descending";
    byId("dir").title = "Click to sort " + (d > 0 ? "descending" : "ascending");
  }
  const hl = EQUIPMENT.some((x) => x.st.some((s) => s[0].toLowerCase() === t)) ? t : "";
  // groups: [heading, rows, colour, which tag the rows can skip]
  let lim = [];
  if (filters.evMode === "sep") {
    lim = rows.filter((x) => x.ev);
    rows = rows.filter((x) => !x.ev);
  }
  const groups =
    filters.sort === "rarity"
      ? (filters.rev ? [...ORDER].reverse() : ORDER)
          .map((r) => [r, rows.filter((x) => x.r === r), rarityColor(r), "r"])
          .filter((g) => g[1].length)
      : filters.sort === "type"
        ? (filters.rev ? [...SLOTS].reverse() : SLOTS)
            .map((t) => [t + "s", rows.filter((x) => x.slot === t), "var(--line)", "slot"])
            .filter((g) => g[1].length)
        : [["", rows, "var(--line)", ""]];
  if (lim.length) groups.push(["Limited-time", lim, "var(--ev)", ""]);
  LAST = groups;
  byId("list").innerHTML = groups.some((g) => g[1].length)
    ? groups
        .map(
          ([
            r,
            rs,
            gc,
            skip,
          ]) => `<section class="grp${skip === "r" ? "" : " neutral"}" style="--rc:${gc}">${r ? `<div class="gh"><b>${r}</b><span>${rs.length} ${rs.length === 1 ? "item" : "items"}</span></div>` : ""}
    <table class="eq ${filters.lvls.length > 2 ? "many" : filters.lvls.length > 1 ? "two" : "one"}"><colgroup><col class="c-ic"><col class="c-nm"${filters.lvls.length > 1 ? ` style="width:${filters.lvls.length > 2 ? 15 : 18}%"` : ""}><col class="c-st"${filters.lvls.length > 1 ? ` data-lx="l-4f1589"` : ""}><col class="c-rc"${filters.lvls.length > 1 ? ` data-lx="l-b7647a"` : ""}><col class="c-pr"><col class="c-t" data-noexport></colgroup><thead><tr><th aria-label="Icon"></th><th>Name</th><th>${filters.lvls.length === 1 ? `Stats (${LEVEL_NAMES[filters.lvl]})` : "Stats"}</th><th>Recipe</th><th data-lx="l-13076d">Price</th><th aria-label="Favourite and owned" data-noexport></th></tr></thead><tbody>
    ${rs
      .map(
        (
          x,
        ) => `<tr tabindex="0" data-open="${x.i}"${skip === "r" ? ` style="--rc:${rarityColor(x.r)};--nc:${rarityColor(x.r)}"` : ` class="plain" style="--rc:var(--line);--nc:${rarityColor(x.r)}"`}><td class="ic"><div class="icon">${x.img ? `<img src="${x.img}" alt="" width="36" height="36" loading="lazy">` : ""}</div></td>
      <td><div class="nm"><b>${escapeHtml(x.n)}</b><span>${skip === "slot" ? "" : x.slot}${skip === "r" ? "" : (skip === "slot" ? "" : ", ") + '<span style="color:' + rarityColor(x.r) + '">' + x.r + "</span>"}</span>${ONE_ONLY.has(x.n) || x.bp || x.ev ? `<span class="tags">${oneTag(x)}${bpTag(x)}${limitedTag(x)}</span>` : ""}</div></td>
      <td class="sts-c"><div class="sts">${statsHtml(x, hl)}</div></td>
      <td class="rec-c"><div class="rec">${x.rec.map((m) => matHtml(m)).join("")}</div></td>
      <td class="pr">${priceHtml(x)}</td><td class="t" data-noexport><span class="tg">${tagsHtml(x.n)}<button type="button" class="hidebtn" data-hide="${escapeHtml(x.n)}" title="Hide ${escapeHtml(x.n)}" aria-label="Hide ${escapeHtml(x.n)}"><svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.5" d="M1.5 8s2.4-4.5 6.5-4.5S14.5 8 14.5 8s-2.4 4.5-6.5 4.5S1.5 8 1.5 8z"/><circle cx="8" cy="8" r="2" fill="none" stroke="currentColor" stroke-width="1.5"/><path stroke="currentColor" stroke-width="1.5" d="M2.5 13.5l11-11"/></svg></button></span></td></tr>`,
      )
      .join("")}</tbody></table></section>`,
        )
        .join("")
    : '<div class="empty">Nothing matches these filters.</div>';
  {
    const u = byId("unhide");
    u.hidden = !filters.hidden.length;
    u.textContent = "Unhide all";
    u.title = filters.hidden.length ? "Hidden: " + filters.hidden.join(", ") : "";
  }
  byId("count").textContent = `Showing ${rows.length + lim.length} of ${EQUIPMENT.length} items`;
  document.body.classList.toggle("nobp", !filters.bpTag);
}
window.onStoreChange = () => {
  if (filters.fav || filters.own) render();
};
byId("list").addEventListener("click", (e) => {
  const bpt = e.target.closest(".bp");
  if (bpt && !e.ctrlKey && !e.metaKey) {
    const tr = bpt.closest("[data-open]");
    if (tr) {
      e.stopPropagation();
      showEquip(+tr.dataset.open);
      setTimeout(() => {
        const s = document.getElementById("bpq");
        if (s) s.scrollIntoView({ block: "start", behavior: "smooth" });
      }, 60);
      return;
    }
  }
  const h = e.target.closest("[data-hide]");
  if (h) {
    e.stopPropagation();
    if (!filters.hidden.includes(h.dataset.hide)) filters.hidden.push(h.dataset.hide);
    save();
    render();
    toast(`Hid ${h.dataset.hide}. Use “Unhide all” to bring it back.`);
    return;
  }
  if (e.ctrlKey || e.metaKey) return;
  const r = e.target.closest("[data-open]");
  if (r) showEquip(+r.dataset.open);
});
byId("list").addEventListener("keydown", (e) => {
  if ((e.key === "Enter" || e.key === " ") && e.target.matches("tr[data-open]")) {
    e.preventDefault();
    showEquip(+e.target.dataset.open);
  }
});

// pop-up
const scrim = byId("scrim"),
  page = byId("page");
let lastFocus = null,
  currentItem = null;
function cmpTable(x, y) {
  const A = statsAt(x, compareLevel),
    B = y ? statsAt(y, compareLevel2) : [];
  const names = [...new Set([...A.map((r) => r[0]), ...B.map((r) => r[0])])];
  const g = (rows, n) => {
    const r = rows.find((z) => z[0] === n);
    return r ? { v: r[1], u: r[2] ? "%" : "" } : null;
  };
  const hx = `${escapeHtml(x.n)}<br><small class="muted">${LEVEL_NAMES[compareLevel]}</small>`,
    hy = y ? `${escapeHtml(y.n)}<br><small class="muted">${LEVEL_NAMES[compareLevel2]}</small>` : "";
  return `<table class="st"><tr><th>Stat</th><th>${hx}</th>${y ? `<th>${hy}</th><th>Difference</th>` : ""}</tr>${names
    .map((n) => {
      const a = g(A, n),
        b = y ? g(B, n) : null;
      const d = (a ? a.v : 0) - (b ? b.v : 0);
      return `<tr><td>${escapeHtml(n)}</td><td>${a ? formatNumber(a.v) + a.u : "-"}</td>${y ? `<td>${b ? formatNumber(b.v) + b.u : "-"}</td><td class="${ptGood(n, d) > 0 ? "up" : ptGood(n, d) < 0 ? "dn" : ""}">${d > 0 ? "+" : d < 0 ? "−" : "±"}${formatNumber(Math.abs(d))}${(a || b).u}</td>` : ""}</tr>`;
    })
    .join("")}</table>`;
}
let compareLevel = "6",
  compareLevel2 = "p";
function showEquip(i) {
  const x = EQUIPMENT[i];
  if (!x) return;
  currentItem = x;
  try {
    window.ptRecent && ptRecent("Equipment", x.n);
  } catch (e) {}
  page.style.setProperty("--gc", rarityColor(x.r));
  const others = EQUIPMENT.filter((y) => y.slot === x.slot && y !== x);
  page.innerHTML = `<div class="ph"><div class="icon">${x.img ? `<img src="${window.ptBig ? ptBig(x.img) : x.img}" alt="" width="120" height="120">` : ""}</div>
      <div><span class="rr" style="--rc:${rarityColor(x.r)}">${x.r} ${x.slot}</span><h2 id="pname">${escapeHtml(x.n)}</h2>${oneTag(x)} ${limitedTag(x)}</div>
      <div class="pv">${x.price == null ? "-" : x.cur === "$" ? "$" + formatNumber(x.price) : formatNumber(x.price) + " " + escapeHtml(x.cur)}<small>craft cost</small></div>
      <button type="button" class="btn" id="pclose">Close</button></div>
    ${x.d ? `<p class="desc">${escapeHtml(x.d)}</p>` : ""}
    ${ONE_ONLY.has(x.n) ? `<p data-lx="l-9bea0d">Only one can be worn at a time.</p>` : ""}
    ${x.bp ? `<div class="bpbox">${window.ptIc ? ptIc("Blueprint", "Relic") : ""}<div><b>Needs a blueprint</b>${x.bp === "Needs a blueprint" ? "Where this blueprint comes from isn't known yet" : escapeHtml(bpText(x))}.</div></div>` : ""}
    <div class="acts">${tagsHtml(x.n)}<button type="button" class="btn pri" id="addCk">Add to crafting checklist</button><button type="button" class="btn" id="addCk6">Add as 6★ (2 crafts)</button></div>
    <div class="psec"><h3>Stats by star level</h3><div class="tw"><table class="st"><tr><th>Stat</th><th>5★ max</th><th>6★ max</th><th>6★ Prismatic</th><th>6★ Sunforged</th></tr>
      ${(() => {
        const S = statsAt(x, "s");
        return S.map((r) => {
          const s = x.st.find((z) => z[0] === r[0]);
          const u = r[2] ? "%" : "";
          return `<tr><td>${statName(r[0])}</td><td>${s ? formatNumber(statAt(s, "5")) + u : "-"}</td><td>${s ? formatNumber(statAt(s, "6")) + u : "-"}</td><td>${s ? formatNumber(statAt(s, "p")) + u : "-"}</td><td>${formatNumber(r[1]) + u}</td></tr>`;
        }).join("");
      })()}</table></div>
      <p class="muted" data-lx="l-d34974">All at 100% quality. Prismatic gives 1.6× the 6★ values. Sunforged gives 1.5× plus +300 Luck and +30% Sell Boost.${((f) => (f.length ? ` Mutations don't change ${f.join(" or ")}.` : ""))(x.st.map((s) => s[0]).filter((n) => PT_NO_MUT.has(n)))}</p></div>
    <div class="psec"><h3>Recipe</h3>${x.rec.length ? "" : '<p class="muted">The recipe isn\'t known yet.</p>'}<ul class="ing">${x.rec
      .map(([q, n, kg]) => {
        const m = MINERAL_BY_NAME[n.toLowerCase()];
        return `<li style="--rc:${m ? rarityColor(m.r) : "var(--line)"}" data-mineral="${escapeHtml(n)}" title="Ctrl+click to open ${escapeHtml(n)}">${m && m.ic ? `<img src="${m.ic}" alt="" width="26" height="26">` : ""}<span class="q">${q}×</span><span>${escapeHtml(n)}${kg ? ` <span class="muted">(+${escapeHtml(kg)})</span>` : ""}<br><span class="rr" style="--rc:${m ? rarityColor(m.r) : "var(--muted)"}">${m ? m.r : ""}</span></span></li>`;
      })
      .join("")}</ul></div>
    ${catSection(x)}
    <div class="psec"><h3><span>Compare</span><span data-lx="l-flex-g6-wrap"><select id="cmpWith" aria-label="Compare with"><option value="">Compare with…</option><option value="${x.i}">${escapeHtml(x.n)} (this one, another level)</option>${others.map((y) => `<option value="${y.i}">${escapeHtml(y.n)} (${y.r})</option>`).join("")}</select>
      <select id="cmpLvl" aria-label="This item's level">${Object.entries(LEVEL_NAMES)
        .map(([k, v]) => `<option value="${k}">${v}</option>`)
        .join("")}</select><select id="cmpLvl2" aria-label="Other item's level" hidden>${Object.entries(
        LEVEL_NAMES,
      )
        .map(([k, v]) => `<option value="${k}">vs ${v}</option>`)
        .join(
          "",
        )}</select></span></h3><div class="tw" id="cmpOut">${cmpTable(x, null)}</div></div>${bpSection(x)}`;
  byId("cmpLvl").value = compareLevel;
  byId("cmpLvl2").value = compareLevel2;
  const upd = (e) => {
    const w = byId("cmpWith").value;
    const y = w ? EQUIPMENT[+w] : null;
    // comparing with itself at the same level shows nothing useful, so move the other side to the next level
    if (e && e.target.id === "cmpWith" && y === x && byId("cmpLvl2").value === byId("cmpLvl").value) {
      const ks = Object.keys(LEVEL_NAMES);
      byId("cmpLvl2").value = ks[(ks.indexOf(byId("cmpLvl").value) + 1) % ks.length];
    }
    compareLevel = byId("cmpLvl").value;
    compareLevel2 = byId("cmpLvl2").value;
    byId("cmpLvl2").hidden = !y;
    byId("cmpOut").innerHTML = cmpTable(x, y);
  };
  byId("cmpWith").onchange = upd;
  byId("cmpLvl").onchange = upd;
  byId("cmpLvl2").onchange = upd;
  const add = (n) => {
    let ok = false;
    try {
      ok = window.parent.ptChecklistAdd(x.n, n);
    } catch (e) {}
    toast(
      ok
        ? `Added ${x.n}${n > 1 ? " (6★)" : ""} to your crafting checklist`
        : "Couldn't reach the crafting checklist",
    );
  };
  byId("addCk").onclick = () => add(1);
  byId("addCk6").onclick = () => add(2);
  lastFocus = document.activeElement;
  scrim.hidden = false;
  byId("pclose").onclick = closeEquip;
  byId("pclose").focus();
}
// the mineral the Mutation Forge (Frozen Peak) uses to reroll this item's mutation
const CATS = Object.fromEntries(
  Object.entries((gameData.ench && gameData.ench.cat) || {}).map(([k, v]) => [k.toLowerCase(), v]),
);
function catSection(x) {
  const c = CATS[x.n.toLowerCase()] || x.cat;
  if (!c) return "";
  const m = MINERAL_BY_NAME[c.toLowerCase()];
  return `<div class="psec"><h3><span>Mutation catalyst</span><button type="button" class="btn" id="toMut" data-lx="l-c8644a">See mutation odds</button></h3>
    <ul class="ing"><li style="--rc:${m ? rarityColor(m.r) : "var(--line)"}" data-mineral="${escapeHtml(c)}" title="Ctrl+click to open ${escapeHtml(c)}">${m && m.ic ? `<img src="${m.ic}" alt="" width="26" height="26">` : ""}<span>${escapeHtml(c)}<br><span class="rr" style="--rc:${m ? rarityColor(m.r) : "var(--muted)"}">${m ? m.r : ""}</span></span></li></ul>
    <p class="muted" data-lx="l-d34974">Put ${escapeHtml(c)} into the Mutation Forge at Frozen Peak to roll a new mutation on this ${escapeHtml(x.slot.toLowerCase())}. More catalysts make the better mutations more likely.</p></div>`;
}
document.addEventListener("click", (e) => {
  if (e.target.closest("#toMut")) {
    try {
      closeEquip();
      window.parent.ptCallTool("mutations", "ptOpenTab", "mut");
    } catch (err) {}
  }
});
function toast(t) {
  const d = document.createElement("div");
  d.className = "toast";
  d.textContent = t;
  d.setAttribute("role", "status");
  document.body.appendChild(d);
  setTimeout(() => d.remove(), 2200);
}
function closeEquip() {
  scrim.hidden = true;
  lastFocus && lastFocus.focus && lastFocus.focus();
  if (window.PT_POPUP) {
    try {
      window.parent.ptPopupClosed();
    } catch (e) {}
  }
}
scrim.addEventListener("click", (e) => {
  if (e.target === scrim) closeEquip();
});
scrim.addEventListener("click", (e) => {
  const q = e.target.closest("[data-qopen]");
  if (!q) return;
  closeEquip();
  try {
    window.parent.ptCallTool("quests", "ptOpenItem", q.dataset.qopen);
  } catch (err) {}
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !scrim.hidden) closeEquip();
});
window.ptOpenItem = (name) => {
  const x = EQUIP_BY_NAME[String(name).toLowerCase()];
  if (x) showEquip(x.i);
};
// picture of the list as it is now (same filters, sort, value level and tags), one fixed column grid so every group lines up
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
const STAT_HEX = {
  Luck: "#c3ffb6",
  Capacity: "#ffe6b6",
  "Size Boost": "#ff4444",
  "Dig Strength": "#ffc3b0",
  "Dig Speed": "#aadbff",
  "Sell Boost": "#ffdb1a",
  "Walk Speed": "#ffffff",
  "Modifier Boost": "#2cff4a",
  "Shake Strength": "#ffc3b0",
  "Shake Speed": "#ffffff",
  "Inventory Size": "#da8662",
  "Jump Power": "#ffbc8c",
};
byId("toImg").onclick = () => {
  if (!LAST.some((g) => g[1].length)) {
    toast("Nothing to show with these filters");
    return;
  }
  ptExportSave("Equipment " + filters.lvls.map((l) => LEVEL_SHORT[l]).join(" + "), { toast, title: "" });
};
render();
