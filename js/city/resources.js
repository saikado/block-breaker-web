export function createCityResources(THREE,renderer,b01,b03,b04){
 const cube=new THREE.BoxGeometry(1,1,1),plane=new THREE.PlaneGeometry(1,1);
 function chamferGeo(ratio){
  const ch=Math.min(.16,Math.max(0,ratio)),shape=new THREE.Shape();
  [[-.5+ch,-.5],[.5-ch,-.5],[.5,-.5+ch],[.5,.5-ch],[.5-ch,.5],[-.5+ch,.5],[-.5,.5-ch],[-.5,-.5+ch]].forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));
  shape.closePath();const g=new THREE.ExtrudeGeometry(shape,{depth:1,bevelEnabled:false,steps:1});g.translate(0,0,-.5);return g;
 }
 const bodies={B01:chamferGeo(b01.geometry.chamfer/b01.geometry.default_width),B03:chamferGeo(b03.geometry.chamfer/b03.geometry.default_width),B04:chamferGeo(b04.geometry.chamfer/b04.geometry.default_width)};
 const hex=(v)=>new THREE.Color().setRGB(v[0],v[1],v[2],THREE.LinearSRGBColorSpace).getHex();
 function map(paint,width=128,height=128){
  const c=document.createElement('canvas');c.width=width;c.height=height;const ctx=c.getContext('2d');paint(ctx,width,height);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
 }
 const warmGlow=map((ctx,w,h)=>{
  const g=ctx.createRadialGradient(w/2,h/2,3,w/2,h/2,w*.49);
  g.addColorStop(0,'rgba(255,216,136,.4)');g.addColorStop(.45,'rgba(255,198,100,.18)');g.addColorStop(1,'rgba(255,155,70,0)');
  ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
 });
 const coolGlow=map((ctx,w,h)=>{
  const g=ctx.createRadialGradient(w/2,h/2,3,w/2,h/2,w*.49);
  g.addColorStop(0,'rgba(177,242,255,.38)');g.addColorStop(.45,'rgba(80,190,255,.18)');g.addColorStop(1,'rgba(40,135,255,0)');
  ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
 });
 const ribbon=map((ctx,w,h)=>{
  const g=ctx.createLinearGradient(0,0,0,h);
  g.addColorStop(0,'#d7ffff');g.addColorStop(.13,'#8deaff');g.addColorStop(.39,'#2b9fda');g.addColorStop(.72,'#12618e');g.addColorStop(1,'#092a48');
  ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
  for(let i=0;i<7;i++){
   const x=i*w/7;
   ctx.fillStyle='rgba(7,31,54,.18)';ctx.fillRect(x+4,h*.3,w/7-8,h*.48);
   ctx.fillStyle='rgba(218,253,255,.80)';ctx.fillRect(x+w/25,h*.08,w/11,h*.09);
  }
  ctx.fillStyle='rgba(5,25,48,.80)';for(let i=1;i<8;i++)ctx.fillRect(i*w/8-1.5,0,3,h);
  ctx.fillRect(0,h*.69,w,3);
 },512,128);
 const warmLobby=map((ctx,w,h)=>{
  const g=ctx.createLinearGradient(0,0,0,h);g.addColorStop(0,'#fff5c4');g.addColorStop(.22,'#ffd489');g.addColorStop(.65,'#b17e43');g.addColorStop(1,'#49332a');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
  ctx.fillStyle='rgba(30,35,36,.8)';for(let i=1;i<5;i++)ctx.fillRect(w*i/5-2,0,4,h);
 },512,128);
 const shade=map((ctx,w,h)=>{
  const a=ctx.createLinearGradient(0,0,0,h);a.addColorStop(0,'rgba(40,45,51,.47)');a.addColorStop(.33,'rgba(50,55,59,0)');ctx.fillStyle=a;ctx.fillRect(0,0,w,h);
  const b=ctx.createLinearGradient(0,0,w,0);b.addColorStop(.7,'rgba(30,45,55,0)');b.addColorStop(1,'rgba(30,45,55,.40)');ctx.fillStyle=b;ctx.fillRect(0,0,w,h);
 });
 const basic=(map=null)=>new THREE.MeshBasicMaterial({color:0xffffff,map,side:THREE.DoubleSide,transparent:!!map&&map!==ribbon&&map!==warmLobby,depthWrite:!map||map===ribbon||map===warmLobby});
 const materials={
  shell:new THREE.MeshStandardMaterial({color:0xffffff,roughness:.83,metalness:.08}),
  trim:new THREE.MeshStandardMaterial({color:0xffffff,roughness:.80}),
  line:new THREE.MeshBasicMaterial({color:0xffffff}),
  pane:basic(),glass:basic(),ribbon:basic(ribbon),lobby:basic(warmLobby),
  shade:new THREE.MeshBasicMaterial({map:shade,transparent:true,side:THREE.DoubleSide,depthWrite:false}),
  warm:new THREE.MeshBasicMaterial({map:warmGlow,transparent:true,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}),
  cool:new THREE.MeshBasicMaterial({map:coolGlow,transparent:true,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending})
 };
 const specs={};
 for(const kind of ['B01','B03','B04'])for(const role of Object.keys(materials)){
  specs[kind+':'+role]={geo:role==='shell'?bodies[kind]:(['pane','glass','ribbon','lobby','shade','warm','cool'].includes(role)?plane:cube),mat:materials[role]};
 }

 return {specs,hex};
}
