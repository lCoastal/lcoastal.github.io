// Pans, Shovels and Sluices: one list page, three tools. Each tool sets KIND ("pans", "shovels" or "sluices") first.
// the items and their pictures come from the shared data (src/data/gear.js, locs.js)
const PD=(()=>{try{return window.parent.PTDATA||null}catch(e){return null}})()||{gear:{pans:[],shovels:[],sluices:[],img:{},upg:{}},locs:[]};
const D={items:PD.gear[KIND],img:PD.gear.img,upg:KIND==="sluices"?PD.gear.upg:{},mins:{},locs:PD.locs.map(x=>x.n)};
try{((window.parent.PTCUSTOM||{})[KIND]||[]).forEach(x=>D.items.push(x))}catch(e){}
const CFG={
  pans:{stats:[["luck","Luck"],["capacity","Capacity"],["strength","Shake Strength","Shake Str."],["speed","Shake Speed","Shake Spd."]],passive:true},
  shovels:{stats:[["strength","Dig Strength","Dig Str."],["speed","Dig Speed","Dig Spd."],["toughness","Toughness"]],passive:true},
  sluices:{stats:[["luck","Luck"],["capacity","Capacity"],["efficiency","Efficiency"],["toughness","Toughness"]],passive:false,upg:true}
}[KIND];
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const num=v=>{const s=String(v??"").replace(/,/g,"");const n=parseFloat(s);return isNaN(n)?null:(s.endsWith("%")?n/100:n)};
const fmt=n=>n==null?"-":n.toLocaleString("en-US",{maximumFractionDigits:2});
const rc=r=>"var(--c-"+String(r).toLowerCase()+")";
const LOCS=new Set(D.locs);
const ALIAS={"Rubble Creek":"Rubble Creek Sands","The Magma Furnace":"Magma Furnace","Crystal Caverns":"Crystal Cavern River"};
const locHtml=l=>{const t=ALIAS[l]||l;return LOCS.has(t)?`<span class="lk" data-location="${esc(t)}" title="Ctrl+click to open this location">${esc(l)}</span>`:esc(l)};
const CUR=[["candy","Candy"],["ornament","Ornaments"],["heart crystal","Heart Crystals"],["heart crystals","Heart Crystals"],["eggs","Eggs"]];
// one record per item with numbers parsed once
const ITEMS=D.items.map((x,i)=>{if(/^Given to the player/.test(x.location))x={...x,location:"Starter item"};const ev=!/^(List of|Main)/.test(x.section);let price=num(x.price),cur="$";
  if(x.price==="Free"){price=0;cur="free"}
  if(price==null){const c=CUR.find(([k])=>x[k]!=null);if(c){price=num(x[c[0]]);cur=c[1]}}
  const s={};CFG.stats.forEach(([k])=>s[k]=num(x[k]));
  return {...x,i,ev,price,cur,s,img:D.img[x.image]||""}});
const priceHtml=x=>x.cur==="free"?'Free<small>starter</small>':x.cur==="$"?"$"+fmt(x.price):`${fmt(x.price)}<small>${esc(x.cur)}</small>`;
const passHtml=p=>p?p.split(/,\s*(?![^(]*\))/).map(t=>t.replace(/^([+\-−]?\d+(?:\.\d+)?%)/,(m)=>`<em>${m.replace("-","−")}</em>`)).map(t=>`<span class="${/^<em>−/.test(t)?"neg":""}">${t}</span>`).join(", "):'<span class="none">-</span>';

