
const $=id=>document.getElementById(id);
const ORDER=["Exotic","Mythic","Legendary","Epic","Rare","Uncommon","Common"],SLOTS={Exotic:1,Mythic:2,Legendary:3,Epic:3,Rare:3,Uncommon:3,Common:3};
const MULT={Common:.005,Uncommon:.0075,Rare:.0125,Epic:.02,Legendary:.03,Mythic:.05,Exotic:.08};
const STATS=["Luck","Size Boost","Sell Boost","Capacity","Modifier Boost","Dig Strength","Shake Strength","Dig Speed","Shake Speed","Walk Speed"];
let S={w:{Luck:5},own:false,skip:[],mods:P.mods.map(m=>m[0]).filter(n=>!["Treasured","Entombed","Electrified","Crystalline","Voidtorn","Lunar"].includes(n))};
try{const s=JSON.parse(localStorage.getItem("pmf-s")||"null");if(s&&s.w)S=Object.assign(S,s)}catch(e){}
// Perfect is on by default now: switch it on once for older saves
if(!S.perf){S.perf=1;if(!S.mods.includes("Perfect"))S.mods.push("Perfect")}
const save=()=>{try{localStorage.setItem("pmf-s",JSON.stringify(S))}catch(e){}};
$("weights").innerHTML=STATS.map(s=>`<label class="wt"><span>${s}</span><input type="range" min="0" max="5" step="0.1" data-w="${s}" aria-label="${s} weight"><input type="number" class="wn" min="0" max="5" step="0.1" inputmode="decimal" data-w="${s}" aria-label="${s} weight, exact"></label>`).join("");
$("mods").innerHTML=P.mods.map(m=>`<label class="ck"><input type="checkbox" data-mod="${esc(m[0])}"><span>${m[0]==="None"?"No modifier":esc(m[0])}${m[2]>1?" (×"+m[2]+")":""}${m[1].length?`<small class="mfx">${esc(m[1].join(", "))}</small>`:""}</span></label>`).join("");
// The museum is chosen as a whole, not slot by slot. Each weighted stat counts as weight × log(1 + museum total),
// so a stat you already have a lot of is worth less: two stats on the same weight get a fair share each instead of
// the first one in the list taking every tie. Unweighted stats are ignored. Each display gets its own modifier.
const MA=(n,u)=>{try{return window.parent.ptModAllowed(n,u)}catch(e){return true}};
const MO=n=>{try{return window.parent.ptModOnly(n)}catch(e){return null}};
const fval=x=>Math.log(1+Math.max(x,-0.99));
function solve(){const own=Store.all();const W=STATS.filter(s=>S.w[s]>0).map(s=>[s,S.w[s]]);
  const mods=P.mods.filter(m=>S.mods.includes(m[0]));if(!mods.some(m=>m[0]==="None"))mods.push(["None",[],1,""]);
  // every mineral × modifier choice for each rarity, with the stats it adds
  const opts={};ORDER.forEach(r=>{opts[r]=[];P.mins.filter(m=>m.r===r&&m.mu&&(!S.own||(own[m.n]||{}).own)&&!(S.skip||[]).includes(m.n)).forEach(m=>{const only=MO(m.n);(only?[P.mods.find(x=>x[0]===only)].filter(Boolean):mods).forEach(md=>{if(!MA(m.n,md[0]))return;const g={};
    m.mu.b.forEach(([st,v])=>g[st]=(g[st]||0)+v);md[1].forEach(st=>g[st]=(g[st]||0)+MULT[r]*md[2]);opts[r].push({n:m.n,u:md[0],g})})})});
  const slots=[];ORDER.forEach(r=>{for(let i=0;i<SLOTS[r];i++)slots.push({r,o:null})});
  const K=W.length,ws=W.map(x=>x[1]),T=new Float64Array(K),EPS=1e-9;
  if(K){
    // only choices that can be part of the best museum: one that another modifier on the same mineral matches on every weighted
    // stat, or that as many other minerals as the rarity has displays match, is never needed (what's left is usually a handful)
    const pool={};ORDER.forEach(r=>{const L=opts[r].map(o=>({o,n:o.n,a:W.map(([st])=>o.g[st]||0)})).filter(x=>x.a.some(v=>v));
      const over=(x,y,first)=>{let same=true;for(let k=0;k<K;k++){if(x.a[k]<y.a[k]-1e-12)return false;if(x.a[k]>y.a[k]+1e-12)same=false}return !same||first};
      pool[r]=L.filter((y,i)=>{const by=new Set();for(let j=0;j<L.length;j++){if(j===i||!over(L[j],y,j<i))continue;if(L[j].n===y.n)return false;by.add(L[j].n);if(by.size>=SLOTS[r])return false}return true})});
    // the score with up to two changes: minus x, plus y
    const at=(x1,y1,x2,y2)=>{let v=0;for(let k=0;k<K;k++)v+=ws[k]*fval(T[k]-(x1?x1.a[k]:0)+(y1?y1.a[k]:0)-(x2?x2.a[k]:0)+(y2?y2.a[k]:0));return v};
    const has=(r,n,i,j)=>slots.some((x,q)=>q!==i&&q!==j&&x.r===r&&x.o&&x.o.n===n);
    const put=(i,y)=>{const x=slots[i].o;for(let k=0;k<K;k++)T[k]+=(y?y.a[k]:0)-(x?x.a[k]:0);slots[i].o=y};
    // 1) keep filling whichever empty display adds the most
    for(;;){const now=at();let best=null;slots.forEach((sl,i)=>{if(sl.o||(i&&slots[i-1].r===sl.r&&!slots[i-1].o))return;pool[sl.r].forEach(y=>{if(has(sl.r,y.n,i))return;const d=at(null,y)-now;if(d>EPS&&(!best||d>best.d+EPS))best={i,y,d}})});
      if(!best)break;put(best.i,best.y)}
    // 2) change any display, or any two together, for something better (or nothing) until nothing helps
    for(let pass=0;pass<60;pass++){const now=at();let best=null;const see=(v,f)=>{if(v>now+EPS&&(!best||v>best.v+EPS))best={v,f}};
      slots.forEach((sl,i)=>[null,...pool[sl.r]].forEach(y=>{if(y===sl.o||(y&&has(sl.r,y.n,i)))return;see(at(sl.o,y),[[i,y]])}));
      if(!best)for(let i=0;i<slots.length;i++)for(let j=i+1;j<slots.length;j++){const A=slots[i],B=slots[j];for(const y of [null,...pool[A.r]]){if(y&&has(A.r,y.n,i,j))continue;
        for(const z of [null,...pool[B.r]]){if(z&&(has(B.r,z.n,i,j)||(y&&A.r===B.r&&y.n===z.n)))continue;const v=at(A.o,y,B.o,z);if(v>now+EPS&&(!best||v>best.v+EPS))best={v,f:[[i,y],[j,z]]}}}}
      if(!best)break;best.f.forEach(([i,y])=>put(i,y))}
    slots.forEach(x=>{if(x.o)x.o=x.o.o})}
  const board={},totals={};ORDER.forEach(r=>{const mine=slots.filter(x=>x.r===r&&x.o).map(x=>x.o);
    // strongest first within a rarity
    mine.sort((a,b)=>W.reduce((t,[st,w])=>t+w*(b.g[st]||0),0)-W.reduce((t,[st,w])=>t+w*(a.g[st]||0),0));
    board[r]=Array.from({length:SLOTS[r]},(_,i)=>mine[i]?{m:mine[i].n,u:mine[i].u}:{m:null,u:"None"});
    board[r].forEach(sl=>{if(!sl.m)return;const m=MIN[sl.m.toLowerCase()];m.mu.b.forEach(([st,v])=>totals[st]=(totals[st]||0)+v);const md=P.mods.find(x=>x[0]===sl.u);if(md)md[1].forEach(st=>totals[st]=(totals[st]||0)+MULT[r]*md[2])})});
  return {board,totals}}
