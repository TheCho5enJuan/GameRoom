const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm'),path=require('path');
const root=path.resolve(__dirname,'..');
const scope='https://example.test/GameRoom/games/magic-learning/';
const handlers={},store=new Map(),removed=[],requests=[];let claimed=false,networkCalls=0;
const cache={async addAll(files){for(const f of files){const relative=f.url.slice(scope.length);const name=relative||'index.html';assert(fs.existsSync(path.join(root,name)),name+' missing');assert.equal(f.cache,'reload');store.set('./'+relative,'cached:'+relative);requests.push(relative)}},async match(url){return store.get(url)}};
class SimRequest {constructor(url,opts={}){this.url=new URL(url,scope).href;this.cache=opts.cache;this.method=opts.method||'GET';this.mode=opts.mode||'cors'}}
const ctx={URL,Request:SimRequest,self:{registration:{scope},clients:{async claim(){claimed=true}},addEventListener:(name,handler)=>handlers[name]=handler},caches:{async open(){return cache},async keys(){return ['gameroom-magic-learning-v14','gameroom-magic-learning-v15.4','other-game']},async delete(k){removed.push(k)}},fetch:async()=>{networkCalls++;throw new Error('offline')}};
vm.runInNewContext(fs.readFileSync(path.join(root,'service-worker.js'),'utf8'),ctx);
async function lifecycle(name){let promise;handlers[name]({waitUntil(p){promise=p}});await promise}
function request(target,opts={}){let result;handlers.fetch({request:new SimRequest(target,opts),respondWith(p){result=p}});return result}
(async()=>{
 await lifecycle('install');assert.equal(requests.length,16);await lifecycle('activate');assert(claimed);assert.deepEqual(removed,['gameroom-magic-learning-v14']);
 assert.equal(await request('./',{mode:'navigate'}),'cached:index.html');
 assert.equal(await request('./index.html',{mode:'navigate'}),'cached:index.html');
 for(const asset of requests.filter(x=>x&&x!=='index.html'))assert.equal(await request('./'+asset),'cached:'+asset);
 assert.equal(request('./unknown.html',{mode:'navigate'}),undefined);assert.equal(request('https://example.test/GameRoom/games/other/'),undefined);assert.equal(request('https://third-party.test/assets/x'),undefined);assert.equal(request('./data.js',{method:'POST'}),undefined);
 assert.equal(networkCalls,0);console.log('Passed offline shell, all local assets, isolated navigation, cache upgrade and unrelated game isolation.');
})().catch(e=>{console.error(e);process.exitCode=1});
