const byId = (id) => document.getElementById(id);
// every piece of equipment with the catalyst it needs at the Mutation Forge; filters are kept per browser
const RARITY_ORDER = ["Common", "Uncommon", "Rare", "Epic", "Legendary", "Mythic", "Exotic", "Ascended"];
const rarityIndex = (r) => {
  const i = RARITY_ORDER.indexOf(r);
  return i < 0 ? 99 : i;
};
const uniq = (a) => [...new Set(a.filter(Boolean))];
// the event a limited item comes from, from its shop currency; items bought with money have no event on record yet
const EVENT_BY_CURRENCY = { Candy: "Halloween", Ornaments: "Christmas" };
const UNKNOWN_EVENT = "Event not known";
// items bought with money, by name (from the user)
const EVENT_BY_ITEM = {
  "Bunny Ears": "Easter",
  "Shell Necklace": "Summer",
  "Waverider": "Summer",
  "Pumpkin Lord": "Halloween",
  "Amulet of Spirits": "Halloween",
  "Ring of Harvest": "Halloween",
};
const CATS = (gameData.ench && gameData.ench.cat) || {};
const ROWS = gameData.equip
  .filter((x) => CATS[x.n])
  .map((x) => {
    const c = CATS[x.n],
      m = MINERAL_BY_NAME[c.toLowerCase()] || {};
    return {
      e: x.n,
      er: x.r || "",
      slot: x.slot || "",
      c,
      cr: m.r || "",
      ic: m.ic || "",
      lim: !!x.ev,
      ev: x.ev ? EVENT_BY_ITEM[x.n] || EVENT_BY_CURRENCY[x.cur] || UNKNOWN_EVENT : "",
    };
  });
const slots = uniq(ROWS.map((r) => r.slot)).sort(),
  equipRarities = uniq(ROWS.map((r) => r.er)).sort((a, b) => rarityIndex(a) - rarityIndex(b)),
  catalystRarities = uniq(ROWS.map((r) => r.cr)).sort((a, b) => rarityIndex(a) - rarityIndex(b));
const eventNames = uniq(ROWS.map((r) => r.ev)).sort(
  (a, b) => (a === UNKNOWN_EVENT) - (b === UNKNOWN_EVENT) || a.localeCompare(b),
);
const catNames = uniq(ROWS.map((r) => r.c)).sort((a, b) => a.localeCompare(b));
let filters = { q: "", m: "", s: "er", slot: "", er: [], cr: [], ev: "" };
try {
  Object.assign(filters, JSON.parse(localStorage.getItem("pt-catalysts") || "{}"));
} catch (e) {}
byId("cm").innerHTML =
  '<option value="">Any catalyst</option>' +
  catNames
    .map(
      (c) =>
        `<option value="${escapeHtml(c)}">${escapeHtml(c)} (${ROWS.filter((r) => r.c === c).length})</option>`,
    )
    .join("");
const chip = (k, v, on, lab) =>
  `<button type="button" class="chip" data-f="${k}" data-v="${escapeHtml(v)}" aria-pressed="${on}">${escapeHtml(lab || v || "All")}</button>`;
const rarityChips = (k, list) =>
  `<button type="button" class="chip" data-f="${k}all" data-v="" aria-pressed="${!filters[k].length}">All</button>` +
  [...list]
    .reverse()
    .map(
      (v) =>
        `<button type="button" class="chip r" data-f="${k}" data-v="${escapeHtml(v)}" style="--rc:${rarityColor(v)}" aria-pressed="${filters[k].includes(v)}">${escapeHtml(v)}</button>`,
    )
    .join("");
const eventMatches = (r) =>
  !filters.ev || (filters.ev === "yes" ? r.lim : filters.ev === "no" ? !r.lim : r.ev === filters.ev);
