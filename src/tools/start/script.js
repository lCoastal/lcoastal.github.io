// every page of the toolkit as a card, from the menu's page list (07-hubs.js)
const PW=window.parent,nerdy=!(PW.document.getElementById("g-research")||{}).hidden,G=(PW.ptGroups||[]).filter(g=>g[5]&&(nerdy||g[0]!=="g-research"));
const jobs=document.getElementById("jobs");
jobs.innerHTML=G.map(([gid,title,col,tabs,items,blurb])=>{
  const sub=tabs?items.map(x=>esc(x[1])).join(" · "):"";
  return `<button type="button" class="job" data-page="${gid}"><b>${esc(title)}</b><span>${esc(blurb)}</span>${sub?`<small>${sub}</small>`:""}</button>`}).join("");
jobs.addEventListener("click",e=>{const b=e.target.closest("[data-page]");if(b)try{PW.ptPageGo(b.dataset.page)}catch(err){}});
