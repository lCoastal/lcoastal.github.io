// the Database page: the three lists of look-up pages (07-hubs.js) as cards
const PW=window.parent,G=PW.ptGroups||[],TL=PW.ptToolList||[];
const desc=x=>x[4]||(TL.find(t=>t.id===x[0])||{}).desc||"";
const nm=x=>x[3]||x[1];
document.getElementById("dbs").innerHTML=["g-dbmin","g-dbgear","g-dbboost","g-dbworld"].map(id=>{const g=G.find(x=>x[0]===id);if(!g)return "";
  return `<section class="dbg"><h2>${esc(g[1])}</h2><div class="jobs">${g[4].map(x=>`<button type="button" class="job" data-t="${x[0]}"${x[2]?` data-sub="${x[2]}"`:""}><b>${esc(nm(x))}</b><span>${esc(desc(x))}</span></button>`).join("")}</div></section>`}).join("");
document.addEventListener("click",e=>{const b=e.target.closest("[data-t]");if(!b)return;try{if(b.dataset.sub)PW.openHubTab(b.dataset.t,b.dataset.sub);else PW.show(b.dataset.t)}catch(err){}});
