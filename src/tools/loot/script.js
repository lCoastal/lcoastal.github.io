
// Treasure chests and Excavations: two pages that share this file; the toolkit's tab strip switches between them
const $=id=>document.getElementById(id);
const EX=P.excav||{list:[],exp:[]};
const ORD=ptRegions();
const PAGE={
  chest:{t:"Treasure chests",l:"What every treasure chest and tomb chest can give, and how likely each reward is.",ph:"Search a reward or place, e.g. Diamond Catalyst…",one:"chest",
    how:["<b>Each reward</b> is the chance for one reward out of the chest: its weight divided by all the weights in that chest.","<b>Per chest</b> is the chance to get at least one, using the chest's average number of rewards and counting every reward as its own roll.","Minerals come from the same area as the chest. Which one you get follows that area's own drop rates, which the Locations page has."]},
  exc:{t:"Excavations",l:"Cost, time and rewards of every excavation, and how likely each reward is.",ph:"Search a reward or site, e.g. Diamond Catalyst or Site D…",one:"excavation",
    how:["<b>Each reward</b> is the chance for one reward out of the excavation: its weight divided by all the weights in it.","<b>Per run</b> is the chance to get at least one, using the average number of rewards and counting every reward as its own roll.","The start cost is paid every time. The unlock cost is separate."]}};
const money=v=>{for(const [x,s] of [[1e12,"T"],[1e9,"B"],[1e6,"M"]])if(v>=x)return "$"+fmt(v/x,2)+s;return "$"+fmt(v,0)};
// small chances keep 2 significant digits, so 0.029% doesn't turn into 0%
const pct=p=>{const v=p*100;return v>=99.95?"99.9%+":(v>=10?v.toFixed(1):v>=1?v.toFixed(2):String(+v.toPrecision(2)))+"%"};
// a blueprint shows the blueprint picture in front and the equipment it makes after its name
const bpEq=n=>{const b=n.replace(/ Blueprint$/,"");if(b===n)return "";const e=P.equip.find(x=>x.n===b);return e?P.eimg[e.img]||"":""};
const ic=n=>{if(/ Blueprint$/.test(n))return ptBkIC("Relic","Blueprint");
  const m=MIN[n.toLowerCase()];return m?m.ic:ptBkIC("Relic",n)||ptBkIC("Consumable",n)};
const lnk=n=>`<span class="lk" data-location="${esc(n)}">${esc(n)}</span>`;
const depName=d=>d==="Rubble Creek"?"Rubble Creek Sands":d;
const POOLS={
  chest:(P.chests||[]).map(c=>({n:c.chest==="Treasure"?depName(c.place):c.chest.startsWith("Cache")||c.chest==="Sarcophagus"?c.chest:c.chest+" chest",g:c.place,dep:depName(c.dep),rw:c.rw,r:c.r,sf:c.sf,pn:c.pn,pity:c.pity,tomb:c.chest!=="Treasure"}))
    .map(c=>({...c,i:(P.locs||[]).findIndex(l=>l.n===c.dep)})).sort((a,b)=>a.i-b.i||a.rw[0]-b.rw[0]),
  exc:EX.list.map(e=>({...e,dep:e.geo,g:"Excavation Site "+e.site}))};
Object.values(POOLS).flat().forEach(p=>{const tw=p.r.reduce((s,x)=>s+x[1],0),n=(p.rw[0]+p.rw[1])/2;
  p.rows=p.r.map(([k,w])=>({k,p:w/tw,pc:1-Math.pow(1-w/tw,n)})).sort((a,b)=>b.p-a.p)});
