// ---- What to upgrade: suggestions from typed stats alone, or from the gear in My setup ----
// The suggestions themselves come from My setup's engine (ptUpgrade in calc/script.js), so both always agree.
const $ = (id) => document.getElementById(id);
const PW = window.parent;
%%MONEYMODEL%%
let S = { mode: "stats", goal: "Luck", w: { Luck: 1 }, cat: "all", sort: "list", event: false, tap: false, t: {}, mus: "", pan: "", shovel: "", got: [], skip: [] };
try { Object.assign(S, JSON.parse(localStorage.getItem("pt-upgrade") || "{}")); } catch (e) {}
const save = () => { try { localStorage.setItem("pt-upgrade", JSON.stringify(S)); } catch (e) {} };
const STATS = ["Luck", "Capacity", "Size Boost", "Modifier Boost", "Sell Boost", "Dig Strength", "Dig Speed", "Shake Strength", "Shake Speed"];
const PCTS = new Set(["Size Boost", "Modifier Boost", "Sell Boost", "Dig Speed", "Shake Speed"]);
const fmtN = (n, d) => Number(n).toLocaleString("en-US", { maximumFractionDigits: d });
const val = (s, v) => fmtN(Math.abs(v), Math.abs(v) < 10 ? 1 : 0) + (PCTS.has(s) ? "%" : "");
const signed = (s, v) => (v < 0 ? "−" : "+") + val(s, v);
let U = null, LAST = [], UNDO = null;

// ---- typed stats ----
const typed = () => Object.fromEntries(STATS.filter((s) => S.t[s] !== "" && S.t[s] != null && isFinite(+S.t[s]) && +S.t[s] >= 0).map((s) => [s, +S.t[s]]));
const TOTEMS = { "Luck Totem": "luckTotem", "Strength Totem": "strTotem", "Luminant Totem": "lumTotem", "XP Cookie": "cookie" };
const RFLAG = { Sunblessed: "sun", Abyssal: "sun", Solitude: "solo", Purity: "purity", Veteran: "vet" };
const gotKey = (c) => (/^(Ring|Necklace|Charm)/.test(c.kind) ? "Gear" : c.kind) + "|" + c.name;
// a setup with no gear in it: only the things said to be on. The engine adds whatever is missing to reach the typed totals
function typedState() {
  const st = { pan: S.pan, shovel: S.shovel, slots: {}, mus: S.mus, b: { trader: true }, n: { friendTotem: -1, friends: 0, mastery: 0, flatLuck: 0, flatDig: 0 }, pots: [], runes: [], cons: [] };
  S.got.forEach((g) => {
    const [k, n] = g.split("|");
    if (TOTEMS[n]) st.b[TOTEMS[n]] = true;
    else if (k === "Potion") st.pots.push(n);
    else if (k === "Consumable") st.cons.push(n);
    else if (k === "Trinket") { st.trinket = n.replace(/ \((max|average) roll\)$/, ""); st.trkMax = /\(max roll\)/.test(n); }
    else if (k === "Rune") { st.runes.push(n); if (RFLAG[n]) st.b[RFLAG[n]] = true; }
  });
  return U.solve(st, typed());
}
const NAMES = { "Dig Speed": "Dig Speed (%)", "Shake Speed": "Shake Speed (%)", "Size Boost": "Size Boost (%)", "Modifier Boost": "Modifier Boost (%)", "Sell Boost": "Sell Boost (%)" };
const EX = { Luck: 120000, Capacity: 9000, "Size Boost": 600, "Modifier Boost": 400, "Sell Boost": 1200, "Dig Strength": 6000, "Dig Speed": 400, "Shake Strength": 900, "Shake Speed": 1200 };
function drawInputs() {
  $("stats").innerHTML = STATS.map((s) => `<label class="fld"><span class="lab">${NAMES[s] || s}</span><input type="number" min="0" inputmode="decimal" data-st="${s}" value="${esc(S.t[s] ?? "")}" placeholder="e.g. ${EX[s]}"></label>`).join("");
}
function drawPicks() {
  const opt = (l, cur) => l.map(([v, n]) => `<option value="${esc(v)}"${v === cur ? " selected" : ""}>${esc(n)}</option>`).join("");
  const src = [["skip", "Not sure, leave it out"], ...U.museums()];
  if (!src.some((x) => x[0] === S.mus)) S.mus = U.hasBoard() ? "board" : "skip";
  $("mus").innerHTML = opt(src, S.mus);
  $("pan").innerHTML = opt([["", "Not picked"], ...U.pans.map((n) => [n, n])], S.pan);
  $("shovel").innerHTML = opt([["", "Not picked"], ...U.shovels.map((n) => [n, n])], S.shovel);
  $("musH").textContent = (S.mus === "skip" ? "Museum boosts multiply what your gear gives, so with no museum picked the gains shown for gear are lower than you'd really get. " : "") + (!S.pan || !S.shovel ? "Pans and shovels are only suggested once you pick the one you use." : "");
  $("on").innerHTML = Object.keys(TOTEMS).slice(0, 3).map((n) => `<button type="button" class="chip" data-on="${n}" aria-pressed="${S.got.includes("Totem|" + n)}">${n}</button>`).join("");
}

