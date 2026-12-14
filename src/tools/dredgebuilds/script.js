// Dredge builds: four builds for every Dredge Master request, worked out from your skips when you calculate them

const ORD=["Exotic","Mythic","Legendary","Epic","Rare","Uncommon","Common"];
const RC={Exotic:"#f17ad6",Mythic:"#f0687f",Legendary:"#f2b53a",Epic:"#b880ee",Rare:"#68a6f0",Uncommon:"#6cc46e",Common:"#a3adb8"};
// four builds; build 4 is used with two shovels (D and E in the data)
const BUILDS={"1":["A"],"2":["B"],"3":["C"],"4":["D","E"]};
const BN={"1":["Uncapped luck, with totems","No luck cap, totems on, and one dig fills the pan. Only for requests over your time limit."],
  "2":["Uncapped luck, no totems","No luck cap and no totems. For everything that doesn't want a luck cap."],
  "3":["100k luck cap","Over 100k luck, everything else in capacity and speed. For requests that want a 50k or 100k luck cap, and Legendaries that go quicker with more minerals a pan."],
  "4":["25k luck cap","Over 25k luck, everything else in capacity and speed. For luck caps of 25k and less. Commons to Rares on a second shovel with Excavating (never Lifespring Oasis), Epics on the enchanted shovel."]};
