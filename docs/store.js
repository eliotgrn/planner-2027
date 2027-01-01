/* Tout est enregistré sur l'appareil à chaque modification, puis synchronisé avec le compte quand il est relié.
   Même élément modifié sur deux appareils : fusion champ par champ ; pour un même champ, l'appareil qui synchronise en dernier gagne. */
(function(){
  const API=location.hostname==="localhost"?"http://localhost:8788":"https://planner-2027-api.ps2vvnvynb.workers.dev";
  const KEY="pl:data",SK="pl:compte",DEBUT=1798560000000; /* avant cette date, le compte ne contient que la copie de départ */
  const listeners=new Set(),clone=o=>o===undefined?undefined:JSON.parse(JSON.stringify(o)),mm=(a,b)=>JSON.stringify(tri(a))===JSON.stringify(tri(b));
  const obj=o=>!!o&&typeof o==="object"&&!Array.isArray(o),tri=o=>Array.isArray(o)?o.map(tri):obj(o)?Object.fromEntries(Object.keys(o).sort().filter(k=>o[k]!==undefined).map(k=>[k,tri(o[k])])):o===undefined?null:o;
  let store=null,plein=false,sy=null;
  const lis=k=>{try{return JSON.parse(localStorage.getItem(k)||"null")}catch(e){return null}};
  store=lis(KEY);if(!obj(store))store={};
  /* cle = session, cur = dernière version reçue, su = version connue par élément, att = à envoyer avec l'état d'avant */
  /* qui = numéro du compte auquel appartiennent les données de l'appareil */
  const neuf=()=>({cle:"",qui:0,cur:0,su:{},att:{},debut:0});sy=lis(SK);if(!obj(sy))sy=neuf();
  const ecr=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));plein=false}catch(e){plein=true}},save=()=>ecr(KEY,store),saveSy=()=>ecr(SK,sy);
  const notify=()=>listeners.forEach(f=>{try{f()}catch(e){}});
  addEventListener("storage",e=>{if(e.key===KEY){store=lis(KEY)||{};notify()}if(e.key===SK)sy=lis(SK)||neuf()});
  navigator.storage?.persist?.().catch(()=>{});
  const S="\u0001",val=k=>{const[c,i]=k.split(S);return(store[c]||{})[i]},met=(k,d)=>{const[c,i]=k.split(S);store[c]=store[c]||{};if(d)store[c][i]=d;else delete store[c][i]};
  /* le planner a ses propres finances : celles de l'appli Finance (noms sans p_) ne sont ni lues ni modifiées.
     Une ancienne version les partageait : ses saisies sont reprises une fois, le reste est laissé. */
  const VIEUX=["saisies","prevues","reglages"],NOM={saisies:"p_saisies"};
  if(VIEUX.some(c=>store[c])){
    for(const i in store.saisies||{}){const k="p_saisies"+S+i;if(!val(k)){const d=store.saisies[i];met(k,d);if(sy.cle)sy.att[k]=clone(d)}}
    VIEUX.forEach(c=>delete store[c]);for(const k in sy.att)if(!k.startsWith("p_"))delete sy.att[k];
    save();saveSy()}
  const marque=(k,avant)=>{if(!sy.cle)return;if(!(k in sy.att))sy.att[k]=avant===undefined?null:avant};
  function poser(k,d){const a=clone(val(k));if(mm(a,d||undefined))return;marque(k,a);met(k,d&&clone(d))}

  function fusion(base,ici,la){ /* trois versions : départ, cet appareil, compte */
    if(mm(ici,la)||mm(ici,base))return la;if(mm(la,base))return ici;
    if(obj(ici)&&obj(la)){const r={};for(const k of new Set([...Object.keys(la),...Object.keys(ici)])){const v=fusion(obj(base)?base[k]:undefined,ici[k],la[k]);if(v!==undefined)r[k]=v}return r}
    return ici||la}

  let mode="",subs=new Set();const pub=m=>{mode=m;subs.forEach(f=>f(m))};
  async function api(meth,route,body){
    const r=await fetch(API+route,{method:meth,cache:"no-store",headers:{...(sy.cle?{authorization:"Bearer "+sy.cle}:{}),...(body?{"content-type":"application/json"}:{})},body:body&&JSON.stringify(body)});
    const j=await r.json();if(!j.ok)throw{code:j.err};return j}
  async function tirer(){
    const cle=sy.cle,j=await api("GET","/sync?depuis="+sy.cur);if(sy.cle!==cle)return;if(j.qui)sy.qui=j.qui;let chg=false;for(const x of j.items)sy.cur=Math.max(sy.cur,x.maj);j.items=j.items.filter(x=>x.col.startsWith("p_"));
    if(sy.debut){ /* première liaison : ce qui est déjà sur l'appareil est gardé et complète le compte */
      const vus=new Set(),vieux=j.items.filter(x=>x.maj<DEBUT&&!x.del&&x.col.startsWith("p_")),copie=vieux.length>0&&vieux.filter(x=>val(x.col+S+x.id)).length>vieux.length/2;
      for(const x of j.items){const k=x.col+S+x.id,v=val(k);vus.add(k);if(v?x.maj<DEBUT&&!mm(v,x.data):copie&&vieux.includes(x))sy.att[k]=x.data}
      for(const c in store)for(const i in store[c])if(!vus.has(c+S+i))sy.att[c+S+i]=null;
      sy.debut=0}
    for(const x of j.items){const k=x.col+S+x.id;if((sy.su[k]||0)>=x.maj)continue;sy.su[k]=x.maj;
      const la=x.del?undefined:x.data;let v=la;
      if(k in sy.att){v=fusion(sy.att[k]===null?undefined:sy.att[k],val(k),la);if(mm(v,la))delete sy.att[k];else sy.att[k]=la===undefined?null:clone(la)}
      if(!mm(v,val(k))){met(k,clone(v));chg=true}}
    save();saveSy();if(chg)notify()}
  async function pousser(){ /* vrai si le compte avait plus récent : il faut relire */
    const cle=sy.cle,L=Object.keys(sy.att).slice(0,300);if(!L.length)return false;
    const env=L.map(k=>{const[col,id]=k.split(S);return{col,id,data:clone(val(k))||null,vu:sy.su[k]||0}}),j=await api("POST","/sync",{items:env});if(sy.cle!==cle)return false;
    const rep=new Map(j.items.map(x=>[x.col+S+x.id,x]));let relire=false;
    L.forEach((k,n)=>{const r=rep.get(k);if(!r){delete sy.att[k];return}if(!r.ok){relire=true;return}
      sy.su[k]=r.maj;const e=env[n].data;if(mm(val(k),e||undefined))delete sy.att[k];else sy.att[k]=e});
    saveSy();return relire||Object.keys(sy.att).length>0}
  let court=null,encore=false,t=null;
  function tour(){if(!sy.cle)return Promise.resolve();if(court){encore=true;return court}
    court=(async()=>{try{let n=0;do{await tirer()}while(await pousser()&&++n<20);pub("ok")}
      catch(e){if(e&&e.code==="session"){sy.cle="";saveSy();pub("")}else pub("wait")}
      court=null;if(encore){encore=false;plan(300)}})();return court}
  function plan(ms){clearTimeout(t);if(sy.cle)t=setTimeout(tour,ms)}
  setInterval(()=>{if(!document.hidden)tour()},10000);
  document.addEventListener("visibilitychange",()=>tour());addEventListener("online",()=>tour());addEventListener("pageshow",()=>tour());

  /* si l'appareil contient encore les données d'un autre compte, elles ne passent jamais dans le nouveau */
  async function entrer(route,body){
    const reste=sy.qui&&Object.keys(sy.att).length>0;if(reste&&route==="/inscription")throw{code:"autre"};
    const j=await api("POST",route,body);if(sy.qui&&j.qui!==sy.qui){if(reste)throw{code:"autre"};store={};save();notify()}
    sy={...neuf(),cle:j.cle,qui:j.qui||0,debut:1};saveSy();pub("busy");await tour()}
  window.SYNC={relie:()=>!!sy.cle,mode:()=>mode,abonner(f){subs.add(f)},maintenant:tour,
    connexion:(email,mdp)=>entrer("/connexion",{email,mdp}),inscription:(email,mdp)=>entrer("/inscription",{email,mdp}),motdepasse:(code,mdp)=>entrer("/motdepasse",{code,mdp}),
    async deconnexion(){await tour();if(Object.keys(sy.att).length||mode!=="ok")throw{code:"attente"};await api("POST","/deconnexion");store={};sy=neuf();save();saveSy();pub("");notify()}};
  window.DB={
    tout:c=>store[c]||{},
    lire:(c,id)=>{const d=(store[c]||{})[id];return d?clone(d):null},
    ecrire(L){L.forEach(([c,id,d])=>poser(c+S+id,d));save();saveSy();notify();plan(800)},
    id:()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8),
    ecouter:f=>listeners.add(f),
    export:()=>clone(store),
    vide:()=>!Object.values(store).some(o=>Object.keys(o||{}).length),
    plein:()=>plein,
    /* ajoute le contenu d'une sauvegarde ; à identifiant égal, le fichier remplace */
    importer(txt){
      const j=JSON.parse(txt),d=j&&j.app==="planner"&&j.data;let n=0;if(!obj(d))throw new Error("format");
      for(const c of Object.keys(d)){if(!/^[a-z][A-Za-z0-9_]{1,40}$/.test(c)||!obj(d[c])||VIEUX.includes(c)&&!NOM[c])continue;
        for(const id of Object.keys(d[c]))if(id!=="__proto__"&&obj(d[c][id])){poser((NOM[c]||c)+S+id,d[c][id]);n++}}
      save();saveSy();notify();plan(300);return n}
  };
  if(sy.cle){mode="busy";setTimeout(tour,0)}
})();