function rows() {
  const q = filters.q.trim().toLowerCase();
  const r = ROWS.filter(
    (x) =>
      (!q || (x.e + " " + x.c).toLowerCase().includes(q)) &&
      (!filters.m || x.c === filters.m) &&
      (!filters.slot || x.slot === filters.slot) &&
      (!filters.er.length || filters.er.includes(x.er)) &&
      (!filters.cr.length || filters.cr.includes(x.cr)) &&
      eventMatches(x),
  );
  const by =
    {
      er: (a, b) => rarityIndex(a.er) - rarityIndex(b.er) || a.e.localeCompare(b.e),
      en: (a, b) => a.e.localeCompare(b.e),
      cn: (a, b) => a.c.localeCompare(b.c) || rarityIndex(a.er) - rarityIndex(b.er),
      cr: (a, b) => rarityIndex(a.cr) - rarityIndex(b.cr) || a.c.localeCompare(b.c),
      ev: (a, b) => b.lim - a.lim || a.ev.localeCompare(b.ev) || rarityIndex(a.er) - rarityIndex(b.er),
    }[filters.s] || (() => 0);
  return r.sort(by);
}
function draw() {
  try {
    localStorage.setItem("pt-catalysts", JSON.stringify(filters));
  } catch (e) {}
  byId("q").value = filters.q;
  byId("cm").value = filters.m;
  byId("srt").value = filters.s;
  byId("fSlot").innerHTML =
    chip("slot", "", !filters.slot) + slots.map((v) => chip("slot", v, filters.slot === v)).join("");
  byId("fER").innerHTML = rarityChips("er", equipRarities);
  byId("fCR").innerHTML = rarityChips("cr", catalystRarities);
  byId("fEv").innerHTML =
    chip("ev", "", !filters.ev) +
    chip("ev", "no", filters.ev === "no", "Not limited") +
    chip("ev", "yes", filters.ev === "yes", "Any event") +
    eventNames.map((v) => chip("ev", v, filters.ev === v)).join("");
  const r = rows(),
    busy = filters.q || filters.m || filters.slot || filters.er.length || filters.cr.length || filters.ev;
  byId("cnt").textContent = busy ? `${r.length} of ${ROWS.length} items` : `${ROWS.length} items`;
  byId("clr").disabled = !busy;
  byId("cats").innerHTML =
    `<thead><tr><th>Equipment</th><th>Rarity</th><th>Catalyst</th><th>Catalyst rarity</th><th>Limited</th></tr></thead><tbody>${
      r
        .map(
          (x) =>
            `<tr><td class="nm" data-label="Equipment"><span class="lk" data-equip="${escapeHtml(x.e)}" role="button" tabindex="0" title="Open ${escapeHtml(x.e)}">${window.ptIc ? ptIc(x.e, "Equipment") : ""}${escapeHtml(x.e)}</span></td>` +
            `<td data-label="Rarity"><span class="rr" style="--rc:${x.er ? rarityColor(x.er) : "var(--muted)"}">${escapeHtml((x.er + " " + x.slot).trim())}</span></td>` +
            `<td data-label="Catalyst"><span class="mat lk" data-mineral="${escapeHtml(x.c)}" title="Ctrl+click to open ${escapeHtml(x.c)}">${x.ic ? `<img src="${x.ic}" alt="" width="22" height="22" loading="lazy">` : ""}${escapeHtml(x.c)}</span></td>` +
            `<td data-label="Catalyst rarity"><span class="rr" style="--rc:${x.cr ? rarityColor(x.cr) : "var(--muted)"}">${escapeHtml(x.cr || "?")}</span></td>` +
            `<td data-label="Limited"><span class="ev${x.lim ? "" : " no"}">${x.lim ? escapeHtml(x.ev) : "No"}</span></td></tr>`,
        )
        .join("") || '<tr><td colspan="5" class="muted">Nothing matches.</td></tr>'
    }</tbody>`;
}
byId("q").oninput = (e) => {
  filters.q = e.target.value;
  draw();
};
byId("cm").onchange = (e) => {
  filters.m = e.target.value;
  draw();
};
byId("srt").onchange = (e) => {
  filters.s = e.target.value;
  draw();
};
byId("clr").onclick = () => {
  Object.assign(filters, { q: "", m: "", slot: "", er: [], cr: [], ev: "" });
  draw();
};
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-f]");
  if (!b) return;
  const k = b.dataset.f,
    v = b.dataset.v;
  if (k === "slot" || k === "ev") filters[k] = v;
  else if (k.endsWith("all")) filters[k.slice(0, -3)] = [];
  else {
    filters[k] = filters[k].includes(v) ? filters[k].filter((x) => x !== v) : filters[k].concat(v);
    if (filters[k].length === (k === "er" ? equipRarities : catalystRarities).length) filters[k] = [];
  }
  draw();
});
byId("imgCat").onclick = () => {
  if (!rows().length) {
    ptToast("Nothing to save, no items match");
    return;
  }
  ptExportSave("Catalysts", { els: byId("cats") });
};
// opened from search with a name: show just that equipment or catalyst
window.ptCatSearch = (s) => {
  Object.assign(filters, { q: s || "", m: "", slot: "", er: [], cr: [], ev: "" });
  draw();
};
draw();
