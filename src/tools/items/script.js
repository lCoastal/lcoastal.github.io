
const $=id=>document.getElementById(id);const X=P.x2||{potions:[],runes:[],runeSlots:[],totems:[]};
const TABS=["pot","tot","trn"];let tab="pot";try{tab=localStorage.getItem("pi-tab")||"pot"}catch(e){}
// Potions and Totems are two separate pages that share this file; the toolkit's tab strip switches between them
const PAGEINFO={pot:["Potions","Every potion: what it does, how long it lasts and where to buy it.<br>Potions can be switched on in My setup's Boosts."],tot:["Totems","Every totem and what it adds to your boosts."],trn:["Trinkets","Every trinket: what its perk does and how to get it."]};
function setTab(t){if(!TABS.includes(t))t="pot";tab=t;$("ttl").textContent=PAGEINFO[t][0];document.querySelector(".lede").innerHTML=PAGEINFO[t][1];document.title=PAGEINFO[t][0];try{window.parent.ptSubChanged&&window.parent.ptSubChanged("items",t)}catch(e){}TABS.forEach(k=>{$("t-"+k).setAttribute("aria-selected",String(k===t));$("t-"+k).tabIndex=k===t?0:-1;$("p-"+k).hidden=k!==t});try{localStorage.setItem("pi-tab",t)}catch(e){}}
document.querySelector(".tabs").addEventListener("click",e=>{const b=e.target.closest("[role=tab]");if(b)setTab(b.id.slice(2))});
document.querySelector(".tabs").addEventListener("keydown",e=>{if(!/Arrow(Left|Right)/.test(e.key))return;const i=TABS.indexOf(tab);const n=TABS[(i+(e.key==="ArrowRight"?1:TABS.length-1))%TABS.length];setTab(n);$("t-"+n).focus()});
window.ptOpenTab=setTab;
// "+300 Luck, +200 Capacity, +3 Walkspeed (20 min)" -> chips
const fxParts=fx=>{const m=String(fx).match(/\(([^)]*)\)\s*$/);return {time:m?m[1]:"",parts:String(fx).replace(/\([^)]*\)\s*$/,"").split(/,\s*/).map(x=>x.trim()).filter(Boolean)}};
// "+300 Luck" -> "Luck", so each effect can take its stat colour
const fxStat=p=>p.replace(/^[+\-−]?[\d.,]+%?\s*/,"");
const fxChips=fx=>{const {time,parts}=fxParts(fx);
  return `<div class="fx">${parts.map(p=>`<span style="--kc:${statVar(fxStat(p))}">${esc(p)}</span>`).join("")}${time?`<span class="t">${esc(time)}</span>`:""}</div>`};