// what a build has to do, for backups that would break it
const BRK={"1":"more than one dig","3":"luck under 100k","4":"luck under 25k"};
const SHORT={"1":"Couldn't fill the pan in one dig with what's left.","3":"Couldn't reach 100k luck with what's left, so the cap is lower.","4":"Couldn't reach 25k luck with what's left, so the cap is lower."};
const BOF=k=>Object.keys(BUILDS).find(b=>BUILDS[b].includes(k));
const BKEYS=()=>Object.keys(BUILDS);
const PW=window.parent;
const ico=(kind,n)=>{let p="";try{p=PW.ptIcon(kind,n)}catch(e){}return p?`<img src="${p}" alt="">`:"<i></i>"};
const it=(kind,n,extra)=>`<div class="it">${ico(kind,n)}<span>${he(n)}${extra?` <em>${he(extra)}</em>`:""}</span></div>`;
const $=id=>document.getElementById(id);
const nf=(v,d=0)=>Number(v).toLocaleString("en-US",{maximumFractionDigits:d,minimumFractionDigits:d});
const he=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"})[c]);
const sm=()=>innerWidth<640;
const cn=v=>sm()&&v>=1000?nf(v/1000,v<1e4?1:0)+"k":nf(v);
const tm=m=>sm()?(m<1?nf(m*60)+"s":m<90?nf(m,m<10?1:0)+"m":nf(m/60,1)+"h"):m<1?nf(m*60)+" s":m<90?nf(m,m<10?1:0)+" min":nf(m/60,1)+" h";
let S={v:4,fb:"",th:15,show:["1","2","3","4"],q:"",x:"",rar:"",sort:"t",dir:-1,find:"",skip:D0.skip||[],data:null,thorough:false,lim:false};
// nothing is filled in for you: older saves that had example quests, experience or skips start clean
try{const o=JSON.parse(localStorage.getItem("pt-dbuilds")||"{}");if(![2,3,4].includes(o.v)){delete o.q;delete o.x;delete o.skip}if(o.v!==4){delete o.data;delete o.show;delete o.fb;delete o.dur}Object.assign(S,o,{v:4})}catch(e){}
const save=()=>{try{const o=Object.assign({},S);delete o.data;localStorage.setItem("pt-dbuilds",JSON.stringify(o))}catch(e){}};
// builds only exist once you calculate them, and only until the page is reloaded
let DATA=null;delete S.data;
const D=()=>DATA;
const KEYS=()=>Object.keys(D().builds);
const dFlat=()=>3*(+S.q||0)+5*(+S.x||0)-(D().flat||0);
const luckOf=k=>D().builds[k].t.Luck+D().builds[k].M*dFlat();
function chance(L,lo,hi,sn,rb){const f=l=>Math.pow(1-lo,l)-Math.pow(1-hi,l);return (0.2891*f(1)+0.028*f(Math.max(1,0.04317*L))+0.1905*f(Math.max(1,0.40579*L))+0.4924*f(Math.max(1,1.74153*L)))/sn*rb}
function on(m,k){const [z,zt,cap,items,sec,lo,hi,sn,rb]=m[k];if(!z)return {k,z:"",cap:0,p:0,items,per:0,pans:Infinity,min:Infinity,sec};const L0=Math.max(1,luckOf(k)),L=cap>0&&cap<L0?cap*0.56:L0;const p=chance(L,lo,hi,sn,rb),per=p*items;return {k,z,cap,L,p,items,per,pans:m.N/per,min:m.N/per*sec/60,sec}}
// build A (totems) only when the best build without totems would take longer than your limit
// near ties go to the build made for that request, so the table matches what each build is for
function pick(m){const L=KEYS().filter(k=>k!=="A").map(k=>on(m,k)).sort((a,b)=>a.min-b.min),own=L.find(x=>x.k===m.g),o=own&&isFinite(own.min)&&own.min<=L[0].min*1.05?own:L[0];const th=S.th===""||S.th==null?15:+S.th;return !o||!isFinite(o.min)||o.min>th?on(m,"A"):o}
function usedNames(){const set=new Set(D0.used);Object.values(DATA?DATA.builds:{}).forEach(b=>{[b.pan,b.panEn,b.shovel,b.shEn,b.trinket].concat(b.slots.map(s=>s&&s.n),b.runes,Object.values(b.mus).flat().map(x=>x.m)).forEach(n=>{if(n&&n!=="Any")set.add(n)})});return [...set].sort()}
// everything that can be skipped (the "Skip something else" list); saved skips that don't exist are dropped
let NAMES=[];
{const real=new Set((D0.names||[]).concat(P.equip.map(x=>x.n),P.gear.pans.map(x=>x.name),P.gear.shovels.map(x=>x.name),P.mins.map(x=>x.n),((P.x2||{}).trinkets||[]).map(x=>x.n),((P.x2||{}).runes||[]).map(x=>x.n)));S.skip=[...new Set(Array.isArray(S.skip)?S.skip:[])].filter(n=>real.has(n))}
function drawSkips(){const used=usedNames(),all=[...new Set(used.concat(S.skip))].sort();
  $("skips").innerHTML=all.map(n=>`<button type="button" class="chip${S.skip.includes(n)?" sk":""}" data-n="${he(n)}" aria-pressed="${S.skip.includes(n)}">${he(n)}</button>`).join("");
  $("allNames").innerHTML=(NAMES=[...new Set((D0.names||[]).concat(S.lim?P.equip.concat(P.gear.pans.map(x=>({n:x.name})),P.gear.shovels.map(x=>({n:x.name})),P.mins.filter(x=>x.mu),(P.x2||{}).trinkets||[]).map(x=>x.n):[]))].sort()).map(n=>`<option value="${he(n)}">`).join("");
  const dirty=DATA&&(JSON.stringify([...S.skip].sort())!==JSON.stringify([...(DATA.skip||[])].sort())||!!S.lim!==!!DATA.lim||(+ptInv.prog().rings||8)!==DATA.rings);
  $("status").textContent=!DATA?"":dirty?"Choices changed: calculate again to update the builds.":"";
  const sb=$("stale");if(sb)sb.hidden=!dirty}
