// Garde l'appli disponible hors connexion. À chaque mise à jour, changer V ici et ?v= dans index.html : sinon le cache de 10 minutes de GitHub Pages mélange anciens et nouveaux fichiers.
const V="planner-v10",F=["./","style.css","store.js","app.js","corps.js","manifest.webmanifest","icon-192.png","aube.jpg","jour.jpg","soir.jpg","nuit.jpg"];
addEventListener("install",e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F.map(x=>new Request(x,{cache:"reload"})))).then(()=>skipWaiting())));
addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V&&x.startsWith("planner-")).map(x=>caches.delete(x)))).then(()=>clients.claim())));
addEventListener("fetch",e=>{const r=e.request,u=new URL(r.url);if(r.method!=="GET"||u.hostname.endsWith("workers.dev")||u.port==="8788")return;
  const net=()=>fetch(r,r.mode==="navigate"?{}:{cache:"no-cache"}).then(x=>{if(x.ok){const c=x.clone();caches.open(V).then(k=>k.put(r,c))}return x});
  if(/\.(jpg|png|woff2)$/.test(u.pathname))e.respondWith(caches.match(r).then(m=>m||net()));
  else e.respondWith(net().catch(()=>caches.match(r,{ignoreSearch:true}).then(m=>m||(r.mode==="navigate"?caches.match("./"):Response.error()))))});
