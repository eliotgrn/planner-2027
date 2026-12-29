/* Tout est enregistré sur l'appareil à chaque modification, puis synchronisé avec le compte :
   envoi des changements, récupération toutes les 15 s quand l'appli est ouverte et dès qu'on y revient. */
(function(){
  var KEY="pl:data", SKEY="pl:sync", store=null;
  try{store=JSON.parse(localStorage.getItem(KEY)||"null")}catch(e){}
  function save(){try{localStorage.setItem(KEY,JSON.stringify(store))}catch(e){}}
  if(!store)store={};

  /* état de synchro : cur = curseur serveur, pend = éléments à envoyer, known = maj serveur connue par élément */
  var sy=null;try{sy=JSON.parse(localStorage.getItem(SKEY)||"null")}catch(e){}
  if(!sy||typeof sy!=="object")sy={};
  sy.cur=sy.cur||0;sy.pend=sy.pend||{};sy.known=sy.known||{};
  function saveSy(){try{localStorage.setItem(SKEY,JSON.stringify(sy))}catch(e){}}
  var SEP="\u0001", K=function(c,id){return c+SEP+id};
  var gen={}; /* compteur de modifications par élément, pour ne pas effacer un « à envoyer » modifié pendant l'envoi */
  function marque(c,id){var k=K(c,id);sy.pend[k]=1;gen[k]=(gen[k]||0)+1;saveSy();planifie()}

  var listeners=new Set();
  function notify(){listeners.forEach(function(f){try{f()}catch(e){}})}
  addEventListener("storage",function(e){
    if(e.key===KEY){try{store=JSON.parse(e.newValue||"{}")||{}}catch(x){}notify()}
    if(e.key===SKEY){try{var n=JSON.parse(e.newValue||"null");if(n)sy=n}catch(x){}}
  });
  var clone=function(o){return JSON.parse(JSON.stringify(o))};
  var rid=function(){return Date.now().toString(36)+Math.random().toString(36).slice(2,8)};

  /* ---------- synchro avec le compte ---------- */
  var etat={dispo:null,connecte:!!sy.email,email:sy.email||null,mode:"",msg:""}, subs=new Set();
  function pub(mode,msg){if(mode!=null)etat.mode=mode;if(msg!=null)etat.msg=msg;subs.forEach(function(f){try{f(etat)}catch(e){}})}
  async function api(meth,route,body){
    var r=await fetch("api/"+route,{method:meth,credentials:"same-origin",headers:meth==="GET"?{}:{"content-type":"application/json","x-vie":"1"},body:body?JSON.stringify(body):undefined,cache:"no-store"});
    var j=null;try{j=await r.json()}catch(e){}
    if(!j)throw{code:"indispo",status:r.status};
    if(!r.ok||j.ok===false)throw{code:j.err||"erreur",status:r.status};
    return j}
  function tousLesElements(){var L=[];Object.keys(store).forEach(function(c){var o=store[c];if(o&&typeof o==="object")Object.keys(o).forEach(function(id){L.push([c,id])})});return L}

  async function pousser(){
    var keys=Object.keys(sy.pend);if(!keys.length)return 0;
    var lot=keys.slice(0,400),vus={},items=lot.map(function(k){var p=k.split(SEP),c=p[0],id=p[1],d=(store[c]||{})[id];vus[k]=gen[k]||0;return d?{col:c,id:id,data:d}:{col:c,id:id,del:1}});
    await api("POST","sync",{items:items});
    lot.forEach(function(k){if((gen[k]||0)===vus[k])delete sy.pend[k]});saveSy();
    return lot.length}
  async function tirer(){
    var j=await api("GET","sync?depuis="+(sy.cur||0)),chg=false,max=sy.cur||0;
    (j.items||[]).forEach(function(it){
      var k=K(it.col,it.id);if(it.maj>max)max=it.maj;
      if(sy.pend[k])return;                         /* modification locale pas encore envoyée : elle gagne */
      if((sy.known[k]||0)>=it.maj)return;          /* déjà connu */
      sy.known[k]=it.maj;
      if(it.del){if(store[it.col]&&it.col in store&&store[it.col][it.id]!==undefined){delete store[it.col][it.id];chg=true}}
      else{var a=JSON.stringify((store[it.col]||{})[it.id]===undefined?null:store[it.col][it.id]),b=JSON.stringify(it.data);if(a!==b){(store[it.col]=store[it.col]||{})[it.id]=it.data;chg=true}}
    });
    sy.cur=max;saveSy();
    if(chg){save();notify()}
    return j}
  var enCours=false,encore=false,tAuto=null;
  async function tour(){
    if(!etat.connecte)return;
    if(enCours){encore=true;return}
    enCours=true;
    try{
      if(!navigator.onLine)throw{code:"horsligne"};
      if(!sy.migre){                                  /* 1re connexion sur cet appareil : on récupère tout, puis on envoie ce qui n'existe qu'ici */
        sy.cur=0;var j=await tirer(),serv={};(j.items||[]).forEach(function(it){serv[K(it.col,it.id)]=1});
        tousLesElements().forEach(function(p){var k=K(p[0],p[1]);if(!serv[k])sy.pend[k]=1});
        sy.migre=1;saveSy()}
      while(await pousser()){}
      await tirer();
      pub(Object.keys(sy.pend).length?"wait":"ok","Synchronisé à "+new Date().toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"}));
    }catch(e){
      if(e&&e.code==="session"){etat.connecte=false;delete sy.email;saveSy();pub("","Session expirée : reconnecte-toi.")}
      else pub("wait",e&&e.code==="horsligne"?"Hors ligne : tout est gardé ici, envoi au retour du réseau.":"Pas de réseau pour l'instant : tout est gardé ici.");
    }
    enCours=false;if(encore){encore=false;setTimeout(tour,300)}
  }
  function planifie(){if(!etat.connecte)return;clearTimeout(tAuto);tAuto=setTimeout(tour,1200)}
  setInterval(function(){if(!document.hidden)tour()},15000);
  document.addEventListener("visibilitychange",function(){if(!document.hidden)tour()});
  addEventListener("online",function(){tour()});
  addEventListener("pageshow",function(){tour()});

  async function verifier(){
    try{var j=await api("GET","etat");etat.dispo=true;etat.compteExiste=j.compteExiste;
      if(j.connecte){etat.connecte=true;etat.email=j.email;sy.email=j.email;saveSy();pub(null,null);tour()}
      else{etat.connecte=false;etat.email=null;if(sy.email){delete sy.email;saveSy()}pub("",sy.migre?"Déconnecté.":"")}
    }catch(e){etat.dispo=!!sy.email;if(sy.email){etat.connecte=true;pub("wait","Pas de réseau pour l'instant : tout est gardé ici.")}else pub("","")}
  }
  async function entrer(route,email,mdp){
    var j=await api("POST",route,{email:email,mdp:mdp});
    etat.connecte=true;etat.email=j.email;sy.email=j.email;sy.migre=0;sy.known={};sy.cur=0;saveSy();
    pub("busy","Synchronisation…");await tour();return j}
  /* se déconnecter efface les données de l'appareil : elles restent sur le compte */
  async function sortir(){
    await tour();if(Object.keys(sy.pend).length)throw{code:"attente"};
    try{await api("POST","deconnexion")}catch(e){throw{code:"horsligne"}}
    store={};save();sy={cur:0,pend:{},known:{}};saveSy();etat.connecte=false;etat.email=null;pub("","Déconnecté.");notify()}

  window.SYNC={etat:function(){return etat},abonner:function(f){subs.add(f);f(etat)},
    connexion:function(e,m){return entrer("connexion",e,m)},inscription:function(e,m){return entrer("inscription",e,m)},
    deconnexion:sortir,maintenant:tour};
  window.DB={
    tout:function(c){return store[c]||{}},
    lire:function(c,id){var d=(store[c]||{})[id];return d?clone(d):null},
    ecrire:function(L){L.forEach(function(x){var c=x[0],id=x[1],d=x[2];store[c]=store[c]||{};if(d)store[c][id]=clone(d);else delete store[c][id];marque(c,id)});save();notify()},
    id:rid,ecouter:function(f){listeners.add(f)},export:function(){return clone(store)}};
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",verifier);else setTimeout(verifier,0);
})();
