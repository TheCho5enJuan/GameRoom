(function(root){
'use strict';
const catalog=root.BuildBidCatalog;
const integer=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
function shuffle(a,r=Math.random){a=a.slice();for(let i=a.length-1;i>0;i--){let j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function lots(theme,count,r=Math.random){const t=catalog[theme];if(!t||!integer(count,1,600))throw Error('Invalid theme or item count');const out=[];const bases=shuffle(t.bases,r);for(let cycle=0;cycle<10;cycle++)for(const base of bases){const styles=t.styles;const offset=t.bases.indexOf(base)%styles.length;out.push({id:base+'|'+styles[(cycle+offset)%styles.length],name:styles[(cycle+offset)%styles.length]+' '+base,base});} // Choose independently randomized styles for every base, then balance base diversity.
const groups=bases.map(base=>shuffle(t.styles,r).map(style=>({id:base+'|'+style,name:style+' '+base,base})));
return Array.from({length:10},(_,i)=>shuffle(groups.map(g=>g[i]),r)).flat().slice(0,count)}
function create(settings,r=Math.random){const {theme,budget,count,min,increment,names,mode}=settings;if(!integer(budget,1,1000)||!integer(count,5,600)||!integer(min,1,budget)||!integer(increment,1,budget)||!Array.isArray(names)||names.length!==2)throw Error('Check budget, lot count and bid settings');const g={theme,budget,min,increment,mode,names:names.map((n,i)=>String(n||'Player '+(i+1)).slice(0,24)),lots:lots(theme,count,r),balance:[budget,budget],sales:[],index:0,turn:r()<.5?0:1,leader:null,bid:0,passes:0,revision:0,phase:'play'};normalize(g);return g}
function next(g){g.index++;g.leader=null;g.bid=0;g.passes=0;if(g.index>=g.lots.length){g.phase='finished';return}g.turn=(g.turn+1)%2}
function settle(g){const item=g.lots[g.index];g.sales.push({id:item.id,name:item.name,owner:g.leader,cost:g.bid});if(g.leader!==null)g.balance[g.leader]-=g.bid;next(g)}
function minimum(g){return g.leader===null?g.min:g.bid+g.increment}
function normalize(g){while(g.phase==='play'){if(g.balance[g.turn]>=minimum(g))break;if(g.leader!==null){settle(g);continue}if(g.passes||g.balance[1-g.turn]<g.min){settle(g);continue}g.passes=1;g.turn=1-g.turn}}
function move(state,actor,action,value){if(!state||state.phase!=='play'||actor!==state.turn)return null;const g=JSON.parse(JSON.stringify(state));if(action==='bid'){if(!integer(value,minimum(g),g.balance[actor]))return null;g.leader=actor;g.bid=value;if(g.passes)settle(g);else g.turn=1-actor}else if(action==='pass'){if(g.leader!==null||g.passes)settle(g);else{g.passes=1;g.turn=1-actor}}else return null;g.revision++;normalize(g);return g}
function prompt(g){const list=p=>g.sales.filter(x=>x.owner===p).map(x=>x.name).join('; ')||'none';const unsold=g.sales.filter(x=>x.owner===null).map(x=>x.name).join('; ')||'none';return 'Create TWO separate landscape images, not a collage, of competing '+catalog[g.theme].name+' creations. Same cinematic realistic 3D style, camera, scale and lighting. Each image must visibly include all its assigned features and no features assigned to the other image or unsold. Neutral supporting scenery only; no extra attractions or labels. A ('+g.names[0]+'): '+list(0)+'. B ('+g.names[1]+'): '+list(1)+'. Unsold: '+unsold+'. Generate A and B as separate images in this response.'}
function imageLink(g,limit=1900){const p=prompt(g),url='https://chatgpt.com/?q='+encodeURIComponent(p);return {prompt:p,url:url.length<=limit?url:null,length:url.length}}
root.BuildBid={create,move,minimum,prompt,imageLink,lots};
})(globalThis);