const Store={get:n=>{try{return window.parent.ptStore.get(n)}catch(e){return {}}},toggle:(n,k)=>{try{window.parent.ptStore.toggle(n,k)}catch(e){}}};
const tgHtml=n=>{const s=Store.get(n);return `<span class="tg"><button type="button" class="fav" data-tg="fav" data-name="${esc(n)}" aria-pressed="${!!s.fav}" title="Favourite" aria-label="Favourite ${esc(n)}">★</button><button type="button" class="own" data-tg="own" data-name="${esc(n)}" aria-pressed="${!!s.own}" title="I own this" aria-label="Owned: ${esc(n)}">✓</button></span>`};
document.addEventListener("click",e=>{const b=e.target.closest("[data-tg]");if(!b)return;e.stopPropagation();Store.toggle(b.dataset.name,b.dataset.tg)},true);
let onlyFav=false,onlyOwn=false;
window.ptStoreChanged=()=>{document.querySelectorAll("[data-tg]").forEach(b=>b.setAttribute("aria-pressed",String(!!Store.get(b.dataset.name)[b.dataset.tg])));if(onlyFav||onlyOwn)render()};
let sortKey="order",sortDir=1,showEv=true;
try{const f=JSON.parse(localStorage.getItem("pg-"+KIND)||"{}");if(f.k)sortKey=f.k;if(f.d)sortDir=f.d;if(f.ev===false)showEv=false}catch(e){}
const q=document.getElementById("q"),list=document.getElementById("list"),evBtn=document.getElementById("evBtn");
evBtn.setAttribute("aria-pressed",String(showEv));
const save=()=>{try{localStorage.setItem("pg-"+KIND,JSON.stringify({k:sortKey,d:sortDir,ev:showEv}))}catch(e){}};
const COLS=[["order","",""],["name","Name",""],["price","Price","n"],...CFG.stats.map(([k,l,sh])=>[k,sh||l,"n"]),...(CFG.passive?[["passive","Passive",""]]:[]),...(CFG.upg?[["pts","Upg.","n"]]:[]),["location","Location",""]];
const val=(x,k)=>k==="order"?x.i:k==="name"?x.name.toLowerCase():k==="price"?(x.cur==="$"||x.cur==="free"?x.price:1e30+x.price):k==="pts"?(D.upg[x.name]?D.upg[x.name].points:-1):k==="passive"?(x.passive||"~"):k==="location"?x.location:x.s[k]??-1;

// shorter column names for phones
const SHORT={"Capacity":"Cap.","Efficiency":"Eff.","Toughness":"Tough.","Shake Str.":"Str.","Shake Spd.":"Spd.","Dig Str.":"Str.","Dig Spd.":"Spd.","Shake Strength":"Str.","Shake Speed":"Spd.","Dig Strength":"Str.","Dig Speed":"Spd."};
function table(rows,ev){
  const max={};CFG.stats.forEach(([k])=>max[k]=Math.max(...rows.map(r=>r.s[k]??0)));
  const head=COLS.map(([k,l,c])=>k==="order"?'<th scope="col" aria-label="Icon"></th>':`<th scope="col" class="${c}" aria-sort="${sortKey===k?(sortDir>0?"ascending":"descending"):"none"}"><button type="button" data-sort="${k}" title="Sort by ${l}"><span class="hl">${l}</span><span class="hs">${SHORT[l]||l}</span>${sortKey===k?`<span class="ar">${sortDir>0?"▲":"▼"}</span>`:'<span class="ar idle" aria-hidden="true">⇅</span>'}</button></th>`).join("");
  const body=rows.map(x=>{const u=D.upg[x.name];return `<tr tabindex="0" data-open="${x.i}">
    <td class="ic"><div class="icon">${x.img?`<img src="${x.img}" alt="" width="42" height="42" loading="lazy">`:""}</div></td>
    <td><div class="nm"><b>${esc(x.name)}</b>${ev?"<span>Limited-time</span>":""}${tgHtml(x.name)}</div><div class="pho">${priceHtml(x)} · ${locHtml(x.location)}${CFG.passive&&x.passive?`<br>${passHtml(x.passive)}`:""}${CFG.upg&&u?`<br>${u.points} upgrade pts`:""}</div></td>
    <td class="pr">${priceHtml(x)}</td>
    ${CFG.stats.map(([k])=>{const v=x.s[k];const top=v!=null&&v===max[k]&&rows.length>1;return `<td class="n${top?" top":""}" data-l="${esc((CFG.stats.find(z=>z[0]===k)||[])[2]||(CFG.stats.find(z=>z[0]===k)||[])[1])}" ${top?'title="Highest in this list"':""}>${fmt(v)}${v!=null&&max[k]?`<span class="bar" style="width:${(v/max[k]*100).toFixed(1)}%"></span>`:""}</td>`}).join("")}
    ${CFG.passive?`<td class="ps">${passHtml(x.passive)}</td>`:""}
    ${CFG.upg?`<td class="n upgc" data-l="Upg.">${u?u.points+" pts":'<span class="none">-</span>'}</td>`:""}
    <td class="lc">${locHtml(x.location)}</td></tr>`}).join("");
  return `<section class="grp${ev?" ev":""}"><div class="gh"><b>${ev?"Limited-time "+KIND:"Shop "+KIND}</b><span>${rows.length} ${rows.length===1?"item":"items"}${ev?", event currency or past events":", in the order you unlock them"}</span></div>
    <div class="tw"><table class="gear"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div></section>`}

