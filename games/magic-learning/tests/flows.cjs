const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const path=require('path');const root=path.resolve(__dirname,'..');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
class El {
 constructor(tag='div',id=''){this.tagName=tag.toUpperCase();this.id=id;this.children=[];this.style={};this.hidden=false;this.disabled=false;this.parentElement=null;this.dataset={};this.attributes={};this.nodeType=1;this._text='';this.clientWidth=380;this.scrollWidth=200;this.offsetWidth=380;this.className='';this.classList={toggle:()=>{},remove:()=>{},add:()=>{}};}
 set textContent(v){this._text=String(v);this.children=[]} get textContent(){return this._text+this.children.map(x=>x.textContent).join('')}
 get firstChild(){return this.children[0]||null} get lastChild(){return this.children.at(-1)||null} get childNodes(){return this.children}
 append(...nodes){for(let x of nodes){if(typeof x==='string'){const t=new El();t.nodeType=3;t.textContent=x;x=t}this.children.push(x);x.parentElement=this}}
 replaceChildren(...nodes){this.children=[];this._text='';this.append(...nodes)} setAttribute(k,v){this.attributes[k]=v}
 querySelectorAll(sel){let all=[];const walk=e=>{for(const c of e.children){if(sel==='button'&&c.tagName==='BUTTON'||sel==='.fitWord,.phonicsWord'&&/fitWord|phonicsWord/.test(c.className))all.push(c);walk(c)}};walk(this);return all}
 querySelector(sel){if(this.id==='card'&&sel==='.inner')return inner;if(this.id==='homePanel'&&sel==='h1')return heading;if(this.id==='settings'&&sel==='h2')return settingsHeading;if(this.id==='settings'&&sel==='[value=save]')return save;if(this.id==='settings'&&sel==='[value=cancel]')return cancel;return null}
 addEventListener(){} getContext(){return {clearRect(){}}} getBoundingClientRect(){return {width:360,height:250}} showModal(){} close(){} click(){if(!this.disabled)this.onclick?.()}
}
const ids={};for(const m of html.matchAll(/<([a-zA-Z]+)[^>]*\bid="([^"]+)"[^>]*>/g)){ids[m[2]]=new El(m[1],m[2])}
const inner=new El(),heading=new El('h1'),settingsHeading=new El('h2'),save=new El('button'),cancel=new El('button'),barEl=new El(),body=new El('body'),buttons=[];
for(const m of html.matchAll(/<button data-mode="([^"]+)">/g)){const b=new El('button');b.dataset.mode=m[1];b.append('icon','label');buttons.push(b)}
for(const [id,count] of Object.entries({language:2,theme:2,letterCase:3,sightLevel:6,pictureLevel:6,phonicsLevel:6,gameLevel:3,writingStyle:2,max:0,adaptive:0,audio:0,auto:0})){const label=new El('label');label.append('text',ids[id],'suffix');ids[id].options=Array.from({length:count},()=>new El('option'));ids[id].type=id==='audio'||id==='auto'||id==='adaptive'?'checkbox':'select-one'}
const doc={getElementById:id=>ids[id],documentElement:{},body,querySelectorAll:s=>s==='[data-mode]'?buttons:[],querySelector:s=>s==='.progress'?barEl:null,createElement:tag=>new El(tag),createTextNode:x=>{const el=new El();el.nodeType=3;el.textContent=x;return el}};
// Game-created IDs need to be available via the document. Register on assignment.
Object.defineProperty(El.prototype,'id',{get(){return this._id},set(v){this._id=v;if(v&&typeof ids!=='undefined')ids[v]=this},configurable:true});
const speech={cancel(){},getVoices(){return[]},speak(u){u.onstart?.()}};
const persisted=new Map();const context={navigator:{},confirm:()=>true,document:doc,window:{addEventListener(){},devicePixelRatio:1,speechSynthesis:speech},speechSynthesis:speech,SpeechSynthesisUtterance:class{},localStorage:{getItem(k){return persisted.get(k)||null},setItem(k,v){persisted.set(k,v)}},console,clearTimeout,setTimeout,matchMedia:q=>({matches:q.includes("reduced-motion")}),getComputedStyle:()=>({fontSize:'40px'}),assert};
vm.createContext(context);
for(const f of ['data.js','games.js','profiles.js','worlds.js','app.js'])vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),context,{filename:f});
vm.runInContext(String.raw`
assert.equal(mode,'home');assert.equal($('gamePanel').hidden,true);
for(const lang of ['en','es']){
 cfg.language=lang;start();
 for(const m of ['numbers','letters','sight','pictures','phonics','trace',...gameModes]){
  const b=document.querySelectorAll('[data-mode]').find(x=>x.dataset.mode===m);b.click();
  assert.equal(mode,m);assert.equal($('homePanel').hidden,true);
  if(gameModes.includes(m)){
    assert.equal($('gamePanel').hidden,false);
    if(m==='listen')sayGame(game.questions[0].word);
    const q=game.questions[0];
    if(q.tiles){for(const part of q.answer){const el=$('gameChoices').children.find(x=>!x.disabled&&x.textContent===part);assert(el);el.click()}}
    else{const wrong=q.choices.findIndex(c=>c.value!==q.answer);$('gameChoices').children[wrong].click();assert(game.wrong);const right=q.choices.findIndex(c=>c.value===q.answer);$('gameChoices').children[right].click()}
    assert(game.done,m+' win');$('gameActions').children[0].click();assert.equal(game.at,1);
   }else if(m!=='trace')assert($('front').textContent.length);
   $('homeBtn').click();assert.equal(mode,'home');assert.equal($('homePanel').hidden,false);
 }
}

const firstChild=currentProfile();const firstId=firstChild.id;
assert.ok(firstChild.stats.en.match.attempted>0);assert.ok(firstChild.stats.es.match.attempted>0);
cfg.language='en';saveCurrentConfig();mode='home';start();$('activeLearner').click();
assert.ok($('progressMetrics').children.length>=6);
$('newProfileName').value='Test learner';$('newProfileAvatar').value='🚀';$('newProfileCreate').click();
const second=currentProfile();assert.notEqual(second.id,firstId);assert.equal(second.name,'Test learner');
assert.equal(sumStats(second,['en','es']).attempted,0);
cfg.theme='adventure';cfg.language='es';saveCurrentConfig();switchProfile(firstId);assert.equal(cfg.language,'en');assert.equal(cfg.theme,firstChild.config.theme);switchProfile(second.id);assert.equal(cfg.language,'es');assert.equal(cfg.theme,'adventure');
cfg.language='en';saveCurrentConfig();mode='math';start();assert.equal(gameRoundLevel,0);
let s=getStat();
for(let i=0;i<game.questions.length;i++){
 const q=game.questions[game.at];$('gameChoices').children[q.choices.findIndex(c=>c.value===q.answer)].click();
 assert.equal(s.attempted,i+1);assert.equal(s.first,i+1);assert.equal(s.solved,i+1);
 assert.equal(gameRoundLevel,0);
 $('gameActions').children[0].click();
}
assert.equal(s.rounds,1);beginGame();assert.equal(gameRoundLevel,1);
for(let i=0;i<game.questions.length;i++){
 const q=game.questions[game.at];const n=q.choices.findIndex(c=>c.value!==q.answer);$('gameChoices').children[n].click();
 const before=s.attempted;
 $('gameChoices').children[q.choices.findIndex(c=>c.value===q.answer)].click();
 assert.equal(s.attempted,before);assert.equal(gameRoundLevel,1);$('gameActions').children[0].click();
}
beginGame();assert.equal(gameRoundLevel,0);
assert.equal(firstChild.stats.en.math.attempted,1);
// Back-to-back first-try successes count consistent skill, while retries do not.
mode='match';beginGame();const q=game.questions[0];const score=getStat();
for(let i=0;i<3;i++){game.scored=false;recordFirst(q,true)}
assert.equal(score.items['i:'+keyFor(q)].streak,3);
game.scored=false;recordFirst(q,false);assert.equal(score.items['i:'+keyFor(q)].streak,0);
mode='sight';start();recordPractice();recordPractice();assert.equal(getStat().reviewed,1);
mode='trace';start();recordPractice();assert.equal(getStat().reviewed,0);traceDrawn=true;recordPractice();assert.equal(getStat().reviewed,1);
// Backups must recreate all profiles, including independent settings and stats.
const snapshot=JSON.parse(localStorage.getItem(LEARN_STORE));const restored=validateProfileBackup(snapshot);
assert.equal(restored.profiles.length,2);assert.equal(restored.activeId,second.id);assert.equal(restored.profiles.find(x=>x.id===second.id).stats.en.math.level,0);
assert.throws(()=>validateProfileBackup({version:1,profiles:[]}));
// Daily quest: unique game plan, progress retained, completed only after all three distinct daily rounds.
mode='home';start();
let day=dailyFor();assert.equal(day.plan.length,3);assert.equal(new Set(day.plan).size,3);assert.equal(day.done.length,0);
assert.equal(currentProfile().journey.completed,0);
for(let i=0;i<3;i++){
 startDaily();assert.equal(mode,day.plan[i]);assert(game.questions.length<=5&&game.questions.length>=3);
 for(let j=0;j<game.questions.length;j++){
  const q=game.questions[game.at];
  if(q.tiles){for(const part of q.answer){const el=$('gameChoices').children.find(x=>!x.disabled&&x.textContent===part);assert(el);el.click()}}
  else {$('gameChoices').children[q.choices.findIndex(c=>c.value===q.answer)].click()}
  assert(game.done);$('gameActions').children[0].click();
 }
 assert.equal(day.done.length,i+1);recordRound();assert.equal(day.done.length,i+1);
 mode='home';start();
}
assert.equal(currentProfile().journey.completed,1);
assert.equal($('dailyStart').disabled,true);assert(stickersFor().find(x=>x.id==='daily').earned);
$('rewardsBtn').click();assert.equal($('stickerGrid').children.length,8);
$('themeToggle').click();assert.equal(currentProfile().config.theme,cfg.theme);assert.equal(dailyFor().done.length,3);
const migrated=validateProfileBackup(JSON.parse(JSON.stringify(learnerStore)));assert.equal(migrated.profiles.find(x=>x.id===second.id).journey.completed,1);
cfg.language='es';saveCurrentConfig();start();assert.equal(dailyFor().done.length,0);
switchProfile(firstId);assert.equal(currentProfile().journey.completed,0);
switchProfile(second.id);cfg.language='en';saveCurrentConfig();start();assert.equal(dailyFor().done.length,3);
const tomorrow=dailyFor(currentProfile(),'en','2030-01-02');assert.equal(tomorrow.done.length,0);assert.equal(currentProfile().journey.completed,1);
assert.deepEqual(cleanJourney({completed:-7,daily:{en:{date:'bad',plan:['math','math','math'],done:['math']}}}),{completed:0,daily:{}});
console.log('Passed Phase 4 daily rounds, reward unlocks, persistence, language/profile isolation, theme switching, legacy backup validation and date rollover.');
console.log('Passed 26 activity/language flows, profile UI, profile isolation, settings persistence, automatic promotion/demotion, scoring, unique practice events, and backup validation.');

`,context);