function drawBsel(){$("bsel").innerHTML=BKEYS().map(k=>`<button type="button" class="bopt" data-b="${k}" aria-pressed="${S.show.includes(k)}"><span class="bk">${k}</span><span><b>${BN[k][0]}</b><span class="d">${BN[k][1]}</span></span></button>`).join("")}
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
// the order to show each build's minerals of one rarity in, so the same mineral is in the same row in as many builds as possible.
// Every order is tried (at most 3 displays a rarity) and no rows are added; without anything to line up they stay as they are
function alignMus(ks,get,N){
  const perms=n=>n<1?[[]]:perms(n-1).flatMap(p=>Array.from({length:n},(_,i)=>[...p.slice(0,i),n-1,...p.slice(i)])).sort((a,b)=>a<b?-1:a>b?1:0);
  const PS=perms(N),same=(a,b)=>a&&b&&a.m!=="Any"&&a.m===b.m?(a.u===b.u?101:100):0;
  let best=null,bs=-1;
  const go=(j,o,sc)=>{if(j===ks.length){if(sc>bs){bs=sc;best=o}return}
    for(const p of j?PS:PS.slice(0,1)){let add=0;for(let h=0;h<j;h++)for(let r=0;r<N;r++)add+=same(get(ks[h],o[h][r]),get(ks[j],p[r]));go(j+1,[...o,p],sc+add)}};
  go(0,[],0);return best;
}
// why a piece was picked: how much slower the best swap is, and what would change
function whyTxt(w){if(!w||!w.alt)return "";
  const pl=(n,w)=>`${n} ${w}${n===1?"":"s"}`;
  const one=v=>{const p=[];const t=[];
    if(v.dd>=0.3)t.push(pl(+v.dd.toFixed(1),"fewer dig"));else if(v.dd<=-0.3)t.push(pl(+(-v.dd).toFixed(1),"more dig"));
    if(v.ds>0)t.push(pl(v.ds,"fewer shake"));else if(v.ds<0)t.push(pl(-v.ds,"more shake"));
    if(t.length)p.push(t.join(" and ")+" a pan");
    if(Math.abs(v.L)>=0.5)p.push(`${v.L>0?"+":"−"}${nf(Math.abs(v.L),1)}% luck`);
    const it=v.it!=null?v.it:v.C;if(Math.abs(it)>=0.5)p.push(`${it>0?"+":"−"}${nf(Math.abs(it),1)}% minerals a pan`);
    if(v.sp!=null&&Math.abs(v.sp)>=1)p.push(`pans ${nf(Math.abs(v.sp))}% ${v.sp>0?"quicker":"slower"}`);
    if(v.T)p.push(`${v.T>0?"+":"−"}${nf(Math.abs(v.T))} toughness`);
    return p.join(", ")};
  // the first way the build is used leads; the other is only mentioned when its digs or shakes differ
  const taps=v=>{const t=[];if(v.dd>=0.3)t.push(pl(+v.dd.toFixed(1),"fewer dig"));else if(v.dd<=-0.3)t.push(pl(+(-v.dd).toFixed(1),"more dig"));if(v.ds>0)t.push(pl(v.ds,"fewer shake"));else if(v.ds<0)t.push(pl(-v.ds,"more shake"));return t.length?t.join(" and ")+" a pan":"same digs and shakes"};
  let body=one(w.v[0]);if(w.v[1]&&taps(w.v[1])!==taps(w.v[0]))body=(body?`${w.v[0].lab}: ${body}; `:"")+`${w.v[1].lab}: ${taps(w.v[1])}`;
  return body}
// backup lines under a piece: the best swap (and the next best mutation), plus why this beats the backup
const pct=(l,brk)=>[brk,l>0.05?nf(l,1)+"% slower":l<-0.05?nf(-l,1)+"% faster":brk?"same speed":"same"].filter(Boolean).join(", ");
// S.bk off: no backups, no reasons, no notes, so the builds take far less room
const bkOn=()=>S.bk!==false;
function bkDiv(w,o){if(!bkOn())return "";o=o||{};const L=[],lab=o.lab||"Backup";
  if(w&&w.alt){const alt=he(w.alt)+(w.altM&&w.altM!=="None"?" "+he(w.altM):"");
    if(!isFinite(w.loss)||w.loss>1000)L.push(`${lab}: none, ${o.zone||"no other shovel is tough enough for every zone these use"}`);
    else if(w.loss<-0.05&&o.shared&&!w.brk)L.push(`${lab}: ${alt} would be ${nf(-w.loss,1)}% faster for this build alone, but this is shared with build 1`);
    else L.push(`${lab}: ${alt} (${pct(w.loss,w.brk&&o.brk)})`);
    if(S.why!==false&&isFinite(w.loss)&&w.loss<=1000&&w.loss>0.05&&w.v&&w.v.length){const r=whyTxt(w);if(r)L.push(`<span class="wy">Why not the backup: ${he(r)}</span>`)}}
  if(o.mut)L.push(`Backup mutation: ${he(o.mut.m)} (${pct(o.mut.loss,o.mut.brk&&o.brk)})`);
  return L.length?`<div class="why">${L.join("<br>")}</div>`:""}
