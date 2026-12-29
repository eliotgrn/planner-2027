{
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),cap=t=>t?t[0].toUpperCase()+t.slice(1):'';
const eur=n=>{n=Math.round(n*100)/100;return n.toLocaleString('fr-FR',{minimumFractionDigits:n%1?2:0,maximumFractionDigits:2})+' €'};
const nb=(n,d=1)=>n.toLocaleString('fr-FR',{maximumFractionDigits:d}),pl=(n,m)=>n+' '+m+(n>1?'s':'');
const M=['Mollet','Adducteur','Ischio-fessier','Quadriceps','Lombaire','Abdos','Avant-bras','Biceps','Triceps','Deltoïde antérieur','Deltoïde latéral','Deltoïde postérieur','Pectoraux','Dos'];
/* dates : texte AAAA-MM-JJ, heures : minutes depuis minuit */
const two=n=>String(n).padStart(2,'0'),D=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)},I=d=>d.getFullYear()+'-'+two(d.getMonth()+1)+'-'+two(d.getDate());
const today=()=>I(new Date()),now=()=>{const d=new Date();return d.getHours()*60+d.getMinutes()};
const N=s=>Date.UTC(+s.slice(0,4),+s.slice(5,7)-1,+s.slice(8))/864e5,wd=s=>(N(s)+3)%7; /* 0 = lundi */
const add=(s,n)=>new Date((N(s)+n)*864e5).toISOString().slice(0,10),monday=s=>add(s,-wd(s));
const hm=m=>two(Math.floor(m/60)%24)+':'+two(m%60),mn=t=>{const[a,b]=t.split(':');return a*60+ +b};
const F=(s,o)=>D(s).toLocaleDateString('fr-FR',o),long=s=>F(s,{weekday:'long',day:'numeric',month:'long'}),court=s=>s===today()?"aujourd'hui":s===add(today(),1)?'demain':s===add(today(),-1)?'hier':F(s,{weekday:'short',day:'numeric',month:'short',...(s.slice(0,4)!==today().slice(0,4)?{year:'numeric'}:{})});
const vals=c=>Object.entries(DB.tout(c)).map(([id,x])=>({...x,id}));

let S={v:'jour',day:today(),span:'jour',pd:today(),pv:innerWidth<700?'jour':'sem',off:[],q:null,more:false,seg:'taches',esp:'',hist:false,bil:monday(today())};
let vu=today();

/* ---------- écritures, avec annulation ---------- */
let tU=0;
function tx(L,txt){const old=L.map(([c,id])=>[c,id,DB.lire(c,id)]);DB.ecrire(L);if(txt)dire(txt,()=>DB.ecrire(old))}
function dire(txt,undo){$('ut').textContent=txt;$('ub').hidden=!undo;$('undo').hidden=false;clearTimeout(tU);tU=setTimeout(()=>$('undo').hidden=true,7000);$('ub').onclick=()=>{$('undo').hidden=true;undo()}}
const moi=()=>DB.lire('p_reglages','moi')||{};
const J=d=>DB.tout('p_jours')[d]||{},setJ=(d,p)=>DB.ecrire([['p_jours',d,{...J(d),...p}]]);
const DEF={esp:[{i:'perso',t:'Perso',k:'#ece6d8'}]},liste=k=>DB.tout('p_listes')[k]?.l||DEF[k]||[];
const sp=i=>liste('esp').find(x=>x.i===i)||{i,t:'Autre',k:'#aab4be'};

/* ---------- événements et répétitions ---------- */
function tombe(e,d){if(e.d>d)return false;if(!e.r)return e.j&&e.df?d<=e.df:e.d===d;if(e.fin&&d>e.fin||e.ex?.includes(d))return false;const n=N(d)-N(e.d);
 switch(e.r){case'j':return true;case'o':return wd(d)<5;case's':return n%7===0;case's2':return n%14===0;case'm':return d.slice(8)===e.d.slice(8);case'a':return d.slice(5)===e.d.slice(5)}return false}
const occ=(d,all)=>vals('p_ev').filter(e=>(all||!S.off.includes(e.c))&&tombe(e,d)).sort((a,b)=>a.s-b.s||b.e-a.e),heures=(d,all)=>occ(d,all).filter(e=>!e.j);
function lanes(l){const o=[];let g=[],end=-1;const fl=()=>{const n=Math.max(0,...g.map(x=>x.k))+1;g.forEach(x=>o.push({...x,n}));g=[]};for(const e of l){if(e.s>=end&&g.length)fl();if(!g.length)end=-1;let k=0;while(g.some(x=>x.k===k&&x.e.e>e.s))k++;g.push({e,k});end=Math.max(end,e.e)}fl();return o}
const net=o=>{const x={...o};delete x.id;return x};
/* appliquer une modification à : une seule date, les suivantes, toute la série */
function change(e,on,v,scope){const o=net(e);
 if(!e.r)return[['p_ev',e.id,v]];
 if(scope==='un')return[['p_ev',e.id,{...o,ex:[...(o.ex||[]),on]}],...(v?[['p_ev',DB.id(),{...v,r:'',fin:'',ex:[]}]]:[])];
 if(scope==='suite'&&on>e.d)return[['p_ev',e.id,{...o,fin:add(on,-1)}],...(v?[['p_ev',DB.id(),{...v,ex:(o.ex||[]).filter(x=>x>on)}]]:[])];
 if(!v)return[['p_ev',e.id,null]];const k=N(v.d)-N(on);return[['p_ev',e.id,{...v,d:add(e.d,k),ex:(o.ex||[]).map(x=>add(x,k))}]]}

/* ---------- formulaire unique ---------- */
function form(titre,champs,v,ok,suppr,vif){
 const inp=([k,l,t,o])=>{const x=v[k]??'',a=`id="f-${k}" name="${k}"`;
  if(t==='check')return`<label class="chk f"><input type="checkbox" ${a} ${x?'checked':''}>${l}</label>`;
  if(t==='select')return`<label data-k="${k}">${l}<select ${a}>${o.map(([i,n])=>`<option value="${esc(i)}" ${String(i)===String(x)?'selected':''}>${esc(n)}</option>`).join('')}</select></label>`;
  if(t==='area')return`<label class="f">${l}<textarea ${a}>${esc(x)}</textarea></label>`;
  return`<label data-k="${k}" class="${o==='f'?'f':''}">${l}<input ${a} type="${t==='num'?'text':t}" ${t==='num'?'inputmode="decimal"':''} ${o==='req'||o==='f'&&k==='t'?'required':''} value="${esc(t==='num'&&x!==''?String(x).replace('.',','):x)}" autocomplete="off"></label>`};
 $('df').innerHTML=`<h2 class="f" id="dt" style="font-size:24px;font-weight:300">${esc(titre)}</h2>${champs.map(inp).join('')}<p class="f sm" id="warn" aria-live="polite"></p><button type="button" class="pill" data-x="fermer">Fermer</button><button class="pill w">Enregistrer</button>${suppr?'<button type="button" class="pill f" data-x="suppr">Supprimer</button>':''}`;
 const lire=()=>Object.fromEntries(champs.map(([k,,t])=>{const e=$('f-'+k);return[k,t==='check'?e.checked:t==='num'?num(e.value):e.value.trim()]}));
 const maj=()=>vif&&vif(lire(),(k,on)=>{const e=$('df').querySelector(`[data-k="${k}"]`);if(e)e.hidden=!on},t=>$('warn').textContent=t);
 $('df').oninput=maj;$('df').onsubmit=e=>{e.preventDefault();const r=ok(lire());if(r)$('warn').textContent=r;else $('dlg').close()};
 $('df').onclick=e=>{const x=e.target.dataset?.x;if(x==='fermer')$('dlg').close();if(x==='suppr'){suppr(lire());$('dlg').close()}};
 maj();$('dlg').showModal();if(!v.id&&matchMedia('(hover:hover)').matches)$('df').querySelector('input')?.focus();else document.activeElement?.blur?.()}
const num=s=>{const n=parseFloat(String(s).replace(/\s/g,'').replace(',','.'));return isNaN(n)?null:Math.round(n*100)/100};
const espaces=()=>liste('esp').map(x=>[x.i,x.t]);
const REP=[['','Jamais'],['j','Tous les jours'],['o','Du lundi au vendredi'],['s','Toutes les semaines'],['s2','Toutes les deux semaines'],['m','Tous les mois'],['a','Tous les ans']];
function fEv(e,on){const neuf=!e.id,d0=on||e.d;
 form(neuf?'Nouvel événement':'Modifier',[['t','Titre','text','f'],['c','Espace','select',espaces()],['d','Jour','date','req'],['j','Journée entière','check'],['s','Début','time'],['e','Fin','time'],['df',"Jusqu'au",'date'],['l','Lieu','text','f'],['r','Répétition','select',REP],['fin','Répéter jusqu\'au','date'],...(e.r?[['sc','Appliquer à','select',[['un','Cette date seulement'],['suite','Cette date et les suivantes'],['tout','Toute la série']]]]:[]),['n','Notes','area']],
 {...e,id:e.id,d:d0,s:hm(e.s??540),e:hm(Math.min(1439,e.e??600)),sc:'un'},v=>{const s=mn(v.s||'0:0'),f=v.e==='00:00'?1440:mn(v.e||'0:0');if(!v.j&&f<=s)return'La fin doit être après le début.';
  const sc=v.sc||'tout',x={t:v.t,c:v.c,d:v.d,s:v.j?0:s,e:v.j?0:f,r:v.r,l:v.l,n:v.n,j:v.j,df:v.j&&v.df>v.d?v.df:'',fin:v.r?v.fin:'',ex:e.ex||[]};
  tx(neuf?[['p_ev',DB.id(),x]]:change(e,on,x,sc),neuf?'Ajouté : '+v.t:'Enregistré')},
 neuf?null:v=>tx(change(e,on,null,v.sc||'tout'),'Supprimé'),
 (v,vis,warn)=>{vis('s',!v.j);vis('e',!v.j);const seul=e.r&&v.sc==='un';vis('r',!seul);vis('fin',!!v.r&&!seul);vis('df',v.j&&(!v.r||seul));
  if(v.j||!v.d||!v.s||!v.e)return warn('');const s=mn(v.s),f=v.e==='00:00'?1440:mn(v.e);if(f<=s)return warn('La fin doit être après le début.');
  const o=heures(v.d,1).filter(x=>x.id!==e.id&&x.s<f&&x.e>s);warn(o.length?'Chevauche : '+o.map(x=>`${x.t} (${hm(x.s)})`).join(', '):'')})}
