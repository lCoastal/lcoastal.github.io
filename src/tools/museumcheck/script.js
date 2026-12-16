const $=id=>document.getElementById(id);
// one museum display: the mineral's boost at a weight (same curve as Formulas), how much of its max that is, and the modifier's bonus
const MULT={Common:.005,Uncommon:.0075,Rare:.0125,Epic:.02,Legendary:.03,Mythic:.05,Exotic:.08};
const MODS=(P.mods||[]).filter(m=>m&&m[0]&&m[0]!=="None");
const MINS=P.mins.filter(m=>m.mu&&m.mu.b&&m.mu.b.length&&m.mu.kg>0);
let S={min:"",kg:"",mod:"None"};try{Object.assign(S,JSON.parse(localStorage.getItem("pt-muscheck")||"{}"))}catch(e){}
const save=()=>{try{localStorage.setItem("pt-muscheck",JSON.stringify(S))}catch(e){}};
const curMin=()=>MINS.find(m=>m.n.toLowerCase()===String(S.min||"").trim().toLowerCase())||null;
const down2=v=>Math.floor(v*100+1e-9)/100;
const sx=v=>(v<0?"−":"+")+fmt(Math.abs(v),2)+"×";
const col=s=>window.ptK&&ptK(s)?` style="color:${ptK(s)}"`:"";
$("mod").innerHTML=`<option value="None">No modifier</option>`+MODS.map(m=>`<option value="${esc(m[0])}">${esc(m[0])}${m[1]&&m[1].length?"":" (no museum boost)"}</option>`).join("");
$("min").value=S.min;$("kg").value=S.kg;$("mod").value=MODS.some(m=>m[0]===S.mod)?S.mod:"None";
function render(){
  const m=curMin(),kg=parseFloat(S.kg);
  if(!m){$("res").innerHTML=`<p class="hint">${S.min?"No mineral with a museum boost by that name. Pick one from the list.":"Pick a mineral to start."}</p>`;return}
  const K=m.mu.kg,has=kg>=0&&isFinite(kg),part=has?Math.pow(Math.min(1,Math.max(0,kg/K)),0.42):1;
  const md=MODS.find(x=>x[0]===S.mod),mstats=md?md[1]||[]:[],mv=md?(MULT[m.r]||0)*(md[2]||1):0;
  const own=m.mu.b.map(([s,v])=>({s,v:v*part,max:v}));
  const modRows=mstats.map(s=>({s,v:mv}));
  const tot={};own.forEach(x=>tot[x.s]=(tot[x.s]||0)+down2(x.v));modRows.forEach(x=>tot[x.s]=(tot[x.s]||0)+x.v);
  const pct=part*100;
  $("res").innerHTML=`<div class="res">
    <div class="box"><h3>${m.ic?`<img src="${m.ic}" alt="" width="22" height="22" style="vertical-align:middle;margin-right:6px">`:""}<span class="lk" data-mineral="${esc(m.n)}">${esc(m.n)}</span> <span class="rr" style="--rc:${rc(m.r)}">${esc(m.r)}</span></h3>
      ${own.map(x=>`<div class="row"><span${col(x.s)}>${esc(x.s)}</span><b>${sx(down2(x.v))} <small class="hint">of ${sx(x.max)}</small></b></div>`).join("")}
      <div class="hint">${has?`At ${fmt(kg,2)} kg`:"At max-boost weight (no weight typed)"}</div></div>
    <div class="box"><h3>% of max boost</h3><div class="pct">${fmt(pct,pct>=99.95?0:1)}%</div><div class="bar"><i style="width:${Math.min(100,pct)}%"></i></div>
      <div class="hint">${pct>=99.999?`Maxed: ${esc(m.n)} reaches its max boost at ${fmt(K,2)} kg.`:`Max boost at <b>${fmt(K,2)} kg</b>${has?`, ${fmt(Math.max(0,K-kg),2)} kg more than this one`:""}.`}</div></div>
    <div class="box"><h3>Modifier: ${esc(md?md[0]:"none")}</h3>
      ${!md?'<p class="hint">No modifier, so nothing on top.</p>':mstats.length?modRows.map(x=>`<div class="row"><span${col(x.s)}>${esc(x.s)}</span><b>${sx(x.v)}</b></div>`).join("")+`<div class="hint">The same at any weight: ${esc(m.r)} ${fmt(MULT[m.r]||0,4).replace(/0+$/,"")}×${(md[2]||1)>1?` × ${md[2]}`:""} for each stat.</div>`:'<p class="hint">This modifier gives no museum boost.</p>'}</div>
    <div class="box"><h3>The display in total</h3>${Object.entries(tot).map(([s,v])=>`<div class="row"><span${col(s)}>${esc(s)}</span><b>${sx(v)}</b></div>`).join("")}<div class="hint">Mineral boost plus modifier, added into your museum total for each stat.</div></div>
  </div>`;
}
makeAC({inp:$("min"),items:MINS.map(m=>({n:m.n,tag:m.r,ic:m.ic,col:rc(m.r)})),cur:()=>{const m=curMin();return m?m.n:""},icon:()=>{const m=curMin();return m&&m.ic},pick:x=>{$("min").value=x.n;$("min").dispatchEvent(new Event("input"))}});
$("min").addEventListener("input",()=>{S.min=$("min").value;save();render()});
$("kg").addEventListener("input",()=>{S.kg=$("kg").value;save();render()});
$("mod").addEventListener("change",()=>{S.mod=$("mod").value;save();render()});
$("toImg").onclick=()=>{const m=curMin();if(!m){ptToast("Pick a mineral first");return}ptExportSave(`${m.n} museum piece`)};
window.ptOpenFor=(kind,name)=>{if(kind==="mineral"){S.min=name;$("min").value=name;save();render()}};
render();
