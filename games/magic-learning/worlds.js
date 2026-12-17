// Phase 4 — two learning worlds, daily quests, stickers, and installation.
const worldCopy={
 en:{brand:'Magic Learning',magic:'Enchanted Kingdom',adventure:'Explorer Base',greet:'Welcome, {name}!',switchMagic:'Visit the kingdom',switchAdventure:'Visit explorer base',dailyMagic:'Today’s quest',dailyAdventure:'Today’s mission',dailyReady:'Three quick games to explore today.',dailyDone:'You finished today’s adventure!',dailyProgress:'{n} of 3 complete',begin:'Start',resume:'Continue',complete:'All done!',stickers:'My stickers',badges:'Your collection',collect:'Every little step helps your collection grow.',locked:'Keep practicing',earned:'Collected',install:'Install for offline play',installTitle:'Take learning anywhere',installHelp:'Open the browser menu and choose Install app or Add to Home Screen. On iPhone and iPad, use Safari’s Share menu, then Add to Home Screen. After the app has loaded online, its lessons and artwork are available offline. Pronunciation depends on your device’s voices.',nextQuest:'Next activity',finishQuest:'Back to my world',done:'Done',saved:'App installed',worldArtMagic:'A fairy-tale kingdom with a unicorn and rainbow',worldArtAdventure:'A dinosaur and rocket explorer world'},
 es:{brand:'Aprendizaje mágico',magic:'Reino encantado',adventure:'Base exploradora',greet:'¡Hola, {name}!',switchMagic:'Visita el reino',switchAdventure:'Visita la base',dailyMagic:'La aventura de hoy',dailyAdventure:'La misión de hoy',dailyReady:'Tres juegos cortos para explorar hoy.',dailyDone:'¡Terminaste la aventura de hoy!',dailyProgress:'{n} de 3 completados',begin:'Empezar',resume:'Continuar',complete:'¡Listo!',stickers:'Mis pegatinas',badges:'Tu colección',collect:'Cada pequeño paso hace crecer tu colección.',locked:'Sigue practicando',earned:'Conseguida',install:'Instalar para jugar sin conexión',installTitle:'Aprende en cualquier lugar',installHelp:'Abre el menú del navegador y elige Instalar aplicación o Añadir a la pantalla de inicio. En iPhone y iPad, usa Compartir en Safari y luego Añadir a pantalla de inicio. Después de cargar en línea, las actividades y dibujos funcionan sin conexión. La pronunciación depende de las voces del dispositivo.',nextQuest:'Siguiente actividad',finishQuest:'Volver a mi mundo',done:'Listo',saved:'Aplicación instalada',worldArtMagic:'Un reino de cuento con un unicornio y arcoíris',worldArtAdventure:'Un mundo de exploración con dinosaurio y cohete'}
};
const wt=k=>worldCopy[cfg.language==='es'?'es':'en'][k];
const dailyGroups=[['match','math'],['builder','missing','syllables'],['soundmatch','match','math']];
const activityIcons={numbers:'🔢',letters:'🔤',sight:'📖',pictures:'🍎',phonics:'💬',trace:'✏️',builder:'🧩',missing:'🔡',match:'🖼️',soundmatch:'🎵',syllables:'👏',math:'➕',listen:'🎧'};
const dailyShort={en:{match:'Match',builder:'Build',missing:'Letters',soundmatch:'Sounds',syllables:'Syllables',math:'Math'},es:{match:'Une',builder:'Forma',missing:'Letras',soundmatch:'Sonido',syllables:'Sílabas',math:'Cuentas'}};
function todayKey(date=new Date()){return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-')}
function cleanJourney(raw){
 const out={completed:countValue(raw?.completed),daily:{}};
 for(const lang of ['en','es']){
  const d=raw?.daily?.[lang];
  if(!d||typeof d.date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(d.date)||!Array.isArray(d.plan)||d.plan.length!==3||new Set(d.plan).size!==3||!d.plan.every(x=>gameModes.includes(x)&&x!=='listen'))continue;
  out.daily[lang]={date:d.date,plan:d.plan.slice(),done:Array.isArray(d.done)?d.plan.filter(x=>d.done.includes(x)):[]};
 }
 return out
}
function buildDailyPlan(p,lang,date){
 const seed=Number(date.replace(/-/g,''));const picked=[];
 dailyGroups.forEach((group,i)=>{
  const available=group.filter(m=>!picked.includes(m));
  available.sort((a,b)=>{
   const x=readStat(a,lang,p),y=readStat(b,lang,p);
   const need=s=>s.attempted>=4?1-s.first/s.attempted:0;
   return need(y)-need(x)||((group.indexOf(a)+seed+i)%group.length)-((group.indexOf(b)+seed+i)%group.length)
  });picked.push(available[0])
 });return picked
}
function dailyFor(p=currentProfile(),lang=cfg.language,date=todayKey()){
 if(!p.journey)p.journey=cleanJourney();
 let d=p.journey.daily[lang];
 if(!d||d.date!==date){d={date,plan:buildDailyPlan(p,lang,date),done:[]};p.journey.daily[lang]=d;saveProfiles()}return d
}
let dailySession=null;
function startDaily(){
 const p=currentProfile(),d=dailyFor(p);const next=d.plan.find(m=>!d.done.includes(m));if(!next)return;
 dailySession={profileId:p.id,lang:cfg.language,date:d.date,mode:next};mode=next;homePhase='play';showHomePhase('play');start()
}
function finishDailyRound(){
 if(!dailySession||dailySession.profileId!==currentProfile().id||dailySession.lang!==cfg.language||dailySession.mode!==mode||dailySession.date!==todayKey())return;
 const p=currentProfile(),d=dailyFor(p);
 if(!d.plan.includes(mode)||d.done.includes(mode))return;
 d.done.push(mode);
 if(d.done.length===3)p.journey.completed++;
 saveProfiles()
}
const stickerDefs=[
 {id:'first',m:'🦄',a:'🦕',en:'First steps',es:'Primeros pasos',hintEn:'Practice 1 card',hintEs:'Practica 1 tarjeta',test:(s,j)=>s.reviewed>=1},
 {id:'think',m:'🌟',a:'🪐',en:'Bright thinker',es:'Gran pensador',hintEn:'Solve 1 question',hintEs:'Resuelve 1 pregunta',test:(s,j)=>s.solved>=1},
 {id:'round',m:'🦋',a:'🚀',en:'Round explorer',es:'Gran explorador',hintEn:'Finish 1 round',hintEs:'Termina 1 ronda',test:(s,j)=>s.rounds>=1},
 {id:'cards',m:'🌈',a:'🦖',en:'Card collector',es:'Coleccionista',hintEn:'Practice 20 cards',hintEs:'Practica 20 tarjetas',test:(s,j)=>s.reviewed>=20},
 {id:'ten',m:'💎',a:'☄️',en:'Super learner',es:'Súper estudiante',hintEn:'Solve 10 questions',hintEs:'Resuelve 10 preguntas',test:(s,j)=>s.solved>=10},
 {id:'daily',m:'🏰',a:'🛰️',en:'Daily adventurer',es:'Aventura diaria',hintEn:'Finish a daily lesson',hintEs:'Completa una misión diaria',test:(s,j)=>j.completed>=1},
 {id:'fifty',m:'👑',a:'🏅',en:'Learning champion',es:'Campeón de aprendizaje',hintEn:'Solve 50 questions',hintEs:'Resuelve 50 preguntas',test:(s,j)=>s.solved>=50},
 {id:'three',m:'🪄',a:'🌍',en:'World explorer',es:'Explorador del mundo',hintEn:'Finish 3 daily lessons',hintEs:'Completa 3 misiones diarias',test:(s,j)=>j.completed>=3}
];
function stickersFor(p=currentProfile()){
 const stats=sumStats(p,['en','es']),journey=p.journey||cleanJourney();
 return stickerDefs.map(def=>({...def,earned:def.test(stats,journey)}))
}
function renderStickers(){
 const es=cfg.language==='es',adventure=cfg.theme==='adventure';
 $('rewardsHeading').textContent=wt('badges');$('rewardsDone').textContent=wt('done');$('rewardsIntro').textContent=wt('collect');
 const tiles=stickersFor().map(sticker=>{
  const tile=node('div','','stickerTile'+(sticker.earned?' earned':' locked'));
  tile.append(node('span',sticker.earned?(adventure?sticker.a:sticker.m):'✦','stickerIcon'),node('strong',sticker[es?'es':'en']),node('small',sticker.earned?wt('earned'):sticker[es?'hintEs':'hintEn']));return tile
 });
 $('stickerGrid').replaceChildren(...tiles)
}
function renderWorld(){
 const adv=cfg.theme==='adventure',p=currentProfile(),d=dailyFor(p),rewards=stickersFor(p);
 $('brandName').textContent=wt('brand');$('brandIcon').textContent=adv?'✹':'✦';
 $('worldArt').setAttribute('aria-label',wt(adv?'worldArtAdventure':'worldArtMagic'));
 $('mascot').textContent=adv?'🚀':'🦄';
 $('homePanel').querySelector('h1').textContent=wt(adv?'adventure':'magic');
 $('worldGreeting').textContent=wt('greet').replace('{name}',p.name);
 $('themeToggle').textContent=(adv?'🦄 ':'🚀 ')+wt(adv?'switchMagic':'switchAdventure');
 $('dailySymbol').textContent=adv?'🧭':'✨';
 $('dailyTitle').textContent=wt(adv?'dailyAdventure':'dailyMagic');
 $('dailySubtitle').textContent=d.done.length===3?wt('dailyDone'):wt('dailyProgress').replace('{n}',d.done.length);
 $('dailySteps').replaceChildren(...d.plan.map(m=>{
  const done=d.done.includes(m),step=node('div','','dailyStep'+(done?' finished':''));
  step.setAttribute('aria-label',homeLabels[cfg.language][m]+(done?' ✓':''));step.title=homeLabels[cfg.language][m];step.append(node('span',done?'✓':activityIcons[m],'stepIcon'),node('span',dailyShort[cfg.language][m],'stepName'));return step
 }));
 $('dailyStart').textContent=wt(d.done.length===3?'complete':d.done.length?'resume':'begin')+(d.done.length===3?'':'  ›');
 $('dailyStart').disabled=d.done.length===3;
 $('rewardSymbol').textContent=adv?'🏅':'🌟';$('rewardTitle').textContent=wt('stickers');$('rewardCount').textContent=rewards.filter(s=>s.earned).length+' / '+rewards.length;
 $('installBtn').textContent=wt('install');$('installHeading').textContent=wt('installTitle');$('installHelp').textContent=wt('installHelp');$('installDone').textContent=wt('done');
 const meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.setAttribute('content',adv?'#ecf6ee':'#faf0fb');
}
let installPrompt=null;
function initWorldUI(){
 $('themeToggle').onclick=()=>{const before={...cfg};cfg.theme=cfg.theme==='magic'?'adventure':'magic';saveCurrentConfig(before);start()};
 $('dailyStart').onclick=startDaily;
 $('rewardsBtn').onclick=()=>{renderStickers();$('rewardsDialog').showModal()};
 $('rewardsDone').onclick=()=>$('rewardsDialog').close();
 $('installDone').onclick=()=>$('installDialog').close();
 $('installBtn').onclick=async()=>{if(installPrompt){try{await installPrompt.prompt();await installPrompt.userChoice}finally{installPrompt=null}}else $('installDialog').showModal()};
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e});
 window.addEventListener('appinstalled',()=>{$('installBtn').hidden=true;installPrompt=null});
 if(matchMedia('(display-mode: standalone)').matches||navigator.standalone===true)$('installBtn').hidden=true;
 if('serviceWorker' in navigator&&window.isSecureContext)navigator.serviceWorker.register('./service-worker.js').catch(()=>{});
}
function updateWorldProfile(){if(mode==='home')renderWorld()}
function dailyCompletionActions(panel){
 if(!dailySession)return false;
 const valid=dailySession.profileId===currentProfile().id&&dailySession.lang===cfg.language&&dailySession.date===todayKey();
 const d=valid?dailyFor():null;
 const pending=d&&d.plan.some(m=>!d.done.includes(m));
 panel.append(gameButton(wt(pending?'nextQuest':'finishQuest'),()=>{mode='home';dailySession=null;if(pending)startDaily();else start()},'gamePrimary'),gameButton(tr('home'),()=>{mode='home';start()},'gameSecondary'));return true
}
