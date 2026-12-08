// Dredge builds: four builds for every Dredge Master request, with skips that recalculate them

const ORD=["Exotic","Mythic","Legendary","Epic","Rare","Uncommon","Common"];
const RC={Exotic:"#f17ad6",Mythic:"#f0687f",Legendary:"#f2b53a",Epic:"#b880ee",Rare:"#68a6f0",Uncommon:"#6cc46e",Common:"#a3adb8"};
const SHORT={A:["Slow requests","Max luck with totems, for anything over your time limit"],B:["High luck","No totems: Mythics and Legendaries under your limit"],C:["Commons to Rares","Second shovel with Excavating, luck capped"],D:["Epics","Capped luck, more capacity"]};
const PW=window.parent;
const ico=(kind,n)=>{let p="";try{p=PW.ptIcon(kind,n)}catch(e){}return p?`<img src="${p}" alt="">`:"<i></i>"};
const it=(kind,n,extra)=>`<div class="it">${ico(kind,n)}<span>${he(n)}${extra?` <em>${he(extra)}</em>`:""}</span></div>`;
const NAME={A:"A · Max luck + totems",B:"B · High luck",C:"C · Commons to Rares",D:"D · Capped-luck Epics"};
const USE={A:"Anything that would take longer than your limit without totems (mostly Exotics and Mythics). Totems on.",B:"Requests that want all your luck but finish under your time limit without totems.",C:"Commons, Uncommons and Rares. Second shovel with Excavating; never Lifespring Oasis. Luck barely matters: the cap does the work.",D:"Epics and the Legendaries that want a luck cap."};
const $=id=>document.getElementById(id);
const nf=(v,d=0)=>Number(v).toLocaleString("en-US",{maximumFractionDigits:d,minimumFractionDigits:d});
const he=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"})[c]);
const sm=()=>innerWidth<640;
const cn=v=>sm()&&v>=1000?nf(v/1000,v<1e4?1:0)+"k":nf(v);
const tm=m=>sm()?(m<1?nf(m*60)+"s":m<90?nf(m,m<10?1:0)+"m":nf(m/60,1)+"h"):m<1?nf(m*60)+" s":m<90?nf(m,m<10?1:0)+" min":nf(m/60,1)+" h";
let S={v:2,fb:"",th:15,show:["A","B","C","D"],q:"",x:"",rar:"",sort:"t",dir:-1,find:"",skip:D0.skip||[],data:null,thorough:false};
// nothing is filled in for you: older saves that had example quests, experience or skips start clean
try{const o=JSON.parse(localStorage.getItem("pt-dbuilds")||"{}");if(o.v!==2){delete o.q;delete o.x;delete o.skip;delete o.data}Object.assign(S,o,{v:2})}catch(e){}
const save=()=>{try{localStorage.setItem("pt-dbuilds",JSON.stringify(S))}catch(e){}};
const D=()=>S.data||D0;
const KEYS=()=>Object.keys(D().builds);
const dFlat=()=>3*(+S.q||0)+5*(+S.x||0)-(D().flat||0);
const luckOf=k=>D().builds[k].t.Luck+D().builds[k].M*dFlat();
function chance(L,lo,hi,sn,rb){const f=l=>Math.pow(1-lo,l)-Math.pow(1-hi,l);return (0.2891*f(1)+0.028*f(Math.max(1,0.04317*L))+0.1905*f(Math.max(1,0.40579*L))+0.4924*f(Math.max(1,1.74153*L)))/sn*rb}
function on(m,k){const [z,zt,cap,items,sec,lo,hi,sn,rb]=m[k];if(!z)return {k,z:"",cap:0,p:0,items,per:0,pans:Infinity,min:Infinity,sec};const L0=Math.max(1,luckOf(k)),L=cap>0&&cap<L0?cap*0.56:L0;const p=chance(L,lo,hi,sn,rb),per=p*items;return {k,z,cap,L,p,items,per,pans:m.N/per,min:m.N/per*sec/60,sec}}
// build A (totems) only when the best build without totems would take longer than your limit
function pick(m){const o=KEYS().filter(k=>k!=="A").map(k=>on(m,k)).sort((a,b)=>a.min-b.min)[0];const th=S.th===""||S.th==null?15:+S.th;return !o||!isFinite(o.min)||o.min>th?on(m,"A"):o}
function usedNames(){const set=new Set();Object.values(D().builds).forEach(b=>{[b.pan,b.shovel,b.trinket].concat(b.slots.map(s=>s&&s.n),b.runes,Object.values(b.mus).flat().map(x=>x.m)).forEach(n=>{if(n&&n!=="Any")set.add(n)})});return [...set].sort()}
function drawSkips(){const used=usedNames(),all=[...new Set(used.concat(S.skip))].sort();
  $("skips").innerHTML=all.map(n=>`<button type="button" class="chip${S.skip.includes(n)?" sk":""}" data-n="${he(n)}" aria-pressed="${S.skip.includes(n)}">${he(n)}</button>`).join("");
  $("allNames").innerHTML=(D0.names||[]).map(n=>`<option value="${he(n)}">`).join("");
  const dirty=JSON.stringify([...S.skip].sort())!==JSON.stringify([...(D().skip||[])].sort());
  $("status").textContent=dirty?"Skips changed: recalculate to update the builds.":(S.data?"Recalculated with your skips.":"")}
