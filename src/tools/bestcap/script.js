// A luck cap gives less luck than its number. Measured on 326k capped minerals in 17 zones (GalaxisHub log, 20/11/26):
// every cap from 100 to 10,000 behaved like 56% of its number (0.54 - 0.60 by zone). So a cap of C counts as C x 0.56 here.
const CAP_EFF=0.56;

// luck events and autopan, shared by the luck tools: the luck you type is multiplied by these
let LUCKX={ev:1,auto:false};try{Object.assign(LUCKX,JSON.parse(localStorage.getItem("pt-luckx")||"{}"))}catch(e){}
const luckMult=()=>(+LUCKX.ev||1)*(LUCKX.auto?2/3:1);
const effLuck=()=>(+S.luck||1)*luckMult();
function luckxWire(after){const ev=document.getElementById("luckEv"),au=document.getElementById("luckAuto");if(!ev)return;
  ev.value=String(LUCKX.ev||1);au.checked=!!LUCKX.auto;
  const note=()=>{const n=document.getElementById("luckNote");if(n){const m=luckMult();n.textContent="Using "+Math.round(effLuck()).toLocaleString()+" luck (×"+(Math.round(m*100)/100)+")"}};
  const ch=()=>{LUCKX={ev:+ev.value||1,auto:au.checked};try{localStorage.setItem("pt-luckx",JSON.stringify(LUCKX))}catch(e){}note();after()};
  ev.addEventListener("change",ch);au.addEventListener("change",ch);document.getElementById("luck").addEventListener("input",()=>setTimeout(note));note()}
let VIEW_BEST=false;
// best shovel enchant by rarity (a simple rule of thumb, shared on/off with the other tools)
const ENCH_BY={Common:"Excavating",Uncommon:"Excavating",Rare:"Excavating",Epic:"Tempered",Legendary:"Tempered",Mythic:"Mythical",Exotic:"Mythical"};
let ENCH_ON=true;try{ENCH_ON=localStorage.getItem("pt-ench")!=="0"}catch(e){}
const enchTag=r=>ENCH_ON&&ENCH_BY[r]?` <span class="ench" title="Best shovel enchant for ${r} minerals">${ENCH_BY[r]}</span>`:"";

const LTD=/The Void|Haunted Creek|North Pole|Seashell Beach/;
// Sunscorched Desert zones and the Pharaoh's Tomb inside it; you can leave them out if you can't get there yet
const DESERT=/^(Sandstone Stream|Mystic Floodplains|Lifespring Oasis|Tomb Vein I{1,3})$/;
const $=id=>document.getElementById(id);
const ORD=["Ascended","Exotic","Mythic","Legendary","Epic","Rare","Uncommon","Common"];
let S={q:"",sort:"rar",hideR:[],luck:null};
try{Object.assign(S,JSON.parse(localStorage.getItem("pt-bestcap")||"{}"))}catch(e){}
if(!Array.isArray(S.hideR))S.hideR=[];
if(!(+S.luck>0)){try{S.luck=+JSON.parse(localStorage.getItem("po-s")||"{}").luck||1000}catch(e){S.luck=1000}}
// your luck / capacity / pans per hour are shared with every tool that asks for them
const youGet=()=>{try{return window.parent.ptYou.get()}catch(e){return {}}};const youSet=p=>{try{window.parent.ptYou.set(p)}catch(e){}};
const youPull=keys=>{const y=youGet();keys.forEach(k=>{if(y[k]!==undefined&&y[k]!==null&&y[k]!=="")S[k]=y[k]});};
// what you type here stays: other tools and My setup never fill it in (use the "Use my setup" button for that)
const save=()=>{try{localStorage.setItem("pt-bestcap",JSON.stringify({sort:S.sort,hideR:S.hideR,luck:S.luck,bestOnly:!!S.bestOnly,desert:S.desert!==false}))}catch(e){}0};
// the cap settings you can pick in game; no cap means you pan at your own luck
const CAPS=[1,5,10,25,50,100,250,500,1000,2500,5000,10000,25000,50000,100000];
// same drop model as Luck odds: location -> every mineral's listed share there
const LOC={};P.mins.forEach(m=>(m.ch||[]).forEach(c=>{const l=c[0];const p=parseFloat(String(c[1]).replace(/[%,]/g,""))/100;if(!(p>0))return;(LOC[l]=LOC[l]||[]).push({m,p})}));
function fullList(loc){const b=baseLoc(loc);const own=LOC[loc]||[];let out;
  if(b!==loc&&LOC[b])out=LOC[b].filter(x=>!own.some(y=>y.m===x.m)).concat(own);
  // a place like "The Void" that only lists one mineral itself: its real pool is the one listed under its variants
  else if(own.length<2){const seen=new Set();out=[];Object.keys(LOC).filter(v=>v!==loc&&baseLoc(v)===loc).forEach(v=>LOC[v].concat(own).forEach(x=>{if(!seen.has(x.m)){seen.add(x.m);out.push(x)}}))}
  else out=[...own];
  // with only one mineral known there's no drop table to work from, so leave the spot out instead of calling it 100%
  return out.length<2?[]:out}
