// Home: three quick asks, a link to My gear, and every page as a card (pages come from 07-hubs.js)
const PW=window.parent;
const $=id=>document.getElementById(id);
const adv=()=>{try{return !!PW.ptSettings().adv}catch(e){return false}};
const GOALS=[["money","Money","moneymaker"],["onetap","One-tap luck"],["hybrid","Museum hunting"],["size","Biggest minerals"],["items","Most minerals"],["dredge","Dredge Master"],["tomb","Pharaoh's Tomb"]];
$("goals").innerHTML=GOALS.map(([g,l,t])=>`<button type="button" class="go" data-goal="${g}"${t?` data-tool="${t}"`:""}>${esc(l)}</button>`).join("");
function drawPages(){
  const G=(PW.ptGroups||[]).filter(g=>g[5]&&g[0]!=="g-more");
  $("jobs").innerHTML=G.map(([gid,title,col,tabs,items,blurb])=>{
    const sub=tabs?items.filter(x=>!x[5]||adv()).map(x=>esc(x[1])).join(" · "):"";
    return `<button type="button" class="job" data-page="${gid}"><b>${esc(title)}</b><span>${esc(blurb)}</span>${sub?`<small>${sub}</small>`:""}</button>`}).join("");
}
function drawGear(){
  let has=false;try{const inv=JSON.parse(localStorage.getItem("pt-inv")||"{}");has=!!(inv&&inv.has&&Object.keys(inv.has).length)}catch(e){}
  try{const c=JSON.parse(localStorage.getItem("pcalc")||"null");if(c&&((c.pan&&c.pan!=="Rusty Pan")||(c.shovel&&c.shovel!=="Rusty Shovel")))has=true}catch(e){}
  $("gearH").textContent=has?"My gear":"Set up your gear";
  $("gearS").textContent=has?"Change your pan, shovel, equipment, museum or boosts.":"Enter your pan, shovel, equipment and museum once. Every answer then uses your own numbers.";
}
drawPages();drawGear();
const MINS=(window.parent.PTDATA&&window.parent.PTDATA.mins)||[];
const openMin=n=>{try{PW.ptCurMin=n;PW.show("odds")}catch(e){}};
function drawPick(){
  const q=$("mq").value.trim().toLowerCase();
  const hits=q?MINS.filter(m=>m.n.toLowerCase().includes(q)).slice(0,6):[];
  $("mpick").innerHTML=hits.map(m=>`<button type="button" class="mh" data-min="${esc(m.n)}">${m.ic?`<img src="${m.ic}" alt="">`:""}<b>${esc(m.n)}</b><small>${esc(m.r||"")}</small></button>`).join("");
}
$("mq").addEventListener("input",drawPick);
$("mq").addEventListener("keydown",e=>{if(e.key==="Enter"){const b=$("mpick").querySelector("[data-min]");if(b)openMin(b.dataset.min)}});
document.addEventListener("click",e=>{
  const m=e.target.closest("[data-min]");if(m){openMin(m.dataset.min);return}
  const g=e.target.closest("[data-goal]");
  if(g&&!g.dataset.tool){try{PW.ptCallTool("bestbuild","ptGoal",g.dataset.goal)}catch(err){}return}
  const t=e.target.closest("[data-tool]");if(t){try{PW.show(t.dataset.tool)}catch(err){}return}
  const b=e.target.closest("[data-page]");if(b)try{PW.ptPageGo(b.dataset.page)}catch(err){}
});
window.ptRefresh=()=>{drawPages();drawGear()};
