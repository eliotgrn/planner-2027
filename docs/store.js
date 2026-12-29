/* Tout est enregistré sur l'appareil, à chaque modification. Format : { collection: { id: document } }, voir SCHEMA.md. */
(function(){
  const KEY="pl:data",listeners=new Set(),clone=o=>JSON.parse(JSON.stringify(o));
  let store=null,plein=false;
  try{store=JSON.parse(localStorage.getItem(KEY)||"null")}catch(e){}
  if(!store||typeof store!=="object")store={};
  const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(store));plein=false}catch(e){plein=true}};
  const notify=()=>listeners.forEach(f=>{try{f()}catch(e){}});
  addEventListener("storage",e=>{if(e.key===KEY){try{store=JSON.parse(e.newValue||"{}")||{}}catch(x){}notify()}});
  /* demande au navigateur de ne pas effacer ces données tout seul */
  navigator.storage?.persist?.().catch(()=>{});
  window.DB={
    tout:c=>store[c]||{},
    lire:(c,id)=>{const d=(store[c]||{})[id];return d?clone(d):null},
    ecrire(L){L.forEach(([c,id,d])=>{store[c]=store[c]||{};if(d)store[c][id]=clone(d);else delete store[c][id]});save();notify()},
    id:()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8),
    ecouter:f=>listeners.add(f),
    export:()=>clone(store),
    vide:()=>!Object.values(store).some(o=>Object.keys(o||{}).length),
    plein:()=>plein,
    /* ajoute le contenu d'une sauvegarde ; à identifiant égal, le fichier remplace */
    importer(txt){
      const j=JSON.parse(txt),d=j&&j.app==="planner"&&j.data;let n=0;if(!d||typeof d!=="object")throw new Error("format");
      for(const c of Object.keys(d)){if(!/^[a-z][A-Za-z0-9_]{1,40}$/.test(c)||!d[c]||typeof d[c]!=="object")continue;
        store[c]=store[c]||{};for(const id of Object.keys(d[c])){const x=d[c][id];if(id!=="__proto__"&&x&&typeof x==="object"){store[c][id]=clone(x);n++}}}
      save();notify();return n}
  };
})();
