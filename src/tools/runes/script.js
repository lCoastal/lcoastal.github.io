
const $=id=>document.getElementById(id);const X=P.x2||{runes:[],runeSlots:[]};
const SLOTS=X.runeSlots.length?X.runeSlots:[[1,1],[10,2],[20,3],[30,4],[40,5]];
const KIND=n=>/Abyssal|Sunblessed|Solitude|Purity|Veteran/.test(n)?["Luck","var(--c-legendary)"]:/Speed I|Mountain|Summit|Equalizer|Bunny/.test(n)?["Movement & speed","var(--c-rare)"]:/Critical/.test(n)?["Digging","var(--c-mythic)"]:/Annihilation/.test(n)?["Auto-destroy","var(--neg)"]:["Utility","var(--c-epic)"];
const KC={"Luck":"var(--c-legendary)","Movement & speed":"var(--c-rare)","Digging":"var(--c-mythic)","Utility":"var(--c-epic)","Auto-destroy":"var(--neg)"};
const R=X.runes.map(r=>({...r,k:r.c&&KC[r.c]?[r.c,KC[r.c]]:KIND(r.n)}));
let S={lvl:40,sel:[],fav:false,own:false};try{Object.assign(S,JSON.parse(localStorage.getItem("pr-s")||"{}"))}catch(e){}
const save=()=>{try{localStorage.setItem("pr-s",JSON.stringify(S))}catch(e){}};
const slotsFor=l=>SLOTS.filter(([lv])=>l>=lv).reduce((m,[,s])=>Math.max(m,s),1);
// rough summary of what the picked runes add
function summary(names){const out=[];let walk=0;names.forEach(n=>{if(/^Speed I$/.test(n))walk+=2;if(/Mountain Climber/.test(n))walk+=3});
  if(names.includes("Sunblessed"))out.push("+0.2× luck in sunlight");if(names.includes("Abyssal"))out.push("+0.2× luck at night");if(names.includes("Solitude"))out.push("+0.2× luck when alone");if(names.includes("Purity"))out.push("+1× luck, no modifiers");if(names.includes("Veteran"))out.push("+0.25× luck in fully mastered regions");if(names.includes("Seeker's Mark"))out.push("quest items 10% easier to get");
  if(walk)out.push(`+${walk} walk speed`);if(names.includes("Summit Seeker")&&walk)out.push(`+${walk*5}% dig & shake speed`);if(names.includes("Critical I")||names.includes("Critical II"))out.push("20% chance of 2× dig strength"+(names.includes("Critical I")&&names.includes("Critical II")?" (×2 runes)":""));
  if(names.some(n=>/Annihilation/.test(n)))out.push("auto-destroys "+names.filter(n=>/Annihilation/.test(n)).map(n=>({"Annihilation I":"common & uncommon","Annihilation II":"rare & epic","Annihilation III":"legendary"})[n]).join(", "));
  return out}
// combined effects that depend on more than one rune, shown on the rune they belong to
function combos(names){const o={};let walk=0;names.forEach(n=>{if(/^Speed I$/.test(n))walk+=2;if(/Mountain Climber/.test(n))walk+=3});
  if(names.includes("Summit Seeker"))o["Summit Seeker"]=walk?`With your runes: +${walk} walk speed → +${walk*5}% dig & shake speed`:"No walk speed runes picked, so this adds nothing yet";
  if(names.includes("Critical I")&&names.includes("Critical II"))o["Critical II"]="Stacks with Critical I";
  return o}