// ---- goal ----
const chip = (a, v, n, on, t) => `<button type="button" class="chip" data-${a}="${esc(v)}" aria-pressed="${!!on}"${t ? ` title="${esc(t)}"` : ""}>${esc(n)}</button>`;
const customW = () => { const o = {}; STATS.forEach((s) => { if (+S.w[s] > 0) o[s] = +S.w[s]; }); return Object.keys(o).length ? o : { Luck: 1 }; };
const goalW = () => (S.goal === "Custom" ? customW() : (U.goals.find((g) => g[0] === S.goal) || U.goals[0])[1]);
function drawGoal() {
  $("goal").innerHTML = [...U.goals.map((g) => g[0]), "Custom"].map((n) => chip("goal", n, n, S.goal === n)).join("");
  $("custom").hidden = S.goal !== "Custom";
  $("custom").innerHTML = S.goal !== "Custom" ? "" : STATS.map((s) => { const v = +S.w[s] || 0; return `<label><span style="color:var(--pt-no-stat,${statHex(s)})">${s}</span><input type="range" min="0" max="5" step="0.5" value="${v}" data-w="${s}" aria-label="${s} weight"><span class="v${v ? " on" : ""}">${v || "off"}</span></label>`; }).join("") + `<p class="hint">A higher number makes that stat count for more.</p>`;
  const path = S.mode === "setup" && S.sort === "path";
  $("sort").innerHTML = (S.mode === "setup" ? chip("sort", "list", "Top 10", !path) + chip("sort", "path", "Upgrade path", path) : "") + chip("event", "1", "Include event gear", S.event, "Event and limited-time gear you can't just go and get") + chip("tap", "1", "Keep it one tap", S.tap, "Leaves out upgrades that would stop a full pan filling in one dig");
  $("cat").innerHTML = U.cats.map(([v, n]) => chip("cat", v, n, S.cat === v)).join("");
  // the path uses every type: the row stays, greyed out, so the list doesn't jump
  $("cat").querySelectorAll("button").forEach((b) => { b.disabled = path; if (path) b.title = "The upgrade path uses every type"; });
}