// what a potion is paid with: money ($), Meteor Shards, or either
const payKinds=c=>({money:/\$/.test(c),shards:/shard/i.test(c)});
let cur="both";try{cur=localStorage.getItem("pi-cur")||"both"}catch(e){}
let hideTM=false;try{hideTM=localStorage.getItem("pi-hidetm")==="1"}catch(e){}
const costHTML=c=>String(c).split(/\s*\/\s*/).map(x=>`<span class="${/shard/i.test(x)?"cs":/\$/.test(x)?"cm":""}">${esc(x)}</span>`).join(" or ");
const shownPots=()=>{const q=$("pq").value.trim().toLowerCase();return X.potions.filter(p=>{const k=payKinds(p.cost);return (!q||(p.n+" "+p.fx+" "+p.where).toLowerCase().includes(q))&&(cur==="both"||k[cur])&&!(hideTM&&/travel/i.test(p.where||""))})};
function pots(){document.querySelectorAll("[data-cur]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.cur===cur)));const groups={};shownPots().forEach(p=>(groups[p.where]=groups[p.where]||[]).push(p));
  $("pots").innerHTML=Object.entries(groups).map(([w,ps])=>`<div><p class="grp">${esc(w)}</p><div class="grid">${ps.map(p=>`<div class="it"><b>${window.ptIc?ptIc(p.n,"Consumable"):""}${esc(p.n)}</b>${fxChips(p.fx)}<p class="cost">${costHTML(p.cost)}</p></div>`).join("")}</div></div>`).join("")||'<div class="empty">No potions match.</div>'}
$("pq").oninput=pots;
$("hideTM").checked=hideTM;$("hideTM").onchange=()=>{hideTM=$("hideTM").checked;try{localStorage.setItem("pi-hidetm",hideTM?"1":"0")}catch(e){}pots()};
document.querySelector("[aria-label='Paid with']").addEventListener("click",e=>{const b=e.target.closest("[data-cur]");if(!b)return;cur=b.dataset.cur;try{localStorage.setItem("pi-cur",cur)}catch(e){}pots()});
pots();
// ---- save the potions currently shown as an image, grouped by shop like the page ----
function toast(t){const d=document.createElement("div");d.className="toast";d.setAttribute("role","status");d.textContent=t;document.body.appendChild(d);setTimeout(()=>d.remove(),2200)}
$("potImg").onclick=()=>ptExportSave(cur==="money"?"Money potions":cur==="shards"?"Shard potions":"Potions",{toast,empty:"No potions to save. Change the search or filter."});
const TOT=[...X.totems,{n:"Luminant Totem",cost:"600 Meteor Shards",d:"+0.5× capacity multiplier and +50 shake and dig speed for nearby players.",where:"Rotwood Swamp"},{n:"Friendship Totem",cost:"",d:"+0.4× luck with just you, plus +0.2× for each other player in range (up to +5.2× with 20 players).",where:""}];
// stat names in totem text take their stat colour (luck green and so on)
const STATW=/\b(luck|capacity|size boost|sell boost|modifier boost|dig strength|dig speed|shake strength|shake speed|walk ?speed|strength)\b/gi;
// "dig and shake strength" / "shake and dig speed": colour each half with its own stat
const pair=(a,b,kind)=>`<span style="color:${statVar(a+" "+kind)};font-weight:600">${a}</span> and <span style="color:${statVar(b+" "+kind)};font-weight:600">${b} ${kind}</span>`;
const statText=t=>{const P=[];let h=esc(t).replace(/\b(dig|shake) and (dig|shake) (strength|speed)\b/gi,(m,a,b,k)=>{P.push(pair(a,b,k));return "\u0000"+(P.length-1)+"\u0000"});
  h=h.replace(STATW,w=>/^strength$/i.test(w)?w:`<span style="color:${statVar(w.replace(/walkspeed/i,"walk speed"))};font-weight:600">${w}</span>`);
  return h.replace(/\u0000(\d+)\u0000/g,(m,i)=>P[+i])};
const statText0=t=>esc(t).replace(STATW,w=>{const k=/^strength$/i.test(w)?null:w;return k?`<span style="color:${statVar(k.replace(/walkspeed/i,"walk speed"))};font-weight:600">${w}</span>`:w});
// trinkets: perk, how to get it, where, any mastery needed, and a link to the quest when there is one
const TRN=X.trinkets||[];
$("trns").innerHTML=TRN.map(t=>`<div class="it"><b>${esc(t.n)}</b><p>${statText(t.fx)}</p>
  ${t.req?`<p><span class="rq">Needs ${esc(t.req)}</span></p>`:""}
  <p class="hint" data-lx="l-3044b6"><span class="lab" data-lx="l-487b71">How to get</span>${esc(t.how)}</p>
  ${t.cost?`<p class="cost">${costHTML(t.cost)}</p>`:""}
  <p class="src"><span class="lk" data-location="${esc(t.where)}">${esc(t.where)}</span>${t.quest?`, <button type="button" class="qlink" data-quest="${esc(t.quest)}">${esc(t.quest)} quest</button>`:""}</p></div>`).join("")||'<p class="hint">No trinkets found.</p>';
document.addEventListener("click",e=>{const q=e.target.closest("[data-quest]");if(q){try{window.parent.ptCallTool("quests","ptOpenItem",q.dataset.quest)}catch(err){}}});
const ttlStat=t=>String(t).replace(/\b(luck|capacity|(?:dig|shake)(?= and (?:dig|shake) (?:strength|speed))|(?:dig|shake) (?:strength|speed))\b/gi,w=>w.replace(/\b[a-z]/g,c=>c.toUpperCase()));
$("tots").innerHTML=TOT.map(t=>`<div class="it"><b>${window.ptIc?ptIc(t.n,"Consumable"):""}${esc(t.n)}</b><p>${statText(ttlStat(t.d))}</p>${t.cost?`<p class="cost">${costHTML(t.cost)}</p>`:""}${t.where&&t.where!==t.cost?`<p class="src">${esc(t.where)}</p>`:""}</div>`).join("");
$("slots").innerHTML=`<tr><th>Level</th><th>Rune slots</th></tr>`+X.runeSlots.map(([l,s])=>`<tr><td>${l}</td><td>${s}</td></tr>`).join("");
const RC=n=>/Annihilation/.test(n)?"var(--neg)":/Sun|Critical|Discovery/.test(n)?"var(--c-legendary)":/Abyssal|Singularity/.test(n)?"var(--c-epic)":/Purity|Mountain|Summit|Speed/.test(n)?"var(--c-rare)":"var(--accent)";
$("runes").innerHTML=X.runes.map(r=>`<div class="it" style="--ac:${RC(r.n)}"><b>${esc(r.n)}</b><p>${esc(r.d)}</p></div>`).join("");
setTab(tab);