function render(){
  const t=q.value.trim().toLowerCase();
  let rows=ITEMS.filter(x=>(!t||(x.name+" "+(x.passive||"")+" "+x.location+" "+(x.description||"")).toLowerCase().includes(t))&&(showEv||!x.ev)&&(!onlyFav||Store.get(x.name).fav)&&(!onlyOwn||Store.get(x.name).own));
  rows.sort((a,b)=>{const A=val(a,sortKey),B=val(b,sortKey);return (A<B?-1:A>B?1:0)*sortDir||a.i-b.i});
  const shop=rows.filter(x=>!x.ev),evs=rows.filter(x=>x.ev);
  list.innerHTML=(shop.length?table(shop,false):"")+(evs.length?table(evs,true):"")||'<div class="empty">Nothing matches these filters.</div>';
  syncMob();
  document.getElementById("count").textContent=`${rows.length} of ${ITEMS.length} ${KIND}`;
}
q.addEventListener("input",render);
const favBtn=document.getElementById("favBtn"),ownBtn=document.getElementById("ownBtn"),mSort=document.getElementById("mSort");
favBtn.onclick=()=>{onlyFav=!onlyFav;favBtn.setAttribute("aria-pressed",String(onlyFav));render()};
ownBtn.onclick=()=>{onlyOwn=!onlyOwn;ownBtn.setAttribute("aria-pressed",String(onlyOwn));render()};
// phone sort picker (table headers are hidden on phones)
mSort.innerHTML=COLS.filter(c=>c[0]!=="name"&&c[0]!=="location"&&c[0]!=="passive").map(([k,l])=>k==="order"?`<option value="order">Shop order</option>`:`<option value="${k}">${l}</option>`).join("");
const defDir=k=>CFG.stats.some(x=>x[0]===k)||k==="pts"?-1:1;
function syncMob(){if([...mSort.options].some(o=>o.value===sortKey))mSort.value=sortKey;const b=document.getElementById("dirBtn");b.innerHTML=sortDir>0?"<b>↑</b> Ascending":"<b>↓</b> Descending";b.title="Click to sort "+(sortDir>0?"descending":"ascending")}
document.getElementById("dirBtn").onclick=()=>{sortDir=-sortDir;save();render()};
mSort.onchange=()=>{sortKey=mSort.value;sortDir=defDir(sortKey);save();render()};
evBtn.addEventListener("click",()=>{showEv=!showEv;evBtn.setAttribute("aria-pressed",String(showEv));save();render()});
list.addEventListener("click",e=>{
  if(e.ctrlKey||e.metaKey)return;
  const s=e.target.closest("[data-sort]");if(s){const k=s.dataset.sort;const def=CFG.stats.some(x=>x[0]===k)||k==="pts"||k==="price"&&false?-1:1;if(sortKey===k){if(sortDir===def)sortDir=-def;else{sortKey="order";sortDir=1}}else{sortKey=k;sortDir=def}save();render();
    const nb=list.querySelector(`[data-sort="${k}"]`);nb&&nb.focus();return}
  const r=e.target.closest("[data-open]");if(r)openItem(+r.dataset.open)});
list.addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&e.target.matches("tr[data-open]")){e.preventDefault();openItem(+e.target.dataset.open)}});