// ---- the list ----
function row(c, i, btns, w) {
  const gains = Object.entries(c.d).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 3).map(([s, v]) => `<span class="${v < 0 ? "neg" : "gain"}">${esc(s)} <b>${signed(s, v)}</b></span>`).join("");
  const gear = S.mode === "stats" && /^(Ring|Necklace|Charm)/.test(c.kind), kind = gear ? c.kind.replace(/ \d+$/, "") : c.kind;
  const one = Object.keys(w).length === 1 ? Object.keys(w)[0] : "";
  const beats = gear && one && c.raw && c.raw[one] > 0 ? `<span>Beats any ${kind.toLowerCase()} that gives under <b>${val(one, c.raw[one])}</b></span>` : "";
  const meta = [kind + (c.replaces ? ` (instead of ${c.replaces})` : ""), c.where, c.recipe, c.unknown && c.recipe ? "some materials aren't panned" : ""].filter(Boolean).join(", ");
  return `<div class="upi${S.mode === "setup" && S.sort === "path" ? " pth" : ""}">${S.mode === "setup" && S.sort === "path" ? `<span class="upnum">${i + 1}</span>` : ""}<span class="upn"><b>${esc(c.name)}</b><span class="uph" title="${esc(meta)}">${esc(meta)}</span><span class="upg">${gains}${beats}</span></span><span class="upb">${btns}</span></div>`;
}
const bare = (c) => c.kind.replace(/ \d+$/, "") + "|" + c.name;
function drawList() {
  if (!U) return;
  const all = goalW(); let w = all, st, none = [];
  LAST = [];
  $("got").hidden = true;
  if (S.mode === "stats") {
    const t = typed();
    none = Object.keys(all).filter((s) => !(t[s] > 0));
    w = Object.fromEntries(Object.entries(all).filter(([s]) => t[s] > 0));
    const got = S.got.filter((g) => !/^Totem\|(Luck|Strength|Luminant) Totem$/.test(g));
    $("got").hidden = !got.length;
    $("got").innerHTML = `<span class="lab">You have</span><span class="isoc">${got.map((g) => `<button type="button" class="chip" data-ungot="${esc(g)}" aria-pressed="true" title="Take it off this list">${esc(g.split("|")[1])} ×</button>`).join("")}</span>`;
    if (!Object.keys(w).length) { $("list").innerHTML = `<p class="hint">Type your ${esc(none.join(" or "))} above to see what raises it.</p>`; $("hint").textContent = ""; return; }
    st = typedState();
  } else st = U.setup();
  // one tap needs both stats to judge by
  const tt = S.tap && S.mode === "stats" ? typed() : null, noTap = tt ? ["Dig Strength", "Capacity"].filter((s) => !(tt[s] > 0)) : [];
  const o = { upGoal: "Custom", upW: w, upEvent: S.event, upSkip: S.skip, upTap: S.tap && !noTap.length };
  if (S.mode === "setup" && S.sort === "path") {
    LAST = U.path(st, o, 8);
    $("list").innerHTML = LAST.map((c, i) => row(c, i, `<button type="button" class="btn sm" data-upto="${i}">${i ? "Do 1–" + (i + 1) : "Do it"}</button><button type="button" class="btn sm ghost" data-skip="${i}" title="Leave this out and work the path out again">Skip</button>`, w)).join("");
    $("hint").innerHTML = "Each step is picked after the ones above it are done. Doing a step changes My setup." + (S.skip.length ? ` <button type="button" class="rst" data-unskip>Bring back ${S.skip.length} skipped</button>` : "");
  } else {
    LAST = U.list(st, o).filter((c) => (S.cat === "all" || U.cat(c) === S.cat) && (S.mode === "setup" || !S.got.includes(gotKey(c)))).slice(0, 10);
    $("list").innerHTML = LAST.map((c, i) => row(c, i, S.mode === "setup" ? `<button type="button" class="btn sm" data-try="${i}" title="Puts it in My setup">Try it</button>` : U.cat(c) === "museum" || /^(Pan|Shovel)/.test(c.kind) ? "" : `<button type="button" class="btn sm" data-have="${i}" title="Leaves it out, and counts it as part of your stats">I have it</button>`, w)).join("");
    $("hint").textContent = S.mode === "setup" ? "These are alternatives, so try one at a time. Try it puts it in My setup." : "Gear gains are for an empty slot. If the slot is full, you gain the difference between the two pieces." + (none.length ? ` ${none.join(", ")} ${none.length > 1 ? "aren't" : "isn't"} counted until you type ${none.length > 1 ? "them" : "it"} in.` : "");
  }
  if (S.tap) $("hint").insertAdjacentHTML("afterbegin", noTap.length ? `<b>Keep it one tap needs your ${noTap.join(" and ")}.</b> Type ${noTap.length > 1 ? "them" : "it"} in above. ` : U.tapNote(st, o));
  if (!LAST.length) $("list").innerHTML = `<p class="hint">Nothing here beats what you already have for this goal${o.upTap ? " and keeps it one tap" : ""}.</p>`;
}

// ---- which stat to raise ----
const NEED = ["Luck", "Capacity", "Dig Strength", "Dig Speed", "Shake Strength", "Shake Speed"];
function drawWorth() {
  if (!U) return;
  const t = S.mode === "stats" ? typed() : U.totals(U.setup());
  const ok = NEED.every((s) => t[s] > 0);
  $("worth").hidden = false;
  if (!ok) { $("worthB").innerHTML = ""; $("worth").querySelector(".tw").hidden = true; $("worthH").textContent = `Needs your ${NEED.filter((s) => !(t[s] > 0)).join(", ")}.`; return; }
  $("worth").querySelector(".tw").hidden = false;
  const cr = t.crit || 0, eff = (x0) => { const x = { ...x0, crit: cr }; return (x.Luck * panItems(x.Capacity)) / panTime(x); }, e0 = eff(t);
  const R = NEED.map((s) => ({ s, to: t[s] * 1.1, g: (eff({ ...t, [s]: t[s] * 1.1 }) / e0 - 1) * 100 })).sort((a, b) => b.g - a.g);
  $("worthB").innerHTML = R.map((r) => `<tr><td>${r.s}</td><td>${val(r.s, t[r.s])} → ${val(r.s, r.to)}</td><td>${Math.abs(r.g) < 0.05 ? "no change" : (r.g < 0 ? "−" : "+") + fmtN(Math.abs(r.g), 1) + "%"}</td></tr>`).join("");
  // the next whole dig or shake you could save
  const step = (n, f, s, name) => { if (n < 2) return ""; let lo = t[s], hi = t.Capacity * 2; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; f({ ...t, crit: cr, [s]: m }) < n ? (hi = m) : (lo = m); } const need = Math.ceil(hi - 1e-6); return `${fmtN(need, 0)} ${s} takes you from ${digsTxt(n)} ${name}s to ${digsTxt(f({ ...t, crit: cr, [s]: need }))} (+${fmtN((eff({ ...t, [s]: need }) / e0 - 1) * 100, 1)}%).`; };
  const d = digsOf(t), k = shakesOf(t);
  $("worthH").textContent = [`You fill the pan in ${digsTxt(d)} dig${d > 1 ? "s" : ""}${d % 1 ? " on average" : ""} and empty it in ${k} shake${k > 1 ? "s" : ""}.`, step(d, digsOf, "Dig Strength", "dig"), step(k, shakesOf, "Shake Strength", "shake")].filter(Boolean).join(" ");
}