const projets=()=>[['','Aucun'],...vals('p_projets').sort((a,b)=>a.at-b.at).map(p=>[p.id,p.t])];
const fT=t=>form(t.id?'Modifier la tâche':'Nouvelle tâche',[['t','À faire','text','f'],['c','Espace','select',espaces()],['d','Pour le','date'],['p','Projet','select',projets()],['pr','Prioritaire','check'],['n','Notes','area']],t,v=>{tx([['p_taches',t.id||DB.id(),{f:t.f||'',at:t.at||Date.now(),...v}]],t.id?'Enregistré':'Ajouté : '+v.t)},t.id?()=>tx([['p_taches',t.id,null]],'Supprimé'):null);
const fP=p=>form(p.id?'Modifier le projet':'Nouveau projet',[['t','Nom','text','f'],['c','Espace','select',espaces()],['n','Notes','area']],p,v=>{tx([['p_projets',p.id||DB.id(),{et:p.et||[],at:p.at||Date.now(),...v}]],'Enregistré')},p.id?()=>tx([['p_projets',p.id,null],...vals('p_taches').filter(t=>t.p===p.id).map(t=>['p_taches',t.id,{...net(t),p:''}])],'Projet supprimé, ses tâches sont gardées'):null);
const ouvre=(id,on)=>{const e=DB.lire('p_ev',id);if(e)fEv({...e,id},on)};

/* ---------- phrase vers tâche ou événement ---------- */
const JR=['lundi','mardi','mercredi','jeudi','vendredi','samedi','dimanche'],MO=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'],HINT="Écris une phrase, le jour et l'heure se rangent seuls.";
function parse(s){let t=' '+s.replace(/’/g,"'")+' ',d='',h=null,f=null;const T=today(),ok=(a,b)=>+a<24&&+(b||0)<60;
 t=t.replace(/\s(?:de\s+)?(\d{1,2})\s?[h:]\s?(\d{2})?\s*(?:à|-)\s*(\d{1,2})\s?[h:]\s?(\d{2})?(?=\s)/i,(a,x,y,z,w)=>{if(!ok(x,y)||!ok(z,w))return a;h=x*60+ +(y||0);f=z*60+ +(w||0);return' '});
 if(h===null)t=t.replace(/\s(?:à\s+)?(\d{1,2})\s?[h:]\s?(\d{2})?(?=\s)/i,(a,x,y)=>{if(!ok(x,y))return a;h=x*60+ +(y||0);return' '});
 t=t.replace(new RegExp('\\s(?:le\\s+)?(\\d{1,2})(?:er)?\\s+('+MO.join('|')+')(?=\\s)','i'),(a,x,m)=>{const y=+T.slice(0,4),k=n=>n+'-'+two(MO.indexOf(m.toLowerCase())+1)+'-'+two(x);d=k(y)<T?k(y+1):k(y);return' '});
 if(!d)t=t.replace(/\s(?:le\s+)?(\d{1,2})\/(\d{1,2})(?=\s)/,(a,x,m)=>{if(m<1||m>12||x<1||x>31)return a;const y=+T.slice(0,4),k=n=>n+'-'+two(m)+'-'+two(x);d=k(y)<T?k(y+1):k(y);return' '});
 if(d&&I(D(d))!==d)d='';
 if(!d)t=t.replace(new RegExp("\\s(aujourd'hui|après-demain|demain|"+JR.join('|')+')(?=\\s)','i'),(a,x)=>{x=x.toLowerCase();const k=JR.indexOf(x);d=x==="aujourd'hui"?T:x==='demain'?add(T,1):k<0?add(T,2):add(T,(k-wd(T)+7)%7||7);return' '});
 t=t.replace(/\s+/g,' ').trim();const l=' '+t.toLowerCase()+' ',e=liste('esp').find(x=>l.includes(' '+x.t.toLowerCase()+' '));
 return{t:cap(t),d:d||S.day,h,f:f>h?f:null,c:e?.i||'perso'}}
$('q').oninput=e=>{const p=parse(e.target.value);$('guess').innerHTML=p.t?[p.t,court(p.d),p.h!==null?hm(p.h)+(p.f?' à '+hm(p.f):''):'tâche',sp(p.c).t].map(x=>`<b>${esc(x)}</b>`).join(''):HINT};
$('qf').onsubmit=e=>{e.preventDefault();const p=parse($('q').value);if(!p.t)return;$('q').value='';$('q').blur();$('guess').textContent=HINT;
 if(p.h!==null)tx([['p_ev',DB.id(),{t:p.t,c:p.c,d:p.d,s:p.h,e:p.f||Math.min(1440,p.h+60),r:'',l:'',n:'',j:false,ex:[]}]],`${p.t} : ${court(p.d)}, ${hm(p.h)}`);
 else tx([['p_taches',DB.id(),{t:p.t,c:p.c,d:p.d,pr:false,p:'',n:'',f:'',at:Date.now()}]],`${p.t} : tâche pour ${court(p.d)}`)};

/* ---------- corps ---------- */
const C3=window.CORPS,PX=52/60,FF=[0,1,3,5,6,7,8,9,10,12,13],BB=[0,1,2,4,5,6,8,10,11,13];
{const st=document.createElement('style');st.textContent=`.fF{--b:url(${C3.bf})}.fB{--b:url(${C3.bb})}`+FF.map(i=>`.f${i}{--m:url(${C3['f'+i]})}`).join('')+BB.map(i=>`.b${i}{--m:url(${C3['b'+i]})}`).join('');document.head.append(st)}
const figure=k=>`<div class="fig f${k}" data-side="${k}">${(k==='F'?FF:BB).map(i=>`<i class="${k.toLowerCase()}${i}" data-g="${i}"></i>`).join('')}</div>`;
$('bods').innerHTML=figure('F')+figure('B');$('tor').innerHTML=figure('F')+'<h2>Salle</h2><span><strong id="torT"></strong><span class="mut sm" id="torS"></span></span>';
const lit=(root,f)=>root.querySelectorAll('[data-g]').forEach(p=>{const v=f(+p.dataset.g);p.style.opacity=v;p.style.visibility=v?'':'hidden'});
const navJour=()=>`<button class="pill rnd gl" data-dd="-1" aria-label="Jour précédent">‹</button><button class="pill gl" data-dd="0">${S.day===today()?"Aujourd'hui":cap(court(S.day))}</button><button class="pill rnd gl" data-dd="1" aria-label="Jour suivant">›</button>`;
const mus=(id)=>{const m=J(S.day).mus||[];setJ(S.day,{mus:m.includes(id)?m.filter(x=>x!==id):[...m,id]})};
function gym(){const T=today(),j=J(S.day),m=j.mus||[],jr=S.span==='jour',from=S.span==='sem'?add(T,-6):S.span==='mois'?add(T,-29):T.slice(0,4)+'-01-01',faits=vals('p_jours').filter(x=>x.gym&&x.id<=T).sort((a,b)=>a.id<b.id?1:-1),dans=faits.filter(x=>x.id>=from),cnt=M.map((_,i)=>dans.filter(x=>x.mus?.includes(i)).length),mx=Math.max(1,...cnt);
 lit($('bods'),i=>jr?m.includes(i)?1:0:cnt[i]?.25+.75*cnt[i]/mx:0);$('sn').innerHTML=navJour();
 const last=M.map((n,i)=>{const x=faits.find(y=>y.mus?.includes(i));return[n,x?N(T)-N(x.id):null]}).sort((a,b)=>(b[1]??1e4)-(a[1]??1e4)),runs=vals('p_jours').filter(x=>x.run&&x.id>=from&&x.id<=T),km=runs.reduce((s,x)=>s+(x.run.km||0),0);
 $('gt').textContent=jr?j.gym?'Séance faite.':m.length?pl(m.length,'muscle')+' prêt'+(m.length>1?'s':'')+'.':"Qu'as-tu travaillé ?":pl(dans.length,'séance')+(S.span==='an'?' cette année':S.span==='sem'?' en 7 jours':' en 30 jours');
 $('gs').textContent=jr?j.gym?`Validée à ${j.gym}. Tu peux encore changer les muscles.`:'Touche les muscles sur le corps, ou dans la liste, puis valide.':(runs.length?pl(runs.length,'course')+(km?`, ${nb(km)} km. `:'. '):'')+(faits.length?last[0][1]===null?`Jamais noté : ${last.filter(x=>x[1]===null).map(x=>x[0].toLowerCase()).join(', ')}.`:`${last[0][0]} : pas travaillé depuis ${pl(last[0][1],'jour')}.`:'Valide ta première séance pour voir le bilan.');
 $('st').textContent=jr?'Muscles travaillés':'Jours depuis la dernière fois';$('mus').className=jr?'chips':'since';const lx=Math.max(7,...last.map(x=>x[1]||0));
 $('mus').innerHTML=jr?M.map((n,i)=>`<button data-m="${i}" aria-pressed="${m.includes(i)}">${n}</button>`).join(''):last.map(([n,d])=>`<div><span>${n}</span><u><i style="width:${d===null?0:Math.max(3,d/lx*100)}%"></i></u><b>${d===null?'–':d?d+' j':'auj.'}</b></div>`).join('');
 $('gdone').textContent=j.gym?'Annuler la séance':'Valider ma séance';$('run').textContent=j.run?`Course : ${j.run.km?nb(j.run.km)+' km':'notée'}`:"J'ai couru";$('run').setAttribute('aria-pressed',!!j.run);
 $('span').innerHTML=[['jour','Jour'],['sem','7 jours'],['mois','30 jours'],['an','Année']].map(([k,l])=>`<button data-span="${k}" aria-pressed="${S.span===k}">${l}</button>`).join('');
 const h=vals('p_jours').filter(x=>x.gym||x.run).sort((a,b)=>a.id<b.id?1:-1).slice(0,8);
 $('gh').innerHTML=h.map(x=>`<li><button class="lk" data-gj="${x.id}"><span>${cap(court(x.id))}<small>${[x.gym&&(x.mus?.length?x.mus.map(i=>M[i]).join(', '):'Séance'),x.run&&'Course'].filter(Boolean).join(' + ')}</small></span><b>${x.run?.km?nb(x.run.km)+' km':''}</b></button></li>`).join('')||'<li class="mut">Tes séances validées et tes courses apparaîtront ici.</li>'}