function shares(loc,L){const list=fullList(loc).sort((a,b)=>a.p-b.p);const tot=list.reduce((s,x)=>s+x.p,0);let c=0;
  const f=(lo,hi,l)=>Math.pow(1-lo,l)-Math.pow(1-hi,l);
  return list.map(x=>{const [lo,hi,sn]=tieSpan(list,x,tot);return {m:x.m,eff:(.2891*f(lo,hi,1)+.0280*f(lo,hi,Math.max(1,.04317*L))+.1905*f(lo,hi,Math.max(1,.40579*L))+.4924*f(lo,hi,Math.max(1,1.74153*L)))/sn*rareBand(tot/x.p)}})}
// work out every zone once: each mineral's chance when panning at every cap value
const ROWS=[];
// skip a place that only lists one mineral itself (e.g. The Void): its variant row already covers it
Object.keys(LOC).filter(loc=>LOC[loc].length>1||baseLoc(loc)!==loc).forEach(loc=>{const at=CAPS.map(c=>new Map(shares(loc,c*CAP_EFF).map(x=>[x.m,x.eff])));
  // a Firefly Zone variant only gets rows for the minerals it lists itself (Firefly Stone); everything else is the same as the zone's own row
  const b=baseLoc(loc);const own=b!==loc&&LOC[b]?new Set(LOC[loc].map(x=>x.m)):null;
  fullList(loc).forEach(({m})=>{if(own&&!own.has(m))return;ROWS.push({m,loc,effs:at.map(mp=>mp.get(m)||0)})})});
const oneInT=p=>{if(!(p>0))return "-";const n=1/p;return "~1 in "+(n<10?fmt(n,1):fmt(Math.round(n),0))};
// chance of each mineral at the luck you typed in, worked out once per zone and kept until the luck changes
let YL={},YLkey=null;
function atYours(r){const L=Math.max(1,effLuck());if(YLkey!==L){YL={};YLkey=L}if(!YL[r.loc])YL[r.loc]=new Map(shares(r.loc,L).map(x=>[x.m,x.eff]));return YL[r.loc].get(r.m)||0}
// best setting at your luck: no cap (your luck) vs every cap below it; on a near tie keep the higher cap / no cap
function bestFor(r){const L=Math.max(1,effLuck());let b={cap:null,eff:atYours(r)};
  for(let i=CAPS.length-1;i>=0;i--){if(CAPS[i]>=L)continue;if(r.effs[i]>b.eff*(1+1e-6))b={cap:CAPS[i],eff:r.effs[i]}}
  if(logUp(r))b={cap:null,eff:atYours(r)};
  b.yours=atYours(r);return b}
