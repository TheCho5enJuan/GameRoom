import assert from 'node:assert/strict';
import { readFile, readdir, stat } from 'node:fs/promises';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import vm from 'node:vm';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const games=['wispfall','lonecraft','perfect-split','time-blind','wallbound','tic-tac-toe','space-sabotage','deal-or-no-deal','rogue-quest','tide-and-tranquility','blockforge','streetblend','lattice','wallbound-remote','magic-learning'];
const launcher=await readFile(join(root,'index.html'),'utf8');
for(const game of games){
  assert.match(launcher,new RegExp(`href="\\./games/${game}/"`));
  const entry=await readFile(join(root,'games',game,'index.html'),'utf8');
  assert.match(entry,/<\/html>/i);
  assert.doesNotMatch(entry,/<style[\s>]/i,`${game} should use stylesheet files`);
  const inline=[...entry.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)].filter(m=>m[1].trim());
  assert.equal(inline.length,0,`${game} should not contain inline application scripts`);
}

async function walk(dir){
  const out=[];
  for(const name of await readdir(dir)){
    const path=join(dir,name); const info=await stat(path);
    if(info.isDirectory()) out.push(...await walk(path)); else out.push(path);
  }
  return out;
}
// The generated MediaPipe loaders ship as single files. Pin their exact bytes.
const loaders = new Map([
  ['vision_wasm_internal.js','9440cf0cc0cea21800e31581ec32aeedcc5fbf9df4509796bbc7d3f99e52ab9c'],
  ['vision_wasm_nosimd_internal.js','abe9b6fbeaf86fcb53a5edce3926c82ccb0619e18fed4d9d9ce561ee7f55e054']
].map(([name,hash])=>[join(root,'games','wispfall','wasm',name),hash]));
for (const [path,hash] of loaders) {
  assert.equal(createHash('sha256').update(await readFile(path)).digest('hex'),hash,path);
}
const files=await walk(root);
for(const file of files.filter(f=>f.endsWith('.js'))){
  execFileSync(process.execPath,['--check',file],{stdio:'pipe'});
  if(loaders.has(file)) continue;
  assert.ok((await stat(file)).size<65000,`${file} is too large to remain a maintainable module`);
}
for(const file of files.filter(f=>f.endsWith('.jsx'))){
  const text=await readFile(file,'utf8');
  assert.ok(text.trim().length>0);
  assert.ok((await stat(file)).size<65000,`${file} is too large to remain a maintainable module`);
}
for(const game of ['rogue-quest','tide-and-tranquility','blockforge']){
  const manifest=JSON.parse(await readFile(join(root,'games',game,'game.json'),'utf8'));
  assert.ok(manifest.javascript.length>=10);
}