$('bods').onclick=e=>{const f=e.target.closest('.fig');if(!f)return;const r=f.getBoundingClientRect(),H=f.dataset.side==='F'?C3.hf:C3.hb,X=(e.clientX-r.left)/r.width*106|0,Y=(e.clientY-r.top)/r.height*252|0;let m=0;
 for(let k=0;k<=5&&!m;k++)for(let a=-k;a<=k&&!m;a++)for(let b=-k;b<=k&&!m;b++)if(Math.max(Math.abs(a),Math.abs(b))===k&&X+a>=0&&X+a<106&&Y+b>=0&&Y+b<252)m=parseInt(H[(Y+b)*106+X+a],16)||0;
 if(!m)return;S.span='jour';mus(m-1)};
$('gdone').onclick=()=>{const j=J(S.day);if(j.gym)return setJ(S.day,{gym:''});if(!j.mus?.length){S.span='jour';gym();return dire('Choisis au moins un muscle')}S.span='jour';setJ(S.day,{gym:S.day===today()?hm(now()):'12:00'});dire('Séance validée')};
$('run').onclick=()=>{const r=J(S.day).run;form('Course du '+F(S.day,{day:'numeric',month:'long'}),[['km','Kilomètres','num'],['mn','Minutes','num']],{id:r,...r},v=>setJ(S.day,{run:{km:v.km,mn:v.mn}}),r?()=>setJ(S.day,{run:null}):null)};

/* ---------- aujourd'hui ---------- */
const tick=(l,k,on)=>l.map((x,i)=>`<button class="tick" data-k="${k}" data-i="${esc(x.i)}" aria-pressed="${!!on[x.i]}"><i></i><span>${k==='self'&&cache()?'Engagement '+(i+1):esc(x.t)}</span></button>`).join('')||'<p class="empty">Ta liste est vide. Remplis-la dans Tout, puis Réglages.</p>';
const cache=()=>localStorage.getItem('pl:cache')==='1';
const tache=(t,sub)=>`<div class="task ${t.f?'fait':''}"><button class="tick" data-done="${t.id}" aria-pressed="${!!t.f}" aria-label="Terminer ${esc(t.t)}"><i></i></button><button class="go" data-t="${t.id}"><b>${esc(t.t)}</b><small class="${!t.f&&t.d&&t.d<today()?'late':''}">${[sp(t.c).t,t.d&&(!t.f&&t.d<today()?'en retard, ':'')+court(t.d),sub!==false&&t.p&&DB.tout('p_projets')[t.p]?.t].filter(Boolean).map(esc).join(', ')}</small></button></div>`;
const ordre=(a,b)=>!!a.f-!!b.f||(a.d||'9')<(b.d||'9')&&-1||(a.d||'9')>(b.d||'9')&&1||!!b.pr-!!a.pr||a.at-b.at;
const complOk=j=>{const l=liste('sup');return l.length>0&&l.every(x=>j.sup?.[x.i])},estCompl=x=>/^compl[ée]ments?/i.test(x.t);
function day(){const d=S.day,auj=d===today(),j=J(d),L=heures(d,1),plein=occ(d,1).filter(e=>e.j),t=now(),h=new Date().getHours(),cls=e=>d<today()||auj&&e.e<=t?'past':auj&&e.s<=t?'live':'';
 $('hi').textContent=auj?(h>=5&&h<18?'Bonjour':'Bonsoir')+' '+(moi().nom||''):cap(F(d,{weekday:'long',day:'numeric',month:'short'}));
 $('hd').textContent=cap(long(today()));$('jn').innerHTML=navJour()+plein.map(e=>`<button class="pill gl" data-open="${e.id}">${esc(e.t)}</button>`).join('');
 const P=m=>Math.max(0,Math.min(100,(m-360)/1080*100)),R=[-1,-1],w=$('river').clientWidth||1200;let haut=false;
 const pil=L.filter(e=>e.e>360).map(e=>{const x=P(e.s)/100*w,nx=L.find(y=>y.s>e.s),libre=Math.min(196,w-x);let k=x>=R[0]?0:x>=R[1]?1:R[0]<=R[1]?0:1;const place=L.filter(y=>y!==e&&y.s>=e.s).map(y=>P(y.s)/100*w-x-6)[k?1:0]??999;let lg=Math.max(Math.min(libre,Math.max(place,P(e.e)/100*w-x-6)),Math.min(libre,112));R[k]=x+lg+6;if(k)haut=true;return`<button class="rv gl ${cls(e)} ${k?'up':''}" data-open="${e.id}" title="${esc(e.t)}, ${hm(e.s)} à ${hm(e.e)}" style="left:${Math.min(x,w-lg)}px;width:${lg}px"><b>${esc(e.t)}</b><small>${hm(e.s)}</small></button>`}).join('');
 $('river').style.setProperty('--rh',haut?'184px':'122px');
 $('river').innerHTML=`<u><i style="width:${auj?P(t):d<today()?100:0}%"></i></u>${auj?`<em style="left:${P(t)}%"></em>`:''}`+[8,11,14,17,20,23].map(x=>`<s style="left:${P(x*60)}%">${x} h</s>`).join('')+pil+(L.length?'':'<button class="rv gl" data-new="ev" style="left:0"><b>Journée libre</b><small>Ajouter un événement</small></button>');
 $('day').innerHTML=L.map(e=>`<li class="${cls(e)}" data-open="${e.id}"><time>${hm(e.s)}</time><span><b>${esc(e.t)}</b><br><span class="mut sm">${esc(sp(e.c).t)}, jusqu'à ${hm(e.e)}${e.l?', '+esc(e.l):''}</span></span></li>`).join('')||'<li style="display:block" class="mut">Rien de prévu.</li>';
 const tt=vals('p_taches'),T=tt.filter(x=>x.f?x.f===d:x.d&&x.d<=d||x.pr).sort(ordre),fait=T.filter(x=>x.f).length,suite=tt.filter(x=>!x.f&&x.d>d).sort(ordre).slice(0,3);
 $('tasks').innerHTML=(T.map(tache).join('')||`<p class="empty">Rien à boucler ${auj?"aujourd'hui":'ce jour-là'}.</p>`)+(T.length<4&&suite.length?`<p class="sm mut" style="padding-top:12px">Ensuite</p>`+suite.map(tache).join(''):'');$('tn').textContent=T.length?`${fait} sur ${T.length}`:'';
 const rl=liste('rout'),ro={...j.rout};rl.forEach(x=>{if(estCompl(x))ro[x.i]=complOk(j)});const n=(l,o)=>l.filter(x=>o?.[x.i]).length;
 $('rout').innerHTML=tick(rl,'rout',ro);$('self').innerHTML=tick(liste('self'),'self',j.self||{});$('sup').innerHTML=liste('sup').map(x=>`<button data-k="sup" data-i="${esc(x.i)}" aria-pressed="${!!j.sup?.[x.i]}">${esc(x.t)}</button>`).join('');
 $('rn').textContent=n(rl,ro)+' sur '+rl.length;$('cn').textContent=n(liste('sup'),j.sup)+' sur '+liste('sup').length;$('rb').innerHTML=rl.map((_,i)=>`<i class="${i<n(rl,ro)?'on':''}"></i>`).join('');$('hide').textContent=cache()?'Afficher':'Masquer';if(document.activeElement!==$('good'))$('good').value=j.good||'';
 const reste=T.length-fait,sea=L.find(e=>e.c==='salle'&&(!auj||e.e>t)),pr=auj&&L.find(e=>e.s>t);
 $('lead').textContent=(auj?cap(long(d))+'. ':'')+(reste?pl(reste,'tâche')+' à boucler':T.length?'Tout est bouclé':'Aucune tâche à boucler')+(j.gym?', séance faite':sea?', séance à '+hm(sea.s):'')+(pr&&pr!==sea?`. Ensuite : ${pr.t} à ${hm(pr.s)}.`:'.');
 lit($('tor'),i=>j.mus?.includes(i)?1:0);$('torT').textContent=j.gym?'Séance faite':sea?'Séance à '+hm(sea.s):'Noter ma séance';$('torS').textContent=j.mus?.length?j.mus.map(i=>M[i]).join(', '):'Choisis tes muscles';life(j)}
