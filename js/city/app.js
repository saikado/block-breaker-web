
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js';
import {createCityResources} from './resources.js';
import {createCityBuilders} from './buildings.js';
import {createInstancingBatcher} from './instancing.js';
const $=id=>document.getElementById(id);
try{
 const urls=['./data/B01.json','./data/B03.json','./data/B04.json'];
 const docs=await Promise.all(urls.map(async url=>{const r=await fetch(url,{cache:'no-store'});if(!r.ok)throw Error(url+': HTTP '+r.status);return r.json()}));
 const [b01,b03,b04]=docs;
 docs.forEach((d,i)=>{if(d.format!=='block_breaker_building_design'||d.id!==['B01','B03','B04'][i])throw Error('建物JSONの形式不正: '+urls[i])});
 const scene=new THREE.Scene();scene.background=new THREE.Color(0x112037);scene.fog=new THREE.FogExp2(0x112037,.010);
 const camera=new THREE.PerspectiveCamera(53,innerWidth/innerHeight,.1,550);
 const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
 renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.outputColorSpace=THREE.SRGBColorSpace;
 document.body.appendChild(renderer.domElement);
 scene.add(new THREE.HemisphereLight(0xb7d7ff,0x192335,1.7));
 const sun=new THREE.DirectionalLight(0xe2eaff,1.5);sun.position.set(-15,26,-16);scene.add(sun);
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(360,360),new THREE.MeshStandardMaterial({color:0x2b394d,roughness:1}));
 ground.rotation.x=-Math.PI/2;ground.position.y=-.045;scene.add(ground);
 const grid=new THREE.GridHelper(360,60,0x3c5876,0x34465b);grid.position.y=-.04;scene.add(grid);

 const {specs,hex}=createCityResources(THREE,renderer,b01,b03,b04);
 const state={lod:'full',lights:true};
 const {put,clear,draw}=createInstancingBatcher(THREE,scene,specs);
 let count=100,lod='full',lights=true;
 const {buildB01,buildB03,buildB04}=createCityBuilders({b01,b03,b04,put,hex,state});
 function rebuild(){
  clear();state.lod=lod;state.lights=lights;
  const side=Math.ceil(Math.sqrt(count)),counts={B01:0,B03:0,B04:0};
  for(let i=0;i<count;i++){
   const row=Math.floor(i/side),column=i%side,x=(column-(side-1)/2)*4.45,z=(row-(side-1)/2)*4.45;
   const kind=['B01','B03','B04'][(i*7+Math.floor(i/side)*5)%3];counts[kind]++;
   if(kind==='B01')buildB01(x,z,i);
   else if(kind==='B03')buildB03(x,z,i);
   else buildB04(x,z,i);
  }
  const meshCount=draw();
  $('count').textContent=count+'棟';$('detail').textContent=lod.toUpperCase();$('lights').textContent=lights?'点灯':'消灯';
  $('status').textContent='B01 '+counts.B01+' / B03 '+counts.B03+' / B04 '+counts.B04+' | '+lod+' | GPU mesh '+meshCount;
 }
 const target=new THREE.Vector3(0,3.4,0);let az=Math.PI+.55,polar=.94,radius=80;
 function view(){camera.position.set(target.x+radius*Math.sin(polar)*Math.sin(az),target.y+radius*Math.cos(polar),target.z+radius*Math.sin(polar)*Math.cos(az));camera.lookAt(target)}
 function reset(){az=Math.PI+.55;polar=.94;radius=count===30?52:count===100?80:140;view()}
 $('count').onclick=()=>{count=count===30?100:count===100?300:30;rebuild();reset()};
 $('detail').onclick=()=>{lod=lod==='full'?'light':lod==='light'?'silhouette':'full';rebuild()};
 $('lights').onclick=()=>{lights=!lights;rebuild()};
 $('reset').onclick=reset;
 const pointers=new Map();let lastDist=0;
 renderer.domElement.addEventListener('pointerdown',e=>{renderer.domElement.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);lastDist=0});
 renderer.domElement.addEventListener('pointermove',e=>{
  if(!pointers.has(e.pointerId))return;const prev=pointers.get(e.pointerId);
  if(pointers.size===1){az-=(e.clientX-prev[0])*.008;polar=Math.max(.18,Math.min(1.48,polar+(e.clientY-prev[1])*.008))}
  pointers.set(e.pointerId,[e.clientX,e.clientY]);
  if(pointers.size===2){const p=[...pointers.values()],dist=Math.hypot(p[0][0]-p[1][0],p[0][1]-p[1][1]);if(lastDist)radius=Math.max(15,Math.min(260,radius*lastDist/dist));lastDist=dist}view();
 });
 const end=e=>{pointers.delete(e.pointerId);lastDist=0};
 renderer.domElement.addEventListener('pointerup',end);renderer.domElement.addEventListener('pointercancel',end);
 window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
 rebuild();reset();let frames=0,last=performance.now();
 function frame(t){requestAnimationFrame(frame);renderer.render(scene,camera);frames++;
  if(t-last>750){$('stats').textContent=Math.round(frames*1000/(t-last))+' FPS / '+count+' buildings / '+renderer.info.render.calls+' calls / '+renderer.info.memory.geometries+' geo / '+renderer.info.memory.textures+' tex';frames=0;last=t}
 }requestAnimationFrame(frame);
}catch(e){$('error').textContent='実行エラー: '+e.message;console.error(e)}