// where the logs beat the model: these keep getting more common up to about this much luck (panned), though the model has them peaking near 25k
const LOG_UP={"Enchanted Ruins|Rose Gold":100000,"Infernal Heart|Volcanic Key":97000,"Infernal Heart|Dragon Bone":97000,"Sunset Beach|Luminum":93000};
const logUp=r=>LOG_UP[baseLoc(r.loc)+"|"+r.m.n]||0;
// the exact luck where this mineral peaks in this zone (any number, not just the cap steps)
const PEAK=new Map();
function peakLuck(r){const k=r.loc+"|"+r.m.n;if(PEAK.has(k))return PEAK.get(k);if(logUp(r)){const res={top:true,L:logUp(r),eff:0,logs:true};PEAK.set(k,res);return res}const hi=1e7;
  const ev=L=>{const x=shares(r.loc,L).find(y=>y.m===r.m);return x?x.eff:0};
  const N=280;let bi=0,bv=-1;const pts=[];
  for(let i=0;i<=N;i++){const L=Math.pow(hi,i/N);pts.push(L);const v=ev(L);if(v>bv*(1+1e-9)){bv=v;bi=i}}
  let L=pts[bi];
  if(bi>0&&bi<N){let a=pts[bi-1],b=pts[bi+1];for(let k=0;k<40;k++){const m1=a+(b-a)/3,m2=b-(b-a)/3;if(ev(m1)<ev(m2))a=m1;else b=m2}L=(a+b)/2;bv=ev(L)}
  const res={top:bi===N,L:L<10?Math.round(L*10)/10:L<1000?Math.round(L):Math.round(L/10)*10,eff:bv};PEAK.set(k,res);return res}
const peakCell=r=>{const p=peakLuck(r);return p.top?`<span class="hi"${p.logs?` title="Our logs show it still getting more common at about ${fmt(p.L,0)} luck"`:""}>Higher is better${p.logs?"*":""}</span>`:`<b>${fmt(p.L,p.L<10?1:0)}</b><small>${oneInT(p.eff)}</small>`};
const times=x=>(x<10?fmt(x,2):fmt(x,0))+"×";
// why no cap wins: some minerals only get more common with more luck, so a cap never helps them
const noCapTxt=(r,L)=>{const p=r&&peakLuck(r);if(p&&p.top)return "Never cap your luck";if(p&&p.L>L*1.02)return "Your luck is too low, don't cap";return "Your luck is best, don't cap"};
const gain=(b,r)=>{if(b.cap==null){const L=Math.max(1,effLuck()),p=r&&peakLuck(r);
    // no cap wins, but if your luck is below where this mineral peaks you'd actually want more luck, not a cap
    return `<span class="same">${noCapTxt(r,L)}</span>`}
  if(!(b.yours>0))return `<span class="gain">Only drops with a cap</span>`;const x=b.eff/b.yours;
  return x>=1.005?`<span class="gain">${times(x)} more often</span>`:`<span class="same">About the same</span>`};
