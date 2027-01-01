// Une version = un lot de fichiers complet, servi tel quel, en ligne comme hors connexion.
// À chaque mise à jour, changer le numéro à quatre endroits : ici, data-ver et ?v= dans index.html, VER dans app.js (tests/version.mjs vérifie).
const N="28",V="planner-v"+N,F=["./","style.css","store.js","app.js","corps.js","manifest.webmanifest","icon-192.png","aube.jpg","jour.jpg","soir.jpg","nuit.jpg"];
addEventListener("install",e=>e.waitUntil((async()=>{
  const R=await Promise.all(F.map(async x=>{const r=await fetch(x,{cache:"reload"});if(!r.ok)throw Error(x);return[x,r]}));
  const txt=x=>R.find(r=>r[0]===x)[1].clone().text(); // lot mélangé pendant une publication : on garde l'ancien et on réessaie plus tard
  if(!(await txt("./")).includes(`data-ver="${N}"`)||!(await txt("app.js")).includes(`VER='${N}'`))throw Error("versions");
  const c=await caches.open(V);await Promise.all(R.map(([x,r])=>c.put(x,r)));await skipWaiting()})()));
addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V&&x!=="planner-polices"&&x.startsWith("planner-")).map(x=>caches.delete(x)))).then(()=>clients.claim())));
addEventListener("fetch",e=>{const r=e.request,u=new URL(r.url);if(r.method!=="GET")return;
  if(u.origin===location.origin&&r.cache!=="reload")e.respondWith(caches.open(V).then(c=>c.match(r.mode==="navigate"?"./":r,{ignoreSearch:true})).then(m=>m||fetch(r.mode==="navigate"?r.url:r,{cache:"no-cache"})));
  else if(/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname))e.respondWith(caches.open("planner-polices").then(async c=>{const m=await c.match(r);if(m)return m;const x=await fetch(r);if(x.ok||x.type==="opaque")c.put(r,x.clone());return x}))});