// Streetblend control integrity: every direct DOM lookup must resolve, IDs must be unique,
// and the split gameplay modules must remain explicitly loaded by the entry page.
{
  const entry=await readFile(join(root,'games','streetblend','index.html'),'utf8');
  const gameJs=await readFile(join(root,'games','streetblend','game.js'),'utf8');
  const avatarJs=await readFile(join(root,'games','streetblend','avatar-studio.js'),'utf8');
  const ids=[...entry.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
  const unique=new Set(ids);
  assert.equal(unique.size,ids.length,'streetblend contains duplicate DOM ids');

  const refs=[
    ...gameJs.matchAll(/\$\('([^']+)'\)/g),
    ...avatarJs.matchAll(/\$\('([^']+)'\)/g)
  ].map(m=>m[1]);
  for(const id of new Set(refs)){
    assert.ok(unique.has(id),`streetblend JavaScript references missing DOM id: ${id}`);
  }

  for(const script of ['art-library.js','settings.js','settings-ui.js','flow.js','view-ui.js','avatar-studio.js','sample-utils.js','game.js']){
    assert.match(entry,new RegExp(`src=["'][^"']*${script.replace('.','\\.')}[^"']*["']`));
  }

  const flowJs=await readFile(join(root,'games','streetblend','flow.js'),'utf8');
  const flowContext={window:{}};
  vm.runInNewContext(flowJs,flowContext);
  const flow=flowContext.window.StreetblendFlow;
  assert.equal(flow.canTransition('lobby','hide_prepare'),true);
  assert.equal(flow.canTransition('hide_prepare','hide'),true);
  assert.equal(flow.canTransition('hide','seek_prepare'),true);
  assert.equal(flow.canTransition('seek_prepare','seek'),true);
  assert.equal(flow.canTransition('seek','reveal'),true);
  assert.equal(flow.canTransition('reveal','hide_prepare'),true);
  assert.equal(flow.canTransition('reveal','final'),true);
  assert.equal(flow.canTransition('hide','seek'),false);

  const hidePrepare={phase:'hide_prepare',phaseToken:'r0-hide-prep',round:0,activeSeats:[0,1],players:[{},{}],hiderSeat:0,seekerSeat:1};
  const seekPrepare={...hidePrepare,phase:'seek_prepare',phaseToken:'r0-seek-prep'};
  assert.equal(JSON.stringify(flow.requiredReadySeats(hidePrepare)),JSON.stringify([0,1]));
  assert.equal(JSON.stringify(flow.requiredReadySeats(seekPrepare)),JSON.stringify([1]));
  assert.equal(flow.allReady(hidePrepare,{0:'r0-hide-prep',1:'r0-hide-prep'}),true);
  assert.equal(flow.allReady(hidePrepare,{0:'r0-hide-prep'}),false);

  const hideState={...hidePrepare,phase:'hide',phaseToken:'r0-hide',timerStarted:true};
  const seekState={...hidePrepare,phase:'seek',phaseToken:'r0-seek',timerStarted:true};
  assert.equal(flow.actionAllowed(hideState,0,'lock',{round:0,phaseToken:'r0-hide'}),true);
  assert.equal(flow.actionAllowed(hideState,1,'lock',{round:0,phaseToken:'r0-hide'}),false);
  assert.equal(flow.actionAllowed(hideState,0,'lock',{round:0,phaseToken:'stale'}),false);
  assert.equal(flow.actionAllowed(seekState,1,'guess',{round:0,phaseToken:'r0-seek'}),true);
  assert.equal(flow.actionAllowed({...seekState,timerStarted:false},1,'guess',{round:0,phaseToken:'r0-seek'}),false);

  const multiPrepare={phase:'hide_prepare',phaseToken:'multi-hide',round:1,activeSeats:[0,1,2,3],players:[{},{},{},{}],hiderSeats:[0,2],seekerSeats:[1,3]};
  const multiSeekPrepare={...multiPrepare,phase:'seek_prepare',phaseToken:'multi-seek'};
  assert.equal(JSON.stringify(flow.requiredReadySeats(multiPrepare)),JSON.stringify([0,1,2,3]));
  assert.equal(JSON.stringify(flow.requiredReadySeats(multiSeekPrepare)),JSON.stringify([1,3]));
  assert.equal(JSON.stringify(flow.timedActorSeats({...multiPrepare,phase:'hide'})),JSON.stringify([0,2]));
  assert.equal(JSON.stringify(flow.timedActorSeats({...multiPrepare,phase:'seek'})),JSON.stringify([1,3]));
  assert.equal(flow.actionAllowed({...multiPrepare,phase:'hide'},2,'lock',{round:1,phaseToken:'multi-hide'}),true);
  assert.equal(flow.actionAllowed({...multiPrepare,phase:'seek',phaseToken:'multi-live',timerStarted:true},3,'guess',{round:1,phaseToken:'multi-live'}),true);

  assert.match(gameJs,/PHASES\.SEEK_PREPARE/);
  assert.match(gameJs,/sb:state-ack/);
  assert.match(gameJs,/sb:pulse/);
  assert.match(gameJs,/sb:pong/);
  assert.match(gameJs,/sb:action-ack/);
  assert.match(gameJs,/autoReconnect:true/);

  const transport=await readFile(join(root,'shared','multiplayer-room.js'),'utf8');
  assert.match(transport,/playerId/);
  assert.match(transport,/session\.reconnect/);
  assert.match(transport,/opts\.autoReconnect/);
}
console.log(`Validated ${games.length} GameRoom projects and ${files.length} repository files.`);