function drawBuilds(){if(!DATA)return all();
  const WH=k=>((D().why||{})[k])||{slots:{},runes:{}};const bs=BKEYS().filter(k=>S.show.includes(k)),V=k=>D().builds[BUILDS[k][0]],W=k=>D().builds[BUILDS[k][1]||BUILDS[k][0]];
  const MS={Exotic:1,Mythic:2,Legendary:3,Epic:3,Rare:3,Uncommon:3,Common:3};
  const two=(k,a,b)=>a===b?a:`${a} <span class="muted">/ ${b}</span>`;
  const rows=[["head","",j=>{const k=bs[j];return `<div class="bh"><span class="bk">${k}</span> <b>${BN[k][0]}</b></div><div class="use">${BN[k][1]}</div>${(D().short||{})[k]?`<div class="use" style="color:var(--warn,#d9a441)">${SHORT[k]}</div>`:""}`}]];
  rows.push(["note","",()=>bs.map(k=>`<td class="hint">${k==="1"?"Stats with totems on":k==="4"?"Stats: Excavating shovel / enchanted shovel":"Stats without totems"}</td>`).join("")]);
  const st=(l,f)=>rows.push(["stat",l,j=>{const k=bs[j];const [a,b]=BUILDS[k];return b?two(k,f(a),f(b)):f(a)}]);
  const T=(v,s)=>D().builds[v].t[s];
  st("Luck",v=>nf(luckOf(v)));st("Capacity",v=>nf(T(v,"Capacity")));st("Dig Strength",v=>nf(T(v,"Dig Strength")));st("Shake Strength",v=>nf(T(v,"Shake Strength")));
  st("Dig Speed",v=>nf(T(v,"Dig Speed"))+"%");st("Shake Speed",v=>nf(T(v,"Shake Speed"))+"%");
  const ipp=v=>{const xs=D().mins.filter(m=>m.g===v&&m[v]&&m[v][0]).map(m=>m[v][3]).sort((a,b)=>a-b);return xs.length?xs[xs.length>>1]:0};
  st("Items per pan",v=>nf(ipp(v))+(v==="D"&&D().builds.D.shEn==="Excavating"?" <span class=\"muted\">(Excavating ×1.75)</span>":""));
  st("Digs / shakes",v=>`${nf(D().builds[v].digs,1)} / ${D().builds[v].shakes}`);st("Per pan",v=>nf(D().builds[v].sec,2)+" s");
  rows.push(["sec","Tools"]);
  const TL=k=>(WH(k).tools||{}),sh=k=>k!=="1";
  rows.push(["item","Pan",j=>{const k=bs[j],b=V(k),t=TL(k);return it("Pan",b.pan,b.panEn||"no enchant")+bkDiv(t.pan,{lab:"Backup pan",shared:sh(k),brk:BRK[k],zone:"nothing else works"})+bkDiv(t.panEn,{lab:"Backup enchant",shared:sh(k),brk:BRK[k],zone:"nothing else works"})}]);
  rows.push(["item","Shovel",j=>{const k=bs[j],a=V(k),b=W(k),t=TL(k);const enc=bkDiv(t.shovel,{lab:"Backup shovel",shared:sh(k),brk:BRK[k]})+bkDiv(t.shEn,{lab:"Backup enchant",shared:sh(k),brk:BRK[k],zone:"nothing else works"});
    if(a.shovel===b.shovel&&a.shEn===b.shEn)return it("Shovel",a.shovel,a.shEn||"no enchant")+enc;
    return it("Shovel",a.shovel,(a.shEn||"no enchant")+" · Commons to Rares")+bkDiv(t.exShovel,{lab:"Backup shovel for Excavating",brk:BRK[k]})+it("Shovel",b.shovel,(b.shEn||"no enchant")+" · Epics")+enc}]);
  rows.push(["item","Trinket",j=>{const b=V(bs[j]),W=WH(bs[j]);return b.trinket?`<div class="it noic"><span>${he(b.trinket)}</span></div>`+bkDiv(W.trinket,{brk:BRK[bs[j]]}):"-"}]);
  rows.push(["sec","Equipment"]);
  rows.push(["item","Necklace",j=>{const x=V(bs[j]).slots[0];const w=WH(bs[j]).slots.neck||{};return x?it("Equipment",x.n,x.m)+bkDiv(w.alt,{mut:w.mut,brk:BRK[bs[j]]}):"-"}]);
  rows.push(["item","Charm",j=>{const x=V(bs[j]).slots[1];const w=WH(bs[j]).slots.charm||{};return x?it("Equipment",x.n,x.m)+bkDiv(w.alt,{mut:w.mut,brk:BRK[bs[j]]}):"-"}]);
  const grp=(label,lists,key,draw,N)=>{const R=alignRows(bs,lists,key,N);R.forEach((row,i)=>rows.push(["item",i===0?label:"",j=>row[j]?draw(row[j]):"-"]))};
  const lists={};bs.forEach(k=>lists[k]=V(k).slots.slice(2).map((x,i)=>x&&Object.assign({},x,{w:WH(k).slots["r"+i]||{}})));
  // each build's own order: the ring it would miss most first
  for(let i=0;i<(D().rings||8);i++)rows.push(["item",i?"":"Rings",j=>{const x=lists[bs[j]][i];return x?it("Equipment",x.n,x.m)+bkDiv(x.w.alt,{mut:x.w.mut,brk:BRK[bs[j]]}):"-"}]);
  rows.push(["sec","Runes"]);
  const rl={};bs.forEach(k=>rl[k]=V(k).runes.map(r=>({r,k,w:WH(k).runes[r]})));
  grp("Runes",rl,x=>x.r,x=>it("Rune",x.r)+bkDiv(x.w,{brk:BRK[x.k]}),5);
  rows.push(["sec","Museum"]);
  rows.push(["raw","",()=>bs.map(k=>`<td data-noexport><span class="chips"><button type="button" class="chip" data-mroute="${k}">Open in Farm route</button><button type="button" class="chip" data-mcopy="${k}">Copy as text</button></span></td>`).join("")]);
  const MU=D().museums||{};
  const cell=(k,r,i)=>{const x=(V(k).mus[r]||[])[i];const bk=((MU[k]||{}).bk||{})[r];const b=bk&&bk[i];
    const anyU=x&&x.m==="Any"&&x.u&&x.u!=="None";
    const main=anyU?`<div class="it"><i></i><span>Any ${he(r)} <em>${he(x.u)}</em></span></div>`:x&&x.m!=="Any"?it("Mineral",x.m,x.u):`<div class="it"><i></i><span class="muted">Any ${he(r)} (none left that helps)</span></div>`;
    const sub=[];if(b&&bkOn()){if(b.mod&&x&&(x.m!=="Any"||anyU))sub.push(`Backup modifier: ${he(b.mod)} (${pct(b.modLoss,b.modBrk&&BRK[k])})`);
      if(b.alt)sub.push(`Backup: ${he(b.alt.m)} ${he(b.alt.u)} (${pct(b.altLoss,b.altBrk&&BRK[k])})`);
}
    return `<td class="mus">${main}${sub.length?`<div class="bku">${sub.join("<br>")}</div>`:""}</td>`};
  ORD.forEach(r=>{const o=alignMus(bs,(k,i)=>(V(k).mus[r]||[])[i],MS[r]);for(let i=0;i<MS[r];i++)rows.push(["raw",i===0?r:"",()=>bs.map((k,j)=>cell(k,r,o[j][i])).join("")])});
  rows.push(["sec","Boosts"]);
  rows.push(["item","Totems",j=>bs[j]==="1"?"Luck, Strength, Luminant":"None"]);
  rows.push(["item","Potions",()=>"Every money potion"]);
  $("builds").innerHTML=`<div class="tw"><table class="bt" style="min-width:${(sm()?84:120)+bs.length*(bkOn()?(sm()?220:260):sm()?160:170)}px"><colgroup><col style="width:${sm()?84:120}px">${bs.map(()=>"<col>").join("")}</colgroup><tbody>`+
    rows.map(([t,l,f])=>t==="sec"?`<tr class="sec"><th colspan="${bs.length+1}">${l}</th></tr>`:(t==="raw"||t==="note")?`<tr class="${t==="raw"?"item":"note"}"><th>${he(l)}</th>${f()}</tr>`:`<tr class="${t}"><th>${he(l)}</th>${bs.map((k,j)=>`<td>${f(j)}</td>`).join("")}</tr>`).join("")+
    `</tbody></table></div>`+(!bkOn()?"":`<p class="hint">Items per pan is capacity with every drop boost added, for the requests that variant is used on. The Excavating shovel has less of every stat, but Excavating gives 1.75× items on Commons to Rares, and their luck caps mean the lower luck costs nothing, so those requests finish about a third faster. All gear 6★ at 100%. Rings are in order of how much they help each build, the most important first. The same rune sits in the same row wherever it fits. Digs are an average where Critical runes give some digs 2× strength.</p>`);
}
function drawTable(){if(!DATA)return all();
  const rows=D().mins.map(m=>Object.assign({m},pick(m))).filter(x=>(S.fb?BOF(x.k)===S.fb:S.show.includes(BOF(x.k)))&&(!S.rar||x.m.r===S.rar)&&(!S.find||(x.m.n+" "+x.z).toLowerCase().includes(S.find.toLowerCase())));
  const key={n:x=>x.m.n,r:x=>ORD.indexOf(x.m.r),b:x=>BOF(x.k)+x.k,z:x=>x.z,c:x=>x.cap,p:x=>x.per,pm:x=>1/x.per,pa:x=>x.pans,t:x=>x.min}[S.sort]||(x=>x.min);
  rows.sort((a,b)=>{const u=key(a),v=key(b);return (u<v?-1:u>v?1:0)*S.dir});
  const th=(k,l,c="",sh)=>`<th data-s="${k}" class="${c} w-${k}">${sh?`<span class="hl">${l}</span><span class="hs">${sh}</span>`:l}${S.sort===k?(S.dir>0?" ▲":" ▼"):""}</th>`;
  $("tbl").innerHTML=`<thead><tr>${th("n","Mineral")}${th("r","Rarity","hide-sm")}${th("b","Build","","B")}${th("z","Zone")}${th("c","Luck cap","r","Cap")}${th("p","Found per pan","r hide-sm")}${th("pm","Pans per mineral","r hide-xs")}${th("pa","Pans","r")}${th("t","Time","r")}</tr></thead><tbody>`+
  rows.map(x=>`<tr><td><div class="mn">${ico("Mineral",x.m.n)}<span>${he(x.m.n)}<small>×${nf(x.m.N)}</small></span></div></td><td class="hide-sm">${x.m.r}</td><td class="bc"><span class="bk">${BOF(x.k)}</span>${x.k==="D"?`<small class="vn">${D().builds.D.shEn!=="Excavating"?(sm()?"2nd":"2nd shovel"):sm()?"Exc.":"Excavating"}</small>`:""}</td><td>${he(x.z)}</td><td class="r">${x.cap?cn(x.cap):"-"}</td><td class="r hide-sm">${x.per<0.01?x.per.toExponential(2):nf(x.per,2)}</td><td class="r hide-xs">${nf(1/x.per,1/x.per<10?2:0)}</td><td class="r">${cn(x.pans)}</td><td class="r">${tm(x.min)}</td></tr>`).join("")+"</tbody>";
  const by={},n={};BKEYS().forEach(k=>{by[k]=0;n[k]=0});D().mins.map(pick).forEach(x=>{const k=BOF(x.k);by[k]+=x.min;n[k]++});
  $("out").innerHTML=`Flat luck from these: <b>${nf(3*(+S.q||0)+5*(+S.x||0))}</b> · Every request once: <b>${tm(BKEYS().reduce((a,k)=>a+by[k],0))}</b> (${BKEYS().filter(k=>n[k]).map(k=>`build ${k}: ${tm(by[k])} for ${n[k]}`).join(", ")})`;
}
function drawFb(){$("fb").innerHTML=`<span class="lab">Build</span>`+[["","All shown"]].concat(BKEYS().map(k=>[k,k+" · "+BN[k][0]])).map(([k,l])=>`<button type="button" class="chip" data-fb="${k}" aria-pressed="${S.fb===k}">${l}</button>`).join("")}
function drawRar(){$("rar").innerHTML=[""].concat(ORD).map(r=>`<button type="button" class="chip" data-r="${r}" aria-pressed="${S.rar===r}">${r||"All"}</button>`).join("")}
function all(){if(!S.show||!S.show.length||S.show.some(k=>!BUILDS[k]))S.show=BKEYS().slice();drawBsel();drawSkips();
  if(!DATA){const e=`<p class="empty">No builds yet. Fill in your quests and experience, skip what you don't have, then press <b>Calculate builds</b>.</p>`;$("builds").innerHTML=e;$("tbl").innerHTML=`<tbody><tr><td class="muted">Calculate your builds to see every mineral here.</td></tr></tbody>`;$("out").textContent="Flat luck from these: "+nf(3*(+S.q||0)+5*(+S.x||0));return}
  drawBuilds();drawTable()}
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
// progress for a recalculation: a bar, the step it's on, time so far and an estimate of what's left
const dur=t=>{t=Math.max(0,Math.round(t));if(t<60)return t+" s";const m=Math.floor(t/60),r=t%60;return m+" min"+(r?" "+r+" s":"")};
let RUN=null;
function progShow(){const R=RUN;if(!R)return;const el=(performance.now()-R.t0)/1000,f=Math.max(0,Math.min(1,R.f));
  $("pfill").style.width=(f*100).toFixed(1)+"%";$("pbar").setAttribute("aria-valuenow",Math.round(f*100));$("ppct").textContent=Math.floor(f*100)+"%";
  $("plab").textContent=R.lab;$("pel").textContent=dur(el)+" so far";
  // until there's enough to go on, use how long the last run in this mode took (or a typical run)
  const prev=(S.dur||{})[R.mode]||(R.mode==="thorough"?110:32);let left;
  if(f>0.08&&el>5){const est=el*(1-f)/f;R.eta=R.eta==null?est:R.eta*0.5+est*0.5;left=R.eta}else left=Math.max(5,prev-el);
  $("peta").textContent=f>=1?"finishing":left<10?"a few seconds left":"about "+dur(left<60?Math.ceil(left/5)*5:Math.ceil(left/15)*15)+" left"}
