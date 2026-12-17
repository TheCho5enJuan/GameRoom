const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const path=require('path');const root=path.resolve(__dirname,'..');
const dataCore=['data.js','games.js','profiles.js','worlds.js'].map(f=>fs.readFileSync(path.join(root,f),'utf8')).join('\n');
const test=String.raw`
let cfg={...defaultCfg,adaptive:false};
let mode='builder';
function shuffle(a){for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
let report={};
for(const l of ['en','es']){
 cfg.language=l;let d=languageData(); report[l]={sight:d.sight.flat().length,pictures:d.pictures.flat().length,images:new Set(d.pictures.flat().map(x=>x[1])).size,phonics:d.phonics.map(x=>x.length),syllables:parseSyllables(l).length};
 for(const level of ['0','1','2'])for(const ph of ['0','1','2','3','4','5']){
  cfg.gameLevel=level;gameRoundLevel=Number(level);cfg.phonicsLevel=ph;
  for(mode of gameModes)for(let round=0;round<20;round++){
   const qs=makeQuestionSet();
   assert(qs.length>=3,l+' '+mode+' '+level+' '+ph);
   assert(qs.length<=10);
   const keys=qs.map(q=>q.pattern||q.word||q.label);
   assert.equal(new Set(keys).size,keys.length,l+' '+mode+' duplicate');
   for(const q of qs){
    if(q.tiles){assert.equal(q.tiles.length,q.answer.length);assert.deepEqual(q.tiles.map(x=>x.value).sort(),[...q.answer].sort())}
    else{assert.equal(q.choices.filter(c=>c.value===q.answer).length,1,l+' '+mode+' answer');assert.equal(new Set(q.choices.map(x=>x.value)).size,q.choices.length)}
    if(mode==='soundmatch'){assert(q.answer.includes(q.pattern));assert(q.choices.filter(c=>c.value.includes(q.pattern)).length===1)}
    if(mode==='syllables')assert.equal(q.parts.join(''),q.word);
   }
  }
 }
}
console.log(JSON.stringify(report,null,2));console.log('Passed 5,040 randomized game-round generation checks');
`;
vm.runInNewContext(dataCore+test,{assert,console});
