
const $=id=>document.getElementById(id);
let S={mb:"",luck:"",cap:"",mag:false,surge:false,night:false,min:"",zone:"",wmode:"",kg:"",sb:""};try{Object.assign(S,JSON.parse(localStorage.getItem("pmo-s")||"{}"))}catch(e){}
const youPush=ptYouLink(S,{mb:"mb",luck:"luck",cap:"cap",sb:"sb",mag:"mag"},()=>render());
const save=()=>{try{localStorage.setItem("pmo-s",JSON.stringify(S))}catch(e){}youPush()};
// the game's modifier weights; a modifier's base share is its weight ÷ the total (Treasured, Voidtorn, event ones etc. are 0 here)
const WEIGHT={Shiny:1,Pure:.8,Glowing:.5,Scorching:.25,Irradiated:.1,Iridescent:.02,Cosmic:.005,Mutated:.001,Lunar:.00025,Perfect:.0001};
const WSUM=Object.values(WEIGHT).reduce((a,b)=>a+b,0);
const BASE=Object.fromEntries(Object.entries(WEIGHT).map(([k,w])=>[k,w/WSUM*100]));
// what each modifier multiplies the sell price by (src/data/modInfo.js)
const PRICE=Object.fromEntries(P.modInfo.map(m=>[m[0],m[1]]));
const MUSE=Object.fromEntries(P.mods.map(m=>[m[0],m[1].join(", ")]));
// chance a mineral gets a normal modifier: ptAnyMod (shared), measured on 5.1M logged minerals; luck makes no difference
const anyMod=ptAnyMod;
const NAT_MOD=anyMod(926);
const MODW=[["Perfect",.0001],["Lunar",.00025],["Mutated",.001],["Cosmic",.005],["Iridescent",.02],["Irradiated",.1],["Scorching",.25],["Glowing",.5],["Pure",.8],["Shiny",1]];
// which modifier you get: rolled several times keeping the rarest (by the game's weights).
// Rolls = 17.49 x boost^0.838 + 0.49 per 1,000 luck (December update: boost counts more, luck far less; a rough guess from the old fit: boost x1.5, luck x0.25); 31% roll once, 13% at 17% strength, 56% at full strength.
// Fitted on ~1.7M logged minerals (boost 1.1x-16.6x, luck 5k-267k), event modifiers left out.
const MOD_MIX=[.313,.127,.559],MOD_PART=.172;
const modStrength=(mbx,luck)=>Math.max(1,17.49*Math.pow(Math.max(0,+mbx||0),.838)+0.49*Math.max(0,+luck||0)/1000);
function modShares(eff,night,luck){const list=MODW.filter(([k])=>night||k!=="Lunar");const tot=list.reduce((a,x)=>a+x[1],0);
  const f=N=>{let a=0;const o={};list.forEach(([k,w])=>{const p=w/tot;o[k]=Math.pow(1-a,N)-Math.pow(Math.max(0,1-a-p),N);a+=p});return o};
  const L=modStrength(eff/100,luck),parts=[f(1),f(Math.max(1,L*MOD_PART)),f(L)];const s={};
  list.forEach(([k])=>s[k]=100*(MOD_MIX[0]*parts[0][k]+MOD_MIX[1]*parts[1][k]+MOD_MIX[2]*parts[2][k]));return s}
function shares(eff){return modShares(eff,S.night,S.luck)}
const oneInP=p=>p<=0?"-":p>=.5?fmt(p*100,1)+"%":`~1 in ${fmt(Math.round(1/p),0)}`;
function calcAll(){const mb=Math.max(0,+S.mb||0);
  const effAny=mb*(S.surge?2:1),effWhich=Math.max(1,mb*(S.surge?2:1));
  return {mb,effAny,effWhich,q:anyMod(effAny),sh:shares(effWhich),n:panItems(S.cap)}}