function progSet(f,lab){if(!RUN)return;RUN.f=Math.max(RUN.f,f);if(lab)RUN.lab=lab;progShow()}
async function recalc(){
  const btn=$("recalc");btn.disabled=true;$("status").textContent="";
  const mode=S.thorough?"thorough":"normal";
  RUN={t0:performance.now(),f:0,lab:"Loading the toolkit",mode,eta:null,H:null,stop:false};$("prog").hidden=false;$("pstop").disabled=false;progShow();
  const tick=setInterval(progShow,500);
  let E=null;
  try{E=await engine();const H=E.bb.H;RUN.H=H;if(RUN.stop)throw new Error("stopped");progSet(0.03,"Setting up");
    await H.setup({dredge:+S.q||0,xp:+S.x||0,fresh:true});progSet(0.04);
    // loading takes the first 4%, the search the rest
    const skip=S.skip.slice(),lim=!!S.lim,rings=+ptInv.prog().rings||8;
    const r=await H.runAll2({skip,rings,thorough:!!S.thorough,limited:lim,prog:(f,lab)=>progSet(0.04+0.96*f,lab)});
    r.skip=skip;r.lim=lim;r.rings=rings;r.flat=3*(+S.q||0)+5*(+S.x||0);r.names=D0.names;
    S.dur=Object.assign({},S.dur,{[mode]:Math.round((performance.now()-RUN.t0)/1000)});
    DATA=JSON.parse(JSON.stringify(r));save();all();$("status").textContent="Done in "+dur(S.dur[mode])+".";
  }catch(e){$("status").textContent=RUN&&RUN.stop||/stopped/.test(e.message)?"Stopped.":"Couldn't calculate: "+e.message}
  finally{clearInterval(tick);RUN=null;$("prog").hidden=true;if(E)E.done();btn.disabled=false}
}
$("pstop").addEventListener("click",()=>{if(!RUN)return;RUN.stop=true;if(RUN.H)RUN.H._stop=true;$("pstop").disabled=true;RUN.lab="Stopping";progShow()});
$("th").value=S.th;$("th").addEventListener("input",()=>{S.th=$("th").value;save();drawTable()});
$("q").value=S.q;$("x").value=S.x;$("find").value=S.find;$("thorough").checked=!!S.thorough;$("lim").checked=!!S.lim;
$("q").addEventListener("input",()=>{S.q=$("q").value;save();drawBuilds();drawTable()});
$("x").addEventListener("input",()=>{S.x=$("x").value;save();drawBuilds();drawTable()});
$("find").addEventListener("input",()=>{S.find=$("find").value;save();drawTable()});
$("thorough").addEventListener("change",()=>{S.thorough=$("thorough").checked;save()});
$("lim").addEventListener("change",()=>{S.lim=$("lim").checked;save();drawSkips()});
const bkUI=()=>{$("bkOn").checked=bkOn();$("whyRow").hidden=$("bkHint").hidden=!bkOn()};bkUI();$("bkOn").addEventListener("change",()=>{S.bk=$("bkOn").checked;save();bkUI();drawBuilds()});
$("whyOn").checked=S.why!==false;$("whyOn").addEventListener("change",()=>{S.why=$("whyOn").checked;save();drawBuilds()});
$("skips").addEventListener("click",e=>{const b=e.target.closest("[data-n]");if(!b)return;const n=b.dataset.n;S.skip=S.skip.includes(n)?S.skip.filter(x=>x!==n):S.skip.concat([n]);save();drawSkips()});
$("addSkip").addEventListener("change",()=>{const q=$("addSkip").value.trim(),n=NAMES.find(x=>x.toLowerCase()===q.toLowerCase());
  if(q&&!n)ptSay(`“${q.slice(0,40)}” isn't something the builds could use. Pick one from the list.`);if(n&&!S.skip.includes(n)){S.skip.push(n);save();drawSkips()}$("addSkip").value=""});