const label=(p,k)=>k==="RandomOre"?`Mineral from ${p.dep}`:k==="Geode"?`Geode from ${p.dep}`:k;
let tab="chest";try{tab=localStorage.getItem("pl-loottab")==="exc"?"exc":"chest"}catch(e){}
const card=(p,q)=>{
  const facts=tab==="exc"
    ?[["Takes",p.secs/3600+" hours"],["Unlock",money(p.unlock)],["Start",money(p.start)],["Rewards",p.rw.join("–")],["Geodes from",lnk(p.geo),1]]
    :[["Rewards",p.rw.join("–")],p.tomb?["Minerals from",lnk(p.dep),1]:null,p.sf?["Scarab Fragment",String(+(p.sf*100).toFixed(2))+"%, rolled separately"]:null].filter(Boolean);
  const pic=tab==="chest"&&!p.tomb?ptBkIC("Relic","Treasure Chest"):"";
  return `<section class="card pool"><h2>${pic?`<img src="${pic}" alt="" width="40" height="40">`:""}${tab==="exc"?esc(p.g)+": ":""}${esc(p.n)}</h2>
  <dl class="pf">${facts.map(([k,v,h])=>`<div><dt>${k}</dt><dd>${h?v:esc(v)}</dd></div>`).join("")}</dl>
  <table><thead><tr><th>Reward</th><th>Each reward</th><th>Per ${tab==="exc"?"run":"chest"}</th></tr></thead><tbody>${p.rows.map(x=>{const s=ic(x.k),t=label(p,x.k),eq=bpEq(x.k);
    return `<tr${q&&t.toLowerCase().includes(q)?' class="hit"':""}><td><span class="nm">${s?`<img src="${s}" alt="" width="24" height="24" loading="lazy">`:'<i class="no"></i>'}<span>${esc(t)}</span>${eq?`<img class="eq" src="${eq}" alt="" title="${esc(x.k.replace(/ Blueprint$/,""))}" width="30" height="30" loading="lazy">`:""}</span></td><td>${pct(x.p)}</td><td>${pct(x.pc)}</td></tr>`}).join("")}</tbody></table>
  ${p.pity?`<p class="hint">After ${p.pity} opens without one, you're guaranteed one of these: ${p.pn.map(esc).join(", ")}.</p>`:""}${p.pn?`<p class="hint">Prefers tomb blueprints you don't have yet.</p>`:""}</section>`};
function draw(){const q=$("q").value.trim().toLowerCase(),A=POOLS[tab];
  const hits=p=>[...p.rows.filter(x=>label(p,x.k).toLowerCase().includes(q)),...(p.sf&&"scarab fragment".includes(q)?[{pc:p.sf}]:[])];
  let L=A;
  if(q){const top=p=>Math.max(0,...hits(p).map(x=>x.pc));
    L=A.filter(p=>hits(p).length||(p.n+" "+(p.g||"")+" "+p.dep).toLowerCase().includes(q));
    if(L.some(p=>hits(p).length))L=[...L].sort((a,b)=>top(b)-top(a))}
  $("cnt").hidden=!q||!L.length;$("cnt").textContent=q?(L.length?`${L.length} ${PAGE[tab].one}${L.length===1?"":"s"}${L.length>1&&L.some(p=>hits(p).length)?", best chance first":""}`:""):"";
  $("pools").innerHTML=L.map(p=>card(p,q)).join("")||'<div class="empty">Nothing matches.</div>'}
function setTab(t){tab=t==="exc"?"exc":"chest";const g=PAGE[tab];$("ttl").textContent=document.title=g.t;$("lede").textContent=g.l;$("q").placeholder=g.ph;$("how").innerHTML=g.how.map(x=>`<li>${x}</li>`).join("");$("xpCard").hidden=tab!=="exc";
  try{localStorage.setItem("pl-loottab",tab)}catch(e){}try{window.parent.ptSubChanged&&window.parent.ptSubChanged("loot",tab)}catch(e){}draw()}
window.ptOpenTab=t=>{$("q").value="";setTab(t)};
// "exc|Lost City": open that page with the search filled in
window.ptFind=k=>{const i=k.indexOf("|");$("q").value=k.slice(i+1);setTab(k.slice(0,i))};
$("q").oninput=draw;
$("xp").textContent=EX.exp.map(x=>fmt(x,0)).join(", ");
setTab(tab);
