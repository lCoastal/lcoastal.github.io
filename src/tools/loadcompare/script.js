(()=>{
const $=id=>document.getElementById(id);
const parentToolkit=window.parent;
const sides=["A","B"];
const rarity=["Exotic","Mythic","Legendary","Epic","Rare","Uncommon","Common"];
const museumCounts=[1,2,3,3,3,3,3];
const gearSlots=["neck","charm","r0","r1","r2","r3","r4","r5","r6","r7"];
const gearMutations=["None","Silver","Gold","Diamond","Granite","Overclocked","Festive","Sunforged","Prismatic"];
const restrictedRings=new Set(["Dredge Master's Ring","Ring of Champions","Ring of the Stars","Scarab Signet","Embalmer's Ring","Ring of Ra"]);
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key)||"null")??fallback}catch{return fallback}};
const prefs=read("pt-loadcompare",{});
const saved={...prefs};
const params=new URL(parentToolkit.location.href).searchParams;
const linked=Boolean(params.get("left")&&params.get("right"));
if(linked){
  for(const [side,key] of [["A","left"],["B","right"]]){
    const source="build:feat:"+params.get(key);
    saved["name"+side]="";
    for(const select of ["build","museum","equip"])saved[select+side]=source;
  }
  saved.rings=params.get("rings")==="6"?"6":"8";
  delete saved.customA;
  delete saved.customB;
}
const numberFmt=new Intl.NumberFormat(undefined,{maximumFractionDigits:3});
const num=n=>numberFmt.format(n);
let sources,tools,refreshId=0,comparison=null,shared=false;
$("rings").value=saved.rings==="6"?"6":"8";
$("setups").innerHTML=sides.map(side=>`<fieldset><legend>Setup ${side}</legend>
  <label>Setup name<input id="name${side}" type="text" maxlength="60" placeholder="Setup ${side}"></label>
  <label>Build sheet<select id="build${side}"></select></label>
  <label>Museum<select id="museum${side}"></select></label>
  <label>Equipment<select id="equip${side}"></select></label>
  <button type="button" class="btn" data-edit-setup="${side}">Edit setup here</button>
</fieldset>`).join("");

for(const side of sides)$("name"+side).value=saved["name"+side]||"";