let lv=0;
function life(L){const v=(x,f)=>x==null||x===''?'<span class="nil">–</span>':f(x),st=(k,l,t,x='')=>`<div>${x}<span class="l" style="position:relative">${l}</span><strong style="position:relative">${t}</strong><span class="pm"><button data-s="${k}" data-d="-1" aria-label="Moins, ${l}">−</button><button data-s="${k}" data-d="1" aria-label="Plus, ${l}">+</button></span></div>`,
 inp=(k,l,t,ph)=>`<div><label for="l-${k}">${l}</label><input id="l-${k}" data-l="${k}" type="${t}" ${k==='steps'?'inputmode="numeric"':''} placeholder="${ph||''}" autocomplete="off" value="${esc(k==='steps'&&L[k]?nb(L[k],0):L[k]??'')}"></div>`,
 fv=(k,l)=>`<div><span class="l">${l}</span><strong>${v(L[k],x=>x+'<small>sur 5</small>')}</strong><span class="five">${[1,2,3,4,5].map(n=>`<button data-f="${k}" data-n="${n}" aria-label="${l} ${n} sur 5" class="${n<=L[k]?'on':''}" style="--h:${n}"></button>`).join('')}</span></div>`;
 $('life').innerHTML=inp('wake','Réveil','time')+st('sleep','Sommeil',v(L.sleep,x=>Math.floor(x)+'<small>h</small>'+(x%1?' '+two(x%1*60):'')))+st('water','Eau',v(L.water,x=>nb(x,2)+'<small>L</small>'),`<span class="wave" style="--lv:${lv}%"></span>`)+inp('steps','Pas','text','–')+inp('screen',"Temps d'écran",'time')+st('read','Lecture',v(L.read,x=>x+'<small>pages</small>'))+fv('mood','Humeur')+fv('en','Énergie');
 lv=Math.min(92,(L.water||0)*32);const w=$('life').querySelector('.wave');w.offsetHeight;w.style.setProperty('--lv',lv+'%')}
$('life').onchange=e=>{const k=e.target.dataset.l;if(k)setJ(S.day,{[k]:k==='steps'?num(e.target.value.replace(/\D/g,''))||'':e.target.value})};
$('life').onkeydown=e=>{if(e.key==='Enter')e.target.blur()};
$('good').onchange=e=>setJ(S.day,{good:e.target.value.trim()});

/* ---------- planning ---------- */
let sale=false,drag=null,scroll0=380,ate=0;
function cal(){const v=S.pv,T=today(),days=v==='jour'?[S.pd]:[...Array(7)].map((_,i)=>add(monday(S.pd),i)),sc=$('cal').querySelector('.sc');if(sc)scroll0=sc.scrollTop;
 $('pt').textContent=v==='an'?S.pd.slice(0,4):v==='mois'?cap(F(S.pd,{month:'long',year:'numeric'})):v==='jour'?cap(long(S.pd)):`${+days[0].slice(8)}${days[0].slice(5,7)===days[6].slice(5,7)?'':' '+F(days[0],{month:'short'})} au ${F(days[6],{day:'numeric',month:'long',year:'numeric'})}`;
 $('pm').innerHTML=[['jour','Jour'],['sem','Semaine'],['mois','Mois'],['an','Année']].map(([k,l])=>`<button data-pv="${k}" aria-pressed="${v===k}">${l}</button>`).join('');
 $('leg').innerHTML=liste('esp').map(x=>`<button data-off="${esc(x.i)}" aria-pressed="${!S.off.includes(x.i)}" style="--k:${esc(x.k)}"><i></i>${esc(x.t)}</button>`).join('');$('pq').hidden=S.q===null;
 if(S.q){const q=S.q.toLowerCase(),ok=(...a)=>a.join(' ').toLowerCase().includes(q),ev=vals('p_ev').filter(e=>ok(e.t,e.l,e.n,sp(e.c).t)).map(e=>{let d=e.d;if(e.r){d='';for(let i=0,x=e.d>T?e.d:T;i<400;i++,x=add(x,1))if(tombe(e,x)){d=x;break}}return{e,d:d||e.d}}).sort((a,b)=>(a.d<T)-(b.d<T)||(a.d<b.d?-1:1)),tk=vals('p_taches').filter(t=>ok(t.t,t.n,sp(t.c).t)).sort(ordre);
  $('cal').innerHTML='<div class="res">'+(ev.slice(0,40).map(({e,d})=>`<button data-open="${e.id}" data-on="${d}"><span><i class="dot" style="--k:${esc(sp(e.c).k)}"></i>${esc(e.t)}</span><span class="mut sm">${court(d)}${e.j?'':', '+hm(e.s)}</span></button>`).join('')+tk.slice(0,20).map(t=>`<button data-t="${t.id}"><span>${esc(t.t)}</span><span class="mut sm">Tâche${t.f?' terminée':t.d?', '+court(t.d):''}</span></button>`).join('')||'<p class="empty" style="padding:18px 0">Rien trouvé.</p>')+'</div>';return}
 if(v==='an'){const y=S.pd.slice(0,4);$('cal').innerHTML='<div class="yr">'+[...Array(12)].map((_,m)=>{const a=`${y}-${two(m+1)}-01`,n=new Date(+y,m+1,0).getDate();return`<div><h3><button data-mois="${a}">${cap(MO[m])}</button></h3><div class="g">${'<span></span>'.repeat(wd(a))}${[...Array(n)].map((_,i)=>{const d=add(a,i),l=occ(d).filter(e=>e.r!=='j').length;return`<button data-day="${d}" class="${d===T?'now':''}" style="--n:${Math.min(6,l)}" aria-label="${long(d)}, ${pl(l,'événement')}">${i+1}</button>`}).join('')}</div></div>`}).join('')+'</div>';return}
 if(v==='mois'){const a=monday(S.pd.slice(0,8)+'01');$('cal').innerHTML='<div class="mon">'+['lun.','mar.','mer.','jeu.','ven.','sam.','dim.'].map(x=>`<p>${x}</p>`).join('')+[...Array(42)].map((_,i)=>{const d=add(a,i),l=occ(d).filter(e=>e.r!=='j');return`<button data-day="${d}" class="${d.slice(0,7)===S.pd.slice(0,7)?'':'off'} ${d===T?'now':''}" aria-label="${long(d)}, ${pl(l.length,'événement')}"><em>${+d.slice(8)}</em>${l.slice(0,4).map(e=>`<span style="--k:${esc(sp(e.c).k)}">${esc(e.t)}</span>`).join('')}${l.length>4?`<span style="--k:transparent" class="mut">et ${l.length-4} de plus</span>`:''}</button>`}).join('')+'</div>';return}
 const c=`grid-template-columns:repeat(${days.length},minmax(0,1fr))`,wk=v==='sem'?'wk7':'',tk=vals('p_taches').filter(t=>t.d),ad=days.map(d=>occ(d).filter(e=>e.j).map(e=>`<button data-open="${e.id}" data-on="${d}" style="--k:${esc(sp(e.c).k)}">${esc(e.t)}</button>`).join('')+tk.filter(t=>t.d===d).map(t=>`<button class="tk ${t.f?'ok':''}" data-t="${t.id}">${esc(t.t)}</button>`).join(''));
 $('cal').innerHTML=`<div class="heads" style="${c}">${days.map(d=>`<button data-day="${d}" class="${d===T?'now':''}">${F(d,{weekday:'short'})}<b>${+d.slice(8)}</b></button>`).join('')}</div>${ad.some(Boolean)?`<div class="ad" style="${c}">${ad.map(x=>`<div>${x}</div>`).join('')}</div>`:''}<div class="sc" tabindex="0" aria-label="Heures"><div class="sheet ${wk}" style="${c}"><div class="hrs">${[...Array(23)].map((_,i)=>`<span style="top:${(i+1)*52}px">${i+1} h</span>`).join('')}</div>${days.map(d=>`<div class="col ${d===T?'now':''}" data-col="${d}">${d===T?`<div class="nl" style="top:${now()*PX}px"></div>`:''}${lanes(occ(d).filter(e=>!e.j)).map(({e,k,n})=>`<button class="ev" data-ev="${e.id}" data-on="${d}" title="${esc(e.t)}" style="--k:${esc(sp(e.c).k)};top:${e.s*PX}px;height:${Math.max(24,(e.e-e.s)*PX-2)}px;left:${k/n*100}%;width:calc(${100/n}% - 3px)"><b>${esc(e.t)}</b><small>${hm(e.s)} à ${hm(e.e)}${e.l?', '+esc(e.l):''}</small><u></u></button>`).join('')}</div>`).join('')}</div></div>`;
 $('cal').querySelector('.sc').scrollTop=scroll0}
