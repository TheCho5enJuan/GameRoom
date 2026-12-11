import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
import {dirname,resolve} from 'node:path';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const src=await readFile(resolve(root,'shared/multiplayer-room.js'),'utf8');
const peers=[];
class Emitter {
  constructor(){this.events=new Map()}
  on(type,fn){const list=this.events.get(type)||[];list.push(fn);this.events.set(type,list);return this}
  emit(type,...args){for(const fn of this.events.get(type)||[])fn(...args)}
}
class Connection extends Emitter {
  constructor(){super();this.open=true;this.sent=[];this.closed=false}
  send(value){this.sent.push(value)}
  close(){if(this.closed)return;this.closed=true;this.open=false;this.emit('close')}
}
class Peer extends Emitter {
  constructor(id){super();this.id=id;this.destroyed=false;this.outgoing=[];peers.push(this)}
  connect(id){const c=new Connection();c.dest=id;this.outgoing.push(c);return c}
  destroy(){this.destroyed=true}
  reconnect(){}
}
const callbacks=[];
const timers=[];
const window={Peer,crypto:{randomUUID:()=>'test-'+Math.random(),getRandomValues:(a)=>a.fill(4)}};
window.window=window;
const context={window,globalThis:window,Peer,Map,Set,Uint8Array,Math,Date,String,Number,Error,
  setTimeout:(f,ms)=>{let t={f,ms,cleared:false};timers.push(t);return t},
  clearTimeout:t=>{if(t)t.cleared=true}};
vm.runInNewContext(src,context,{filename:'shared/multiplayer-room.js'});
const api=window.GameRoomMultiplayer;
const host=api.host({gameKey:'lattice',code:'ABC123',maxPlayers:3,onPlayerJoin:i=>callbacks.push(['join',i]),onPlayerLeave:i=>callbacks.push(['leave',i]),onMessage:(m,i)=>callbacks.push(['message',i.seat,m])});
const hp=peers[0];hp.emit('open');
assert.equal(host.code,'ABC123');
function connect(playerId,name='Player'){
 const c=new Connection();hp.emit('connection',c);
 c.emit('data',{type:'gameroom:hello',playerId,name});
 return c;
}
const alice=connect('alice','Alice');
assert.equal(alice.sent[0].seat,1);
assert.equal(alice.sent[0].reconnected,false);
const bob=connect('bob','Bob');
assert.equal(bob.sent[0].seat,2);
alice.close();
assert.deepEqual([...host.connections.keys()],[2]);
const intruder=connect('intruder');
assert.equal(intruder.sent[0].type,'gameroom:full','Disconnected seat must remain reserved');
const aliceAgain=connect('alice','Alice');
assert.equal(aliceAgain.sent[0].seat,1);
assert.equal(aliceAgain.sent[0].reconnected,true);
const n=callbacks.length;
alice.emit('data',{type:'move',bi:7});
assert.equal(callbacks.length,n,'Superseded connection must not send game actions');
aliceAgain.emit('data',{type:'move',bi:8});
assert.equal(callbacks.at(-1)[0],'message');
assert.equal(callbacks.at(-1)[1],1);
assert.equal(host.releaseSeat(2),true);
const charlie=connect('charlie','Charlie');
assert.equal(charlie.sent[0].seat,2);
assert.equal(host.releaseSeat(0),false);
host.close();
assert.equal(hp.destroyed,true);

const guest=api.join({gameKey:'lattice',code:'ABC123',name:'Test',playerId:'stable',autoReconnect:true,onStatus:s=>callbacks.push(['status',s])});
const gp=peers.at(-1);gp.emit('open');
const gc=gp.outgoing[0];gc.emit('open');
assert.equal(gc.sent[0].type,'gameroom:hello');
assert.equal(gc.sent[0].playerId,'stable');
gc.emit('data',{type:'gameroom:welcome',seat:1,reconnected:true});
assert.equal(guest.seat,1);
gc.close();
assert.ok(timers.some(t=>t.ms===1000&&!t.cleared),'Closed channel should schedule automatic reconnect');
guest.close();

console.log('PASS multiplayer: stable seats, reconnect, release, stale packet rejection, guest handshake and retry');
