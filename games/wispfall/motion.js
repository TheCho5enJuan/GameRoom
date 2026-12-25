const video=document.createElement('video'),aura=$('#aura'),ctx=aura.getContext('2d'),notice=$('#notice');
video.muted=true;video.playsInline=true;
let model,session=0,frame,historyPoints=[],target,orb,lastSeen=0,lastFrame=-1,tail=[],lastTick=0;
function resize(){
 const d=Math.min(devicePixelRatio,2);
 aura.width=aura.clientWidth*d;aura.height=aura.clientHeight*d;ctx.setTransform(d,0,0,d,0,0);
}
resize();addEventListener('resize',resize);
function track(hand,t){
 if(!hand){
   if(t-lastSeen>180){lastPress=null;over?.classList.remove('hover');over=null}
   if(t-lastSeen>1300&&active)clearAim();
   notice.textContent=t-lastSeen>350?'Raise an open hand to summon your wisp':'';
   return;
 }
 const tip=hand[8],clamp=v=>Math.min(.98,Math.max(.02,v));
 target={x:clamp(1-tip.x),y:clamp(tip.y)};
 if(t-lastSeen>330){orb=null;tail=[];historyPoints=[]}
 lastSeen=t;
 notice.textContent=active?'Seal ready':'Wisp ready';
}
function glow(x,y,r){
 let g=ctx.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,'white');g.addColorStop(.12,'#eaffff');g.addColorStop(.24,'#67fffde0');g.addColorStop(.5,'#19d7ff55');g.addColorStop(1,'#00aaff00');
 ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r)
}
function render(t){
 ctx.clearRect(0,0,aura.width,aura.height);
 const age=t-lastSeen;
 if(!target||age>640)return;
 const smooth=1-Math.exp(-Math.max(1,t-lastTick)/40);lastTick=t;
 if(!orb)orb={...target};
 orb.x+=(target.x-orb.x)*smooth;orb.y+=(target.y-orb.y)*smooth;
 let x=orb.x*aura.clientWidth,y=orb.y*aura.clientHeight;
 if(age<160)aim(x,y,t);
 tail=tail.filter(p=>t-p.t<560);
 tail.push({x,y,t});
 ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
 const opacity=Math.min(1,(640-age)/360);
 for(let i=1;i<tail.length;i++){
   const a=tail[i-1],b=tail[i],f=1-(t-a.t)/560;
   ctx.globalAlpha=opacity*f*f;
   ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);
   ctx.lineWidth=17*f;ctx.strokeStyle='#23cfff50';ctx.stroke();
   ctx.lineWidth=5*f;ctx.strokeStyle='#9fffff';ctx.stroke();
   if(i%3===0)glow(a.x+Math.sin(a.t)*12,a.y-24*(1-f),6);
 }
 ctx.globalAlpha=opacity;glow(x,y,43+4*Math.sin(t/210));
 for(let i=0;i<5;i++)glow(x+Math.cos(t/340+i*4)*19,y+Math.sin(t/280+i*4)*15,5);
 ctx.restore()
}
function stop(){
 clearAim();session++;cancelAnimationFrame(frame);
 stream?.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null;
 target=orb=null;tail=[];historyPoints=[];lastSeen=lastFrame=-1;
 ctx.clearRect(0,0,aura.width,aura.height);
 setCamera('Camera');notice.textContent=''
}
function fail(){
 stop();toast('Camera unavailable. Check permissions or use touch.')
}
function loop(){
 if(!stream)return;
 const t=performance.now();
 if(video.readyState>=2&&video.currentTime!==lastFrame&&t-lastInput>=32){
   lastInput=t;lastFrame=video.currentTime;
   try{track(model.detectForVideo(video,t).landmarks[0],t)}catch{return fail()}
 }
 if(stream){render(performance.now());if(stream)frame=requestAnimationFrame(loop)}
}
let lastInput=0;
async function loadTracker(){
 const {FilesetResolver,HandLandmarker}=await import('./vision_bundle.mjs');
 const files=await FilesetResolver.forVisionTasks('./wasm');
 return HandLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:'./hand.task'},runningMode:'VIDEO',numHands:1,minHandDetectionConfidence:.5,minTrackingConfidence:.5})
}
$('#cam').onclick=async()=>{
 if($('#cam').classList.contains('on'))return stop();

 const id=++session;
 setCamera('Cancel');notice.textContent='Allow camera access to guide the wisp';
 try{
   const feed=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:640},height:{ideal:480}},audio:false});
   if(session!==id){feed.getTracks().forEach(t=>t.stop());return}
   stream=feed;video.srcObject=feed;feed.getVideoTracks()[0].onended=()=>{if(id===session)stop()};
   notice.textContent='Summoning your wisp…';
   await video.play();
   if(session!==id)return;
   if(!model){const loaded=await loadTracker();if(id!==session){loaded.close();return}model=loaded}
   if(document.hidden)return stop();
   setCamera('Stop camera');loop()
 }catch{if(id===session)fail()}
};
document.onvisibilitychange=()=>{if(document.hidden)stop()};onpagehide=stop;

function setCamera(label){
 const b=$('#cam');b.innerHTML=icon('cam')+label;b.title=label;b.setAttribute('aria-label',label);b.classList.toggle('on',label!=='Camera')
}