const neuf=(d,s,x)=>fEv({t:'',c:liste('esp')[0].i,d,s,e:Math.min(1440,s+60),r:'',l:'',n:'',j:false,fin:'',df:'',...x});
$('pa').onclick=()=>neuf(S.pd,S.pd===today()?Math.min(1380,Math.ceil(now()/60)*60):540);
const mv=n=>{const v=S.pv;if(v==='mois'||v==='an'){const d=D(S.pd);d.setDate(1);d.setMonth(d.getMonth()+n*(v==='an'?12:1));S.pd=I(d)}else S.pd=add(S.pd,n*(v==='jour'?1:7));cal()};
$('pp').onclick=()=>mv(-1);$('pn').onclick=()=>mv(1);$('p0').onclick=()=>{S.pd=today();cal()};
$('ps').onclick=()=>{S.q=S.q===null?'':null;$('pq').value='';cal();if(S.q!==null)$('pq').focus()};$('pq').oninput=e=>{S.q=e.target.value.trim();cal()};
$('cal').onpointerdown=e=>{const b=e.target.closest('.ev');if(!b||e.button)return;const x={...DB.lire('p_ev',b.dataset.ev),id:b.dataset.ev};drag={b,x,X:e.clientX,Y:e.clientY,id:e.pointerId,rs:e.target.tagName==='U'&&e.pointerType==='mouse',on:false,day:b.dataset.on,s:x.s,e:x.e};if(e.pointerType!=='mouse')drag.t=setTimeout(()=>{if(drag){drag.on=true;drag.b.classList.add('drag')}},350)};
$('cal').addEventListener('touchmove',e=>{if(drag?.on)e.preventDefault()},{passive:false});$('cal').oncontextmenu=e=>{if(e.target.closest('.ev'))e.preventDefault()};
addEventListener('pointermove',e=>{const g=drag;if(!g||e.pointerId!==g.id)return;const dx=e.clientX-g.X,dy=e.clientY-g.Y;if(!g.on){if(Math.hypot(dx,dy)<6)return;if(g.t){clearTimeout(g.t);drag=null;return}g.on=true;g.b.classList.add('drag')}
 const q=Math.round(dy/PX/15)*15,len=g.x.e-g.x.s;if(g.rs){g.e=Math.min(1440,Math.max(g.x.s+15,g.x.e+q))}else{g.s=Math.max(0,Math.min(1440-len,g.x.s+q));g.e=g.s+len;const c=[...document.querySelectorAll('.col')].find(c=>{const r=c.getBoundingClientRect();return e.clientX>=r.left&&e.clientX<r.right});if(c&&c!==g.b.parentNode){c.append(g.b);g.day=c.dataset.col}}
 g.b.style.top=g.s*PX+'px';g.b.style.height=Math.max(24,(g.e-g.s)*PX-2)+'px';g.b.querySelector('small').textContent=hm(g.s)+' à '+hm(g.e)});
const fin=ok=>{const g=drag;drag=null;if(!g)return;clearTimeout(g.t);if(!g.on)return;ate=Date.now();if(ok&&(g.s!==g.x.s||g.e!==g.x.e||g.day!==g.b.dataset.on))tx(change(g.x,g.b.dataset.on,{...net(g.x),d:g.day,s:g.s,e:g.e},'un'),`${g.x.t} : ${court(g.day)}, ${hm(g.s)}${g.x.r?' (cette date seulement)':''}`);else cal()};
addEventListener('pointerup',()=>fin(true));addEventListener('pointercancel',()=>fin(false));
$('cal').onclick=e=>{if(Date.now()-ate<300)return;const v=e.target.closest('.ev'),c=e.target.closest('.col'),d=e.target.closest('[data-day]'),m=e.target.closest('[data-mois]');if(v)ouvre(v.dataset.ev,v.dataset.on);else if(m){S.pd=m.dataset.mois;S.pv='mois';cal()}else if(d){S.pd=d.dataset.day;S.pv='jour';cal()}else if(c)neuf(c.dataset.col,Math.min(1380,Math.floor((e.clientY-c.getBoundingClientRect().top)/PX/30)*30))};

/* ---------- finance : mêmes règles et mêmes données que l'appli Finance ---------- */
const K={dep:['Dépense',-1],club:['Club',1],parents:['Parents',1],indiv:['Indiv',1],bonus:['Bonus',1]},dm=s=>+s.slice(8)+'/'+s.slice(5,7);
let W=[],pts=[],hov=-1,endT='',goal=0;
function argent(){const T=today(),P=DB.lire('p_reglages','plan'),b=DB.lire('reglages','depart')||{ccp:0,la:0,frm:T,at:0},base=b.ccp+b.la;
 W=P?.weeks?.length?P.weeks:[...Array(26)].map((_,i)=>({w:add(monday(b.frm),7*i),sun:add(monday(b.frm),7*i+6),par:0,pay:0,budget:0}));goal=P?.goal||0;const n=W.length,LAST=W[n-1].sun,z=()=>Array(n).fill(0),wo=d=>{if(d<W[0].w)return 0;const i=W.findIndex(w=>d<=w.sun);return i<0?n-1:i},sum=a=>a.reduce((x,y)=>x+y,0);
 const own=vals('saisies').filter(e=>typeof e.m==='number'&&K[e.t]&&e.at>(b.at||0)),B={dep:z(),club:z(),parents:z(),bon:z()},pv=z(),pd=z();own.forEach(e=>B[e.t==='indiv'||e.t==='bonus'?'bon':e.t][wo(e.d)]+=e.m);
 let apres=0;vals('prevues').forEach(p=>{if(p.d<b.frm)return;if(p.d>LAST){if(p.d<=T)apres+=p.m;return}const i=wo(p.d);pv[i]+=p.m;if(p.d<=T)pd[i]+=p.m});
 const tot=base+sum(B.parents)+sum(B.club)+sum(B.bon)-sum(B.dep)-sum(pd)-apres,cw=wo(T),w=W[cw];let t=base;const plan=W.map((x,i)=>t+=x.par+x.pay-x.budget-pv[i]);
 const pendClub=Math.max(0,sum(W.slice(0,cw+1).map(x=>x.pay))-sum(B.club)),pendPar=Math.max(0,w.par-B.parents[cw]),reste=w.budget-B.dep[cw],end=tot+pendPar+pendClub-Math.max(0,reste)-(pv[cw]-pd[cw]);
 let r=base,c=end;pts=W.map((x,i)=>{if(i<cw)return r+=B.parents[i]+B.club[i]+B.bon[i]-B.dep[i]-pd[i];if(i===cw)return end;return c+=x.par+x.pay-x.budget-pv[i]});
 return{tot,reste,cw,gap:Math.round(end-plan[cw]),aVenir:pv[cw]-pd[cw],plan:!!P?.weeks?.length,passe:T>LAST}}
function fina(){const a=argent(),T=today(),e=pts[pts.length-1];
 $('tot').innerHTML=eur(a.tot).replace(/.€/,'<small>€</small>');
 $('fl').textContent=!a.plan?'':a.passe?'Ton plan est arrivé au bout. Fixe le suivant dans Tout, puis Réglages.':(a.reste>=0?`Il te reste ${eur(a.reste)} à dépenser cette semaine`:`Budget de la semaine dépassé de ${eur(-a.reste)}`)+(a.gap>0?`, ${eur(a.gap)} d'avance sur le plan.`:a.gap<0?`, ${eur(-a.gap)} de retard sur le plan.`:', pile dans le plan.')+(a.aVenir>0?` ${eur(a.aVenir)} de dépenses prévues d'ici dimanche.`:'');
 endT=!goal?eur(Math.round(e)):e>=goal?`${eur(Math.round(e))}, objectif atteint`:`${eur(Math.round(e))} prévus, il manque ${eur(Math.round(goal-e))}`;
 $('kinds').innerHTML=Object.entries(K).map(([k,v])=>`<button data-e="${k}" class="pill ${k==='dep'?'w':''}">${v[1]<0?'−':'+'} ${v[0]}</button>`).join('');
 const h=vals('saisies').filter(x=>K[x.t]).sort((x,y)=>y.at-x.at);$('hist').innerHTML=(h.slice(0,S.hist?500:6).map(x=>`<li><button class="lk" data-sa="${x.id}"><span>${esc(x.quoi||K[x.t][0])}<small>${K[x.t][0]}, ${court(x.d)}</small></span><b>${K[x.t][1]<0?'−':'+'}${eur(x.m)}</b></button></li>`).join('')||'<li class="mut">Rien pour l\'instant.</li>')+(h.length>6?`<li><button class="lk mut" data-hist="1">${S.hist?'Réduire':`Voir les ${h.length} saisies`}</button></li>`:'');
 $('prev').innerHTML=vals('prevues').filter(p=>p.d>=T).sort((x,y)=>x.d<y.d?-1:1).slice(0,S.hist?99:6).map(p=>`<li><button class="lk" data-pr="${p.id}"><span>${esc(p.quoi||'Dépense')}<small>${court(p.d)}</small></span><b>−${eur(p.m)}</b></button></li>`).join('')||'<li class="mut">Aucune dépense prévue.</li>';
 const mx=Math.max(1,...pts),o=S.more?0:Math.min(a.cw,W.length-6);$('wk').innerHTML=W.map((w,i)=>`<li ${i===a.cw?'style="color:var(--ac)"':''}><span class="sm">${dm(w.w)} au ${dm(w.sun)}</span><u><i style="width:${Math.max(0,pts[i]/mx*100)}%"></i></u><b>${Math.round(pts[i]).toLocaleString('fr-FR')}</b></li>`).slice(o,S.more?99:o+6).join('');$('more').textContent=S.more?'Réduire':`Voir les ${W.length}`;draw()}
