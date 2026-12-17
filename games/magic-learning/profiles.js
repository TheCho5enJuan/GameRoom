// Phase 3 — local-only profiles, measured progress, and adaptive game difficulty.
const LEARN_STORE='magicLearningProfilesV1';
const profileAvatars=['🦄','🚀','🦕','🐱','🐶','🦋','🐼','🦊','🌈','⭐','🐢','🐙'];
const PROFILE_LIMIT=12;
const progressLabels={
 en:{profiles:'Profiles & progress',choose:'Choose learner',add:'Add profile',name:'Nickname',avatar:'Avatar',create:'Create',rename:'Update profile',remove:'Delete profile',removeConfirm:'Delete this profile and all its progress? This cannot be undone.',oneRequired:'Keep at least one profile.',privacy:'Profiles and progress are saved only on this browser. No account, analytics or uploads.',overview:'Learning progress',language:'Language',all:'All languages',reviewed:'Cards practiced',attempted:'Questions attempted',accuracy:'First-try accuracy',solved:'Questions solved',rounds:'Rounds completed',consistent:'Consistent skills',activity:'Activity',progress:'Progress',level:'Level',adaptive:'Adaptive difficulty',adaptiveDesc:'Adjusts each game after at least 8 scored questions at the current level. Above 84% moves up; 55% or below moves down. Changes take effect next round.',focus:'Practice next',none:'Play a game to start building your progress.',reviewOnly:'Practice only — not scored',starter:'Starter',growing:'Growing',challenge:'Challenge',on:'Adaptive on',off:'Manual',close:'Done',export:'Export backup',restore:'Restore backup',restoreConfirm:'Replace the saved profiles with this backup?',invalidBackup:'This backup is not a valid Magic Learning profile file.',saved:'Profile saved',nameRequired:'Please enter a nickname.',limit:'Profile limit reached.',storage:'Progress cannot be saved in this browser. It will last for this session only.',backup:'Back up profiles before clearing browser data or changing devices.',newLearner:'Learner',unique:'Unique cards',first:'first try',of:'of',notYet:'Not yet scored',practiceLabel:'Practice',playLabel:'Play',more:'Needs more practice',strong:'Consistent skills: three correct first attempts in a row on separate questions.'},
 es:{profiles:'Perfiles y progreso',choose:'Elige un estudiante',add:'Añadir perfil',name:'Apodo',avatar:'Avatar',create:'Crear',rename:'Actualizar perfil',remove:'Eliminar perfil',removeConfirm:'¿Eliminar este perfil y todo su progreso? No se puede deshacer.',oneRequired:'Conserva al menos un perfil.',privacy:'Los perfiles y el progreso se guardan solo en este navegador. Sin cuentas, análisis ni envíos.',overview:'Progreso de aprendizaje',language:'Idioma',all:'Todos los idiomas',reviewed:'Tarjetas practicadas',attempted:'Preguntas intentadas',accuracy:'Aciertos al primer intento',solved:'Preguntas resueltas',rounds:'Rondas completas',consistent:'Habilidades consistentes',activity:'Actividad',progress:'Progreso',level:'Nivel',adaptive:'Dificultad adaptativa',adaptiveDesc:'Ajusta cada juego tras al menos 8 preguntas evaluadas en el nivel actual. Más del 84% sube; 55% o menos baja. Se aplica en la próxima ronda.',focus:'Practicar después',none:'Juega para empezar a registrar el progreso.',reviewOnly:'Práctica sin puntuación',starter:'Inicial',growing:'En desarrollo',challenge:'Desafío',on:'Adaptativo',off:'Manual',close:'Listo',export:'Exportar copia',restore:'Restaurar copia',restoreConfirm:'¿Reemplazar los perfiles guardados con esta copia?',invalidBackup:'La copia no es un archivo válido de Magic Learning.',saved:'Perfil guardado',nameRequired:'Escribe un apodo.',limit:'Límite de perfiles alcanzado.',storage:'No se puede guardar el progreso. Solo durará esta sesión.',backup:'Guarda una copia antes de borrar datos del navegador o cambiar de dispositivo.',newLearner:'Estudiante',unique:'Tarjetas únicas',first:'primer intento',of:'de',notYet:'Sin evaluar',practiceLabel:'Practicar',playLabel:'Jugar',more:'Necesita práctica',strong:'Habilidades consistentes: tres primeros intentos correctos seguidos en preguntas distintas.'}
};
const ptext=k=>progressLabels[cfg.language==='es'?'es':'en'][k]||k;
const defaultCfg={language:'en',theme:'magic',max:10,letterCase:'both',sightLevel:'0',pictureLevel:'0',phonicsLevel:'2',writingStyle:'print',gameLevel:'0',audio:false,auto:false,adaptive:true};
function cleanConfig(raw={}){
 const c={...defaultCfg};for(const k of Object.keys(c))if(Object.hasOwn(raw,k))c[k]=raw[k];
 for(const [k,allowed] of Object.entries({language:['en','es'],theme:['magic','adventure'],letterCase:['both','upper','lower'],writingStyle:['print','cursive'],sightLevel:['0','1','2','3','4','5'],pictureLevel:['0','1','2','3','4','5'],phonicsLevel:['0','1','2','3','4','5'],gameLevel:['0','1','2']}))if(!allowed.includes(String(c[k])))c[k]=defaultCfg[k];else c[k]=String(c[k]);
 c.max=Math.max(1,Math.min(1000,Math.floor(Number(c.max)||10)));
 for(const k of ['audio','auto','adaptive'])c[k]=typeof c[k]==='boolean'?c[k]:defaultCfg[k];return c
}
function profileId(){return globalThis.crypto?.randomUUID?.()||'p'+Date.now().toString(36)+Math.random().toString(36).slice(2)}
function newProfile(name,avatar,config=defaultCfg){return {id:profileId(),name,avatar,config:cleanConfig(config),stats:{en:{},es:{}},journey:cleanJourney()}}
let learnerStore,storageWorks=true,progressLanguage='all',gameRoundLevel=0,practiceSeenRound=new Set(),practiceCompleted=false,traceDrawn=false;
function currentProfile(){return learnerStore.profiles.find(p=>p.id===learnerStore.activeId)||learnerStore.profiles[0]}
function loadProfiles(legacy){
 try{
  const loaded=JSON.parse(localStorage.getItem(LEARN_STORE)||'null');
  if(loaded){learnerStore=validateProfileBackup(loaded);return}
 }catch{}
 const child=newProfile(legacy.language==='es'?'Estudiante':'Learner','🦄',legacy);
 learnerStore={version:1,activeId:child.id,profiles:[child]};saveProfiles()
}
function saveProfiles(){try{localStorage.setItem(LEARN_STORE,JSON.stringify(learnerStore));storageWorks=true}catch{storageWorks=false}}
function countValue(n,max=1000000000){return Number.isFinite(Number(n))?Math.max(0,Math.min(max,Math.floor(Number(n)))):0}
const practiceModes=['numbers','letters','sight','pictures','phonics','trace'];
function freshStat(){return {reviewed:0,attempted:0,first:0,solved:0,rounds:0,level:null,recent:[],items:{}}}
function validateProfileBackup(data){
 if(!data||data.version!==1||!Array.isArray(data.profiles)||data.profiles.length<1||data.profiles.length>PROFILE_LIMIT)throw Error('bad profiles');
 const profiles=[],ids=new Set();
 for(const p of data.profiles){
  if(!p||typeof p.name!=='string'||!p.name.trim()||p.name.length>32||typeof p.id!=='string'||!p.id||p.id.length>90||ids.has(p.id))throw Error('bad name or identity');
  ids.add(p.id);const copy={id:p.id,name:p.name.trim(),avatar:profileAvatars.includes(p.avatar)?p.avatar:'⭐',config:cleanConfig(p.config||{}),stats:{en:{},es:{}},journey:cleanJourney(p.journey)};
  for(const lang of ['en','es'])for(const m of [...practiceModes,...gameModes]){
   const r=p.stats?.[lang]?.[m];if(!r||typeof r!=='object')continue;const s=freshStat();
   for(const k of ['reviewed','attempted','first','solved','rounds'])s[k]=countValue(r[k]);
   s.first=Math.min(s.first,s.attempted);s.solved=Math.min(s.solved,s.attempted);
   s.level=r.level===null||r.level===undefined?null:Math.min(2,countValue(r.level));s.recent=Array.isArray(r.recent)?r.recent.filter(x=>x===0||x===1).slice(-10):[];
   for(const [k,v] of Object.entries(r.items||{}).slice(0,10000)){if(k.length>140||!v||typeof v!=='object')continue;const key='i:'+k.replace(/^i:/,'');s.items[key]={seen:countValue(v.seen),first:Math.min(countValue(v.first),countValue(v.seen)),streak:Math.min(countValue(v.streak),countValue(v.seen))}}
   copy.stats[lang][m]=s;
  }profiles.push(copy)
 }
 return {version:1,profiles,activeId:ids.has(data.activeId)?data.activeId:profiles[0].id}
}
function getStat(m=mode,lang=cfg.language,p=currentProfile()){
 return p.stats[lang][m]||(p.stats[lang][m]=freshStat())
}
function readStat(m,lang,p=currentProfile()){return p.stats[lang][m]||freshStat()}
function keyFor(q){return String(q.pattern||q.word||q.label||'').trim().toLocaleLowerCase(cfg.language==='es'?'es':'en')}
function itemStat(s,key){return s.items['i:'+key]||(s.items['i:'+key]={seen:0,first:0,streak:0})}
function recordFirst(q,correct){
 if(game.scored)return;game.scored=true;
 const s=getStat();s.attempted++;if(correct)s.first++;
 const item=itemStat(s,keyFor(q));item.seen++;if(correct){item.first++;item.streak++}else item.streak=0;
 if(cfg.adaptive){s.recent.push(correct?1:0);s.recent=s.recent.slice(-10)}saveProfiles()
}
function recordSolved(q){recordFirst(q,!game.wrong);getStat().solved++;saveProfiles()}
function recordRound(){if(game.roundRecorded)return;game.roundRecorded=true;getStat().rounds++;finishDailyRound();saveProfiles()}
function adaptiveLevel(){
 const s=getStat();if(!cfg.adaptive)return Number(cfg.gameLevel);
 if(s.level===null)s.level=Number(cfg.gameLevel);
 if(s.recent.length>=8){
  const a=s.recent.reduce((a,b)=>a+b,0)/s.recent.length;
  const next=a>=.85?Math.min(2,s.level+1):a<=.55?Math.max(0,s.level-1):s.level;
  if(next!==s.level){s.level=next;s.recent=[]}
 }saveProfiles();return s.level
}
function effectiveGameLevel(){return gameRoundLevel}
function focusKey(key){const s=readStat(mode,cfg.language);return s.items['i:'+String(key).trim().toLocaleLowerCase(cfg.language==='es'?'es':'en')]}
function reviewOrder(items,key,limit=10){
 const random=items.slice();if(!cfg.adaptive)return random;
 const focus=random.filter(x=>{const i=focusKey(key(x));return i&&i.streak<2&&i.first<i.seen});
 const rest=random.filter(x=>!focus.includes(x));
 // Reserve most of each set for varied/new exercises.
 const chosen=focus.slice(0,Math.min(4,Math.floor(limit*.4)));return [...chosen,...rest,...focus.slice(chosen.length)]
}
function practiceKey(v){
 if(mode==='letters')return letter(v);
 if(mode==='pictures')return v[0];
 if(mode==='phonics')return v[0]+': '+v[1];
 return String(v)
}
function recordPractice(){
 if(!practiceModes.includes(mode)||index>=deck.length||practiceSeenRound.has(index))return;
 if(mode==='trace'&&!traceDrawn)return;
 practiceSeenRound.add(index);const s=getStat(),item=itemStat(s,practiceKey(deck[index]));s.reviewed++;item.seen++;
 if(!practiceCompleted&&practiceSeenRound.size===deck.length){practiceCompleted=true;s.rounds++}saveProfiles()
}
function saveCurrentConfig(previous){
 const p=currentProfile();p.config=cleanConfig(cfg);
 // Manual difficulty changes provide a fresh starting point for adaptation.
 if(previous&&previous.gameLevel!==cfg.gameLevel||previous&&previous.adaptive!==cfg.adaptive){
  for(const lang of ['en','es'])for(const m of gameModes){const s=p.stats[lang][m];if(s){s.level=Number(cfg.gameLevel);s.recent=[]}}
 }saveProfiles()
}
function switchProfile(id){
 if(!learnerStore.profiles.some(p=>p.id===id))return;
 clearGameSpeech();learnerStore.activeId=id;cfg=cleanConfig(currentProfile().config);pools.clear();mode='home';progressLanguage='all';saveProfiles();start()
}
function sumStats(p,langs){
 const total=freshStat();let consistent=0,unique=0;
 for(const lang of langs)for(const m of [...practiceModes,...gameModes]){
  const s=readStat(m,lang,p);for(const k of ['reviewed','attempted','first','solved','rounds'])total[k]+=s[k];
  if(practiceModes.includes(m))unique+=Object.keys(s.items).length;
  else consistent+=Object.values(s.items).filter(i=>i.streak>=3).length;
 }return {...total,consistent,unique}
}
function percent(n,d){return d?Math.round(n/d*100)+'%':'—'}
function levelName(n){return ptext(['starter','growing','challenge'][Math.max(0,Math.min(2,Number(n)||0))])}
function renderProfileChip(){
 const b=$('activeLearner');if(!b)return;b.replaceChildren(node('span',currentProfile().avatar,'learnerAvatar'),node('span',currentProfile().name,'learnerName'),node('span','▾','learnerChevron'));
 b.setAttribute('aria-label',ptext('profiles')+': '+currentProfile().name)
}
function dashboardCard(label,value){const box=node('div','','pMetric');box.append(node('span',String(value),'pMetricValue'),node('span',label,'pMetricLabel'));return box}
function profileButton(text,fn,cls='pAction'){const b=node('button',text,cls);b.type='button';b.onclick=fn;return b}
function renderProfiles(){
 const dialog=$('profilesDialog'),p=currentProfile();$('profilesTitle').textContent=ptext('profiles');$('profileDone').textContent=ptext('close');$('profilePrivacy').textContent=ptext('privacy');
 $('profileWarning').textContent=storageWorks?'':ptext('storage');$('profileChooser').replaceChildren();
 for(const child of learnerStore.profiles){const b=profileButton(child.avatar+' '+child.name,()=>{if(child.id!==p.id)switchProfile(child.id);renderProfiles()},'profileChoice');b.setAttribute('aria-pressed',String(child.id===p.id));$('profileChooser').append(b)}
 const editor=$('profileEditor');editor.replaceChildren();const name=node('input');name.type='text';name.maxLength=32;name.value=p.name;name.placeholder=ptext('name');name.setAttribute('aria-label',ptext('name'));
 const avatars=node('select');avatars.setAttribute('aria-label',ptext('avatar'));for(const a of profileAvatars){const o=node('option',a);o.value=a;avatars.append(o)}avatars.value=p.avatar;
 const save=profileButton(ptext('rename'),()=>{const n=name.value.trim();if(!n){$('profileNotice').textContent=ptext('nameRequired');return}p.name=n.slice(0,32);p.avatar=avatars.value;saveProfiles();renderProfileChip();updateWorldProfile();renderProfiles();$('profileNotice').textContent=ptext('saved')});
 editor.append(name,avatars,save);
 const tools=$('profileTools');tools.replaceChildren(profileButton('+ '+ptext('add'),()=>{$('newProfileForm').hidden=!$('newProfileForm').hidden},'pAction'),profileButton(ptext('remove'),()=>{if(learnerStore.profiles.length<=1){$('profileNotice').textContent=ptext('oneRequired');return}if(!confirm(ptext('removeConfirm')))return;learnerStore.profiles=learnerStore.profiles.filter(x=>x.id!==p.id);switchProfile(learnerStore.profiles[0].id);renderProfiles()},'pAction dangerAction'));
 $('newProfileName').placeholder=ptext('name');$('newProfileName').setAttribute('aria-label',ptext('name'));$('newProfileCreate').textContent=ptext('create');
 $('newProfileAvatar').setAttribute('aria-label',ptext('avatar'));if(!$('newProfileAvatar').children.length){for(const a of profileAvatars){const o=node('option',a);o.value=a;$('newProfileAvatar').append(o)}}
 const lang=$('progressLang');lang.replaceChildren();for(const [v,t] of [['all',ptext('all')],['en','English'],['es','Español']]){const o=node('option',t);o.value=v;lang.append(o)}lang.value=progressLanguage;lang.setAttribute('aria-label',ptext('language'));
 $('progressHeading').textContent=ptext('overview');const langs=progressLanguage==='all'?['en','es']:[progressLanguage],s=sumStats(p,langs);
 const metrics=$('progressMetrics');metrics.replaceChildren(dashboardCard(ptext('reviewed'),s.reviewed),dashboardCard(ptext('unique'),s.unique),dashboardCard(ptext('attempted'),s.attempted),dashboardCard(ptext('accuracy'),percent(s.first,s.attempted)),dashboardCard(ptext('solved'),s.solved),dashboardCard(ptext('rounds'),s.rounds),dashboardCard(ptext('consistent'),s.consistent));
 $('masteryNote').textContent=ptext('strong');
 const rows=$('progressRows');rows.replaceChildren();
 // Keep English and Spanish performance separate even when viewing totals.
 for(const l of langs){
  const hasData=[...practiceModes,...gameModes].some(m=>{const s=readStat(m,l,p);return s.reviewed||s.attempted});
  if(progressLanguage==='all'&&!hasData&&langs.some(x=>x!==l&&[...practiceModes,...gameModes].some(m=>{const st=readStat(m,x,p);return st.reviewed||st.attempted})))continue;
  rows.append(node('h3',l==='en'?'English':'Español','pLangHeading'));
  for(const m of [...practiceModes,...gameModes]){
   const st=readStat(m,l,p),isPractice=practiceModes.includes(m),row=node('div','','pActivity');
   const left=node('div','','pActivityLabel');left.append(node('strong',homeLabels[cfg.language][m]),node('small',isPractice?ptext('reviewOnly'):(p.config.adaptive?ptext('on')+' · ':ptext('off')+' · ')+levelName(p.config.adaptive?(st.level??p.config.gameLevel):p.config.gameLevel)));
   const value=node('span',isPractice?String(st.reviewed):st.attempted?st.first+'/'+st.attempted+' · '+percent(st.first,st.attempted):'—','pActivityValue');row.append(left,value);rows.append(row);
  }
 }
 const focus=[];for(const l of langs)for(const m of gameModes){const st=readStat(m,l,p);for(const [k,i] of Object.entries(st.items))if(i.seen>i.first&&i.streak<2)focus.push({word:k.slice(2),m,l,i})}
 focus.sort((a,b)=>(b.i.seen-b.i.first)-(a.i.seen-a.i.first));$('focusHeading').textContent=ptext('focus');const focusWrap=$('focusList');focusWrap.replaceChildren();
 if(!focus.length)focusWrap.append(node('p',ptext('none'),'pHint'));else for(const f of focus.slice(0,8))focusWrap.append(profileButton(f.word+' · '+homeLabels[cfg.language][f.m]+' · '+f.l.toUpperCase(),()=>{cfg.language=f.l;saveCurrentConfig();dialog.close();mode=f.m;homePhase='play';showHomePhase('play');start()},'focusChip'));
 $('exportProfiles').textContent=ptext('export');$('restoreProfiles').textContent=ptext('restore');$('profileBackupHint').textContent=ptext('backup')
}
function initProfileUI(){
 $('activeLearner').onclick=()=>{$('profileNotice').textContent='';$('newProfileForm').hidden=true;renderProfiles();$('profilesDialog').showModal()};
 $('profileDone').onclick=()=>$('profilesDialog').close();
 $('progressLang').onchange=()=>{progressLanguage=$('progressLang').value;renderProfiles()};
 $('newProfileCreate').onclick=()=>{const n=$('newProfileName').value.trim();if(!n){$('profileNotice').textContent=ptext('nameRequired');return}if(learnerStore.profiles.length>=PROFILE_LIMIT){$('profileNotice').textContent=ptext('limit');return}const p=newProfile(n.slice(0,32),$('newProfileAvatar').value,{...defaultCfg,language:cfg.language});learnerStore.profiles.push(p);$('newProfileName').value='';$('newProfileForm').hidden=true;switchProfile(p.id);renderProfiles()};
 $('exportProfiles').onclick=()=>{const blob=new Blob([JSON.stringify(learnerStore,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=node('a');a.href=url;a.download='magic-learning-profiles.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
 $('restoreProfiles').onclick=()=>$('profileFile').click();
 $('profileFile').onchange=async()=>{const f=$('profileFile').files?.[0];$('profileFile').value='';if(!f)return;try{if(f.size>15*1024*1024)throw Error('large');const data=validateProfileBackup(JSON.parse(await f.text()));if(!confirm(ptext('restoreConfirm')))return;learnerStore=data;switchProfile(data.activeId);renderProfiles()}catch{$('profileNotice').textContent=ptext('invalidBackup')}};
 renderProfileChip()
}