const ORDER=["Perfect","Lunar","Mutated","Cosmic","Iridescent","Irradiated","Scorching","Glowing","Pure","Shiny"];
function render(){["mb","luck","cap"].forEach(k=>$(k).value=S[k]);["mag","surge","night"].forEach(k=>$(k).checked=!!S[k]);$("night2").checked=!!S.night;
  const {effAny,effWhich,q,sh,n}=calcAll();
  if(document.activeElement!==$("min"))$("min").value=S.min;$("wmode").value=S.wmode||"";["kg","sb"].forEach(k=>{if(document.activeElement!==$(k))$(k).value=S[k]});renderOne({q,sh});
  $("sum").innerHTML=`<div><span class="lab">Ores with a modifier</span><b>${fmt(q*100,1)}%</b><div class="bar"><i style="width:${q*100}%"></i></div></div>
    <div><span class="lab">Effective boost</span><b>${fmt(effAny,0)}</b><span class="hint">${fmt(effWhich,0)} for which modifier</span></div>
    <div><span class="lab">Perfect per pan</span><b>${oneInP(1-Math.pow(1-q*sh.Perfect/100,n))}</b><span class="hint">about ${fmt(n,1)} ores per pan</span></div>`;
  // which way each modifier goes if you get more Modifier Boost (compared at +25% boost)
  const more=modShares(Math.max(1,effWhich*1.25),S.night,S.luck);
  const trend=k=>{const a=sh[k]||0,b=more[k]||0;if(!(a>0))return "";
    const r=b/a,cls=r>1.01?"up":r<0.99?"dn":"fl";
    const pct=Math.round(Math.abs(r-1)*100);
    const why=cls==="up"?`More Modifier Boost makes ${k} more common (about +${pct}% at +25% boost), boost pushes the roll toward rarer modifiers`
      :cls==="dn"?`More Modifier Boost makes ${k} rarer (about −${pct}% at +25% boost), the rarer ones take its place`
      :`${k} barely changes with more Modifier Boost`;
    return `<span class="tr ${cls}" title="${esc(why)}" aria-label="${esc(why)}">${cls==="up"?"▲":cls==="dn"?"▼":"–"}</span>`};
  const order=ORDER;
  $("tbl").innerHTML=`<table class="o"><thead><tr><th>Modifier</th><th>Share of modified</th><th>Base share</th><th>Per ore</th><th>Per pan</th><th>Sell ×</th></tr></thead><tbody>${order.map(k=>{const on=k!=="Lunar"||S.night;const s=on?(sh[k]||0):0;const po=q*s/100;
    return `<tr class="${on?"":"off"}"><td><span class="mn"><b>${k}</b><span>${k==="Lunar"&&!S.night?"Night only":"Museum: "+esc(MUSE[k]||"")}</span></span></td><td data-l="Share">${on?fmt(s,s<0.1?4:2)+"%"+trend(k):"-"}</td><td data-l="Base">${fmt(BASE[k],4)}%</td><td data-l="Per ore">${on?oneInP(po):"-"}</td><td data-l="Per pan">${on?oneInP(1-Math.pow(1-po,n)):"-"}</td><td data-l="Sell">${PRICE[k]}×</td></tr>`}).join("")}</tbody></table>`}