function draw(){const s=$('curve'),w=s.clientWidth,H=s.clientHeight,n=pts.length-1;if(!w||n<1)return;s.setAttribute('viewBox',`0 0 ${w} ${H}`);const p0=Math.max(20,w*.034),a=Math.min(...pts),b=Math.max(goal,...pts),lo=a-(b-a)*.12-50,hi=b+(b-a)*.09+50,x=i=>p0+i*(w-2*p0)/n,y=v=>H-30-(v-lo)/(hi-lo)*(H-62),i=hov<0?n:hov;
 let line=`M0 ${y(pts[0])}`,px=0,py=y(pts[0]);pts.forEach((p,k)=>{const X=x(k),Y=y(p),m=(px+X)/2;line+=`C${m} ${py} ${m} ${Y} ${X} ${Y}`;px=X;py=Y});const end=hov>n*.77||hov<0,lab=hov<0?endT:`Au ${dm(W[i].sun)} : ${eur(Math.round(pts[i]))}`,mois=[];W.forEach((q,k)=>{const m=q.sun.slice(5,7);if((k===0||W[k-1].sun.slice(5,7)!==m)&&+m%2===1&&k<n-2)mois.push([F(q.sun,{month:'short'}),k])});
 s.innerHTML=`<defs><linearGradient id="ga1" x1="0" y1="0" x2="0" y2="1"><stop stop-color="var(--ac)" stop-opacity=".38"/><stop offset="1" stop-color="var(--ac)" stop-opacity="0"/></linearGradient></defs><path d="${line}L${w} ${py}V${H}H0Z" fill="url(#ga1)"/>${goal?`<path d="M${p0} ${y(goal)}H${w-p0}" stroke="#fff" stroke-dasharray="2 7" stroke-opacity=".7"/><text x="${p0}" y="${y(goal)-10}" fill="#fff" font-size="14">Objectif ${eur(goal)}</text>`:''}<path d="${line}" fill="none" stroke="var(--ac)" stroke-width="2.5" style="filter:drop-shadow(0 0 9px var(--ac))"/>`+
 mois.map(([l,k])=>`<text x="${x(k)}" y="${H-7}" fill="#fff" fill-opacity=".8" font-size="13.5" text-anchor="${k<2?'start':'middle'}">${l}</text>`).join('')+(hov<0?'':`<path d="M${x(i)} ${y(pts[i])}V${H-28}" stroke="#fff" stroke-opacity=".5"/>`)+`<circle cx="${x(i)}" cy="${y(pts[i])}" r="6" fill="#fff" style="filter:drop-shadow(0 0 10px var(--ac))"/><text x="${end?w-p0:Math.max(p0,x(i))}" y="${Math.min(H-40,y(pts[i])+34)}" fill="#fff" font-size="15" font-weight="500" text-anchor="${end?'end':i<4?'start':'middle'}">${lab}</text>`}
$('curve').onpointermove=$('curve').onpointerdown=e=>{const r=$('curve').getBoundingClientRect(),p=Math.max(20,r.width*.034),n=pts.length-1;hov=Math.max(0,Math.min(n,Math.round((e.clientX-r.left-p)/(r.width-2*p)*n)));draw()};$('curve').onpointerleave=()=>{hov=-1;draw()};
new ResizeObserver(()=>{draw();if(S.v==='jour'&&!occupe())day()}).observe($('curve').parentNode.parentNode);
const fS=x=>form('Modifier la saisie',[['m','Montant','num'],['d','Jour','date','req'],['t','Type','select',Object.entries(K).map(([k,v])=>[k,v[0]])],['quoi',"C'est quoi ?",'text']],x,v=>{if(!(v.m>0))return'Tape un montant, par exemple 12,50.';const o={...net(x),...v};if(!v.quoi)delete o.quoi;tx([['saisies',x.id,o]],'Enregistré')},()=>tx([['saisies',x.id,null]],'Saisie supprimée'));
const fPr=x=>form(x.id?'Modifier la dépense prévue':'Dépense prévue',[['quoi',"C'est quoi ?",'text','f'],['m','Montant','num'],['d','Date','date','req'],...(x.id?[]:[['r','Ça revient','select',[['','Une seule fois'],['m','Chaque mois'],['s','Chaque semaine']]],['n','Combien de fois','num']])],{n:2,...x},v=>{if(!(v.m>0))return'Tape un montant, par exemple 33.';const at=Date.now(),l=(v.quoi[0]||'P').toUpperCase().replace(/[^A-Z0-9]/,'P');if(x.id)return void tx([['prevues',x.id,{...net(x),m:v.m,d:v.d,quoi:v.quoi}]],'Enregistré');
 const k=v.r?Math.max(1,Math.min(40,v.n||1)):1,L=[...Array(k)].map((_,i)=>{let d=v.d;if(v.r==='s')d=add(v.d,7*i);if(v.r==='m'){const o=D(v.d),y=new Date(o.getFullYear(),o.getMonth()+i+1,0);y.setDate(Math.min(o.getDate(),y.getDate()));d=I(y)}return['prevues',DB.id()+i,{m:v.m,d,l,at,serie:'s'+at,quoi:v.quoi}]});tx(L,k>1?`${k} dépenses prévues ajoutées`:'Dépense prévue ajoutée')},x.id?()=>tx([['prevues',x.id,null]],'Dépense prévue supprimée'):null,(v,vis)=>vis('n',!!v.r));

/* ---------- tout : tâches, projets, bilan, réglages ---------- */
function score(d){const j=J(d),L=['rout','sup','self'].map(k=>[liste(k),k]);let a=0,b=0;L.forEach(([l,k])=>l.forEach(x=>{b++;if(j[k]?.[x.i]||k==='rout'&&estCompl(x)&&complOk(j))a++}));return b?a/b:0}
const TT={taches:'À faire',projets:'Projets',bilan:'Bilan',reglages:'Réglages'};
function tout(){$('tt').textContent=TT[S.seg];$('tseg').innerHTML=[['taches','Tâches'],['projets','Projets'],['bilan','Bilan'],['reglages','Réglages']].map(([k,l])=>`<button data-seg="${k}" aria-pressed="${S.seg===k}">${l}</button>`).join('');$('tout').innerHTML={taches:tTaches,projets:tProjets,bilan:tBilan,reglages:tReg}[S.seg]();const h=$('tout').querySelector('.heat');if(h)h.scrollLeft=(N(today())-N(today().slice(0,4)+'-01-01'))/7*16-h.clientWidth/2}
function tTaches(){const T=today(),dim=add(monday(T),6),L=vals('p_taches').filter(t=>!S.esp||t.c===S.esp).sort(ordre),o=L.filter(t=>!t.f),G=[['En retard',o.filter(t=>t.d&&t.d<T)],["Aujourd'hui",o.filter(t=>t.d===T)],['Cette semaine',o.filter(t=>t.d>T&&t.d<=dim)],['Plus tard',o.filter(t=>t.d>dim)],['Sans date',o.filter(t=>!t.d)],['Terminées',L.filter(t=>t.f).sort((a,b)=>a.f<b.f?1:-1).slice(0,12)]].filter(g=>g[1].length);
 return`<div class="chips leg"><button data-esp="" aria-pressed="${!S.esp}" style="--k:#fff"><i></i>Tout</button>${liste('esp').map(x=>`<button data-esp="${esc(x.i)}" aria-pressed="${S.esp===x.i}" style="--k:${esc(x.k)}"><i></i>${esc(x.t)}</button>`).join('')}<button class="w" data-new="t" style="background:#f7f9fb;color:#0b131c">Nouvelle tâche</button></div><div class="grid3">${G.map(([t,l])=>`<section class="card gl"><div class="top"><h2>${t}</h2><span class="sm mut">${l.length}</span></div><div>${l.map(tache).join('')}</div></section>`).join('')||'<section class="card gl"><p class="empty">Aucune tâche ici. Ajoute la première.</p></section>'}</div>`}