// pop-up
const scrim=document.getElementById("scrim"),page=document.getElementById("page");let lastFocus=null;
function openItem(i){
  const x=ITEMS[i];if(!x)return;try{window.ptRecent&&ptRecent({pans:"Pan",shovels:"Shovel",sluices:"Sluice"}[KIND],x.name)}catch(e){}
  const prev=x.ev?null:ITEMS.filter(y=>!y.ev&&y.i<x.i).pop();
  const u=D.upg[x.name];
  page.className="page"+(x.ev?" ev":"");
  page.innerHTML=`<div class="ph"><div class="icon">${x.img?`<img src="${window.ptBig?ptBig(x.img):x.img}" alt="" width="120" height="120">`:""}</div>
      <div><span class="sub">${x.ev?"Limited-time":"Shop"}</span><h2 id="pname">${esc(x.name)}</h2></div>
      <div class="pv">${x.cur==="free"?"Free":x.cur==="$"?"$"+fmt(x.price):fmt(x.price)+" "+esc(x.cur)}<small>${locHtml(x.location)}</small></div>
      <button type="button" class="close" id="pclose">Close</button></div>
    ${x.description&&x.description!=="..."?`<p class="desc">${esc(x.description)}</p>`:""}
    <div>${tgHtml(x.name)}</div>
    <div class="psec"><h3>Stats${prev?` <span data-lx="l-e31b5f">change from ${esc(prev.name)}</span>`:""}</h3>
      <div class="stats">${CFG.stats.map(([k,l])=>{const v=x.s[k],p=prev&&prev.s[k];const d=v!=null&&p!=null?+(v-p).toFixed(3):null;
        return `<div class="st"><span>${l}</span><b>${fmt(v)}</b>${d==null?"":`<small class="${d>0?"up":d<0?"dn":""}">${d>0?"+":d<0?"−":"±"}${fmt(Math.abs(d))}${p?` (${d>=0?"+":"−"}${fmt(Math.abs(d/p*100))}%)`:""}</small>`}</div>`}).join("")}</div></div>
    ${CFG.passive?`<div class="psec"><h3>Passive</h3>${x.passive?`<ul class="pas">${x.passive.split(/,\s*(?![^(]*\))/).map(t=>`<li>${passHtml(t)}</li>`).join("")}</ul>`:'<span class="none">No passive</span>'}</div>`:""}
    ${CFG.upg?`<div class="psec"><h3>Upgrades at the Mad Scientist</h3>${u?`<p class="note">${u.points} upgrade points to spend. Most stats cost 1 point per tier for up to 10 tiers; Size Boost costs 2 per tier and Autocollect/Self-Propulsion are one-off perks.</p>
      <div class="tw"><table class="upg"><tr><th>Stat</th><th class="r">Per tier / max</th><th class="r">Cost per tier</th><th>Material</th><th class="r">Points</th></tr>
      ${u.rows.map(([st,cost,mat,pc,gain])=>{const m=D.mins[mat.toLowerCase()];return `<tr><td>${esc(st)}</td><td class="r">${esc(gain)}</td><td class="r">${esc(cost)}</td>
        <td><span class="mat"${m?` data-mineral="${esc(m.n)}" title="Ctrl+click to open this mineral"`:""}>${m&&m.ic?`<img src="${m.ic}" alt="" width="22" height="22">`:""}<span class="${m?"lk":""}">${esc(mat)}</span>${m?`<span class="rr" style="--rc:${rc(m.r)}">${esc(m.r)}</span>`:""}</span></td><td class="r">${esc(pc)}</td></tr>`}).join("")}</table></div>`:'<span class="none">This sluice can’t be upgraded.</span>'}</div>`:""}
    <div class="psec"><h3>Compare</h3><div class="cmp"><select id="cmpWith" aria-label="Compare with"><option value="">Compare with another ${KIND.slice(0,-1)}…</option>${ITEMS.filter(y=>y!==x).map(y=>`<option value="${y.i}">${esc(y.name)}</option>`).join("")}</select></div><div class="tw" id="cmpOut"></div></div>`;
  document.getElementById("cmpWith").onchange=e=>{const y=ITEMS[+e.target.value];const o=document.getElementById("cmpOut");if(!e.target.value){o.innerHTML="";return}
    const rowsC=[["Price",x.cur==="$"||x.cur==="free"?x.price:null,y.cur==="$"||y.cur==="free"?y.price:null,true],...CFG.stats.map(([k,l])=>[l,x.s[k],y.s[k]])];
    o.innerHTML=`<table class="cmpt"><tr><th>Stat</th><th>${esc(x.name)}</th><th>${esc(y.name)}</th><th>Difference</th></tr>${rowsC.map(([l,a,b,isP])=>{const d=a!=null&&b!=null?+(a-b).toFixed(3):null;const good=isP?d<0:d>0;
      return `<tr><td>${l}</td><td>${isP&&a!=null?"$"+fmt(a):fmt(a)}</td><td>${isP&&b!=null?"$"+fmt(b):fmt(b)}</td><td class="${d?good?"up":"dn":""}">${d==null?"-":(d>0?"+":d<0?"−":"±")+(isP?"$":"")+fmt(Math.abs(d))}</td></tr>`}).join("")}
      ${CFG.passive?`<tr><td>Passive</td><td data-lx="l-b1fa2f">${passHtml(x.passive)}</td><td data-lx="l-b1fa2f">${passHtml(y.passive)}</td><td></td></tr>`:""}</table>`};
  lastFocus=document.activeElement;scrim.hidden=false;document.getElementById("pclose").onclick=closeItem;document.getElementById("pclose").focus();
}
function closeItem(){scrim.hidden=true;lastFocus&&lastFocus.focus&&lastFocus.focus()}
scrim.addEventListener("click",e=>{if(e.target===scrim)closeItem()});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!scrim.hidden)closeItem()});
window.openGear=window.ptOpenItem=name=>{const x=ITEMS.find(y=>y.name.toLowerCase()===String(name).toLowerCase());if(x)openItem(x.i)};
render();