// ---- one mineral: how many of it you'd pan per modifier, and how many pans that takes in a zone ----
const MINS=P.mins.filter(m=>(m.ch||[]).length).sort((a,b)=>a.n.localeCompare(b.n));
const curMin=()=>MINS.find(m=>m.n.toLowerCase()===String(S.min).trim().toLowerCase());
const AC=makeAC({inp:$("min"),items:MINS.map(m=>({n:m.n,tag:m.r,ic:m.ic,col:rc(m.r)})),cur:()=>{const m=curMin();return m?m.n:""},icon:()=>{const m=curMin();return m&&m.ic},pick:x=>{$("min").value=x.n;$("min").dispatchEvent(new Event("input"))}});
const nIn=p=>!(p>0)?"never":p>=.5?fmt(1/p,1):fmt(Math.round(1/p),0);
function renderOne(calc){const m=curMin(),zs=$("zone");
  if(!m){zs.innerHTML="";zs.disabled=true;$("oneOut").innerHTML=String(S.min).trim()?`<p class="hint">No mineral called "${esc(S.min)}".</p>`:"";return}
  const st=ptMineralStats(m.n,{luck:S.luck,cap:S.cap}),zl=(st?st.zones:[]).filter(z=>z.q>0).sort((a,b)=>b.q-a.q);
  if(!zl.length){zs.innerHTML="";zs.disabled=true;$("oneOut").innerHTML=`<p class="hint">${esc(m.n)} doesn't drop from panning, so there's nothing to work out here.</p>`;return}
  if(!zl.some(z=>z.z===S.zone))S.zone=zl[0].z;
  zs.disabled=false;zs.innerHTML=zl.map(z=>`<option value="${esc(z.z)}"${z.z===S.zone?" selected":""}>${esc(z.z)}, 1 in ${nIn(z.q)} minerals</option>`).join("");
  const z=zl.find(x=>x.z===S.zone),items=st.items,hasStats=+S.luck>0&&+S.cap>0;
  // weight: chance a mineral comes out at least this heavy (weight model, Size Boost, zone factor, Solar Magnifier)
  $("kgFld").hidden=S.wmode!=="kg";
  const sb=Math.max(0,+S.sb||0),unit=m.bw>0?m.bw*(1+sb/100)*zoneSize(z.z)*(S.mag?1.5:1):0;
  const target=S.wmode==="mus"?(m.mu&&m.mu.kg>0?m.mu.kg:0):S.wmode==="kg"?Math.max(0,+S.kg||0):0;
  let pw=1,wTxt="";
  if(S.wmode&&target>0){if(!(unit>0)){pw=0;wTxt=`${esc(m.n)} has no known base weight, so its size can't be worked out.`}
    else{pw=wtModel(Math.max(1,+S.cap||4000)).sf(target/unit);
      wTxt=`${pw>0?`1 in ${nIn(pw)}`:"No"} ${esc(m.n)} come${pw>0?"s":""} out at ${fmt(target,target<10?2:1)} kg or more${S.wmode==="mus"?" (museum max boost)":""} at ${fmt(sb,0)}% Size Boost${S.mag?" with the Solar Magnifier":""} in ${esc(z.z)} (×${zoneSize(z.z).toFixed(2)}).${pw>0?"":" That's past the heaviest roll: it needs more Size Boost."}${+S.cap>0?"":" Type your capacity above for a closer number."}`}}
  else if(S.wmode==="mus"&&!(m.mu&&m.mu.kg>0))wTxt=`${esc(m.n)} doesn't go in the museum, so there's no max-boost weight.`;
  const sized=S.wmode&&target>0,lab=sized?` at ${fmt(target,target<10?2:1)} kg+`:"";
  const {q,sh}=calc,rows=[["Any modifier",q]].concat(ORDER.filter(k=>k!=="Lunar"||S.night).map(k=>[k,q*(sh[k]||0)/100])).concat([["No modifier",1-q]]).map(([k,p])=>[k,p*pw]);
  const pans=p=>{const per=1-Math.pow(1-z.q*p,items);return per>0?1/per:Infinity};
  $("oneOut").innerHTML=`${wTxt?`<p class="wnote">${wTxt}</p>`:""}<div class="tw"><table class="o one"><thead><tr><th>${esc(m.n)}${lab} that is</th><th>Chance per ${esc(m.n)}</th><th>${esc(m.n)} per one</th><th>Pans per one</th></tr></thead><tbody>${rows.map(([k,p])=>`<tr class="${k==="Any modifier"||k==="No modifier"?"tot":""}"><td><b>${k}</b></td><td data-l="Chance">${p>0?oneInP(p):"never"}</td><td data-l="Per one">${nIn(p)}</td><td data-l="Pans">${p>0?fmt(pans(p),pans(p)<10?1:0):"never"}</td></tr>`).join("")}</tbody></table></div>
    <p class="hint">${esc(m.n)} is 1 in ${nIn(z.q)} minerals in ${esc(z.z)} at ${hasStats?`${fmt(+S.luck,0)} luck`:"no luck typed"}, and a pan holds about ${fmt(items,0)} minerals${+S.cap>0?"":" (type your capacity above)"}. Pans per one is how many pans it takes on average to get one ${esc(m.n)}${lab} with that modifier. Size and modifier are rolled separately, so their chances multiply.</p>`}
$("min").addEventListener("input",()=>{S.min=$("min").value;save();render()});
$("zone").addEventListener("change",()=>{S.zone=$("zone").value;save();render()});
$("wmode").addEventListener("change",()=>{S.wmode=$("wmode").value;save();render()});
["kg","sb"].forEach(k=>$(k).addEventListener("input",()=>{S[k]=$(k).value;save();render()}));
["mb","luck","cap"].forEach(k=>$(k).addEventListener("input",()=>{S[k]=$(k).value;save();render()}));
["mag","surge","night"].forEach(k=>$(k).addEventListener("change",()=>{S[k]=$(k).checked;save();render()}));
$("night2").addEventListener("change",()=>{S.night=$("night2").checked;save();render()});
$("fromCalc").onclick=async()=>{let t=null;try{t=await window.parent.ptGetTotals()}catch(e){}if(!t)return;S.mb=Math.round(t["Modifier Boost"]||0);S.luck=Math.round(t.Luck||0);S.cap=Math.round(t.Capacity)||S.cap;S.sb=Math.round(t["Size Boost"]||0)||S.sb;save();render()};
// ---- save the results as an image (just the numbers, no page controls) ----
function toast(t){const d=document.createElement("div");d.className="toast";d.setAttribute("role","status");d.textContent=t;document.body.appendChild(d);setTimeout(()=>d.remove(),2200)}
$("toImg").onclick=()=>ptExportSave(`Modifier odds ${fmt(Math.max(0,+S.mb||0),0)} boost`,{toast});
render();