function drawBsel(){$("bsel").innerHTML=KEYS().map(k=>`<button type="button" class="bopt" data-b="${k}" aria-pressed="${S.show.includes(k)}"><span class="bk">${k}</span><span><b>${SHORT[k]?SHORT[k][0]:k}</b><span class="d">${SHORT[k]?SHORT[k][1]:""}</span></span></button>`).join("")}
// lay out a group of slots (rings, runes, one museum rarity) in its usual number of rows, putting the same thing in the same row wherever it fits
function alignRows(ks,lists,key,N){
  N=Math.max(N||0,...ks.map(k=>lists[k].filter(Boolean).length));
  const grid=Array.from({length:N},()=>ks.map(()=>null));
  const left=ks.map(k=>lists[k].filter(Boolean).slice());
  // things more builds share go first; each copy goes in the first row that's free in every build that has one left
  const cnt=new Map();left.forEach(L=>new Set(L.map(key)).forEach(n=>cnt.set(n,(cnt.get(n)||0)+1)));
  const shared=[...cnt].filter(([,c])=>c>1).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).map(([n])=>n);
  for(const n of shared){
    for(;;){const js=ks.map((_,j)=>j).filter(j=>left[j].some(x=>key(x)===n));if(js.length<2)break;
      const r=grid.findIndex(row=>js.every(j=>row[j]===null));if(r<0)break;
      js.forEach(j=>{const i=left[j].findIndex(x=>key(x)===n);grid[r][j]=left[j][i];left[j].splice(i,1)})}
  }
  left.forEach((L,j)=>L.forEach(x=>{const r=grid.findIndex(row=>row[j]===null);grid[r][j]=x}));
  return grid;
}
function drawBuilds(){
  const ks=KEYS().filter(k=>S.show.includes(k)),B=k=>D().builds[k];
  const MS={Exotic:1,Mythic:2,Legendary:3,Epic:3,Rare:3,Uncommon:3,Common:3};
  const rows=[["head","",j=>{const k=ks[j];return `<div class="bh"><span class="bk">${k}</span> <b>${SHORT[k]?SHORT[k][0]:k}</b></div><div class="use">${USE[k]||""}</div>`}]];
  const st=(l,f)=>rows.push(["stat",l,j=>f(ks[j])]);
  st("Luck",k=>nf(luckOf(k)));st("Capacity",k=>nf(B(k).t.Capacity));st("Dig strength",k=>nf(B(k).t["Dig Strength"]));st("Shake strength",k=>nf(B(k).t["Shake Strength"]));
  st("Dig speed",k=>nf(B(k).t["Dig Speed"])+"%");st("Shake speed",k=>nf(B(k).t["Shake Speed"])+"%");st("Digs / shakes",k=>`${nf(B(k).digs,1)} / ${B(k).shakes}`);st("Per pan",k=>nf(B(k).sec,2)+" s");
  rows.push(["sec","Tools"]);
  rows.push(["item","Pan",j=>{const b=B(ks[j]);return it("Pan",b.pan,b.panEn||"no enchant")}]);
  rows.push(["item","Shovel",j=>{const b=B(ks[j]);return it("Shovel",b.shovel,b.shEn||"no enchant")}]);
  rows.push(["item","Trinket",j=>{const b=B(ks[j]);return b.trinket?it("Trinket",b.trinket):"-"}]);
  rows.push(["sec","Equipment"]);
  rows.push(["item","Necklace",j=>{const x=B(ks[j]).slots[0];return x?it("Equipment",x.n,x.m):"-"}]);
  rows.push(["item","Charm",j=>{const x=B(ks[j]).slots[1];return x?it("Equipment",x.n,x.m):"-"}]);
  const grp=(label,lists,key,draw,N)=>{const R=alignRows(ks,lists,key,N);R.forEach((row,i)=>rows.push(["item",i===0?label:"",j=>row[j]?draw(row[j]):"-"]))};
  const lists={};ks.forEach(k=>lists[k]=B(k).slots.slice(2));
  grp("Rings",lists,x=>x.n,x=>it("Equipment",x.n,x.m),8);
  rows.push(["sec","Runes"]);
  const rl={};ks.forEach(k=>rl[k]=B(k).runes.slice());
  grp("Runes",rl,x=>x,x=>it("Rune",x),5);
  // one museum for A and B, one for C and D: shown once across both columns, with backups
  rows.push(["sec","Museum"]);
  const mg=[];ks.forEach((k,j)=>{const pair=k==="A"||k==="B"?"AB":"CD";const last=mg[mg.length-1];if(last&&last.pair===pair)last.span++;else mg.push({pair,k,j,span:1})});
  const MU=D().museums||{};
  const cell=(g,r,i)=>{const x=(B(g.k).mus[r]||[])[i];const bk=((MU[g.pair]||{}).bk||{})[r];const b=bk&&bk[i];
    const main=x&&x.m!=="Any"?it("Mineral",x.m,x.u):`<div class="it"><i></i><span class="muted">Leave empty</span></div>`;
    const sub=[];if(b){if(b.mod&&x&&x.m!=="Any")sub.push(`Backup modifier: ${he(b.mod)}${b.modLoss>0.05?` (${nf(b.modLoss,1)}% slower)`:" (same)"}`);
      if(b.alt)sub.push(`Backup: ${he(b.alt.m)} ${he(b.alt.u)}${b.altLoss>0.05?` (${nf(b.altLoss,1)}% slower)`:" (same)"}`);
      if(x&&x.m==="Any"&&b.alt&&b.altLoss>0.05)sub.push("Filling it pushes a pan over a dig or shake");}
    return `<td colspan="${g.span}" class="mus">${main}${sub.length?`<div class="bku">${sub.join("<br>")}</div>`:""}</td>`};
  ORD.forEach(r=>{for(let i=0;i<MS[r];i++)rows.push(["raw",i===0?r:"",()=>mg.map(g=>cell(g,r,i)).join("")])});
  if(ks.length>1&&mg.some(g=>g.span>1))rows.push(["note","",()=>`<td colspan="${ks.length}" class="hint">A and B share one museum, C and D share another.</td>`]);
  rows.push(["sec","Boosts"]);
  rows.push(["item","Totems",j=>ks[j]==="A"?"Luck, Strength, Luminant":"None"]);
  rows.push(["item","Potions",()=>"Every money potion"]);
  $("builds").innerHTML=`<div class="tw"><table class="bt" style="min-width:${(sm()?84:120)+ks.length*(sm()?190:230)}px"><colgroup><col style="width:${sm()?84:120}px">${ks.map(()=>"<col>").join("")}</colgroup><tbody>`+
    rows.map(([t,l,f])=>t==="sec"?`<tr class="sec"><th colspan="${ks.length+1}">${l}</th></tr>`:(t==="raw"||t==="note")?`<tr class="${t==="raw"?"item":"note"}"><th>${he(l)}</th>${f()}</tr>`:`<tr class="${t}"><th>${he(l)}</th>${ks.map((k,j)=>`<td>${f(j)}</td>`).join("")}</tr>`).join("")+
    `</tbody></table></div><p class="hint">All gear 6★ at 100%. The same ring or rune sits in the same row wherever it fits. Digs are an average where Critical runes give some digs 2× strength.</p>`;
}
function drawTable(){
  const rows=D().mins.map(m=>Object.assign({m},pick(m))).filter(x=>(S.fb?x.k===S.fb:S.show.includes(x.k))&&(!S.rar||x.m.r===S.rar)&&(!S.find||(x.m.n+" "+x.z).toLowerCase().includes(S.find.toLowerCase())));
  const key={n:x=>x.m.n,r:x=>ORD.indexOf(x.m.r),b:x=>x.k,z:x=>x.z,c:x=>x.cap,p:x=>x.per,pm:x=>1/x.per,pa:x=>x.pans,t:x=>x.min}[S.sort]||(x=>x.min);
  rows.sort((a,b)=>{const u=key(a),v=key(b);return (u<v?-1:u>v?1:0)*S.dir});
  const th=(k,l,c="",sh)=>`<th data-s="${k}" class="${c} w-${k}">${sh?`<span class="hl">${l}</span><span class="hs">${sh}</span>`:l}${S.sort===k?(S.dir>0?" ▲":" ▼"):""}</th>`;
  $("tbl").innerHTML=`<thead><tr>${th("n","Mineral")}${th("r","Rarity","hide-sm")}${th("b","Build","","B")}${th("z","Zone")}${th("c","Luck cap","r","Cap")}${th("p","Found per pan","r hide-sm")}${th("pm","Pans per mineral","r hide-xs")}${th("pa","Pans","r")}${th("t","Time","r")}</tr></thead><tbody>`+
  rows.map(x=>`<tr><td><div class="mn">${ico("Mineral",x.m.n)}<span>${he(x.m.n)}<small>×${nf(x.m.N)}</small></span></div></td><td class="hide-sm">${x.m.r}</td><td><span class="bk">${x.k}</span></td><td>${he(x.z)}</td><td class="r">${x.cap?cn(x.cap):"-"}</td><td class="r hide-sm">${x.per<0.01?x.per.toExponential(2):nf(x.per,2)}</td><td class="r hide-xs">${nf(1/x.per,1/x.per<10?2:0)}</td><td class="r">${cn(x.pans)}</td><td class="r">${tm(x.min)}</td></tr>`).join("")+"</tbody>";
  const by={},n={};KEYS().forEach(k=>{by[k]=0;n[k]=0});D().mins.map(pick).forEach(x=>{by[x.k]+=x.min;n[x.k]++});
  $("out").innerHTML=`Flat luck from these: <b>${nf(3*(+S.q||0)+5*(+S.x||0))}</b> · Every request once: <b>${tm(Object.values(by).reduce((a,b)=>a+b,0))}</b> (${KEYS().map(k=>`${k} ${tm(by[k])} for ${n[k]}`).join(", ")})`;
  $("how").textContent=D().log?("How each build was found: "+D().log.map(l=>`${l.k} by the ${l.how}`).join(", ")+"."):"";
}
function drawFb(){$("fb").innerHTML=`<span class="lab">Build</span>`+[""].concat(KEYS()).map(k=>`<button type="button" class="chip" data-fb="${k}" aria-pressed="${S.fb===k}">${k?`${k} · ${SHORT[k]?SHORT[k][0]:""}`:"All shown"}</button>`).join("")}
function drawRar(){$("rar").innerHTML=[""].concat(ORD).map(r=>`<button type="button" class="chip" data-r="${r}" aria-pressed="${S.rar===r}">${r||"All"}</button>`).join("")}
function all(){if(!S.show||!S.show.length)S.show=KEYS().slice();drawBsel();drawSkips();drawBuilds();drawTable()}
// ---- recalculating: the toolkit runs hidden in this page; nothing it does is saved ----
function shim(W,mem){try{const P=W.Storage.prototype;if(P.__dm)return;const g=P.getItem,r=P.removeItem;P.getItem=function(k){return k in mem?mem[k]:g.call(this,k)};P.setItem=function(k,v){mem[k]=String(v)};P.removeItem=function(k){mem[k]=null};P.__dm=1}catch(e){}}
function shimAll(W,mem){shim(W,mem);try{[...W.document.querySelectorAll("iframe")].forEach(f=>{try{shimAll(f.contentWindow,mem)}catch(e){}})}catch(e){}}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function engine(){
  const mem={};const ifr=document.createElement("iframe");ifr.style.cssText="position:fixed;left:-20000px;top:0;width:1280px;height:900px;border:0";ifr.setAttribute("aria-hidden","true");
  ifr.src=PW.location.href.split("#")[0]+"#dredgebuilds";document.body.appendChild(ifr);
  await new Promise(r=>ifr.addEventListener("load",r,{once:true}));
  const W=ifr.contentWindow;shimAll(W,mem);
  W.show("bestbuild");
  let bb=null;for(let i=0;i<200&&!bb;i++){await wait(100);shimAll(W,mem);for(const f of W.document.querySelectorAll("iframe")){try{const w=f.contentWindow;if(w.document.documentElement.dataset.tool==="bestbuild"&&w.document.readyState==="complete"&&w.goalFns){bb=w;break}}catch(e){}}}
  if(!bb)throw new Error("The toolkit didn't load");
  const keep=setInterval(()=>shimAll(W,mem),50);
  // open the hidden My setup frame now and cover it too, before anything changes in it
  try{await W.ptCalcWin()}catch(e){}
  shimAll(W,mem);
  bb.eval(HARNESS);
  return {bb,done:()=>{clearInterval(keep);ifr.remove()}};
}
async function recalc(){
  const btn=$("recalc");btn.disabled=true;$("status").textContent="Loading the toolkit…";
  let E=null;
  try{E=await engine();const H=E.bb.H;
    await H.setup({dredge:+S.q||0,xp:+S.x||0,fresh:true});
    const r=await H.runAll({skip:S.skip.slice(),thorough:!!S.thorough,restarts:6,iters:20000,say:t=>{$("status").textContent=t+"…"}});
    r.skip=S.skip.slice();r.flat=3*(+S.q||0)+5*(+S.x||0);r.names=D0.names;
    // the quick luck adjustment is relative to the inputs the builds were made at
    S.data=JSON.parse(JSON.stringify(r));save();all();$("status").textContent="Done.";
  }catch(e){$("status").textContent="Couldn't recalculate: "+e.message}
  finally{if(E)E.done();btn.disabled=false}
}
$("th").value=S.th;$("th").addEventListener("input",()=>{S.th=$("th").value;save();drawTable()});
$("q").value=S.q;$("x").value=S.x;$("find").value=S.find;$("thorough").checked=!!S.thorough;
$("q").addEventListener("input",()=>{S.q=$("q").value;save();drawBuilds();drawTable()});
$("x").addEventListener("input",()=>{S.x=$("x").value;save();drawBuilds();drawTable()});
$("find").addEventListener("input",()=>{S.find=$("find").value;save();drawTable()});
$("thorough").addEventListener("change",()=>{S.thorough=$("thorough").checked;save()});
$("skips").addEventListener("click",e=>{const b=e.target.closest("[data-n]");if(!b)return;const n=b.dataset.n;S.skip=S.skip.includes(n)?S.skip.filter(x=>x!==n):S.skip.concat([n]);save();drawSkips()});
$("addSkip").addEventListener("change",()=>{const n=$("addSkip").value.trim();if(n&&!S.skip.includes(n)){S.skip.push(n);save();drawSkips()}$("addSkip").value=""});
$("recalc").addEventListener("click",recalc);
$("bsel").addEventListener("click",e=>{const b=e.target.closest("[data-b]");if(!b)return;const k=b.dataset.b;let n=S.show.includes(k)?S.show.filter(x=>x!==k):S.show.concat([k]);if(!n.length)n=[k];S.show=KEYS().filter(x=>n.includes(x));save();drawBsel();drawBuilds();drawTable()});
$("rar").addEventListener("click",e=>{const b=e.target.closest("[data-r]");if(!b)return;S.rar=b.dataset.r;save();drawRar();drawTable()});
$("tbl").addEventListener("click",e=>{const t=e.target.closest("[data-s]");if(!t)return;if(S.sort===t.dataset.s)S.dir*=-1;else{S.sort=t.dataset.s;S.dir=t.dataset.s==="n"||t.dataset.s==="z"?1:-1}save();drawTable()});
drawRar();drawFb();all();
$("fb").addEventListener("click",e=>{const b=e.target.closest("[data-fb]");if(!b)return;S.fb=b.dataset.fb;save();drawFb();drawTable()});
let lw=innerWidth;addEventListener('resize',()=>{if((lw<640)!==(innerWidth<640)){lw=innerWidth;drawTable();drawBuilds()}});