function options(select,rows,selection,placeholder){
  select.replaceChildren(new Option(placeholder,""),...rows.map(([value,label])=>new Option(label,value)));
  select.value=rows.some(([v])=>v===selection)?selection:"";
}
async function refresh(){
  if(shared)return;
  const id=++refreshId;
  try {
    tools=await parentToolkit.ptComparisonTools();
    if(id!==refreshId)return;
    const [builds]=tools;
    const sheets=[...builds.ptBuildsList(),...builds.ptComparisonReferences()].filter(b=>b.name.trim());
    const sheetOptions=sheets.map(b=>["build:"+b.id,b.name+(b.kind==="feat"?" (featured)":"")]);
    const museumSources=read("mp-loadouts",[]);
    const equipmentSources=read("pt-eqload",{}).list||[];
    const boards=Object.fromEntries(museumSources.filter(o=>o?.board&&o.name).map(o=>["museum:"+o.name,o.board]));
    const current=read("mp-board",null);
    if(current)boards["museum:"]=current;
    const loadouts=Object.fromEntries(equipmentSources.filter(o=>o?.slots&&o.id).map(o=>["equip:"+o.id,o]));
    sources={boards,loadouts};
    for(const side of sides){
      const bm=$("build"+side),ms=$("museum"+side),es=$("equip"+side);
      options(bm,sheetOptions,saved["build"+side],"Choose a build");
      const custom=saved["custom"+side]?[["custom","Custom setup "+side]]:[];
      options(ms,[...custom,...sheetOptions,...Object.keys(boards).map(k=>[k,k.slice(7)||"Museum Planner (current)"])],saved["museum"+side],"No museum");
      options(es,[...custom,...sheetOptions,...Object.entries(loadouts).map(([k,v])=>[k,v.name||"Untitled equipment loadout"])],saved["equip"+side],"No equipment");
    }
    $("status").textContent="";
    render();
  }catch(e){$("status").textContent="Could not load comparison sources. Open this tool again to retry."}
}
function setup(side){
  const [builds,planner,equipment]=tools;
  const museum=$("museum"+side).value,equip=$("equip"+side).value;
  const sheet=key=>builds.ptComparisonState(key.slice(6),+$("rings").value);
  const custom=saved["custom"+side];
  const board=museum==="custom"?custom?.board:museum.startsWith("build:")?sheet(museum)?.museumBoard:sources.boards[museum];
  const loadout=equip==="custom"?{slots:custom?.slots||{},nRings:6,robux:$("rings").value==="8"}:equip.startsWith("build:")?{slots:sheet(equip)?.slots||{},nRings:6,robux:$("rings").value==="8"}:sources.loadouts[equip];
  const build=$("build"+side);
  const name=$("name"+side).value.trim()||(build.value?build.selectedOptions[0]?.textContent:"Setup "+side);
  return {name,board,museum:planner.ptMuseumComparison(board),equipment:loadout?equipment.ptEquipmentComparison(loadout):{slots:{},totals:{}}};
}
const headers=(a,b)=>`<thead><tr><th scope="col">Stat</th><th scope="col">${esc(a)}</th><th scope="col">${esc(b)}</th><th scope="col">B − A</th></tr></thead>`;
function combinedStats({equipment,museum}){
  return Object.fromEntries(Object.entries(equipment.totals).map(([stat,{v,p}])=>[
    stat,{v:v*(1+(museum[stat]||0)),p}
  ]));
}
function statsTable(a,b,names){
  const keys=[...new Set([...Object.keys(a),...Object.keys(b)])];
  const val=x=>x?.v||0;
  const rows=keys.map(k=>{
    const av=val(a[k]),bv=val(b[k]),delta=bv-av;
    if(!av&&!bv)return "";
    const unit=a[k]?.p||b[k]?.p?"%":"";
    return `<tr><th scope="row">${esc(k)}</th><td>${num(av)}${unit}</td><td>${num(bv)}${unit}</td><td class="${delta>1e-9?"up":delta< -1e-9?"down":""}">${Math.abs(delta)<1e-9?"0":(delta>0?"+":"")+num(delta)}${unit}</td></tr>`;
  }).join("");
  return rows?`<div class="compare-table"><table>${headers(...names)}<tbody>${rows}</tbody></table></div>`:'<p class="hint">No bonuses from the selected setups.</p>';
}
function differences(a,b,label,fmt,title,names){
  const keys=[...new Set([...Object.keys(a),...Object.keys(b)])];
  const rows=keys.filter(k=>JSON.stringify(a[k])!==JSON.stringify(b[k])).map(k=>`<li><b>${esc(label(k))}</b><small>${esc(names[0])} · ${esc(fmt(a[k]))}</small><small>${esc(names[1])} · ${esc(fmt(b[k]))}</small></li>`).join("");
  return rows?`<details class="changes"><summary>${title}</summary><ul>${rows}</ul></details>`:'';
}
function museumSlots(board){
  return Object.fromEntries(rarity.flatMap(r=>(board?.[r]||[]).flatMap((v,i)=>v?.m?[[r+" "+(i+1),[v.m,v.u||"None"]]]:[])));
}
const gearLabel=k=>k==="neck"?"Necklace":k==="charm"?"Charm":"Ring "+(+k.slice(1)+1);
const gearText=x=>x?`${x.n} · ${x.m||"None"} · ${x.l||"6"}★ · ${x.manualRoll?"entered stats":(x.q??100)+"% quality"}`:"Empty";
function render(){
  if(!sources||shared)return;
  const filled=sides.every(s=>$("museum"+s).value||$("equip"+s).value);
  $("results").hidden=!filled;
  $("shareActions").hidden=!filled;
  $("shareLink").hidden=true;
  if(!filled){$("status").textContent="Choose a source for both setups to compare.";return}
  $("status").textContent="";
  comparison=sides.map(setup);
  drawComparison(comparison);
}
function setupDetails(setup,name,index){
  const museums=museumSlots(setup.board);
  const equipment=setup.equipment.slots;
  const museumRows=Object.entries(museums).map(([slot,[mineral,modifier]])=>
    `<li><span>${esc(slot)}</span><b>${esc(mineral)}</b>${modifier==="None"?"":` <small>${esc(modifier)}</small>`}</li>`).join("");
  const gearRows=gearSlots.filter(slot=>equipment[slot]).map(slot=>[slot,equipment[slot]]).map(([slot,item])=>
    `<li><span>${esc(gearLabel(slot))}</span>${esc(gearText(item))}</li>`).join("");
  return `<details class="card setup-details"><summary>View ${esc(name)}</summary>
    <div class="setup-contents">
      <section><h3>Museum</h3>
        ${museumRows?`<ul>${museumRows}</ul><button type="button" class="btn" data-open-museum="${index}">Open in Museum Planner (Museum B)</button>`:'<p class="hint">No museum in this setup.</p>'}
      </section>
      <section><h3>Equipment</h3>
        ${gearRows?`<ul>${gearRows}</ul>`:'<p class="hint">No equipment in this setup.</p>'}
      </section>
    </div>
  </details>`;
}
$("results").addEventListener("click",event=>{
  const button=event.target.closest("[data-open-museum]");
  if(!button)return;
  const index=Number(button.dataset.openMuseum);
  const setup=comparison?.[index];
  if(setup?.board)parentToolkit.ptCallTool("planner","ptLoadCompare",setup.board,setup.name||"Setup "+sides[index]);
});
function drawComparison([a,b]){
  const names=[a.name||"Setup A",b.name||"Setup B"];
  $("results").innerHTML=`<section class="card"><h2>Equipment with museum bonuses</h2>
    <p class="hint">Equipment stat × (1 + museum bonus). The difference is B − A.</p>
    ${statsTable(combinedStats(a),combinedStats(b),names)}
    ${differences(museumSlots(a.board),museumSlots(b.board),k=>k,x=>x?x.join(" · "):"Empty","Changed museum slots",names)}
    ${differences(a.equipment.slots,b.equipment.slots,gearLabel,gearText,"Changed equipment slots",names)}</section>
    ${setupDetails(a,names[0],0)}${setupDetails(b,names[1],1)}`;
}
const editor=$("setupEditor");
let editingSide=null,initialSlots={};
function optionMarkup(values,selected){
  return values.map(([value,label])=>`<option value="${esc(value)}"${value===selected?" selected":""}>${esc(label)}</option>`).join("");
}
const namedOptions=items=>items.map(name=>[name,name]).sort((a,b)=>a[0].localeCompare(b[0]));
function modifierOptions(mineral,selected){
  const opts=mineral?P.mods.map(m=>m[0]).filter(mod=>parentToolkit.ptModAllowed(mineral,mod)):["None"];
  return optionMarkup(opts.map(mod=>[mod,mod]),opts.includes(selected)?selected:opts[0]);
}
function openEditor(side){
  if(!tools||shared)return;
  const current=setup(side);
  editingSide=side;
  initialSlots=current.equipment.slots;
  $("editorTitle").textContent="Edit "+current.name;
  $("editorStatus").textContent="";
  const museumRows=rarity.map((r,k)=>{
    const minerals=[["","Empty"],...namedOptions(P.mins.filter(m=>m.r===r&&m.mu).map(m=>m.n))];
    return Array.from({length:museumCounts[k]},(_,i)=>{
      const slot=current.board?.[r]?.[i];
      return `<div class="editor-row" data-rarity="${r}">
        <label>${r} ${i+1}<select data-mineral>${optionMarkup(minerals,slot?.m||"")}</select></label>
        <label>Modifier<select data-modifier>${modifierOptions(slot?.m,slot?.u)}</select></label></div>`;
    }).join("");
  }).join("");
  const ringCount=+$("rings").value;
  const equipmentRows=gearSlots.slice(0,2+ringCount).map(slot=>{
    const kind=slot==="neck"?"Necklace":slot==="charm"?"Charm":"Ring";
    const options=[["","Empty"],...namedOptions(P.equip.filter(e=>e.slot===kind).map(e=>e.n))];
    const item=initialSlots[slot];
    return `<div class="editor-row" data-slot="${slot}">
      <label>${gearLabel(slot)}<select data-item>${optionMarkup(options,item?.n||"")}</select></label>
      <label>Mutation<select data-mutation>${optionMarkup(gearMutations.map(m=>[m,m]),item?.m||"None")}</select></label>
      <label>Stars<select data-stars>${optionMarkup([["0","0★"],["5","5★"],["6","6★"]],item?.l||"6")}</select></label>
      <label>Quality (%)<input data-quality type="number" min="0" max="100" step="any" required value="${esc(item?.q??100)}"></label>
    </div>`;
  }).join("");
  $("editorFields").innerHTML=`<fieldset><legend>Museum</legend>${museumRows}</fieldset><fieldset><legend>Equipment</legend>${equipmentRows}</fieldset>`;
  editor.showModal();
}
$("setups").addEventListener("click",event=>{
  const button=event.target.closest("[data-edit-setup]");
  if(button)openEditor(button.dataset.editSetup);
});
editor.addEventListener("change",event=>{
  if(!event.target.matches("[data-mineral]"))return;
  const select=event.target.closest(".editor-row").querySelector("[data-modifier]");
  select.innerHTML=modifierOptions(event.target.value,select.value);
});
$("cancelEditor").addEventListener("click",()=>editor.close());
editor.querySelector("form").addEventListener("submit",event=>{
  event.preventDefault();
  const board=Object.fromEntries(rarity.map(r=>[r,[]])),slots={},minerals=new Set(),rings=new Set();
  const warn=message=>{$("editorStatus").textContent=message};
  for(const row of editor.querySelectorAll("[data-rarity]")){
    const m=row.querySelector("[data-mineral]").value,u=row.querySelector("[data-modifier]").value;
    if(m&&minerals.has(m))return warn("Each mineral can only fill one museum slot.");
    if(m)minerals.add(m);
    board[row.dataset.rarity].push({m:m||null,u:m?u:"None"});
  }
  for(const row of editor.querySelectorAll("[data-slot]")){
    const n=row.querySelector("[data-item]").value;
    if(!n)continue;
    if(restrictedRings.has(n)&&rings.has(n))return warn(n+" can only be equipped once.");
    rings.add(n);
    const k=row.dataset.slot,m=row.querySelector("[data-mutation]").value,l=row.querySelector("[data-stars]").value,q=row.querySelector("[data-quality]").valueAsNumber;
    const prev=initialSlots[k];
    slots[k]=prev?.n===n&&(prev.m||"None")===m&&String(prev.l||"6")===l&&(prev.q??100)===q?prev:{n,m,l,q};
  }
  const side=editingSide;
  saved["custom"+side]={board,slots};
  for(const kind of ["museum","equip"])saved[kind+side]="custom";
  if(!linked)try{localStorage.setItem("pt-loadcompare",JSON.stringify(saved))}catch{}
  editor.close();
  refresh();
});
document.addEventListener("input",event=>{
  const el=event.target;
  if(!el.matches("#setups input"))return;
  saved[el.id]=el.value;
  if(!linked)try{localStorage.setItem("pt-loadcompare",JSON.stringify(saved))}catch{}
  render();
});
document.addEventListener("change",event=>{
  const el=event.target;
  if(!el.matches("#rings,#setups select"))return;
  if(el.id.startsWith("build")&&el.value){
    const side=el.id.slice(-1);
    $("museum"+side).value=el.value;
    $("equip"+side).value=el.value;
  }
  for(const input of document.querySelectorAll("#rings,#setups select"))saved[input.id]=input.value;
  if(!linked)try{localStorage.setItem("pt-loadcompare",JSON.stringify(saved))}catch{}
  render();
});
$("share").addEventListener("click",async()=>{
  if(!comparison)return;
  try{
    const url=new URL(parentToolkit.location.href);
    url.search="";
    url.searchParams.set("comparison",await window.ptPackText(JSON.stringify(comparison)));
    url.hash="loadcompare";
    try{
      await navigator.clipboard.writeText(url.href);
      $("status").textContent="Comparison link copied.";
    }catch{
      const link=$("shareLink");
      link.href=url.href;link.hidden=false;link.target="_blank";link.rel="noopener";
      $("status").textContent="Copy the address from the share link.";
    }
  }catch{$("status").textContent="Could not create the comparison link."}
});
$("leaveShare").addEventListener("click",()=>{
  const url=new URL(parentToolkit.location.href);
  url.searchParams.delete("comparison");
  parentToolkit.history.replaceState(null,"",url);
  shared=false;comparison=null;
  $("sources").hidden=false;$("leaveShare").hidden=true;
  $("results").hidden=true;$("shareActions").hidden=true;
  refresh();
});
function validSetup(side){
  return side&&typeof side.museum==="object"&&side.museum&&
    side.equipment&&typeof side.equipment.totals==="object"&&side.equipment.totals&&
    typeof side.equipment.slots==="object"&&side.equipment.slots;
}
async function start(){
  const payload=new URL(parentToolkit.location.href).searchParams.get("comparison");
  if(payload){
    shared=true;
    try{
      const data=JSON.parse(await window.ptUnpackText(payload));
      if(!Array.isArray(data)||data.length!==2||!data.every(validSetup))throw Error("Invalid comparison");
      drawComparison(data);
      comparison=data;
      $("sources").hidden=true;
      $("results").hidden=false;
      $("shareActions").hidden=false;
      $("leaveShare").hidden=false;
      $("status").textContent="Shared comparison";
      return;
    }catch{
      shared=false;
      await refresh();
      $("status").textContent="This comparison link could not be opened.";
      return;
    }
  }
  await refresh();
}
window.ptRefresh=refresh;
start();
})();
