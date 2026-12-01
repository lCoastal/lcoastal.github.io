// the Database page: one search over every mineral, item, place and code (the same list as the search box at the top)
const PW=window.parent;
// mineral mutations are listed as modifiers, and names lose the "(…)" the top search adds
const IDX=(PW.ptIndex||[]).filter(x=>x.type!=="Tool").map(x=>{const y=Object.assign({},x);if(y.type==="Mutation"&&/mineral/i.test(y.sub||"")){y.type="Modifier";y.sub="Mineral modifier"}
  y.name=y.name.replace(/ \((mineral mutation|mutation|pan enchant|shovel enchant)\)$/,"");y.lc=String(y.name).toLowerCase();return y});
const norm=PW.ptSearchNorm||(t=>String(t||"").toLowerCase());
// kinds, in the order they're shown; each one also links to its full table
const KINDS=[
  ["Mineral","Minerals",["minerals"]],
  ["Equipment","Equipment",["equipment"]],
  ["Pan","Pans",["pans"]],
  ["Shovel","Shovels",["shovels"]],
  ["Sluice","Sluices",["sluices"]],
  ["Enchant","Enchants",["mutations","pan"]],
  ["Mutation","Equipment mutations",["mutations","mut"]],
  ["Modifier","Mineral modifiers",["minmuts"]],
  ["Potion","Potions",["items","pot"]],
  ["Totem","Totems",["items","tot"]],
  ["Trinket","Trinkets",["items","trn"]],
  ["Rune","Runes",["runes"]],
  ["Location","Locations",["locations"]],
  ["NPC","NPCs",["npcs"]],
  ["Quest","Quests",["quests"]],
  ["Event","Events",["events"]],
  ["Code","Codes",["codes"]],
].filter(k=>IDX.some(x=>x.type===k[0]));
const EXTRA=[["Museum boosts",["boosts"]],["Tier list",["tierlist"]]];
let kind="",SHOW=24,more={};
const $=id=>document.getElementById(id);
const go=t=>{try{t[1]?PW.openHubTab(t[0],t[1]):PW.show(t[0])}catch(e){}};
$("kinds").innerHTML=`<button type="button" class="chip" data-k="" aria-pressed="true">All</button>`+KINDS.map(([k,n])=>`<button type="button" class="chip" data-k="${k}" aria-pressed="false">${n} <small>${IDX.filter(x=>x.type===k).length}</small></button>`).join("");
$("tbls").innerHTML=KINDS.map(([k,n,t],i)=>`<button type="button" class="btn" data-tbl="${i}">${n}</button>`).join("")+EXTRA.map(([n],i)=>`<button type="button" class="btn" data-tblx="${i}">${n}</button>`).join("");
function score(x,q){if(!q)return 5;const lc=x.lc;if(lc===q)return 0;if(lc.startsWith(q))return 1;if(lc.split(/\s+/).some(w=>w.startsWith(q)))return 2;if(lc.includes(q))return 3;if(norm(x.sub||"").includes(q))return 4;return 9}
function draw(){
  const q=norm($("dq").value.trim());
  const list=IDX.filter(x=>!kind||x.type===kind).map(x=>({x,s:score(x,q)})).filter(h=>h.s<9).sort((a,b)=>a.s-b.s||a.x.name.localeCompare(b.x.name)).map(h=>h.x);
  $("dbn").textContent=list.length?(list.length===1?"1 result":list.length+" results"):"";
  if(!list.length){$("dbr").innerHTML=`<p class="none">Nothing found${q?` for “${esc($("dq").value.trim())}”`:""}. Try fewer letters, or pick All.</p>`;return}
  // grouped by kind, groups in the order of their best match (or the usual order with no search)
  const order=q?[...new Set(list.map(x=>x.type))]:KINDS.map(k=>k[0]).filter(k=>list.some(x=>x.type===k));
  $("dbr").innerHTML=order.map(t=>{const all=list.filter(x=>x.type===t),k=KINDS.find(z=>z[0]===t)||[t,t+"s"];
    const n=more[t]||kind?all.length:Math.min(all.length,q?SHOW:8);
    return `<section class="dbk"><h2>${esc(k[1])} <small>${all.length}</small></h2><div class="items">${all.slice(0,n).map(x=>`<button type="button" class="it" data-i="${IDX.indexOf(x)}"><span class="ii">${x.img?`<img src="${x.img}" alt="" loading="lazy">`:`<b>${esc(x.name.slice(0,1))}</b>`}</span><span class="itx"><b>${esc(x.name)}</b><span>${esc(x.sub||"")}</span></span></button>`).join("")}</div>${all.length>n?`<button type="button" class="btn more" data-more="${t}">Show all ${all.length} ${esc(k[1].toLowerCase())}</button>`:""}</section>`}).join("");
}
$("dq").addEventListener("input",()=>{more={};draw()});
$("dq").addEventListener("keydown",e=>{if(e.key==="Enter"){const b=document.querySelector("#dbr .it");if(b)b.click()}});
document.addEventListener("click",e=>{
  const c=e.target.closest("[data-k]");if(c){kind=c.dataset.k;more={};document.querySelectorAll("#kinds [data-k]").forEach(b=>b.setAttribute("aria-pressed",String(b===c)));draw();return}
  const m=e.target.closest("[data-more]");if(m){more[m.dataset.more]=1;draw();return}
  const it=e.target.closest("[data-i]");if(it){const x=IDX[+it.dataset.i];try{x&&x.act()}catch(err){}return}
  const t=e.target.closest("[data-tbl]");if(t){go(KINDS[+t.dataset.tbl][2]);return}
  const tx=e.target.closest("[data-tblx]");if(tx){go(EXTRA[+tx.dataset.tblx][1]);return}});
draw();
setTimeout(()=>{if(matchMedia("(pointer:fine)").matches)$("dq").focus()},50);