function tProjets(){const P=vals('p_projets').sort((a,b)=>a.at-b.at),T=vals('p_taches');return`<div class="chips leg"><button class="w" data-new="p" style="background:#f7f9fb;color:#0b131c">Nouveau projet</button></div><div class="grid3">${P.map(p=>{const et=p.et||[],k=et.filter(x=>x.f).length,ts=T.filter(t=>t.p===p.id&&!t.f).sort(ordre);return`<section class="card gl"><div class="top"><button data-p="${p.id}" style="text-align:left;min-height:44px"><h2 style="font-size:21px;font-weight:350">${esc(p.t)}</h2></button><span class="sm mut"><i class="dot" style="--k:${esc(sp(p.c).k)}"></i>${esc(sp(p.c).t)}</span></div>${p.n?`<p class="mut">${esc(p.n)}</p>`:''}${et.length?`<div class="prog">${et.map((_,i)=>`<i class="${i<k?'on':''}"></i>`).join('')}</div>`:''}<div>${et.map((x,i)=>`<div class="edl"><button class="tick" style="flex:1;width:auto" data-et="${p.id}" data-i="${i}" aria-pressed="${!!x.f}"><i></i><span style="font-size:15px">${esc(x.t)}</span></button><button data-etx="${p.id}" data-i="${i}" aria-label="Supprimer l'étape">×</button></div>`).join('')}<input class="line" data-eta="${p.id}" placeholder="Ajouter une étape" aria-label="Ajouter une étape à ${esc(p.t)}"></div>${ts.length?`<div>${ts.map(t=>tache(t,false)).join('')}</div>`:''}<button class="sm mut" data-new="tp" data-pid="${p.id}" style="text-align:left;min-height:44px">Ajouter une tâche</button></section>`}).join('')||'<section class="card gl"><p class="empty">Crée ton premier projet.</p></section>'}</div>`}
function tBilan(){const a=S.bil,T=today(),ds=[...Array(7)].map((_,i)=>add(a,i)),js=ds.map(J),moy=(k,f=x=>x)=>{const l=js.map(j=>j[k]).filter(x=>x!=null&&x!=='').map(f);return l.length?l.reduce((x,y)=>x+y,0)/l.length:null},som=k=>js.reduce((s,j)=>s+(+j[k]||0),0),v=(x,f)=>x==null?'–':f(x),h=x=>Math.floor(x)+' h '+two(Math.round(x%1*60)),pas=ds.filter(d=>d<=T),R=pas.length?pas.reduce((s,d)=>s+score(d),0)/pas.length:0,km=js.reduce((s,j)=>s+(j.run?.km||0),0);
 const H={};ds.forEach(d=>heures(d,1).forEach(e=>H[e.c]=(H[e.c]||0)+(e.e-e.s)/60));const hl=Object.entries(H).sort((x,y)=>y[1]-x[1]),mx=Math.max(1,...hl.map(x=>x[1])),b=DB.lire('p_bilans',a)||{},y=T.slice(0,4)<'2027'?'2027':T.slice(0,4),j1=y+'-01-01',nj=N(y+'-12-31')-N(j1)+1;
 return`<div class="nav2" style="margin-bottom:14px"><button class="pill rnd gl" data-bil="-7" aria-label="Semaine précédente">‹</button><button class="pill gl" data-bil="0">${dm(a)} au ${dm(add(a,6))}</button><button class="pill rnd gl" data-bil="7" aria-label="Semaine suivante">›</button></div>
 <section class="stat gl">${[['Routines tenues',Math.round(R*100)+' %'],['Séances',js.filter(j=>j.gym).length],['Course',km?nb(km)+' km':js.filter(j=>j.run).length],['Tâches bouclées',vals('p_taches').filter(t=>t.f>=a&&t.f<=ds[6]).length],['Sommeil moyen',v(moy('sleep'),h)],['Eau par jour',v(moy('water'),x=>nb(x,1)+' L')],["Écran par jour",v(moy('screen',mn),x=>h(x/60))],['Pages lues',som('read')],['Pas par jour',v(moy('steps'),x=>nb(x,0))],['Humeur',v(moy('mood'),x=>nb(x,1)+' / 5')],['Énergie',v(moy('en'),x=>nb(x,1)+' / 5')],['Réveil moyen',v(moy('wake',mn),x=>hm(Math.round(x)))]].map(([l,x])=>`<div><span class="mut sm">${l}</span><b>${x}</b></div>`).join('')}</section>
 <div class="grid2" style="margin-top:14px"><section class="card gl"><h2>Temps prévu par espace</h2><div>${hl.map(([c,x])=>`<div class="kv" style="--k:${esc(sp(c).k)}"><span>${esc(sp(c).t)}</span><u><i style="width:${x/mx*100}%"></i></u><b>${nb(x)} h</b></div>`).join('')||'<p class="empty">Rien au planning cette semaine.</p>'}</div></section>
 <section class="card gl"><h2>Dix minutes pour faire le point</h2>${[['bien','Ce qui a marché'],['mieux','Ce que je veux améliorer'],['cap','Ma priorité pour la semaine suivante']].map(([k,l])=>`<label class="mut sm">${l}<textarea data-bl="${k}" style="margin-top:5px">${esc(b[k])}</textarea></label>`).join('')}</section></div>
 <section class="card gl" style="margin-top:14px"><h2>Mes routines en ${y}</h2><div class="heat">${'<span></span>'.repeat(wd(j1))}${[...Array(nj)].map((_,i)=>{const d=add(j1,i),s=score(d);return`<i class="${s?'v':''} ${d===T?'now':''}" style="--n:${s}" title="${long(d)} : ${Math.round(s*100)} %"></i>`}).join('')}</div></section>`}
const ed=(k,titre)=>`<section class="card gl"><h2>${titre}</h2><div>${liste(k).map((x,i)=>`<div class="edl">${k==='esp'?`<input type="color" data-lk="${k}" data-i="${i}" value="${esc(x.k)}" aria-label="Couleur de ${esc(x.t)}">`:''}<input type="text" data-ll="${k}" data-i="${i}" value="${esc(x.t)}" aria-label="Nom">${i?`<button data-lu="${k}" data-i="${i}" aria-label="Monter">↑</button>`:''}<button data-lx="${k}" data-i="${i}" aria-label="Supprimer ${esc(x.t)}">×</button></div>`).join('')}<input class="line" data-la="${k}" placeholder="Ajouter" aria-label="Ajouter à ${titre}"></div></section>`;
const a4='<a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>',a3='<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>';
function tReg(){const m=moi(),p=DB.lire('p_reglages','plan'),bw=p?.weeks?.find(w=>w.sun>=today());return`<div class="grid3">${ed('esp','Espaces')}${ed('rout','Routine du matin')}${ed('sup','Compléments')}${ed('self','Devenir meilleur')}
 <section class="card gl"><h2>Moi et l'argent</h2><label class="mut sm">Prénom<input class="fld" data-rg="nom" value="${esc(m.nom)}"></label><label class="mut sm">Objectif d'épargne en €<input class="fld" data-rg="goal" inputmode="decimal" value="${p?.goal||''}"></label>${bw?`<label class="mut sm">Budget par semaine en €<input class="fld" data-rg="budget" inputmode="decimal" value="${bw.budget}"></label>`:''}<div><p class="mut sm" style="margin-bottom:6px">Décor</p><div class="chips">${[['','Selon l\'heure'],['aube','Aube'],['jour','Jour'],['soir','Soir'],['nuit','Nuit']].map(([k,l])=>`<button data-sky="${k}" aria-pressed="${(m.sky||'')===k}">${l}</button>`).join('')}</div></div></section>
 <section class="card gl"><h2>Mes données</h2><p class="mut sm">${SYNC.relie()?"Synchronisées toutes seules entre tes appareils, dès qu'ils ont du réseau.":'Enregistrées sur cet appareil seulement. Connecte-toi pour les retrouver sur les autres.'}</p><div class="chips">${SYNC.relie()?'':'<button data-act="cx">Me connecter</button>'}<button data-act="exp">Sauvegarder un fichier</button><button data-act="imp">Importer un fichier</button>${SYNC.relie()?'<button data-act="out">Me déconnecter</button>':''}</div><details class="sm mut"><summary style="min-height:44px;display:flex;align-items:center;cursor:pointer">Crédits des images</summary><p>Photos recadrées : Half Dome, Tommy Lisbin, ${a4}. Kangchenjunga, Pushkar Deshpande, ${a3}. Montagne au crépuscule, Štefan Štefančík, ${a4}. Voie lactée, Gilberto Ferreira, ${a4}. Corps : rendu modifié à partir de Z-Anatomy, ${a4}, d'après BodyParts3D, © The Database Center for Life Science.</p></details></section></div>`}
const ecL=(k,l)=>DB.ecrire([['p_listes',k,{l}]]);
$('tout').addEventListener('change',e=>{const t=e.target,d=t.dataset,v=t.value.trim();
 if(d.ll){const l=[...liste(d.ll)];if(v)l[d.i]={...l[d.i],t:v};ecL(d.ll,l)}else if(d.lk){const l=[...liste(d.lk)];l[d.i]={...l[d.i],k:t.value};ecL(d.lk,l)}
 else if(d.la&&v){t.value='';ecL(d.la,[...liste(d.la),{i:DB.id(),t:v,...(d.la==='esp'?{k:'#9bd4ff'}:{})}])}
 else if(d.eta&&v){t.value='';const p=DB.lire('p_projets',d.eta);p.et=[...(p.et||[]),{t:v,f:0}];DB.ecrire([['p_projets',d.eta,p]])}
 else if(d.bl)DB.ecrire([['p_bilans',S.bil,{...DB.lire('p_bilans',S.bil),[d.bl]:v}]]);
 else if(d.rg==='nom')DB.ecrire([['p_reglages','moi',{...moi(),nom:v}]]);
 else if(d.rg){const p=DB.lire('p_reglages','plan')||{weeks:[]},n=num(v);if(n===null)return;if(d.rg==='goal')p.goal=n;else p.weeks.forEach(w=>{if(w.sun>=today())w.budget=n});DB.ecrire([['p_reglages','plan',p]]);dire('Enregistré')}});
$('tout').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT'){const s=e.target.dataset,q=s.la?`[data-la="${s.la}"]`:s.eta?`[data-eta="${s.eta}"]`:'';e.target.blur();if(q)setTimeout(()=>$('tout').querySelector(q)?.focus(),30)}});

/* ---------- vues ---------- */
const IC={jour:["Aujourd'hui",'<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/>'],planning:['Planning','<rect x="4" y="5" width="16" height="15" rx="3.5"/><path d="M4 10h16M8.5 3v4M15.5 3v4"/>'],salle:['Salle','<path d="M8 12h8M6 7.5v9M3.5 10v4M18 7.5v9M20.5 10v4"/>'],finance:['Finance','<path d="M4 17c4 0 5-9 9-9 3 0 3 4 7-3M15.5 4.5 20 5l-.6 4.5"/>'],plus:['Tout','<rect x="4.5" y="4.5" width="6" height="6" rx="1.8"/><rect x="13.5" y="4.5" width="6" height="6" rx="1.8"/><rect x="4.5" y="13.5" width="6" height="6" rx="1.8"/><rect x="13.5" y="13.5" width="6" height="6" rx="1.8"/>']};
$('nav').innerHTML=Object.entries(IC).map(([k,v])=>`<button data-v="${k}"><svg viewBox="0 0 24 24" aria-hidden="true">${v[1]}</svg>${v[0]}</button>`).join('');
const CAM={jour:[1,'0','0'],planning:[1.12,'0','2%'],salle:[1.22,'0','-3%'],finance:[1.08,'-1.5%','1%'],plus:[1.16,'1.5%','0']};
function photo(){const h=new Date().getHours(),k=moi().sky||(h<5||h>=21?'nuit':h<10?'aube':h<17?'jour':'soir');document.documentElement.dataset.sky=k;let d=$('bg').querySelector(`[data-p=${k}]`);const on=()=>$('bg').querySelectorAll('div').forEach(x=>x.classList.toggle('on',x===d));
 if(!d){d=document.createElement('div');d.dataset.p=k;$('bg').append(d);const im=new Image();im.onload=()=>{d.style.backgroundImage=`url(${k}.jpg)`;on()};im.src=k+'.jpg'}else if(d.style.backgroundImage)on();
 const c=CAM[S.v];$('bg').style.cssText=`--z:${c[0]};--x:${c[1]};--y:${c[2]}`}
