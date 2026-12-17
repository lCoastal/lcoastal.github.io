const byId = (id) => document.getElementById(id);
const extraData = gameData.x2 || { npcs: [], quests: [] };
const norm = (s) =>
  String(s || "")
    .toLowerCase()
    .replace(/[’']/g, "")
    .trim();
const QUESTS_BY_NPC = {};
extraData.quests.forEach((q) => {
  if (q.npc) (QUESTS_BY_NPC[norm(q.npc)] = QUESTS_BY_NPC[norm(q.npc)] || []).push(q);
});
// one card per NPC, listing every area they appear in
const NPCS = {};
extraData.npcs.forEach((n) => {
  const k = norm(n.n);
  if (!NPCS[k]) NPCS[k] = { n: n.n, regs: [], at: {}, does: {} };
  if (!NPCS[k].regs.includes(n.reg)) NPCS[k].regs.push(n.reg);
  NPCS[k].at[n.reg] = n.at || "";
  NPCS[k].does[n.reg] = n.does || "";
});
const LIST = Object.values(NPCS);
const REGIONS = [...new Set(extraData.npcs.map((n) => n.reg))];
byId("rg").innerHTML += REGIONS.map((r) => `<option>${escapeHtml(r)}</option>`).join("");
// every spot and job, for the search
const facts = (n) => [...Object.values(n.at), ...Object.values(n.does)].join(" ");
const isShop = (n) => /\bsells\b/i.test(facts(n)) || /vendor/i.test(n.n);
let onlyQuests = false;
function render() {
  const q = byId("q").value.trim().toLowerCase(),
    rg = byId("rg").value;
  byId("onlyQ").setAttribute("aria-pressed", String(onlyQuests));
  const rows = LIST.filter(
    (n) =>
      (!rg || n.regs.includes(rg)) &&
      (!onlyQuests || QUESTS_BY_NPC[norm(n.n)]) &&
      (!q ||
        (
          n.n +
          " " +
          facts(n) +
          " " +
          n.regs.join(" ") +
          " " +
          (QUESTS_BY_NPC[norm(n.n)] || []).map((x) => x.n).join(" ")
        )
          .toLowerCase()
          .includes(q)),
  );
  byId("count").textContent = `${rows.length} of ${LIST.length} NPCs`;
  const regs = rg ? [rg] : REGIONS;
  byId("list").innerHTML =
    regs
      .map((r) => {
        const rs = rows.filter((n) => n.regs[0] === r || (rg && n.regs.includes(r)));
        if (!rs.length) return "";
        return `<h2 class="rg">${escapeHtml(r)}</h2><div class="grid">${rs
          .map((n) => {
            const qs = QUESTS_BY_NPC[norm(n.n)] || [];
            return `<article class="n"><b>${escapeHtml(n.n)}</b><div class="tags">${qs.length ? `<span class="q">${qs.length} quest${qs.length > 1 ? "s" : ""}</span>` : ""}${isShop(n) ? `<span class="s">Shop</span>` : ""}${n.regs.length > 1 ? `<span>Also in ${escapeHtml(n.regs.filter((x) => x !== r).join(", "))}</span>` : ""}</div>
        ${[n.at[r], n.does[r]]
          .filter(Boolean)
          .map((x) => `<p>${escapeHtml(x)}</p>`)
          .join(
            "",
          )}${qs.length ? `<ul class="ql">${qs.map((x) => `<li><button type="button" data-quest="${escapeHtml(x.n)}">${escapeHtml(x.n)}</button>${/blueprint/i.test(x.rw) ? ", blueprint" : ""}</li>`).join("")}</ul>` : ""}</article>`;
          })
          .join("")}</div>`;
      })
      .join("") || '<div class="empty">No NPCs match.</div>';
}
byId("q").oninput = render;
byId("rg").onchange = render;
byId("onlyQ").onclick = () => {
  onlyQuests = !onlyQuests;
  render();
};
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-quest]");
  if (!b) return;
  try {
    window.parent.ptCallTool("quests", "ptOpenItem", b.dataset.quest);
  } catch (err) {}
});
window.ptOpenItem = (name) => {
  byId("q").value = name;
  byId("rg").value = "";
  render();
};
render();