// ---- drawing and clicks ----
function draw() {
  $("mode").innerHTML = chip("mode", "stats", "Just my stats", S.mode === "stats") + chip("mode", "setup", "My setup", S.mode === "setup");
  $("statBox").hidden = S.mode !== "stats"; $("setBox").hidden = S.mode !== "setup";
  if (!U) return;
  if (S.mode === "stats") drawPicks();
  drawGoal(); drawList(); drawWorth();
}
let T = 0;
const later = () => { clearTimeout(T); T = setTimeout(() => { drawList(); drawWorth(); }, 200); };
const go = (p) => { Object.assign(S, p); save(); draw(); };
function undoToast(msg) {
  let d = document.querySelector(".uptoast"); if (!d) { d = document.createElement("div"); d.className = "uptoast"; document.body.appendChild(d); }
  d.innerHTML = `${esc(msg)} <button type="button" class="btn sm" data-undo>Undo</button>`; d.hidden = false;
  clearTimeout(undoToast.t); undoToast.t = setTimeout(() => (d.hidden = true), 6000);
}
document.addEventListener("input", (e) => {
  const a = e.target.closest("[data-st]"); if (a) { S.t[a.dataset.st] = a.value; save(); later(); return; }
  const r = e.target.closest("[data-w]"); if (r) { S.w[r.dataset.w] = +r.value; const v = r.parentElement.querySelector(".v"); v.textContent = +r.value || "off"; v.classList.toggle("on", +r.value > 0); save(); later(); }
});
["mus", "pan", "shovel"].forEach((k) => $(k).addEventListener("change", () => go({ [k]: $(k).value })));
$("openSet").onclick = () => PW.ptOpenTool("calc");
$("fill").onclick = () => {
  if (!U) return;
  const t = U.totals(U.setup()); STATS.forEach((s) => (S.t[s] = t[s] > 0 ? String(Math.round(t[s] * 10) / 10) : "")); save(); drawInputs(); draw();
};
document.addEventListener("click", (e) => {
  const at = (a) => { const b = e.target.closest(`[data-${a}]`); return b ? b.dataset[a] : null; };
  let v;
  if ((v = at("mode")) != null) return go({ mode: v });
  if (!U) return;
  if ((v = at("goal")) != null) return go({ goal: v });
  if ((v = at("cat")) != null) return go({ cat: v });
  if ((v = at("sort")) != null) return go({ sort: v });
  if (at("event") != null) return go({ event: !S.event });
  if (at("tap") != null) return go({ tap: !S.tap });
  if ((v = at("on")) != null) { const k = "Totem|" + v; return go({ got: S.got.includes(k) ? S.got.filter((x) => x !== k) : [...S.got, k] }); }
  if ((v = at("ungot")) != null) return go({ got: S.got.filter((x) => x !== v) });
  if ((v = at("have")) != null) { const c = LAST[+v]; if (!c) return; const k = gotKey(c); return go({ got: [...S.got.filter((x) => !(c.kind === "Trinket" && x.startsWith("Trinket|"))), k] }); }
  if ((v = at("skip")) != null) { const c = LAST[+v]; if (c) go({ skip: [...S.skip, c.kind + "|" + c.name] }); return; }
  if (at("unskip") != null) return go({ skip: [] });
  if ((v = at("try")) != null) { const c = LAST[+v]; if (!c) return; UNDO = U.setup(); U.use(c); draw(); undoToast(`${c.name} is in My setup`); return; }
  if ((v = at("upto")) != null) { const c = LAST[+v]; if (!c) return; UNDO = U.setup(); U.use(c, true); draw(); undoToast(+v ? `Steps 1–${+v + 1} are in My setup` : `${c.name} is in My setup`); return; }
  if (at("undo") != null && UNDO) { U.restore(UNDO); UNDO = null; document.querySelector(".uptoast").hidden = true; draw(); }
});
drawInputs(); draw();
(async () => {
  try { U = (await PW.ptCalcWin()).ptUpgrade; } catch (e) {}
  if (!U) { $("list").innerHTML = '<p class="hint">Couldn\'t load the suggestions. Reload the page to try again.</p>'; return; }
  draw();
})();
// My setup or the museum may have changed while this page was in the background
window.ptRefresh = () => { if (U) draw(); };
