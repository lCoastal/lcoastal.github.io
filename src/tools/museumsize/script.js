(()=>{
const $=id=>document.getElementById(id);
let S={sb:"",cap:"",wz:"",mag:false,eruption:false,cookie:false,shake:false,sm:""};try{Object.assign(S,JSON.parse(localStorage.getItem("ms-s")||"{}"))}catch(e){}
const youPush=ptYouLink(S,{sb:"sb",cap:"cap",mag:"mag"},()=>{fill();render()});
const save=()=>{try{localStorage.setItem("ms-s",JSON.stringify(S))}catch(e){}youPush()};
const NUM=["sb","cap","sm"],TOG=["mag","eruption","cookie","shake"];
const fill=()=>{NUM.forEach(k=>$(k).value=S[k]);TOG.forEach(k=>$(k).checked=!!S[k])};
// museum size = the weight that maxes the museum boost, as a multiple of base weight: one number for (nearly) every mineral
const R={};P.mins.filter(m=>m.bw>0&&m.mu&&m.mu.kg>0).forEach(m=>{const r=Math.round(m.mu.kg/m.bw*100)/100;(R[r]=R[r]||[]).push(m)});
const RS=Object.keys(R).map(Number).sort((a,b)=>R[b].length-R[a].length),MAIN=RS[0],ODD=RS.slice(1);
const ERUPT=new Set(P.x2.events.find(e=>e.n==="Volcanic Eruption").fx.filter(t=>/^\s{2}/.test(t)).map(t=>t.trim()));
const X=1.5;
const pct=p=>p<=0?"0%":p<.0001?"<0.01%":fmt(p*100,p<.01?2:1)+"%";
const sbT=v=>fmt(v,v<100?1:0)+"%";
// your Size Boost with the cookie and shake: the shake adds before the multiplier, the cookie adds 1 to it
const sized=o=>{const m=Math.max(1,+S.sm||1);return (Math.max(0,+S.sb||0)+(o.shake?30*m:0))*(o.cookie?(m+1)/m:1)};
const chance=(ratio,sb,o,md)=>md.sf(ratio/((1+sb/100)*zoneSize(S.wz)*(o.mag?X:1)*(o.eruption?X:1)));
function render(){
  $("wz").innerHTML=zoneSizeOpts(S.wz);
  const er=ERUPT.has(S.wz);$("eruption").disabled=!er;$("eruptionField").classList.toggle("ptoff",!er);$("erHint").hidden=er;
  $("smField").hidden=!S.cookie&&!S.shake;
  const cap=+S.cap>0?+S.cap:4000,md=wtModel(cap),o={mag:S.mag,eruption:S.eruption&&er,cookie:S.cookie,shake:S.shake};
  const has=S.sb!=="",sb=sized(o),p=chance(MAIN,sb,o,md),items=panItems(cap)*(o.eruption?1.5:1),n=items*p;
  const tile=(l,v,s,c)=>`<div${c?` class="${c}"`:""}><span class="lab">${l}</span><b>${v}</b>${s?`<small>${s}</small>`:""}</div>`;
  $("sum").innerHTML=has?tile("Finds that reach museum size",pct(p),p>0&&p<.5?"1 in "+fmt(1/p,1/p<10?1:0):p>0?"":"even the heaviest roll is too light","rec")
    +tile("Per full pan",p>0?"about "+fmt(n,n<1?2:1):"0","of "+fmt(items,0)+" finds on average"+(o.eruption?" (the eruption gives 1.5× items)":""))
    +(o.cookie||o.shake?tile("Size Boost with them on",sbT(sb),"from "+sbT(+S.sb||0)):""):tile("Finds that reach museum size","-","Type your Size Boost");
  const z=S.wz,odd=ODD.flatMap(r=>R[r].filter(m=>!z||(m.ch||[]).some(c=>baseLoc(c[0])===z)).map(m=>`${m.n} needs less (${fmt(r,0)}× base weight): ${pct(chance(r,sb,o,md))} of them.`));
  $("note").textContent=[+S.cap>0?"":"No capacity typed, so 4,000 is used.",cap<1856||cap>8700?"Your capacity is outside what the weight model was fitted on (1,856 to 8,638), so this is a rougher estimate.":"",has?odd.join(" "):""].filter(Boolean).join(" ");
  // the same Size Boost with each event alone, then all that can be on here
  const off={},EV=[["Nothing on",off],["Solar Magnifier or Solar Flare spot",{mag:1}],er?["Volcanic Eruption",{eruption:1}]:null,er?["Both of those",{mag:1,eruption:1}]:null,["XP Cookie",{cookie:1}],["Stardust Shake",{shake:1}]].filter(Boolean);
  const key=x=>TOG.map(k=>+!!x[k]).join("");
  $("evt").innerHTML=has?`<table class="t uc"><tr><th>On</th><th>Museum size</th></tr>${EV.map(([l,x])=>`<tr${key(x)===key(o)?' class="on"':""}><td>${l}</td><td>${pct(chance(MAIN,sized(x),x,md))}</td></tr>`).join("")}</table>`:'<p class="hint">Type your Size Boost to compare the events.</p>';
  const steps=[500,750,1000,1250,1500,1750,2000,2500,3000,4000,5000].map(v=>[v,0]);if(has&&!steps.some(s=>Math.abs(s[0]-sb)<.5))steps.push([sb,1]);else steps.forEach(s=>{if(has&&Math.abs(s[0]-sb)<.5)s[1]=1});
  $("tbl").innerHTML=`<table class="t uc"><tr><th>Size Boost</th><th>Museum size</th></tr>${steps.sort((a,b)=>a[0]-b[0]).map(([v,me])=>`<tr${me?' class="on"':""}><td>${sbT(v)}${me?" (yours)":""}</td><td>${pct(chance(MAIN,v,o,md))}</td></tr>`).join("")}</table>`+(o.mag||o.eruption?`<p class="hint">With ${[o.mag?"the Solar Magnifier or Solar Flare spot":"",o.eruption?"the Volcanic Eruption":""].filter(Boolean).join(" and ")} on.</p>`:"");
}
ptPageButtons($("acts"),()=>"Museum size chance",()=>{const r=ptPageRead(null,[{h:"",el:$("sum")},{h:"With each event",el:$("evt")},{h:"At other Size Boosts",el:$("tbl")}]);r.title="Museum size chance";r.sub=[`Size Boost ${sbT(+S.sb||0)}, ${fmt(+S.cap>0?+S.cap:4000,0)} capacity${S.wz?", "+S.wz:""}`];return r},"Estimates from a fitted model, so actual results can differ.");
const setupMul=async()=>{try{return (await window.parent.ptCalcWin()).ptSizeMul()}catch(e){return 0}};
const putMul=v=>{if(v>0)S.sm=String(Math.round(v*1000)/1000)};
NUM.forEach(k=>$(k).addEventListener("input",e=>{S[k]=e.target.value;save();render()}));
$("wz").onchange=e=>{S.wz=e.target.value;save();render()};
// the cookie and shake need the museum's multiplier: with none typed, My setup's is used
TOG.forEach(k=>$(k).onchange=async e=>{S[k]=e.target.checked;save();render();if((k==="cookie"||k==="shake")&&S[k]&&!(+S.sm>0)){const v=await setupMul();if(!(+S.sm>0)){putMul(v);fill();save();render()}}});
$("fromCalc").onclick=async()=>{let t=null;try{t=await window.parent.ptGetTotals()}catch(e){}if(!t)return;
  S.sb=String(Math.round((t["Size Boost"]||0)*10)/10);S.cap=String(Math.round(t.Capacity)||S.cap);putMul(await setupMul());fill();save();render()};
fill();render();
})();
