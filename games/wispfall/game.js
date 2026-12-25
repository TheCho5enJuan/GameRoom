'use strict';
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
const names=['Academy Courtyard','Grand Entrance','The Library','Potions Classroom','Enchanted Greenhouse','Astronomy Tower','Headmaster’s Office','Forbidden Chamber'];
const objects=[['Marble owl','Sun gate','Wishing fountain'],['Stone apprentice','Grand staircase','Bronze bell'],['Library clock','Spellbook','Oak chest'],['Rainwater','Cauldron','Embercaps'],['Sungold','Briar maw','Seedpod'],['Telescope','Star engine','Chart'],['Portrait','Red journal','Safe'],['Blue flame','Stone Warden','Amber flame']];
const artPoints=[
[[16,40],[50,46],[83,54]],[[21,50],[50,52],[81,43]],[[20,34],[50,48],[80,49]],[[23,55],[50,55],[79,56]],[[17,55],[50,40],[82,53]],[[19,49],[50,38],[83,52]],[[15,32],[50,56],[86,49]],[[19,46],[50,39],[81,46]]];
const icons={map:'M2 5L8 2L16 5L22 2V19L16 22L8 19L2 22ZM8 2V19M16 5V22',bag:'M4 10Q4 5 12 5T20 10V21H4ZM9 5V2H15V5M7 20V14H17V20M9 10H15',book:'M12 6Q7 2 2 4V19Q7 17 12 21Q17 17 22 19V4Q17 2 12 6V21',cam:'M2 6H15V18H2ZM15 10L22 6V18L15 14',settings:'M3 6H8M12 6H21M3 12H14M18 12H21M3 18H6M10 18H21M8 6a2 2 0 1 0 4 0a2 2 0 1 0-4 0M14 12a2 2 0 1 0 4 0a2 2 0 1 0-4 0M6 18a2 2 0 1 0 4 0a2 2 0 1 0-4 0',Spark:'M12 1Q13 11 22 12Q13 13 12 23Q11 13 2 12Q11 11 12 1ZM4 2V7M2 4H7',Ember:'M12 2C10 9 2 10 5 17C9 26 24 21 19 9L16 12Q17 6 12 2ZM12 13Q6 20 12 21Q18 20 12 13',Frost:'M12 2V22M3 7L21 17M3 17L21 7M9 4L12 7L15 4M9 20L12 17L15 20M4 11L7 9L6 5M18 19L17 15L20 13',Ward:'M12 2L21 6Q21 18 12 22Q3 18 3 6ZM12 7V16M8 11H16',Focus:'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M12 6V18M6 12H18'};
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[k]+'"/></svg>';
function btn(txt,fn,cls='',parent=null){const b=document.createElement('button');b.innerHTML=txt;b.className=cls;b.onclick=fn;parent?.append(b);return b}
function tool(parent,key,label,fn,caption=false){let b=btn(icon(key)+(caption?label:''),fn,'',$(parent));b.title=label;b.setAttribute('aria-label',label);b.id=key;return b}
const key='wispfall-academy-1',fresh=()=>({r:0,hp:60,mp:8,xp:0,potions:0,points:0,skills:[0,0,0],flags:{},log:[],spell:'Spark',fight:null,visited:[0]});
let s=fresh(),persist=true,prefs={sound:true,ambient:true,haptic:true,labels:false},stream,ac,clips=[],ambience=new Audio('3.mp3'),messageTimer,active=null,over=null,since=0,blocked=0,overlay=$('#overlay'),prior,dragging=null;
try{
 let saved=JSON.parse(localStorage.getItem(key));if(saved&&names[saved.r]&&Array.isArray(saved.log)&&saved.flags&&saved.skills&&saved.visited)s=saved;
 Object.assign(prefs,JSON.parse(localStorage.getItem(key+'p'))||{})
}catch{persist=false}
function save(){try{localStorage.setItem(key,JSON.stringify(s));localStorage.setItem(key+'p',JSON.stringify(prefs))}catch{persist=false}if(!persist)$('#notice').textContent='Storage unavailable · progress lasts for this session'}
const f=k=>s.flags[k],level=()=>1+Math.floor(s.xp/100),maxHP=()=>60+10*(level()-1)+s.skills[0]*20,maxMP=()=>8+2*s.skills[1],power=()=>s.skills[2]*4+(f('ring')?4:0);
function mark(k,note,xp=0){
 if(f(k))return false;
 s.flags[k]=true;if(note)s.log.unshift(note);
 let l=level();s.xp+=xp;if(level()>l){s.points+=level()-l;s.hp=maxHP();s.mp=maxMP();toast('Level '+level()+' · Choose a talent in your profile')}
 save();return true
}
function toast(text){clearTimeout(messageTimer);$('#message').textContent=text;messageTimer=setTimeout(()=>$('#message').textContent='',3000)}
ambience.loop=true;ambience.volume=.21;
function audio(){
 if(prefs.ambient&&ambience.paused&&!document.hidden)ambience.play().catch(()=>{});
 if(!window.AudioContext)return;
 if(!ac){ac=new AudioContext();clips=[0,1,2,3,4,5].map(i=>i===3?null:fetch(i+(i<3?'.wav':'.mp3')).then(r=>r.arrayBuffer()).then(v=>ac.decodeAudioData(v)).catch(()=>null))}
 if(ac.state==='suspended')ac.resume().catch(()=>{})
}
for(let event of ['pointerdown','keydown','click'])document.addEventListener(event,audio,true);
document.addEventListener('visibilitychange',()=>{if(document.hidden)ambience.pause();else if(ac)audio()});
async function fx(i){
 if(prefs.haptic&&navigator.vibrate)navigator.vibrate([18,46,[52,40,88],0,95,30][i]);
 if(!prefs.sound||!ac)return;const buf=await clips[i];if(!buf||!prefs.sound||document.hidden)return;
 let src=ac.createBufferSource(),g=ac.createGain();src.buffer=buf;g.gain.value=.62;src.connect(g).connect(ac.destination);src.start()
}
const lines=rows=>rows.map(([a,b])=>'<div class="line"><b>'+a+'</b><span>'+b+'</span></div>').join('');
function inertGame(value){for(const e of $('main').children)if(e!==overlay&&e.id!=='aura')e.inert=value}
function panel(k,title,body,choices=[],fixed=false){
 clearAim();if(overlay.hidden)prior=document.activeElement;
 overlay.hidden=false;inertGame(true);$('#close').hidden=fixed;$('#kicker').textContent=k;$('#heading').textContent=title;
 $('#body').innerHTML=body;$('#choices').replaceChildren();
 for(const [label,action,cls] of choices)btn(label,action,cls,$('#choices'));
 $('article').scrollTop=0;($('#choices button')||$('#close')).focus({preventScroll:true});blocked=performance.now()+480
}
function closePanel(){inertGame(false);overlay.hidden=true;clearAim();blocked=performance.now()+500;prior?.focus?.({preventScroll:true})}
$('#close').onclick=closePanel;overlay.onclick=e=>{if(e.target===overlay&&!$('#close').hidden)closePanel()};
function info(title,body,k=names[s.r],choices=[['Continue',closePanel,'primary']]){panel(k,title,'<p>'+body+'</p>',choices)}
function earned(flag,title,note,xp=25,sound=2){
 if(mark(flag,note,xp))fx(sound);draw();info(title,(flag==='ring'?$('#reward').innerHTML:'')+note,'✦  '+xp+' XP  ✦')
}
function routes(){
 return [true,f('gate'),f('bell'),f('bell'),f('brew')&&f('ember'),f('plant'),f('sky'),f('key')]
}
function map(){
 if(s.fight)return retreat();
 const locks=['','Open the sun gate','Ring the bell','Ring the bell','Learn Ember and brew the antidote','Defeat the briar maw','Repair the star engine','Find the chamber key'];
 panel('The Silent Halls','Academy map','<div class="grid"></div><p>Travel freely between open rooms.</p>');
 names.forEach((n,i)=>{let b=btn((s.r===i?'◆ ':s.visited.includes(i)?'✦ ':'')+n+(routes()[i]?'':'<br><span style="font-weight:400">'+locks[i]+'</span>'),()=>travel(i),s.r===i?'active':'',$('.grid'));b.disabled=!routes()[i]})
}
function travel(r){
 if(!routes()[r]||s.fight)return;
 closePanel();s.r=r;if(!s.visited.includes(r))s.visited.push(r);fx(1);draw();$('#stage').animate([{opacity:.1},{opacity:1}],480)
}
function objective(){
 if(f('end'))return 'The academy is free';
 if(s.fight)return 'Defeat the guardian';
 if(!f('gate'))return 'Find a way into the academy';
 if(!f('bell'))return 'Break the silence in the hall';
 if(!f('ember')&&!f('brew'))return 'Explore the library and potions classroom';
 if(!f('ember'))return 'Learn the fire spell in the library';
 if(!f('brew'))return 'Brew an antidote in the classroom';
 if(!f('plant'))return 'Clear the enchanted greenhouse';
 if(!f('sky'))return 'Restore the star engine';
 if(!f('key'))return 'Find the chamber key';
 return 'Break the curse in the forbidden chamber'
}
function hint(){
 const help=f('end')?'Look for the owl’s second secret, the library chest, the golden flower and the seedpod.':s.fight?'Read the enemy’s next move. Ward blocks heavy blows. Spark restores two mana. Use the indicated weakness to deal double damage.':!f('gate')?'The marble owl knows the order of the three seals. Inspect it, then try the gate.':!f('bell')?'Inspect the stone apprentice. Play the notes on the bell, starting at the hem.':s.r===3&&!f('brew')?'Gather the bottle and mushrooms. Start with water, add a cap, then cool with more water.':!f('ember')?'The library clock asks for a number. Count the letters in the word SILENCE. Then open the book.':!f('brew')?'Visit the potions classroom via the map. Collect both ingredients before using the cauldron.':!f('plant')?'Visit the greenhouse and challenge the plant. Try Ember, Ward, Spark.':!f('sky')?'The telescope reveals the first star. Follow the chart’s clues and choose the stars on the engine in order.':!f('key')?'Check the headmaster’s journal. The three digits are engraved on the courtyard fountain, the library clock and the telescope.':'In the chamber, touch both flames before challenging the Warden. Spend talent points by selecting your level.';
 panel('Optional help','A whisper from the wisp','<p>'+help+'</p>',[['Reveal objects',()=>{closePanel();all('.hit').forEach(b=>b.classList.add('show'));setTimeout(()=>{if(!prefs.labels)all('.hit').forEach(b=>b.classList.remove('show'))},4200)}],['Got it',closePanel,'primary']])
}
function profile(){
 const talents=['Vitality · +20 HP','Insight · +2 mana','Force · +4 damage'];
 panel('Apprentice · Level '+level(),'Your talents','<p>'+s.xp+' XP · '+(100-s.xp%100)+' to next level<br>'+s.points+' talent points available</p>'+lines(talents.map((t,i)=>[t,'Rank '+s.skills[i]])),s.points?talents.map((t,i)=>[t,()=>{if(!s.points)return;s.points--;s.skills[i]++;if(i===0)s.hp+=20;if(i===1)s.mp+=2;fx(0);draw();profile()}]):[['Return',closePanel]])
}
function bag(){
 const gear=[['coin','Owl medallion','An extra secret of the courtyard'],['ring','Sunstone ring','Equipped · +4 damage'],['water','Rainwater','Potion ingredient'],['caps','Embercaps','Potion ingredient'],['brew','Antidote','Protection from toxic pollen'],['plant','Frost seed','Teaches Frost'],['key','Chamber key','Unlocks the Warden’s chamber'],['amber','Amber charm','Equipped · −4 incoming damage'],['blue','Blue charm','Equipped · +1 mana per Spark']];
 panel('Inventory','Satchel',lines([['Healing draughts',s.potions+' available'],...gear.filter(([k])=>f(k)).map(([,a,b])=>[a,b])]),s.potions&&s.hp<maxHP()?[['Drink · +40 HP',()=>{s.hp=Math.min(maxHP(),s.hp+40);s.potions--;fx(5);draw();bag()},'primary']]:[['Return',closePanel]])
}
function journal(){
 panel('Spellbook & field notes','Apprentice journal',lines([['Spark','Free · restores 2 mana'],['Ward','1 mana · blocks one attack'],...(f('ember')?[['Ember','3 mana · fire damage']]:[]),...(f('plant')?[['Frost','3 mana · ice damage']]:[])])+'<p><b>'+objective()+'</b></p>'+(s.log.map(v=>'<p>'+v+'</p>').join('')||'<p>My first day. No voices, no footsteps. Only a blue wisp tapping at the gate.</p>'),[['Map',map],['Return',closePanel]])
}
function settings(){
 const options=[['sound','Effects'],['ambient','Ambience'],['labels','Object labels']];if(navigator.vibrate)options.push(['haptic','Vibration']);
 panel('Wispfall','Settings','<p>Click or tap objects to investigate. When a path lights up, swipe from the object or choose the matching spell. Use the map to travel.</p><p>Camera mode follows your fingertip. Hold over a button to select it. Hover on a magical object, then sweep along its path. Camera frames stay on your device.</p><p>'+(persist?'Progress saves automatically in this browser.':'Local storage unavailable.')+'</p>',[...options.map(([k,n])=>[n+(prefs[k]?' ✓':' · off'),()=>{prefs[k]=!prefs[k];if(!prefs.ambient)ambience.pause();else audio();draw();settings()}]),['New game',()=>panel('Start over','Erase this adventure?','<p>Your current progress will be lost.</p>',[['Cancel',settings],['Erase and restart',()=>{s=fresh();toast("");closePanel();draw()}]])]])
}
function puzzle(title,desc,keys,solution,win,labels=[]){
 let input=[];
 function paint(error=''){
 const slots=solution.map((_,i)=>input[i]===undefined?'◇':keys[input[i]]).join('　');
 panel('A sealed mechanism',title,'<p>'+desc+'</p><h3>'+slots+'</h3><p role="status">'+error+'</p>',[...keys.map((key,i)=>[key,()=>{
 input.push(i);fx(0);
 if(input.length<solution.length)return paint();
 if(input.every((v,j)=>v===solution[j])){closePanel();win()}else{input=[];paint('The seal resets. Try a different order.')}
 }]),['Clear',()=>{input=[];paint()}]])
 }
 paint()
}
function inspect(id){
 const r=s.r,n=objects[r][id],look=(key,text)=>{mark(key,text);info(n,text)};
 if(s.fight){if(id===1)turn(s.spell);return}
 switch(r*3+id){
 case 0:
 if(f('owl')&&f('gate')&&!f('coin'))return earned('coin','Under a folded wing','A gold medallion bears the names of the students who built the Warden. One name is scratched out.',25);
 return look('owl','The owl blinks. “A star fell into the water. A crescent rose to rescue it. Dawn brought them both home.”');
 case 1:
 if(f('gate'))return travel(1);
 return puzzle('The sun gate','Three sky seals. The owl’s eyes follow your fingers.',['☀ Sun','☾ Moon','✦ Star'],[2,1,0],()=>{mark('gate','The gate opens. Beyond it, the students stand perfectly still.',50);fx(2);travel(1);info('The silent halls','Stone faces turn toward the bell. A scrap of embroidered music hangs from a student’s sleeve.','Chapter one')});
 case 2:
 return look('fountain','A little blue wisp slips through your fingers. Below the water line, the fountain bears a number. <b>Water · 4</b>');
 case 3:
 return look('student','The apprentice has turned to stone. Stitched across the robe, from hem to collar, are four notes. <b>Low · High · Middle · Low</b>. The bell rope sways.');
 case 4:
 if(!f('bell'))return info(n,'A wall of silence blocks the stairs. Something needs to ring.');
 return map();
 case 5:
 if(f('bell'))return map();
 return puzzle('The bronze bell','Strike the four notes sewn into the apprentice’s robe.',['Low','Middle','High'],[0,2,1,0],()=>{mark('bell','The bell broke the silence. The library and classroom are open.',50);fx(2);draw();info('Two doors open','The staircase splits into two corridors. A warm draft carries the smell of candle wax and crushed herbs.','Level 2 · Talent available',[['Library',()=>travel(2)],['Potions',()=>travel(3)],['Talents',profile]])});
 case 6:
 
 if(f('clock'))return info(n,'A small brass plate reads <b>Time · 7</b>');
 return puzzle('The hour of silence','“Give each letter of SILENCE one hour.”',['V','VI','VII','VIII'],[2],()=>earned('clock','Time starts again','The spellbook opens. Behind its clasp a number appears. <b>Time · 7</b>.',25,0));
 case 7:
 if(!f('clock'))return info(n,'A brass clock hand pins the pages shut. The ticking grows louder.');
 if(f('ember'))return journal();
 return earned('ember','Ember learned','A flame dances over your fingertips. Use Ember to melt the wax seal on the chest or scorch hostile vines.',50,1);
 case 8:
 if(f('ring'))return bag();
 if(!f('ember'))return info(n,'Thick red wax seals the lock. There’s a picture of a flame on the lid.');
 return arm(id,'Ember',()=>{if(!f('ring'))s.potions++;earned('ring','The chest opens','You equip a sunstone ring and pocket one healing draught. Your spells now deal 4 more damage.',50)});
 case 9:if(f('water'))return info(n,'You have enough rainwater.');return earned('water','Rainwater collected','Clear water cools the mixture. The bottle has two measures.',10,5);
 case 10:
 if(f('brew'))return info(n,'The broth has cooled. You already carry the antidote.');
 if(!f('water')||!f('caps'))return info(n,'Recipe for toxic pollen. “The cap must touch neither the dry iron nor the air. Surround it with rain.” Collect both ingredients.');
 return puzzle('Pollen antidote','The cap must touch neither the dry iron nor the air. Surround it with rain.',['Embercap','Rainwater'],[1,0,1],()=>{s.potions+=2;earned('brew','Antidote brewed','You can breathe the greenhouse air. Two spare flasks become healing draughts.',55,5)});
 case 11:if(f('caps'))return info(n,'The remaining mushrooms curl away.');return earned('caps','Embercap collected','An embercap holds heat for hours. Put it between two measures of rainwater.',15,5);
 case 12:if(f('flower'))return info(n,'A single petal falls.');s.potions++;return earned('flower','Sungold nectar','The nectar restores 40 HP. One healing draught added.',25,5);
 case 13:
 if(f('plant'))return info(n,'The briar sleeps. A frost seed pulses in your palm.');
 return challenge(false);
 case 14:
 if(!f('plant'))return info(n,'A vine snaps at your wrist. The pod is guarded.');
 if(f('pod'))return info(n,'The empty shell glows silver.');
 return earned('pod','A memory in the pod','A student whispers, “We asked the Warden to keep us safe. We forgot to tell it when to stop.”',25);
 case 15:
 return look('lens','Through the telescope, the Stag is the first constellation to rise. A brass lens is marked <b>Sky · 2</b>.');
 case 16:
 if(f('sky'))return travel(6);
 return puzzle('The star engine','Select the constellations in order of rising. Check the telescope and chart for clues.',['Fox','Swan','Stag','Hare'],[2,3,0,1],()=>earned('sky','The stars align','A bridge of light leads to the headmaster’s office. The wisp takes the shape of a little silver key.',75,1));
 case 17:return look('chart','The Fox rises immediately before the Swan. The Hare rises before the Fox. The telescope shows which creature leads the procession.');
 case 18:return look('portrait','The painted woman speaks. “I am Headmaster Vale. I hid my last free thought in a wisp. Bring me back to the Warden.”');
 case 19:return look('diary','“The Warden has mistaken stillness for safety. The safe opens to three numbers. <b>Water, Time, Sky</b>. Look for the fountain, the clock and the telescope.”');
 case 20:
 if(f('key'))return travel(7);
 return puzzle('The headmaster’s safe','Three digits. The red journal names the order.',Array.from('0123456789'),[4,7,2],()=>earned('key','Chamber key recovered','The key turns cold. A note reads, “The flames beside the Warden still serve the school.”',50));
 case 21:
 if(f('blue'))return bag();
 return arm(id,'Frost',()=>earned('blue','Blue charm equipped','Spark restores one extra mana.',25,1));
 case 22:
 if(f('end'))return ending();
 if(!f('boss'))return challenge(true);
 return finale();
 case 23:
 if(f('amber'))return bag();
 return arm(id,'Ember',()=>earned('amber','Amber charm equipped','The charm absorbs 4 damage from every attack.',25,1))
 }
}
function challenge(boss){
 info(boss?'The Stone Warden':'The briar maw',boss?'“No child can be hurt if no child can move.” The Warden raises its blade. Its armor changes weakness after every turn.':'The plant coils around the stairway. Fire sears its vines. Use Ward before it lashes out. Spark restores mana.','Turn-based encounter',[['Begin duel',()=>{
 closePanel();let hp=boss?188:94;
 s.hp=maxHP();s.mp=maxMP();s.fight={boss,hp,max:hp,turn:0,stock:s.potions};s.spell='Ember';draw()
 },'primary'],['Prepare',closePanel]])
}
function intent(){
 const b=s.fight,j=b.turn%4;
 return {attack:(b.boss?[18,47,18,33]:[12,30,9,16])[j],weak:b.boss&&j%2===0?'Frost':'Ember',name:(b.boss?['Stone shards','Hammerfall','Dark pulse','Blade sweep']:['Bite','Thorn lash','Spore cloud','Root crush'])[j]}
}
function resetFight(){toast('');s.hp=maxHP();s.mp=maxMP();s.potions=s.fight.stock;s.fight=null;draw()}
function retreat(){panel('Checkpoint','Leave the duel?','<p>Both sides recover. Draughts used during this attempt are restored.</p>',[['Stay',closePanel],['Retreat',()=>{resetFight();closePanel();map()}]])}
function turn(spell){
 if(!s.fight)return;
 let b=s.fight,a=intent(),cost=spell==='Spark'?0:spell==='Ward'?1:3;
 if(s.mp<cost){toast('Use Spark to restore mana');return}
 s.mp-=cost;s.spell=spell;
 let damage=spell==='Ward'?0:((spell==='Spark'?9:17)+power())*(spell===a.weak?2:1);
 if(spell==='Spark')s.mp=Math.min(maxMP(),s.mp+(f('blue')?3:2));
 b.hp-=damage;
 fx(spell==='Ward'?0:4);flash(1);
 if(b.hp<=0){
 s.fight=null;s.hp=maxHP();s.mp=maxMP();s.spell='Spark';
 if(b.boss){mark('boss','The Warden kneels. Its command can finally be changed.',100);draw();return finale()}
 return earned('plant','Frost learned','The briar releases a seed of ice. The path to the Astronomy Tower is clear.',100)
 }
 const hit=spell==='Ward'?0:a.attack-(f('amber')?4:0);
 s.hp-=hit;b.turn++;
 if(s.hp<=0){resetFight();return info('Your wisp catches you','Your health, mana and draughts are restored. Block the heavy attacks with Ward.','Checkpoint',[['Retry',()=>challenge(b.boss),'primary'],['Return',closePanel]])}
 draw();toast(hit?spell+' dealt '+damage+'  ·  You lost '+hit+' HP':'Ward absorbed '+a.attack+' damage')
}
function finale(){
 panel('The last command','What is safety?','<p>“I followed the words I was given,” says the Warden. Vale’s wisp rests in your hand. “Give it better words, or set it free.”</p>',[['Guard their freedom',()=>finish(true),'primary'],['Release the Warden',()=>finish(false)]])
}
function finish(keep){if(keep)mark('guard');mark('end','The curse is broken. The first bell rings for you.',100);fx(2);draw();ending()}
function ending(){
 panel('The Cursed Academy · Complete','The first bell','<p>Stone cracks into laughter. The apprentice on the stairs finishes a step that lasted a hundred years.</p><p>'+(f('guard')?'The Warden takes its post at the gate. This time, it holds the door open.':'The armor falls away. A second blue wisp spins into the sky, free to choose its own path.')+'</p><p>Headmaster Vale smiles. “Welcome to your first day.”</p>'+lines([['Level',level()],['Experience',s.xp+' XP'],['Secrets',[f('coin'),f('ring'),f('flower'),f('pod')].filter(Boolean).length+' / 4']]),[['Explore again',()=>{closePanel();travel(0)},'primary'],['Journal',journal]])
}
const colors={Spark:'#8eeeff',Ember:'#ffb47b',Frost:'#aae3ff',Ward:'#cab5ff'};
function flash(id){
 const el=$('#object'+id);if(!el)return;
 el.animate([{boxShadow:'0 0 24px 14px #fff, inset 0 0 50px #71fffb',opacity:1},{boxShadow:'0 0 68px 50px #ffc974',opacity:0}],600);
}
function meter(val,max,type=''){return '<div class="meter '+type+'"><i style="width:'+val/max*100+'%"></i>'+val+' / '+max+'</div>'}
function fit(){
 const W=$('main').clientWidth,H=$('main').clientHeight;
 const width=Math.min(Math.max(W,H*1.78),W*1.055,H*2.45);
 const height=Math.min(H,Math.max(width*.563,Math.min(H*.58,width*.91)));
 $('#stage').style.width=width+'px';$('#stage').style.height=height+'px';
 if(active)positionPath()
}
function draw(){
 if($('#message').textContent.startsWith('Follow the light'))$('#message').textContent='';
 clearAim();save();document.body.classList.toggle('battle',!!s.fight);
 $('#level').textContent=level()+(s.points?'+':'');$('#stats').innerHTML=meter(s.hp,maxHP())+meter(s.mp,maxMP(),'blue');
 $('#profile').setAttribute('aria-label','Level '+level()+', '+s.hp+' health, '+s.mp+' mana, '+s.points+' talent points');
 $('h1').textContent=names[s.r];$('#objective').textContent=objective();
 const url='room'+s.r+'.webp';
 if($('#art').getAttribute('src')!==url){$('#art').src=url;$('#art').alt=names[s.r];$('#back').style.backgroundImage='url('+url+')'}
 $('#targets').replaceChildren();
 const flags=[['coin','gate','fountain'],['student','bell','bell'],['clock','ember','ring'],['water','brew','caps'],['flower','plant','pod'],['lens','sky','chart'],['portrait','diary','key'],['blue','boss','amber']][s.r];
 artPoints[s.r].forEach(([x,y],i)=>{
 if(s.fight&&i!==1)return;
 const b=btn('<span>'+objects[s.r][i]+'</span>',e=>{if(performance.now()<suppress)return;inspect(i)},'hit'+(prefs.labels?' show':'')+(f(flags[i])?' found':''),$('#targets'));
 if(s.r===2&&i===2&&f('ring'))b.insertAdjacentHTML('beforeend',$('#reward').innerHTML);
 b.id='object'+i;b.setAttribute('aria-label',objects[s.r][i]);b.style.cssText='left:'+x+'%;top:'+y+'%;width:'+(i===1?23:19)+'%;height:'+(i===1?38:32)+'%';
 b.onpointerdown=e=>{
 if(s.fight||!magical(i))return;
 inspect(i);dragging=[e.clientX,e.clientY];b.setPointerCapture(e.pointerId)
 };
 b.onpointerup=e=>{
 if(!dragging||!active)return;
 const [x,y]=dragging;dragging=null;suppress=performance.now()+320;
 if(Math.hypot(e.clientX-x,e.clientY-y)>30)checkSweep(e.clientX-x,e.clientY-y,26)
 };
 b.onpointercancel=()=>{dragging=null}
 });
 let spells=['Spark',...(f('ember')?['Ember']:[]),...(f('plant')?['Frost']:[]),'Ward'];
 $('#spells').replaceChildren();
 spells.forEach(k=>{let b=btn(icon(k)+k,()=>selectSpell(k),s.spell===k?'active':'',$('#spells'));b.dataset.spell=k;b.style.setProperty('--t',colors[k]);b.title=k+(s.fight?' · cast':' · select')});
 $('#fight').innerHTML='';
 if(s.fight){
 let a=intent();$('#fight').innerHTML='<strong>'+objects[s.r][1]+'</strong>'+meter(s.fight.hp,s.fight.max)+'Next · '+a.name+' (−'+a.attack+')　 Weak to '+a.weak;
 }
 $('#map').innerHTML=icon('map')+(s.fight?'Retreat':'Map');$('#map').setAttribute('aria-label',s.fight?'Retreat':'Map');
 $('#profile').classList.toggle('ready',s.points>0);fit()
}
let suppress=0,lastPress=null;
function selectSpell(k){
 if(s.fight)return turn(k);
 if(active){
 if(k!==active.spell){toast('Try '+active.spell+' on this seal');return}
 const a=active;clearAim();s.spell=k;fx(1);flash(a.id);a.cb();return
 }
 s.spell=k;draw();
 toast({Spark:'Spark · restores mana in battle',Ward:'Ward · blocks the next attack',Ember:'Ember · melts wax and burns briars',Frost:'Frost · binds blue flame'}[k])
}
function magical(i){return s.r===2&&i===2&&f('ember')&&!f('ring')||s.r===7&&(i===0&&!f('blue')||i===2&&!f('amber'))}
function positionPath(){
 let b=$('#object'+active.id).getBoundingClientRect();
 let x=b.left+b.width/2,y=b.top+b.height/2,dist=Math.min(innerWidth*.29,innerHeight*.25);
 Object.assign(active,{x,y,dist,sign:active.id===0?1:-1});
 const p=$('#path');p.hidden=false;p.style.cssText='left:'+x+'px;top:'+y+'px;--reach:'+dist+'px;transform:rotate('+(active.sign===1?0:180)+'deg);color:'+colors[active.spell]
}
function arm(id,spell,cb){
 clearAim();active={id,spell,cb};positionPath();$('#object'+id).classList.add('chosen');
 $('[data-spell="'+spell+'"]').classList.add('glow');fx(0);toast('Follow the light or cast '+spell)
}
function checkSweep(dx,dy,distance){
 if(active&&dx*active.sign>=distance&&Math.abs(dx)>Math.abs(dy))selectSpell(active.spell)
}
function clearAim(){
 over?.classList.remove('hover');over=null;since=0;active=null;dragging=null;$('#path').hidden=true;
 all('.chosen,.glow').forEach(b=>b.classList.remove('chosen','glow'))
}
function aim(x,y,t){
 if(!overlay.hidden){
 const a=$('article'),r=a.getBoundingClientRect();
 if(a.scrollHeight>a.clientHeight&&x>r.left&&x<r.right){
 if(y>r.bottom-18)a.scrollTop+=5;
 else if(y<r.top+18)a.scrollTop-=5
 }
}
if(lastPress){
 if(Math.hypot(lastPress.x-x,lastPress.y-y)<Math.min(36,innerWidth*.065))return;
 lastPress=null
 }
 if(t<blocked)return;
 if(active){
 checkSweep(x-active.x,y-active.y,active.dist*.8);
 if(!active){blocked=t+700;return}
 }
 let el=document.elementFromPoint(x,y)?.closest('button');
 if(el?.disabled||el?.textContent==='Erase and restart')el=null;
 if(el!==over){over?.classList.remove('hover');over=el;since=t}
 if(!el||active&&el.id==='object'+active.id)return;
 const duration=el.classList.contains('hit')?500:850;
 el.classList.add('hover');el.style.setProperty('--p',Math.min(100,100*(t-since)/duration)+'%');
 if(t-since>=duration){
 el.classList.remove('hover');over=null;blocked=t+700;lastPress={x,y};
 if(el.classList.contains('hit')&&magical(+el.id.slice(-1))&&!s.fight){inspect(+el.id.slice(-1));blocked=t+100}
 else el.click()
 }
}
document.addEventListener('keydown',e=>{
 if(!overlay.hidden){
 if(e.key==='Escape'&&!$('#close').hidden)closePanel();
 if(e.key==='Tab'){const list=all('#overlay button').filter(b=>!b.hidden&&!b.disabled);if(list.length&&(e.shiftKey&&document.activeElement===list[0]||!e.shiftKey&&document.activeElement===list.at(-1))){e.preventDefault();list[e.shiftKey?list.length-1:0].focus()}}
 return
 }
 if(e.key==='Escape')clearAim();
 if(e.key==='ArrowLeft'||e.key==='ArrowRight')checkSweep(e.key==='ArrowLeft'?-1:1,0,1)
});
tool('#actions','bag','Satchel',bag);tool('#actions','book','Journal',journal);tool('#actions','settings','Settings',settings);
tool('#left','map','Map',map,true);tool('#right','cam','Camera',null,true);
$('#hint').onclick=hint;$('#profile').onclick=profile;
for(let i=0;i<38;i++)$('#dust').innerHTML+='<i style="left:'+Math.random()*100+'%;top:'+Math.random()*100+'%;animation-delay:-'+Math.random()*5+'s"></i>';
addEventListener('resize',fit);draw();