let last=null;
function render(){
  STATS.forEach(s=>document.querySelectorAll(`[data-w="${s}"]`).forEach(i=>{if(i!==document.activeElement||i.type==="range")i.value=S.w[s]||0}));
  document.querySelectorAll("[data-mod]").forEach(c=>c.checked=S.mods.includes(c.dataset.mod));$("ownOnly").checked=!!S.own;
  const r=last=solve();
  const sk=S.skip||[];$("skipped").innerHTML=sk.length?`<div class="skipped"><span class="lab">Skipped for now</span>${sk.map(n=>`<button type="button" class="chip" data-unskip="${esc(n)}" title="Put ${esc(n)} back in the running">${esc(n)} ✕</button>`).join("")}<button type="button" class="btn" data-unskip="*" data-lx="l-8f622a">Unskip all</button></div>`:"";
  $("tot").innerHTML=STATS.map(s=>[s,r.totals[s]=r.totals[s]||0][0]).map(s=>`<div class="${r.totals[s]<0?"neg":r.totals[s]?"":"zero"}"><span>${s}</span><b title="1× base ${r.totals[s]<0?"−":"+"} ${fmt(Math.abs(r.totals[s]),3)}× from the museum">${fmt(1+r.totals[s],3)}×</b></div>`).join("");
  $("board").innerHTML=ptMuseumView(r.board,{skip:true,empty:S.own?"No owned mineral helps here":Object.values(S.w).some(x=>x>0)?"Nothing here helps your goal":"Turn up at least one stat"});
}
document.addEventListener("input",e=>{const t=e.target;if(t.dataset.w){if(t.value===""&&t.type==="number")return;const v=Math.round(Math.min(5,Math.max(0,+t.value||0))*100)/100;S.w[t.dataset.w]=v;if(!v)delete S.w[t.dataset.w];save();render()}});
document.addEventListener("change",e=>{const t=e.target;if(t.dataset.mod){S.mods=t.checked?[...new Set([...S.mods,t.dataset.mod])]:S.mods.filter(x=>x!==t.dataset.mod);if(!S.mods.includes("None"))S.mods.push("None");save();render()}else if(t.id==="ownOnly"){S.own=t.checked;save();render()}});
document.addEventListener("click",e=>{const k=e.target.closest("[data-skip]");if(k){e.stopPropagation();S.skip=[...new Set([...(S.skip||[]),k.dataset.skip])];save();render();toast(`Skipped ${k.dataset.skip}`);return}
  const u=e.target.closest("[data-unskip]");if(u){const n=u.dataset.unskip;const c=n==="*"?(S.skip||[]).length:1;S.skip=n==="*"?[]:(S.skip||[]).filter(x=>x!==n);save();render();toast(n==="*"?`Unskipped ${c} mineral${c===1?"":"s"}`:`${n} is back in the running`);return}
});
const plain=()=>Object.fromEntries(ORDER.map(r=>[r,last.board[r].map(sl=>({m:sl.m||null,u:sl.m?sl.u||"None":"None"}))]));
function toast(t){const d=document.createElement("div");d.className="toast";d.setAttribute("role","status");d.textContent=t;document.body.appendChild(d);setTimeout(()=>d.remove(),2200)}
// loadout name: what the user typed, or a random name (never an automatic "Best ...")
let autoName="";
const loName=()=>$("lname").value.trim()||autoName;
$("saveLo").onclick=()=>{if(!Object.values(plain()).some(r=>r.some(s=>s.m))){toast("Pick at least one goal first");return}let r=false;try{r=window.parent.ptSaveLoadout(loName(),plain())}catch(e){}
  toast(r?`${r==="updated"?"Updated":"Saved"} “${loName()}” in the Museum planner's saved loadouts`:"Couldn't save the loadout")};