const RD={jour:day,planning:cal,salle:gym,finance:fina,plus:tout};
function view(top){for(const v in IC)$(v).hidden=v!==S.v;document.querySelectorAll('nav button').forEach(b=>b.dataset.v===S.v?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));document.documentElement.dataset.view=S.v;photo();if(top)scrollTo(0,0);rend()}
/* on ne redessine pas sous les doigts : ni pendant une saisie, ni pendant un déplacement */
let bas=false;addEventListener('pointerdown',()=>bas=true,true);for(const x of['pointerup','pointercancel'])addEventListener(x,()=>setTimeout(()=>{bas=false;if(sale)rend()},60),true);
const occupe=()=>{const a=document.activeElement;return bas||drag?.on||a&&a.closest('#life,#tout')&&/INPUT|TEXTAREA/.test(a.tagName)};
function rend(){if(occupe()){sale=true;return}sale=false;const a=document.activeElement,q=a&&a.tagName==='BUTTON'&&!a.id&&a.closest('main')?Object.entries(a.dataset).map(([k,v])=>`[data-${k}="${CSS.escape(v)}"]`).join(''):'';photo();RD[S.v]();if(q&&!a.isConnected)document.querySelector('main:not([hidden]) button'+q)?.focus({preventScroll:true})}
document.addEventListener('focusout',()=>setTimeout(()=>{if(sale)rend()},0));
document.addEventListener('click',e=>{const b=e.target.closest('button,li[data-open]');if(!b)return;const d=b.dataset;
 if(d.v){S.v=d.v;view(1)}
 else if(d.dd!==undefined){S.day=+d.dd?add(S.day,+d.dd):today();rend()}
 else if(d.open)ouvre(d.open,d.on||S.day);
 else if(d.new){const p=d.new;if(p==='ev')neuf(S.day,S.day===today()?Math.min(1380,Math.ceil(now()/60)*60):540);else if(p==='t')fT({t:'',c:S.v==='plus'&&S.esp||liste('esp')[0].i,d:S.v==='jour'?S.day:'',p:''});else if(p==='tp')fT({t:'',c:DB.lire('p_projets',d.pid).c,d:'',p:d.pid});else if(p==='p')fP({t:'',c:liste('esp')[0].i});else fPr({quoi:'',m:'',d:today(),r:''})}
 else if(d.done){const t=DB.lire('p_taches',d.done);t.f=t.f?'':S.v==='jour'&&S.day<today()?S.day:today();tx([['p_taches',d.done,t]],t.f?'Bouclé : '+t.t:'')}
 else if(d.t)fT({...DB.lire('p_taches',d.t),id:d.t});else if(d.p)fP({...DB.lire('p_projets',d.p),id:d.p});
 else if(d.et){const p=DB.lire('p_projets',d.et);p.et[d.i].f=p.et[d.i].f?0:1;DB.ecrire([['p_projets',d.et,p]])}else if(d.etx){const p=DB.lire('p_projets',d.etx);p.et.splice(+d.i,1);tx([['p_projets',d.etx,p]],'Étape supprimée')}
 else if(d.pv){S.pv=d.pv;cal()}else if(d.off){S.off=S.off.includes(d.off)?S.off.filter(x=>x!==d.off):[...S.off,d.off];cal()}
 else if(d.k){const j=J(S.day),x=liste(d.k).find(x=>x.i===d.i);if(d.k==='rout'&&estCompl(x)&&liste('sup').length)setJ(S.day,{sup:complOk(j)?{}:Object.fromEntries(liste('sup').map(x=>[x.i,1]))});else{const o={...j[d.k]};o[d.i]?delete o[d.i]:o[d.i]=1;setJ(S.day,{[d.k]:o})}}
 else if(d.m)mus(+d.m);else if(d.span){S.span=d.span;gym()}else if(d.gj){S.day=d.gj;S.span='jour';gym();scrollTo({top:0,behavior:'smooth'})}
 else if(d.s){const c={sleep:[.5,7.5],water:[.25,.25],read:[5,5]}[d.s],x=J(S.day)[d.s];setJ(S.day,{[d.s]:x==null?+d.d>0||d.s==='sleep'?c[1]:null:Math.max(0,x+c[0]*d.d)||null})}
 else if(d.f){const x=J(S.day)[d.f];setJ(S.day,{[d.f]:x===+d.n?null:+d.n})}
 else if(d.e){const m=num($('amt').value);if(!(m>0)){$('fm').textContent="Tape d'abord un montant, par exemple 12,50.";$('amt').focus();return}const q=$('what').value.trim().slice(0,80);$('amt').value=$('what').value='';$('fm').textContent=K[d.e][0]+' de '+eur(m)+" : c'est noté.";tx([['saisies',DB.id(),{t:d.e,m,d:today(),at:Date.now(),...(q?{quoi:q}:{})}]],K[d.e][0]+' : '+eur(m))}
 else if(d.sa)fS({...DB.lire('saisies',d.sa),id:d.sa});else if(d.pr)fPr({...DB.lire('prevues',d.pr),id:d.pr});else if(d.hist){S.hist=!S.hist;fina()}
 else if(d.seg){S.seg=d.seg;tout()}else if(d.esp!==undefined){S.esp=d.esp;tout()}else if(d.bil!==undefined){S.bil=+d.bil?add(S.bil,+d.bil):monday(today());tout()}
 else if(d.lu){const l=[...liste(d.lu)],i=+d.i;[l[i-1],l[i]]=[l[i],l[i-1]];ecL(d.lu,l)}else if(d.lx){const l=[...liste(d.lx)];if(d.lx==='esp'&&l.length<2)return dire('Garde au moins un espace');const[x]=l.splice(+d.i,1);tx([['p_listes',d.lx,{l}]],'Supprimé : '+x.t)}
 else if(d.sky!==undefined)DB.ecrire([['p_reglages','moi',{...moi(),sky:d.sky}]]);
 else if(d.act==='cx'||b.id==='sync'){if(SYNC.relie())SYNC.maintenant();else porte(true)}else if(d.act==='imp')$('fi').click();
 else if(d.act==='out'){if(!b.dataset.sur){b.dataset.sur=1;b.textContent='Sûr ?';return}SYNC.deconnexion().then(()=>porte(true)).catch(()=>dire('Pas de réseau : des changements attendent encore.'))}
 else if(d.act==='exp'){const n='planner-'+today()+'.json',B=new Blob([JSON.stringify({app:'planner',date:today(),data:DB.export()})],{type:'application/json'}),fi=new File([B],n,{type:B.type});if(navigator.canShare?.({files:[fi]}))navigator.share({files:[fi],title:n}).catch(()=>{});else{const a=document.createElement('a');a.href=URL.createObjectURL(B);a.download=n;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2e3)}}
 else if(b.id==='hide'){localStorage.setItem('pl:cache',cache()?'0':'1');day()}else if(b.id==='more'){S.more=!S.more;fina()}});

/* ---------- premier lancement et import ---------- */
const porte=o=>{$('gate').hidden=!o;document.querySelectorAll('main,#nav,header').forEach(x=>x.inert=o)};
const etat=()=>{const r=SYNC.relie(),m=SYNC.mode(),p=DB.plein();$('sync').dataset.mode=p?'wait':r?m:'';$('sync').lastChild.textContent=p?'Mémoire pleine':!r?'Me connecter':m==='ok'?'Synchronisé':m==='wait'?'Hors ligne, tout est gardé':'Synchro…'};
$('fi').onchange=async()=>{const f=$('fi').files[0];$('fi').value='';if(!f)return;try{const n=DB.importer(await f.text());$('ge').textContent='';localStorage.setItem('pl:seul','1');porte(false);view(1);dire(DB.plein()?'Mémoire pleine : rien n\'a pu être gardé':n+' éléments importés')}catch(x){const m="Ce fichier n'est pas une sauvegarde du planner.";$('ge').textContent=m;if($('gate').hidden)dire(m)}};
const ERR={identifiants:'E-mail ou mot de passe incorrect.',trop:"Trop d'essais. Attends un quart d'heure."};
$('gf').onsubmit=async e=>{e.preventDefault();$('gb').disabled=true;$('ge').textContent='Connexion…';try{await SYNC.connexion($('gm').value.trim(),$('gp').value);$('gp').value='';$('ge').textContent='';porte(false);view(1)}catch(x){$('ge').textContent=ERR[x?.code]||"Pas de réseau pour l'instant. Réessaie."}$('gb').disabled=false};
$('g0').onclick=()=>{localStorage.setItem('pl:seul','1');porte(false);view(1)};
DB.ecouter(etat);SYNC.abonner(()=>{etat();if(S.v==='plus'&&S.seg==='reglages'&&!occupe())rend()});etat();porte(!SYNC.relie()&&!localStorage.getItem('pl:seul'));
DB.ecouter(()=>{if($('dlg').open&&S.v!=='jour'&&S.v!=='finance')setTimeout(rend,0);else rend()});
setInterval(()=>{const t=today();if(t!==vu){if(S.day===vu)S.day=t;if(S.pd===vu)S.pd=t;vu=t}if(!document.hidden&&(S.v==='jour'||S.v==='planning')&&!$('dlg').open)rend()},60000);
document.addEventListener('visibilitychange',()=>{const t=today();if(!document.hidden&&t!==vu){if(S.day===vu)S.day=t;if(S.pd===vu)S.pd=t;vu=t;rend()}});
$('guess').textContent=HINT;view();
}
