import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js';
import {createCityResources} from './resources.js';
import {createCityBuilders} from './buildings.js';
import {createInstancingBatcher} from './instancing.js';
import {parseStage,targetCount,hitBuilding,activeFloors} from './stage-adapter.js';
const $=id=>document.getElementById(id);
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const presets={
 classic:{position:[0,19,-13.5],target:[0,1.8,11],fov:58},
 low:{position:[0,4.8,-15],target:[0,1.8,12],fov:59}
};
try{
 const [b01,b03,b04]=await Promise.all(['B01','B03','B04'].map(async id=>{
  const response=await fetch('./data/'+id+'.json');
  if(!response.ok)throw Error(id+' JSON '+response.status);
  return response.json();
 }));
 const scene=new THREE.Scene();scene.background=new THREE.Color('#08111a');scene.fog=new THREE.FogExp2('#08111a',.016);
 const camera=new THREE.PerspectiveCamera(58,innerWidth/innerHeight,.1,120);
 const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight);
 renderer.outputColorSpace=THREE.SRGBColorSpace;document.body.appendChild(renderer.domElement);
 scene.add(new THREE.HemisphereLight(0xb6d6ff,0x172330,1.65));
 const sun=new THREE.DirectionalLight(0xe3efff,1.6);sun.position.set(-11,22,-12);scene.add(sun);
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(30,32),new THREE.MeshStandardMaterial({color:0x1d2e40,roughness:1}));
 ground.rotation.x=-Math.PI/2;ground.position.set(0,-.08,12.3);scene.add(ground);
 const grid=new THREE.GridHelper(22,11,0x304e65,0x203b50);grid.position.set(0,-.07,12);scene.add(grid);
 const {specs,hex}=createCityResources(THREE,renderer,b01,b03,b04);
 const state={lod:'full',lights:true};
 const batches=createInstancingBatcher(THREE,scene,specs);
 const builders=createCityBuilders({b01,b03,b04,put:batches.put,hex,state});
 const defs={B01:b01,B03:b03,B04:b04};
 let stageNumber=1,stage=null,mode='ready',cameraMode='classic',score=0,ballClock=0;
 const menu=$('menu'),bar=$('bar');
 menu.onclick=()=>{bar.hidden=!bar.hidden;menu.setAttribute('aria-expanded',String(!bar.hidden));menu.textContent=bar.hidden?'☰':'×'};
 function updateHud(){
  $('stageLabel').textContent='STAGE '+String(stageNumber).padStart(2,'0');
  $('targets').textContent='TARGETS '+(stage?targetCount(stage):'--');
  $('score').textContent='HITS '+score;
  $('modeLabel').textContent=mode.toUpperCase();
 }
 const paddle={x:0,z:1.10,width:4.2,height:.65,depth:.75};
 const ball={x:0,y:1.15,z:1.975,vx:1.15,vz:8,radius:.5};
 const paddleMesh=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial({color:0x43b5df,emissive:0x155079,emissiveIntensity:.75,metalness:.28,roughness:.38}));
 paddleMesh.scale.set(paddle.width,paddle.height,paddle.depth);paddleMesh.position.set(0,paddle.height*.5,paddle.z);scene.add(paddleMesh);
 const ballMesh=new THREE.Mesh(new THREE.SphereGeometry(ball.radius,18,12),new THREE.MeshBasicMaterial({color:0xc8f8ff}));
 scene.add(ballMesh);
 // A real alpha-gradient sprite, not a translucent rectangular quad.
 const glowCanvas=document.createElement('canvas');glowCanvas.width=glowCanvas.height=64;
 const glowContext=glowCanvas.getContext('2d');
 const glow=glowContext.createRadialGradient(32,32,4,32,32,31);
 glow.addColorStop(0,'rgba(160,238,255,.78)');
 glow.addColorStop(.32,'rgba(75,201,255,.34)');
 glow.addColorStop(1,'rgba(50,165,255,0)');
 glowContext.fillStyle=glow;glowContext.fillRect(0,0,64,64);
 const glowTexture=new THREE.CanvasTexture(glowCanvas);
 glowTexture.colorSpace=THREE.SRGBColorSpace;
 const ballHalo=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTexture,color:0x8feaff,transparent:true,opacity:.65,depthWrite:false,blending:THREE.AdditiveBlending}));
 ballHalo.scale.set(1.6,1.6,1);scene.add(ballHalo);
 const cellHitboxes=[];
 function syncCamera(){
  const preset=presets[cameraMode];camera.position.set(...preset.position);camera.lookAt(...preset.target);camera.fov=preset.fov;camera.updateProjectionMatrix();
  $('camera').textContent=cameraMode==='classic'?'CLASSIC':'LOW';
 }
 function syncBall(){
  ballMesh.position.set(ball.x,ball.y,ball.z);ballHalo.position.copy(ballMesh.position);
 }
 function readyBall(){
  ball.x=paddle.x;ball.y=1.15;ball.z=1.975;ball.vx=1.15;ball.vz=8;
  syncBall();
 }
 function renderStage(){
  batches.clear();cellHitboxes.length=0;
  if(!stage)return;
  const scale=stage.raw.stage_geometry?.block_width_scale??.80;
  stage.entries.forEach((b,i)=>{
   const floors=activeFloors(b);if(floors===0)return;
   // Geometry is sourced from the original design sheets and floor count from StageData.
   const builder=builders['build'+b.design];
   if(!builder)throw Error('No builder for '+b.design);
   builder(b.position.x,b.position.z,i,{floors});
   const def=defs[b.design];
   const wx=def.geometry.default_width*scale,depth=def.geometry.default_depth;
   cellHitboxes.push({building:b,x:b.position.x,z:b.position.z,halfW:wx*.5,halfD:depth*.5});
  });
  batches.draw();
  const remaining=targetCount(stage);
  $('info').textContent=stage.name+' / '+remaining+' buildings';updateHud();
 }
 async function loadStage(n){
  mode='loading';stageNumber=n;score=0;paddle.x=0;touch=null;drawInput();
  $('stage').textContent='STAGE '+String(n).padStart(2,'0');
  $('start').textContent='START';
  const url='./data/stages/stage'+String(n).padStart(2,'0')+'.json';
  const response=await fetch(url,{cache:'no-store'});
  if(!response.ok)throw Error('Stage JSON '+response.status);
  const raw=await response.json();stage=parseStage(raw);
  scene.background=new THREE.Color(stage.background_color);scene.fog.color.copy(scene.background);
  mode='ready';renderStage();readyBall();updateHud();
 }
 function hitCollision(){
  for(const box of cellHitboxes){
   const b=box.building;if(!b.layers.some(l=>l.hp>0))continue;
   const closestX=clamp(ball.x,box.x-box.halfW,box.x+box.halfW),closestZ=clamp(ball.z,box.z-box.halfD,box.z+box.halfD);
   const dx=ball.x-closestX,dz=ball.z-closestZ;
   if(dx*dx+dz*dz>ball.radius*ball.radius)continue;
   const overlapX=box.halfW+ball.radius-Math.abs(ball.x-box.x);
   const overlapZ=box.halfD+ball.radius-Math.abs(ball.z-box.z);
   if(overlapX<overlapZ){
    const dir=Math.sign(ball.x-box.x)||Math.sign(ball.vx)||1;
    ball.x=box.x+dir*(box.halfW+ball.radius+.015);ball.vx=Math.abs(ball.vx)*dir;
   }else{
    const dir=Math.sign(ball.z-box.z)||Math.sign(ball.vz)||1;
    ball.z=box.z+dir*(box.halfD+ball.radius+.015);ball.vz=Math.abs(ball.vz)*dir;
   }
   const hit=hitBuilding(b,1);
   if(hit){score++;renderStage();if(targetCount(stage)===0){mode='clear';$('start').textContent='NEXT';}updateHud();}
   break;
  }
 }
 function movePaddle(deltaX){
  if(!Number.isFinite(deltaX)||(mode!=='ready'&&mode!=='play'))return;
  paddle.x=clamp(paddle.x+deltaX,-7.8,7.8);
  paddleMesh.position.x=paddle.x;
  if(mode==='ready')readyBall();
 }
 function step(dt){
  paddleMesh.position.x=paddle.x;
  if(mode!=='play'){syncBall();return}
  // Fixed time-step approximate prototype, not yet the Pythonista physics solver.
  ball.x+=ball.vx*dt;ball.z+=ball.vz*dt;
  if(ball.x>9.5-ball.radius){ball.x=9.5-ball.radius;ball.vx=-Math.abs(ball.vx)}
  if(ball.x< -9.5+ball.radius){ball.x=-9.5+ball.radius;ball.vx=Math.abs(ball.vx)}
  if(ball.z>24.5-ball.radius){ball.z=24.5-ball.radius;ball.vz=-Math.abs(ball.vz)}
  if(ball.vz<0&&ball.z-ball.radius<=paddle.z+paddle.depth*.5&&ball.z>paddle.z){
   if(Math.abs(ball.x-paddle.x)<paddle.width*.5+ball.radius){
    ball.z=paddle.z+paddle.depth*.5+ball.radius+.015;ball.vz=Math.abs(ball.vz);
    ball.vx=clamp(ball.vx*.55+(ball.x-paddle.x)*1.75,-5,5);
   }
  }
  if(ball.z<0.35){mode='over';$('start').textContent='RETRY';updateHud();}
  if(mode==='play')hitCollision();syncBall();
 }
 function startAction(){
  if(mode==='ready'||mode==='pause'){mode='play';$('start').textContent='PAUSE'}
  else if(mode==='play'){mode='pause';$('start').textContent='RESUME'}
  else if(mode==='clear')loadStage(stageNumber===6?1:stageNumber+1).catch(showError);
  else if(mode==='over')loadStage(stageNumber).catch(showError);
  updateHud();
 }
 $('start').onclick=startAction;
 $('restart').onclick=()=>loadStage(stageNumber).catch(showError);
 $('stage').onclick=()=>loadStage(stageNumber===6?1:stageNumber+1).catch(showError);
 $('camera').onclick=()=>{cameraMode=cameraMode==='classic'?'low':'classic';syncCamera()};
 // Recovery: independent of camera projection and the M2 controller.
 let touch=null,starts=0,moves=0,ends=0,inputKind='--';
 const surface=renderer.domElement;
 function drawInput(){
  $('inputDebug').textContent='R3 / '+inputKind+' '+starts+'/'+moves+'/'+ends+' / X '+paddle.x.toFixed(2);
 }
 function beginInput(id,x,y,kind){
  if(touch!==null||!['ready','play','over'].includes(mode))return false;
  touch={id,x,y,startX:x,startY:y,maxTravel:0,kind};
  inputKind=kind;starts++;drawInput();return true;
 }
 function moveInput(id,x,y){
  if(!touch||touch.id!==id)return;
  const dx=x-touch.x;touch.x=x;touch.y=y;
  touch.maxTravel=Math.max(touch.maxTravel,Math.hypot(x-touch.startX,y-touch.startY));
  const width=Math.max(surface.getBoundingClientRect().width,1);
  movePaddle(-dx*20/width);moves++;drawInput();
 }
 function endInput(id,cancelled=false){
  if(!touch||touch.id!==id)return;
  const tap=touch.maxTravel<8;touch=null;ends++;drawInput();
  if(!cancelled&&tap&&(mode==='ready'||mode==='over'))startAction();
 }
 // Native iOS touch path; mouse/pen use pointer events.
 surface.addEventListener('touchstart',e=>{
  e.preventDefault();const t=e.changedTouches[0];if(t)beginInput(t.identifier,t.clientX,t.clientY,'TOUCH');
 },{passive:false});
 surface.addEventListener('touchmove',e=>{
  e.preventDefault();if(touch?.kind!=='TOUCH')return;
  for(const t of Array.from(e.changedTouches))if(t.identifier===touch?.id)moveInput(t.identifier,t.clientX,t.clientY);
 },{passive:false});
 function touchEnd(e,cancelled){
  e.preventDefault();if(touch?.kind!=='TOUCH')return;
  for(const t of Array.from(e.changedTouches))if(t.identifier===touch?.id)endInput(t.identifier,cancelled);
 }
 surface.addEventListener('touchend',e=>touchEnd(e,false),{passive:false});
 surface.addEventListener('touchcancel',e=>touchEnd(e,true),{passive:false});
 surface.addEventListener('pointerdown',e=>{
  if(e.pointerType==='touch')return;
  if(beginInput(e.pointerId,e.clientX,e.clientY,'POINTER')){
   e.preventDefault();try{surface.setPointerCapture(e.pointerId)}catch{}
  }
 });
 surface.addEventListener('pointermove',e=>{
  if(e.pointerType!=='touch'&&touch?.kind==='POINTER')moveInput(e.pointerId,e.clientX,e.clientY);
 });
 surface.addEventListener('pointerup',e=>{
  if(e.pointerType!=='touch'&&touch?.kind==='POINTER')endInput(e.pointerId);
 });
 surface.addEventListener('pointercancel',e=>{
  if(e.pointerType!=='touch'&&touch?.kind==='POINTER')endInput(e.pointerId,true);
 });
 surface.addEventListener('lostpointercapture',e=>{
  if(touch?.kind==='POINTER')endInput(e.pointerId,true);
 });
 window.addEventListener('blur',()=>{if(touch)endInput(touch.id,true)});
 $('moveLeft').onclick=()=>{movePaddle(1.5);inputKind='BUTTON';drawInput()};
 $('moveRight').onclick=()=>{movePaddle(-1.5);inputKind='BUTTON';drawInput()};
 drawInput();
 addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
 function showError(e){mode='error';$('error').textContent=String(e.message||e);console.error(e)}
 syncCamera();await loadStage(1);
 let last=performance.now(),accumulator=0,frames=0,fpsTime=last;
 function frame(now){
  requestAnimationFrame(frame);let dt=Math.min(.05,(now-last)/1000);last=now;
  accumulator=Math.min(.08,accumulator+dt);
  let ticks=0;while(accumulator>=1/120&&ticks<8){step(1/120);accumulator-=1/120;ticks++}
  renderer.render(scene,camera);frames++;
  if(now-fpsTime>=850){
   $('perf').textContent=Math.round(frames*1000/(now-fpsTime))+' FPS / '+renderer.info.render.calls+' calls / '+renderer.info.memory.geometries+' geo / '+renderer.info.memory.textures+' tex';
   frames=0;fpsTime=now;
   if(stage){$('info').textContent=stage.name;updateHud();}
  }
 }requestAnimationFrame(frame);
}catch(error){$('error').textContent='起動エラー: '+error.message;console.error(error)}