$("toImg").onclick=()=>ptExportSave(loName()||"Best museum",{toast});
// the museum as plain text: one line per rarity, then the totals
$("cpTxt").onclick=async()=>{const b=plain();if(!Object.values(b).some(r=>r.some(x=>x.m))){toast("Pick at least one goal first");return}
  const r4=v=>Math.round(v*1000)/1000,t=last.totals;
  const txt=(loName()?loName()+"\n\n":"")+ORDER.map(r=>r+": "+b[r].map(x=>x.m?x.m+(x.u&&x.u!=="None"?" ("+x.u+")":""):"empty").join(", ")).join("\n")+
    "\n\nTotal: "+STATS.filter(s=>t[s]).map(s=>s+" "+r4(1+t[s])+"×").join(", ");
  let ok=await ptCopyText(txt);
  toast(ok?"Copied the museum as text":"Couldn't copy here")};
$("toPlanner").onclick=()=>{try{window.parent.ptSendMuseum("planner",plain(),loName())}catch(e){toast("Couldn't reach the Museum planner")}};
$("toRoute").onclick=()=>{const b=plain();if(!Object.values(b).some(r=>r.some(x=>x.m))){toast("Pick at least one goal first");return}try{window.parent.ptSendMuseum("route",b)}catch(e){toast("Couldn't reach Museum farm route")}};
$("toCalc").onclick=()=>{try{window.parent.ptSendMuseum("calc",plain())}catch(e){toast("Couldn't reach My setup")}};
window.onStoreChange=()=>{if(S.own)render()};
render();