// each mineral takes about a screen on a phone, so fewer at a time there
const STEP=matchMedia("(max-width:600px)").matches?10:60;
let LIMIT=STEP,VIEW={mins:[],by:new Map()};
function render(){
  document.querySelectorAll("[data-sort]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.sort===S.sort)));
  const here=ORD.filter(r=>ROWS.some(x=>x.m.r===r));
    {const allOn=!here.some(r=>S.hideR.includes(r));$("rarF").innerHTML=`<span class="lab">Rarity</span><button type="button" class="chip" data-rall aria-pressed="${allOn}">All</button>`+here.map(r=>`<button type="button" class="chip r" data-r="${r}" style="--rc:${rc(r)}" aria-pressed="${!allOn&&!S.hideR.includes(r)}">${r}</button>`).join("")}
  const q=S.q.trim().toLowerCase();
  // group by mineral, zones inside each mineral sorted by best chance at your luck
  // a search matching any mineral name looks for minerals only; otherwise it's a zone search, which shows every drop there
  const exactQ=!!q&&ROWS.some(x=>x.m.n.toLowerCase()===q),nameHit=n=>exactQ?n.toLowerCase()===q:n.toLowerCase().includes(q);
  const minQ=!!q&&ROWS.some(x=>x.m.n.toLowerCase().includes(q)),zoneQ=!!q&&!minQ,best=S.bestOnly&&!zoneQ;
  const by=new Map();ROWS.filter(x=>!S.hideR.includes(x.m.r)&&(S.desert!==false||!DESERT.test(baseLoc(x.loc)))).forEach(x=>{if(!by.has(x.m))by.set(x.m,[]);by.get(x.m).push(x)});
  by.forEach((list,m)=>{let zs=list.map(r=>({r,b:bestFor(r)})).sort((x,y)=>y.b.eff-x.b.eff);
    // best zone only: skip limited-time zones unless the mineral only drops there
    // Abyssal Depth is a normal always-open zone; only The Void and event islands count as limited
    if(minQ&&!nameHit(m.n))zs=[];
    if(zoneQ)zs=zs.filter(z=>z.r.loc.toLowerCase().includes(q));
    // limited-time zones (The Void and event islands) go to the bottom, and best-zone mode only picks them when there's nothing else
    {const reg=zs.filter(z=>!LTD.test(z.r.loc)),ltd=zs.filter(z=>LTD.test(z.r.loc));zs=reg.concat(ltd);if(best)zs=(reg.length?reg:ltd).slice(0,1)}
    if(zs.length)by.set(m,zs);else by.delete(m)});
  let mins=[...by.keys()];
  mins.sort(S.sort==="az"?(a,b)=>a.n.localeCompare(b.n):(a,b)=>ORD.indexOf(a.r)-ORD.indexOf(b.r)||a.n.localeCompare(b.n));
  const rows=[...by.values()].flat();const zones=new Set(rows.map(z=>z.r.loc));
  VIEW_BEST=best;$("count").textContent=rows.length?(best?`Showing ${fmt(mins.length,0)} mineral${mins.length===1?"":"s"}, each in its best zone`:`Showing ${fmt(mins.length,0)} mineral${mins.length===1?"":"s"} across ${fmt(zones.size,0)} zones`):"";if(rows.length&&S.desert===false)$("count").textContent+=", desert and Pharaoh's Tomb left out";
  VIEW={mins,by};
  const shown=mins.slice(0,LIMIT);
  $("rows").innerHTML=rows.length?shown.map(m=>{const zs=by.get(m);
    return zs.map(({r,b},i)=>`<tr class="${i?"":"first"}"><td class="mcell">${i?"":`<span class="mn mlink" data-mineral="${esc(m.n)}" title="Open ${esc(m.n)}">${m.ic?`<img src="${m.ic}" alt="" loading="lazy">`:""}<span><b>${esc(m.n)}</b><br><span class="rr" style="--rc:${rc(m.r)}">${m.r}</span>${enchTag(m.r)}</span></span>`}</td><td class="zcell" data-l="Zone"><span class="lk" data-location="${esc(baseLoc(r.loc))}">${esc(r.loc)}</span>${LTD.test(r.loc)?' <span class="ltd">limited time</span>':""}</td><td data-l="Best luck cap">${b.cap==null?`<span class="cap none">No cap</span>`:`<span class="cap">${fmt(b.cap,0)}</span>`}</td><td class="bl" data-l="Best luck">${peakCell(r)}</td><td class="num" data-l="Chance per mineral">${oneInT(b.eff)}</td><td data-l="Compared to your luck">${gain(b,r)}</td></tr>`).join("")}).join("")
    :`<tr><td colspan="6" class="hint">${S.desert===false?"Nothing matches outside the desert. Tick “Count the desert” to see desert and Pharaoh's Tomb zones too.":"Nothing matches. Try another search or turn a rarity back on."}</td></tr>`;
  $("more").innerHTML=mins.length>LIMIT?`<button type="button" class="btn" id="moreBtn">Show ${fmt(Math.min(STEP,mins.length-LIMIT),0)} more minerals</button>`:"";
}
$("q").value=S.q;$("luck").value=S.luck;$("bestOnly").checked=!!S.bestOnly;
$("bestOnly").addEventListener("change",()=>{S.bestOnly=$("bestOnly").checked;save();render()});
$("desertOn").checked=S.desert!==false;$("desertOn").addEventListener("change",()=>{S.desert=$("desertOn").checked;save();render()});
$("enchOn").checked=ENCH_ON;$("enchOn").addEventListener("change",()=>{ENCH_ON=$("enchOn").checked;try{localStorage.setItem("pt-ench",ENCH_ON?"1":"0")}catch(e){}render()});

$("luck").addEventListener("input",()=>{const v=+$("luck").value;if(v>0){S.luck=v;save();render()}});
$("fromCalc").onclick=async()=>{let t=null;try{t=await window.parent.ptGetTotals()}catch(e){}
  if(!t||!(t.Luck>0)){$("count").textContent="Couldn't read My setup. Open it once and set up your gear.";return}S.luck=Math.round(t.Luck);$("luck").value=S.luck;save();render()};
$("q").addEventListener("input",()=>{S.q=$("q").value;LIMIT=STEP;render()});
// suggestions while you type: pick a mineral or zone, or just keep typing to filter
const ZNS=[...new Set(ROWS.map(r=>r.loc))].sort((a,b)=>a.localeCompare(b));const MNS=[...new Set(ROWS.map(r=>r.m))];
const ACB=makeAC({inp:$("q"),free:true,items:MNS.map(m=>({n:m.n,tag:"Mineral",ic:m.ic,col:rc(m.r)})).concat(ZNS.map(n=>({n,tag:"Zone"}))),
  icon:()=>{const m=MNS.find(m=>m.n.toLowerCase()===S.q.trim().toLowerCase());return m&&m.ic},
  pick:x=>{S.q=x.n;LIMIT=STEP;render()}});
document.addEventListener("click",e=>{
  const rb=e.target.closest("[data-r]");if(rb){const r=rb.dataset.r,here=[...document.querySelectorAll("#rarF [data-r]")].map(b=>b.dataset.r);let shown=here.filter(x=>!S.hideR.includes(x));shown=shown.length===here.length?[r]:(shown.includes(r)?shown.filter(x=>x!==r):[...shown,r]);S.hideR=(!shown.length||shown.length===here.length)?[]:ORD.filter(x=>!shown.includes(x));save();render();return}
  if(e.target.closest("[data-rall]")){S.hideR=[];save();render();return}
  if(e.target.closest("[data-rnone]")){S.hideR=ORD.slice();save();render();return}
  const sb=e.target.closest("[data-sort]");if(sb){S.sort=sb.dataset.sort;save();render();return}
  if(e.target.closest("#moreBtn")){LIMIT+=STEP;render()}});
// ---- save what's listed (all of it, not just the first page) as an image ----
function toast(t){const d=document.createElement("div");d.className="toast";d.setAttribute("role","status");d.textContent=t;document.body.appendChild(d);setTimeout(()=>d.remove(),2200)}
const HEX={Ascended:"#ffd36b",Exotic:"#f17ad6",Mythic:"#f0687f",Legendary:"#f2b53a",Epic:"#b880ee",Rare:"#68a6f0",Uncommon:"#6cc46e",Common:"#a3adb8"};
const MAXROWS=25;
// a proper, capitalised name for the image: the mineral or zone you searched for, as the game writes it
function imgName(){const q=S.q.trim();if(!q)return S.bestOnly?"Best zone for each mineral":"Luck caps by zone";const ql=q.toLowerCase();
  const exact=VIEW.mins.find(m=>m.n.toLowerCase()===ql);if(exact)return exact.n;if(VIEW.mins.length===1)return VIEW.mins[0].n;
  const zs=[...new Set([...VIEW.by.values()].flat().map(z=>z.r.loc))].filter(l=>l.toLowerCase().includes(ql));
  const bz=[...new Set(zs.map(baseLoc))];if(bz.length===1)return bz[0];
  return q.replace(/\b\w/g,ch=>ch.toUpperCase())}
$("toImg").onclick=()=>ptExportSave((S.q.trim()?imgName()+" luck caps":"Luck caps"),{toast,empty:"Nothing to save. Change the search or filters."});
window.ptOpenFor=(kind,name)=>{S.q=name;$("q").value=name;LIMIT=STEP;render()};
window.ptRefresh=()=>{};
render();

luckxWire(()=>render());
window.ptYouChanged=()=>window.ptRefresh();