$("recalc").addEventListener("click",recalc);
const drawRings=()=>{$("rings").innerHTML=ptInv.ringOpts();drawSkips()};drawRings();window.ptInvChanged=drawRings;
$("rings").addEventListener("change",()=>ptInv.setProg({rings:+$("rings").value}));
$("builds").addEventListener("click",async e=>{const b=e.target.closest("[data-mroute],[data-mcopy]");if(!b||!DATA)return;const bd=D().builds[BUILDS[b.dataset.mroute||b.dataset.mcopy][0]].mus;
  if(b.dataset.mroute){try{PW.ptSendMuseum("route",bd)}catch(err){ptToast("Couldn't reach Museum farm route")}return}
  ptToast(await ptCopyText(PW.ptMuseumText(bd))?"Copied the museum as text":"Couldn't copy here")});
$("bsel").addEventListener("click",e=>{const b=e.target.closest("[data-b]");if(!b)return;const k=b.dataset.b;let n=S.show.includes(k)?S.show.filter(x=>x!==k):S.show.concat([k]);if(!n.length)n=[k];S.show=BKEYS().filter(x=>n.includes(x));save();drawBsel();drawBuilds();drawTable()});
$("rar").addEventListener("click",e=>{const b=e.target.closest("[data-r]");if(!b)return;S.rar=b.dataset.r;save();drawRar();drawTable()});
$("tbl").addEventListener("click",e=>{const t=e.target.closest("[data-s]");if(!t)return;if(S.sort===t.dataset.s)S.dir*=-1;else{S.sort=t.dataset.s;S.dir=t.dataset.s==="n"||t.dataset.s==="z"?1:-1}save();drawTable()});
drawRar();drawFb();all();
$("fb").addEventListener("click",e=>{const b=e.target.closest("[data-fb]");if(!b)return;S.fb=b.dataset.fb;save();drawFb();drawTable()});
let lw=innerWidth;addEventListener('resize',()=>{if((lw<640)!==(innerWidth<640)){lw=innerWidth;drawTable();drawBuilds()}});
