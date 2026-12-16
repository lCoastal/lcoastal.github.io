const $=id=>document.getElementById(id);
// every piece of equipment with the catalyst it needs at the Mutation Forge; filters are kept per browser
const RORD=["Common","Uncommon","Rare","Epic","Legendary","Mythic","Exotic","Ascended"];
const ri=r=>{const i=RORD.indexOf(r);return i<0?99:i};
const uniq=a=>[...new Set(a.filter(Boolean))];
// the event a limited item comes from, from its shop currency; items bought with money have no event on record yet
const EVCUR={Candy:"Halloween",Ornaments:"Christmas"};
const UNK="Event not known";
// items bought with money, by name (from the user)
const EVNAME={"Bunny Ears":"Easter","Shell Necklace":"Summer","Waverider":"Summer","Pumpkin Lord":"Halloween","Amulet of Spirits":"Halloween","Ring of Harvest":"Halloween"};
const CATS=(P.ench&&P.ench.cat)||{};
const ROWS=P.equip.filter(x=>CATS[x.n]).map(x=>{const c=CATS[x.n],m=MIN[c.toLowerCase()]||{};return {e:x.n,er:x.r||"",slot:x.slot||"",c,cr:m.r||"",ic:m.ic||"",lim:!!x.ev,ev:x.ev?(EVNAME[x.n]||EVCUR[x.cur]||UNK):""}});
const slots=uniq(ROWS.map(r=>r.slot)).sort(),ers=uniq(ROWS.map(r=>r.er)).sort((a,b)=>ri(a)-ri(b)),crs=uniq(ROWS.map(r=>r.cr)).sort((a,b)=>ri(a)-ri(b));
const evs=uniq(ROWS.map(r=>r.ev)).sort((a,b)=>(a===UNK)-(b===UNK)||a.localeCompare(b));
const catNames=uniq(ROWS.map(r=>r.c)).sort((a,b)=>a.localeCompare(b));
let F={q:"",m:"",s:"er",slot:"",er:[],cr:[],ev:""};
try{Object.assign(F,JSON.parse(localStorage.getItem("pt-catalysts")||"{}"))}catch(e){}
$("cm").innerHTML='<option value="">Any catalyst</option>'+catNames.map(c=>`<option value="${esc(c)}">${esc(c)} (${ROWS.filter(r=>r.c===c).length})</option>`).join("");
const chip=(k,v,on,lab)=>`<button type="button" class="chip" data-f="${k}" data-v="${esc(v)}" aria-pressed="${on}">${esc(lab||v||"All")}</button>`;
const rchips=(k,list)=>`<button type="button" class="chip" data-f="${k}all" data-v="" aria-pressed="${!F[k].length}">All</button>`+[...list].reverse().map(v=>`<button type="button" class="chip r" data-f="${k}" data-v="${esc(v)}" style="--rc:${rc(v)}" aria-pressed="${F[k].includes(v)}">${esc(v)}</button>`).join("");
const evOk=r=>!F.ev||(F.ev==="yes"?r.lim:F.ev==="no"?!r.lim:r.ev===F.ev);
function rows(){const q=F.q.trim().toLowerCase();
  const r=ROWS.filter(x=>(!q||(x.e+" "+x.c).toLowerCase().includes(q))&&(!F.m||x.c===F.m)&&(!F.slot||x.slot===F.slot)&&(!F.er.length||F.er.includes(x.er))&&(!F.cr.length||F.cr.includes(x.cr))&&evOk(x));
  const by={er:(a,b)=>ri(a.er)-ri(b.er)||a.e.localeCompare(b.e),en:(a,b)=>a.e.localeCompare(b.e),cn:(a,b)=>a.c.localeCompare(b.c)||ri(a.er)-ri(b.er),cr:(a,b)=>ri(a.cr)-ri(b.cr)||a.c.localeCompare(b.c),ev:(a,b)=>(b.lim-a.lim)||a.ev.localeCompare(b.ev)||ri(a.er)-ri(b.er)}[F.s]||(()=>0);
  return r.sort(by)}
function draw(){try{localStorage.setItem("pt-catalysts",JSON.stringify(F))}catch(e){}
  $("q").value=F.q;$("cm").value=F.m;$("srt").value=F.s;
  $("fSlot").innerHTML=chip("slot","",!F.slot)+slots.map(v=>chip("slot",v,F.slot===v)).join("");
  $("fER").innerHTML=rchips("er",ers);$("fCR").innerHTML=rchips("cr",crs);
  $("fEv").innerHTML=chip("ev","",!F.ev)+chip("ev","no",F.ev==="no","Not limited")+chip("ev","yes",F.ev==="yes","Any event")+evs.map(v=>chip("ev",v,F.ev===v)).join("");
  const r=rows(),busy=F.q||F.m||F.slot||F.er.length||F.cr.length||F.ev;
  $("cnt").textContent=busy?`${r.length} of ${ROWS.length} items`:`${ROWS.length} items`;$("clr").disabled=!busy;
  $("cats").innerHTML=`<thead><tr><th>Equipment</th><th>Rarity</th><th>Catalyst</th><th>Catalyst rarity</th><th>Limited</th></tr></thead><tbody>${r.map(x=>
    `<tr><td class="nm" data-label="Equipment"><span class="lk" data-equip="${esc(x.e)}" role="button" tabindex="0" title="Open ${esc(x.e)}">${window.ptIc?ptIc(x.e,"Equipment"):""}${esc(x.e)}</span></td>`+
    `<td data-label="Rarity"><span class="rr" style="--rc:${x.er?rc(x.er):"var(--muted)"}">${esc((x.er+" "+x.slot).trim())}</span></td>`+
    `<td data-label="Catalyst"><span class="mat lk" data-mineral="${esc(x.c)}" title="Ctrl+click to open ${esc(x.c)}">${x.ic?`<img src="${x.ic}" alt="" width="22" height="22" loading="lazy">`:""}${esc(x.c)}</span></td>`+
    `<td data-label="Catalyst rarity"><span class="rr" style="--rc:${x.cr?rc(x.cr):"var(--muted)"}">${esc(x.cr||"?")}</span></td>`+
    `<td data-label="Limited"><span class="ev${x.lim?"":" no"}">${x.lim?esc(x.ev):"No"}</span></td></tr>`).join("")||'<tr><td colspan="5" class="muted">Nothing matches.</td></tr>'}</tbody>`}
$("q").oninput=e=>{F.q=e.target.value;draw()};$("cm").onchange=e=>{F.m=e.target.value;draw()};$("srt").onchange=e=>{F.s=e.target.value;draw()};
$("clr").onclick=()=>{Object.assign(F,{q:"",m:"",slot:"",er:[],cr:[],ev:""});draw()};
document.addEventListener("click",e=>{const b=e.target.closest("[data-f]");if(!b)return;const k=b.dataset.f,v=b.dataset.v;
  if(k==="slot"||k==="ev")F[k]=v;else if(k.endsWith("all"))F[k.slice(0,-3)]=[];else{F[k]=F[k].includes(v)?F[k].filter(x=>x!==v):F[k].concat(v);if(F[k].length===(k==="er"?ers:crs).length)F[k]=[]}draw()});
$("imgCat").onclick=()=>{if(!rows().length){ptToast("Nothing to save, no items match");return}ptExportSave("Catalysts",{els:$("cats")})};
// opened from search with a name: show just that equipment or catalyst
window.ptCatSearch=(s)=>{Object.assign(F,{q:s||"",m:"",slot:"",er:[],cr:[],ev:""});draw()};
draw();
