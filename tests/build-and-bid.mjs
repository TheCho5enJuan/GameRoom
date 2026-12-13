import assert from 'node:assert/strict';
import '../games/build-and-bid/catalog.js';
import '../games/build-and-bid/engine.js';
const E=globalThis.BuildBid,C=globalThis.BuildBidCatalog;
assert.equal(C.length,20);
let actions=0;
for(let theme=0;theme<C.length;theme++){
 const lots=E.lots(theme,C[theme].items.length);assert.equal(new Set(lots.map(x=>x.id)).size,C[theme].items.length);
 assert.equal(new Set(lots.map(x=>x.name)).size,C[theme].items.length);
 assert.ok(lots.every(x=>x.category&&x.promptText));
 for(let trial=0;trial<20;trial++){
  let g=E.create({theme,budget:20,count:20,min:1,increment:1,names:['A','B'],mode:'shared'});
  while(g.phase==='play'){
   assert.equal(E.move(g,1-g.turn,'bid',1),null);
   assert.equal(E.move(g,g.turn,'bid',1001),null);
   g=E.move(g,g.turn,Math.random()<.6?'bid':'pass',E.minimum(g));assert.ok(g);actions++;
  }
  assert.equal(g.sales.length,20);assert.equal(new Set(g.sales.map(x=>x.id)).size,20);
  for(let p=0;p<2;p++){assert.ok(g.balance[p]>=0);assert.equal(g.balance[p]+g.sales.filter(x=>x.owner===p).reduce((a,x)=>a+x.cost,0),20)}
  const link=E.imageLink(g);assert.ok(link.prompt.includes(C[theme].subject.toLowerCase()));assert.ok(!link.url||link.url.length<=1900);assert.equal(E.imageLink(g,1).url,null);
 }
}
let g=E.create({theme:0,budget:5,count:C[0].items.length,min:5,increment:1,names:['A','B'],mode:'shared'});
while(g.phase==='play')g=E.move(g,g.turn,'bid',E.minimum(g));
assert.equal(g.sales.length,C[0].items.length);assert.deepEqual(g.balance,[0,0]);assert.equal(E.imageLink(g).url,null);
console.log('400 simulated games and maximum-size auction passed; '+actions+' actions');