function render(){const max=slotsFor(+S.lvl||1);$("lvl").value=S.lvl;const extra=combos(S.sel);
  $("slots").innerHTML=Array.from({length:5},(_,i)=>{const n=S.sel[i];const r=R.find(x=>x.n===n);const locked=i>=max;
    return locked?`<div class="slot lock"><span class="lab">Slot ${i+1}</span><span>Unlocks at level ${SLOTS[i]?SLOTS[i][0]:"?"}</span></div>`:r?`<div class="slot full" style="--rc:${r.k[1]}"><div class="sh">${r.ic?`<img src="${r.ic}" alt="">`:""}<b>${esc(r.n)}</b></div><p class="bf">${esc(r.d)}</p>${extra[r.n]?`<p class="bf x">${esc(extra[r.n])}</p>`:""}<button type="button" data-rm="${esc(r.n)}">Remove</button></div>`:`<div class="slot"><span class="lab">Slot ${i+1}</span><span class="muted">Empty: add a rune below</span></div>`}).join("");
  const q=$("q").value.trim().toLowerCase();const all=Store.all();$("fFav").setAttribute("aria-pressed",String(S.fav));$("fOwn").setAttribute("aria-pressed",String(S.own));
  const rows=R.filter(r=>(!q||(r.n+" "+r.d+" "+r.w).toLowerCase().includes(q))&&(!S.fav||(all[r.n+" rune"]||{}).fav)&&(!S.own||(all[r.n+" rune"]||{}).own));
  const groups=["Luck","Movement & speed","Digging","Utility","Auto-destroy"];
  $("list").innerHTML=groups.map(g=>{const rs=rows.filter(r=>r.k[0]===g);if(!rs.length)return "";return `<p class="grp">${g}</p><div class="grid">${rs.map(r=>{const on=S.sel.includes(r.n);const loc=P.locs.find(l=>r.w.includes(l.n));
    return `<article class="r${on?" on":""}" style="--rc:${r.k[1]}"><div class="rh"><span class="nm">${r.ic?`<img class="ric" src="${r.ic}" alt="">`:""}<b>${esc(r.n)}</b></span><button type="button" class="add" data-add="${esc(r.n)}" aria-pressed="${on}">${on?"✓ In loadout":"Add"}</button></div><p>${esc(r.d)}</p><p class="w">${loc?`<span data-location="${esc(loc.n)}">${esc(r.w)}</span>`:esc(r.w)}</p>${tgHtml(r.n+" rune")}</article>`}).join("")}</div>`}).join("")||'<div class="empty">No runes match.</div>'}
function toast(t){const d=document.createElement("div");d.className="toast";d.setAttribute("role","status");d.textContent=t;document.body.appendChild(d);setTimeout(()=>d.remove(),2200)}
document.addEventListener("click",e=>{if(e.ctrlKey||e.metaKey)return;const a=e.target.closest("[data-add]"),rm=e.target.closest("[data-rm]");
  if(a){const n=a.dataset.add;if(S.sel.includes(n))S.sel=S.sel.filter(x=>x!==n);else{const max=slotsFor(+S.lvl||1);if(S.sel.length>=max){toast(`All ${max} rune slot${max>1?"s are":" is"} full at level ${S.lvl}`);return}S.sel.push(n)}save();render();const nb=document.querySelector(`[data-add="${CSS.escape(n)}"]`);nb&&nb.focus()}
  else if(rm){S.sel=S.sel.filter(x=>x!==rm.dataset.rm);save();render()}});
$("lvl").addEventListener("input",()=>{S.lvl=Math.max(1,+$("lvl").value||1);const max=slotsFor(S.lvl);if(S.sel.length>max)S.sel=S.sel.slice(0,max);save();render()});
$("q").oninput=render;$("fFav").onclick=()=>{S.fav=!S.fav;save();render()};$("fOwn").onclick=()=>{S.own=!S.own;save();render()};
$("clr").onclick=()=>{S.sel=[];save();render()};
// ---- save the loadout as an image ----
const KHEX={"Luck":"#f2b53a","Movement & speed":"#68a6f0","Digging":"#f0687f","Utility":"#b880ee","Auto-destroy":"#ef7a66"};
$("toImg").onclick=()=>{if(!S.sel.length){toast("Pick at least one rune first");return}ptExportSave("Rune loadout",{toast})};
$("toBuild").onclick=()=>{if(!S.sel.length){toast("Pick at least one rune first");return}try{window.parent.ptCallTool("builds","ptSetRunes",S.sel.slice())}catch(e){toast("Couldn't reach Build Sheets")}};
$("toCalc").onclick=()=>{try{window.parent.ptCallTool("calc","ptSetRunes",S.sel.slice())}catch(e){toast("Couldn't reach the Stat Calculator")}};
window.onStoreChange=()=>{if(S.fav||S.own)render()};
window.ptOpenItem=name=>{$("q").value=String(name).replace(/ rune$/,"");render()};
render();
