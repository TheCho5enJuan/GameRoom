// Phase 2: guided practice with 10 questions, no repeated questions within a round.
const gameModes=['builder','missing','match','soundmatch','syllables','math','listen'];
const homeLabels={
 en:{numbers:'Numbers',letters:'Alphabet',sight:'Sight Words',pictures:'Picture Words',phonics:'Phonics',trace:'Tracing',builder:'Word Builder',missing:'Missing Letters',match:'Picture Match',soundmatch:'Sound Match',syllables:'Syllables',math:'Magic Math',listen:'Listen & Choose'},
 es:{numbers:'Números',letters:'Alfabeto',sight:'Palabras frecuentes',pictures:'Palabras con dibujos',phonics:'Sonidos',trace:'Trazado',builder:'Forma palabras',missing:'Letra perdida',match:'Une palabra e imagen',soundmatch:'Busca el sonido',syllables:'Sílabas',math:'Matemáticas',listen:'Escucha y elige'}
};
const uiStrings={
 en:{practice:'Practice',play:'Play & learn',build:'Build the word',missing:'Find the missing letter',match:'Choose the picture',sound:'Find a word with this sound',syllables:'Put the syllables in order',math:'Find the answer',listen:'Listen, then choose the picture',hear:'Hear word',undo:'Undo',clear:'Clear',next:'Next',retry:'Try again!',correct:'Great job! ⭐',done:'Amazing work!',again:'Play again',home:'Home',score:'Correct on first try',audioFail:'Audio is unavailable on this device. Try another activity or ask a grown-up to read the word.',audioHint:'Tap the speaker to begin',question:'Question',level:'Game difficulty'},
 es:{practice:'Practica',play:'Juega y aprende',build:'Forma la palabra',missing:'Encuentra la letra que falta',match:'Elige el dibujo',sound:'Encuentra una palabra con este sonido',syllables:'Ordena las sílabas',math:'Encuentra la respuesta',listen:'Escucha y elige el dibujo',hear:'Escuchar palabra',undo:'Deshacer',clear:'Borrar',next:'Siguiente',retry:'¡Inténtalo otra vez!',correct:'¡Muy bien! ⭐',done:'¡Excelente trabajo!',again:'Jugar de nuevo',home:'Inicio',score:'Correctas al primer intento',audioFail:'El audio no está disponible. Prueba otra actividad o pide ayuda a un adulto.',audioHint:'Pulsa el altavoz para empezar',question:'Pregunta',level:'Dificultad del juego'}
};
const tr=k=>uiStrings[cfg.language==='es'?'es':'en'][k]||k;
let game={questions:[],at:0,first:0,wrong:false,done:false,selected:[],heard:false};
function isGame(){return gameModes.includes(mode)}
function cleanUnique(items,key){const seen=new Set();return items.filter(x=>{const k=key(x);if(seen.has(k))return false;seen.add(k);return true})}
function pickPictures(){let levels=languageData().pictures;let difficulty=effectiveGameLevel();let pool=levels.slice(0,difficulty===0?2:difficulty===1?4:5).flat().filter(([w,p])=>w&&p&&/^[\p{L}-]+$/u.test(w));return reviewOrder(cleanUnique(shuffle(pool.slice()),x=>x[1]),x=>x[0]);}
function pictureQuestion(pool,correct){let choices=shuffle([correct,...shuffle(pool.filter(x=>x[1]!==correct[1]&&x[0]!==correct[0])).slice(0,effectiveGameLevel()===0?2:effectiveGameLevel()===1?3:4)]);return {word:correct[0],pic:correct[1],answer:correct[1],choices:choices.map(x=>({value:x[1],label:x[1],name:x[0]}))}}
function makeQuestionSet(){
 const pool=pickPictures(),lang=cfg.language==='es'?'es':'en',difficulty=effectiveGameLevel(),limit=10;
 if(mode==='math'){
  const cap=difficulty===0?Math.min(10,cfg.max):difficulty===1?Math.max(10,Math.min(20,cfg.max*2)):Math.max(20,Math.min(50,cfg.max*3));
  const max=Math.max(2,cap);let qs=[];
  // A complete finite set avoids looping forever at small number ranges.
  for(let a=0;a<=max;a++)for(let b=0;b<=max;b++){if(a+b<=max)qs.push({label:a+' + '+b,answer:a+b});if(a>=b&&b!==0)qs.push({label:a+' − '+b,answer:a-b})}
  return reviewOrder(shuffle(qs),q=>q.label).slice(0,limit).map(q=>({...q,choices:shuffle([q.answer,...shuffle(Array.from({length:max+1},(_,i)=>i).filter(x=>x!==q.answer)).slice(0,difficulty===0?2:difficulty===1?3:4)]).map(v=>({value:v,label:String(v)}))}));
 }
 if(mode==='syllables'){
  const items=shuffle(parseSyllables(lang).filter(x=>difficulty===0?x.parts.length===2:difficulty===1?x.parts.length<=3:true));
  return reviewOrder(cleanUnique(items,x=>x.pic),x=>x.word).slice(0,limit).map(x=>({...x,answer:x.parts,tiles:shuffle(x.parts.map((v,i)=>({value:v,id:i})))}));
 }
 if(mode==='soundmatch'){
  const levels=languageData().phonics;
  let selected=cfg.phonicsLevel==='5'?levels.flat():levels[Number(cfg.phonicsLevel)]||[];
  let valid=curatedPatterns(lang).filter(x=>selected.some(p=>p[0]===x.pattern));
  if(valid.length<3)valid=curatedPatterns(lang); // enough distinct prompt patterns for the game
  const usedPic=new Set(),used=new Set(),out=[];
  for(const {pattern,words} of reviewOrder(shuffle(valid.slice()),x=>x.pattern)){
   const target=shuffle(words.filter(x=>!used.has(x[0])&&!usedPic.has(x[1])))[0];if(!target)continue;
   let distractors=cleanUnique(shuffle(pool.filter(x=>!x[0].includes(pattern)&&x[1]!==target[1])),x=>x[1]).slice(0,difficulty===0?2:difficulty===1?3:4);
   if(distractors.length<2)continue;used.add(target[0]);usedPic.add(target[1]);
   out.push({pattern,answer:target[0],word:target[0],pic:target[1],choices:shuffle([target,...distractors]).map(([w,p])=>({value:w,label:w,pic:p}))});
   if(out.length===limit)break;
  }return out;
 }
 let words=pool.filter(([w])=>mode==='builder'||mode==='missing'?/^\p{L}+$/u.test(w)&&w.length>=3&&w.length<=(difficulty===0?4:difficulty===1?6:9):true);
 return words.slice(0,limit).map(([word,pic])=>{
  if(mode==='match'||mode==='listen')return pictureQuestion(pool,[word,pic]);
  if(mode==='builder')return {word,pic,answer:Array.from(word),tiles:shuffle(Array.from(word).map((value,id)=>({value,id})))};
  const chars=Array.from(word),pos=Math.floor(Math.random()*chars.length),answer=chars[pos];
  const alternatives=Array.from(new Set([...lettersList().map(x=>x.toLowerCase()),...(lang==='es'?['á','é','í','ó','ú','ü']:[])])).filter(x=>x!==answer);
  return {word,pic,pos,answer,choices:shuffle([answer,...shuffle(alternatives).slice(0,difficulty===0?2:difficulty===1?3:4)]).map(v=>({value:v,label:v}))}
 });
}
function beginGame(){
 gameRoundLevel=adaptiveLevel();game={scored:false,roundRecorded:false,questions:makeQuestionSet(),at:0,first:0,wrong:false,done:false,selected:[],heard:false};
 if(dailySession)game.questions=game.questions.slice(0,5);
 if(!game.questions.length){$('gamePanel').textContent='No questions available';return}
 renderGame()
}
function gameButton(label,fn,cls=''){const b=node('button',label,cls);b.type='button';b.onclick=fn;return b}
function clearGameSpeech(){if('speechSynthesis' in window)speechSynthesis.cancel()}
function preferredVoice(lang){const voices=speechSynthesis.getVoices();return voices.find(v=>v.lang.toLowerCase()===lang.toLowerCase()&&v.localService)||voices.find(v=>v.lang.toLowerCase().startsWith(lang.slice(0,2))&&v.localService)||voices.find(v=>v.lang.toLowerCase()===lang.toLowerCase())||voices.find(v=>v.lang.toLowerCase().startsWith(lang.slice(0,2)))}
function sayGame(word){
 if(!('speechSynthesis' in window)){$('gameFeedback').textContent=tr('audioFail');return false}
 try{clearGameSpeech();const u=new SpeechSynthesisUtterance(word);u.lang=cfg.language==='es'?'es-US':'en-US';u.rate=.75;
 const speechGame=game,speechAt=game.at;const voices=speechSynthesis.getVoices();const voice=preferredVoice(u.lang);
 if(voice)u.voice=voice;else if(voices.length){$('gameFeedback').textContent=tr('audioFail');return false}
 u.onstart=()=>{if(mode==='listen'&&game===speechGame&&game.at===speechAt&&!game.done){game.heard=true;for(const b of $('gameChoices').querySelectorAll('button'))b.disabled=false;$('gameFeedback').textContent=''}};
 u.onerror=e=>{if(mode==='listen'&&game===speechGame&&game.at===speechAt&&$('gameFeedback')&&e.error!=='canceled'&&e.error!=='interrupted'){$('gameFeedback').textContent=tr('audioFail')}};
 speechSynthesis.speak(u);return true}catch{$('gameFeedback').textContent=tr('audioFail');return false}
}
function renderGame(){
 const panel=$('gamePanel');panel.replaceChildren();const q=game.questions[game.at];$('bar').style.width=(game.at/game.questions.length*100)+'%';
 if(!q){$('bar').style.width='100%';panel.append(node('div',cfg.theme==='adventure'?'🚀 🏆':'🌈 🏆','gameHero'),node('h2',tr('done')),node('p',game.first+' / '+game.questions.length+' · '+tr('score'),'gameCounter'), );if(!dailyCompletionActions(panel))panel.append(gameButton(tr('again'),beginGame,'gamePrimary'),gameButton(tr('home'),()=>{mode='home';start()},'gameSecondary'));return}
 panel.append(node('div',tr('question')+' '+(game.at+1)+' / '+game.questions.length+' · '+levelName(gameRoundLevel),'gameCounter'));
 const instructions={builder:'build',missing:'missing',match:'match',soundmatch:'sound',syllables:'syllables',math:'math',listen:'listen'};
 panel.append(node('h2',tr(instructions[mode]),'gamePrompt'));
 if(mode==='builder'||mode==='missing'||mode==='syllables')panel.append(node('div',q.pic,'gameHero'));
 if(mode==='match')panel.append(node('div',q.word,'gameWord'));
 if(mode==='soundmatch')panel.append(node('div',q.pattern.toUpperCase(),'gameWord'));
 if(mode==='math')panel.append(node('div',q.label+' = ?','gameWord'));
 if(mode==='missing'){let chars=Array.from(q.word);chars[q.pos]='＿';panel.append(node('div',chars.join(' '),'gameWord missingWord'))}
 if(mode==='syllables')panel.append(node('div',q.word,'gameWord syllablePrompt'));
 if(mode==='builder'||mode==='syllables'){
  const slots=node('div','','gameSlots');slots.id='gameSlots';panel.append(slots);
 }
 if(mode==='listen')panel.append(gameButton('🔊 '+tr('hear'),()=>sayGame(q.word),'gamePrimary hearBtn'));
 else if(cfg.audio&&q.word)panel.append(gameButton('🔊',()=>sayGame(q.word),'gameAudio'));
 const choices=node('div','','gameChoices');choices.id='gameChoices';panel.append(choices);
 const feedback=node('div',mode==='listen'?tr('audioHint'):'','gameFeedback');feedback.id='gameFeedback';feedback.setAttribute('role','status');panel.append(feedback);
 const actions=node('div','','gameActions');actions.id='gameActions';panel.append(actions);
 if(q.tiles){renderTiles();return}
 for(const choice of q.choices){
   const b=gameButton('',()=>answerChoice(choice,b),'gameChoice '+((mode==='match'||mode==='listen')?'imageChoice':''));
   if(choice.pic)b.append(node('span',choice.pic,'choicePic'));
   b.append(node('span',choice.label,'choiceText'));if(choice.name)b.setAttribute('aria-label',choice.name);
   if(mode==='listen'&&!game.heard)b.disabled=true;choices.append(b)
 }
}
function renderTiles(){
 const q=game.questions[game.at],slots=$('gameSlots'),choices=$('gameChoices'),actions=$('gameActions');slots.replaceChildren();choices.replaceChildren();actions.replaceChildren();
 for(let i=0;i<q.answer.length;i++)slots.append(node('span',game.selected[i]?.value??'•','gameSlot'));
 for(const tile of q.tiles){
  const b=gameButton(tile.value,()=>{if(game.done||game.selected.some(x=>x.id===tile.id))return;game.selected.push(tile);renderTiles();if(game.selected.length===q.answer.length){if(game.selected.every((x,i)=>x.value===q.answer[i]))winGame();else{$('gameFeedback').textContent=tr('retry');game.wrong=true;recordFirst(q,false);}}},'gameChoice tile');
  b.disabled=game.selected.some(x=>x.id===tile.id)||game.done||game.selected.length>=q.answer.length;choices.append(b)
 }
 if(!game.done)actions.append(gameButton(tr('undo'),()=>{game.selected.pop();$('gameFeedback').textContent='';renderTiles()},'gameSecondary'),gameButton(tr('clear'),()=>{game.selected=[];$('gameFeedback').textContent='';renderTiles()},'gameSecondary'));
}
function answerChoice(choice,b){
 if(game.done)return;const q=game.questions[game.at];if(choice.value===q.answer){b.classList.add('right');winGame()}else{game.wrong=true;recordFirst(q,false);b.classList.add('wrong');b.disabled=true;$('gameFeedback').textContent=tr('retry')}
}
function winGame(){
 if(game.done)return;game.done=true;if(!game.wrong)game.first++;
 $('gameFeedback').textContent=tr('correct');for(const b of $('gameChoices').querySelectorAll('button'))b.disabled=true;
 const q=game.questions[game.at];recordSolved(q);if(game.at+1===game.questions.length)recordRound();if(cfg.audio&&mode!=='listen'&&q.word)sayGame(q.word);
 const actions=$('gameActions');actions.replaceChildren(gameButton(tr('next')+' ›',()=>{clearGameSpeech();game.at++;game.scored=false;game.wrong=false;game.done=false;game.selected=[];game.heard=false;renderGame()},'gamePrimary'));
 $('bar').style.width=((game.at+1)/game.questions.length*100)+'%';
}

