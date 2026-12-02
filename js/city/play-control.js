// Pythonista-inspired PLAY controls. No tap dash, inertia or charge in this milestone.
// Source: core/gameplay_3d.py MOVE, core/camera_controller.py classic/low_city.
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const lerp=(a,b,t)=>a+(b-a)*t;
export function createPlayControl(THREE,camera,canvas,paddle,ball,presets){
 const v=new THREE.Vector3();
 const pose={x:0,targetX:0,yaw:0,targetYaw:0,mode:'classic',direction:'center'};
 const pointer={id:null,startX:0,startY:0,lastX:0,anchor:0,leftScale:0,rightScale:0,desired:0,gesture:'undecided'};
 const settings={threshold:14,ratio:1.25,deadzone:22,follow:.30,edge:8.8};
 function applyCamera(){
  const p=presets[pose.mode],px=p.position[0],py=p.position[1],pz=p.position[2],tx=p.target[0],ty=p.target[1],tz=p.target[2];
  const cx=pose.x+px-tx,targetX=pose.x+tx;
  const dx=cx-targetX,dz=pz-tz,c=Math.cos(pose.yaw),s=Math.sin(pose.yaw);
  camera.position.set(targetX+dx*c+dz*s,py,tz-dx*s+dz*c);
  camera.lookAt(targetX,ty,tz);
  camera.fov=p.fov;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
 }
 function projectedX(x,y,z){
  v.set(x,y,z).project(camera);
  return (v.x+1)*.5*canvas.clientWidth;
 }
 function worldAtScreen(x){
  // Project two X coordinates on the paddle's world-depth plane.
  const x0=projectedX(-8.8,paddle.height*.5,paddle.z),x1=projectedX(8.8,paddle.height*.5,paddle.z);
  if(!Number.isFinite(x0)||!Number.isFinite(x1)||Math.abs(x1-x0)<1)return paddle.x;
  return -8.8+(x-x0)*17.6/(x1-x0);
 }
 function setPreset(mode){
  pose.mode=mode==='low'?'low':'classic';pose.x=pose.targetX=pose.yaw=pose.targetYaw=0;pose.direction='center';
  pointer.id=null;pointer.gesture='undecided';pointer.desired=paddle.x;applyCamera();
 }
 function begin(id,x,y){
  if(pointer.id!==null)return false;
  pointer.id=id;pointer.startX=pointer.lastX=x;pointer.startY=y;pointer.anchor=paddle.x;pointer.desired=paddle.x;pointer.gesture='undecided';
  // Freeze the mapping for a full finger drag, even if camera pans.
  // The Web camera looks toward +Z, so screen-right may be world -X.
  // Never clamp the signed projection scale to zero: that froze MOVE entirely.
  const screenMinus=projectedX(-8.8,paddle.height*.5,paddle.z);
  const screenPlus=projectedX(8.8,paddle.height*.5,paddle.z);
  const span=screenPlus-screenMinus;
  // Freeze one signed screen->world scale for the entire gesture.
  // If projection fails, preserve the old prototype's world-per-pixel fallback.
  const perPixel=Number.isFinite(span)&&Math.abs(span)>1?17.6/span:-20/Math.max(canvas.clientWidth,1);
  pointer.leftScale=perPixel;
  pointer.rightScale=perPixel;
  return true;
 }
 function move(id,x,y){
  if(id!==pointer.id)return;
  const dx=x-pointer.startX,dy=y-pointer.startY,ax=Math.abs(dx),ay=Math.max(0,dy);
  if(pointer.gesture==='undecided'){
   if(ax>=settings.threshold&&ax>=ay*settings.ratio)pointer.gesture='move';
   else if(ay>=settings.threshold&&ay>=ax*settings.ratio)pointer.gesture='charge'; // reserved; no special shot yet
  }
  if(pointer.gesture==='move'){
   const scale=dx>=0?pointer.rightScale:pointer.leftScale;
   pointer.desired=clamp(pointer.anchor+dx*scale,-settings.edge,settings.edge);
  }
  pointer.lastX=x;
 }
 function end(id){
  if(id!==pointer.id)return null;
  const gesture=pointer.gesture;pointer.id=null;pointer.gesture='undecided';pointer.desired=paddle.x;
  pose.targetX=pose.x;pose.targetYaw=0;pose.direction='center';
  return gesture;
 }
 function update(dt,playing){
  if(!playing){applyCamera();return;}
  if(pointer.id!==null&&pointer.gesture==='move'){
   const alpha=1-Math.pow(1-settings.follow,dt*60);
   paddle.x=clamp(lerp(paddle.x,pointer.desired,alpha),-settings.edge,settings.edge);
  }
  // Unlike a tap dash, release immediately holds the final position.
  if(pose.mode==='low'){
   if(pointer.id!==null&&pointer.gesture==='move'){
    pose.targetX=clamp(pointer.desired,-8,8);
    pose.targetYaw=clamp(pointer.desired/8.8,-1,1)*THREE.MathUtils.degToRad(5);
   }else{pose.targetX=pose.x;pose.targetYaw=0;}
   pose.x=lerp(pose.x,pose.targetX,clamp(12*dt,0,1));
   pose.yaw=lerp(pose.yaw,pose.targetYaw,clamp(5*dt,0,1));
  }else{
   const sx=projectedX(ball.x,ball.y,ball.z),probe=projectedX(ball.x+ball.vx*.1,ball.y,ball.z+ball.vz*.1);
   const screenV=probe-sx,center=canvas.clientWidth*.5;
   if(pose.direction==='center'){
    if(sx<center&&screenV<-.01)pose.direction='left';
    if(sx>center&&screenV>.01)pose.direction='right';
   }else if(pose.direction==='left'&&screenV>.01&&sx>center)pose.direction='center';
   else if(pose.direction==='right'&&screenV<-.01&&sx<center)pose.direction='center';
   if(pose.direction!=='center'&&Number.isFinite(sx)){
    // Translation changes projected ball X by the opposite amount.
    const span=projectedX(1,ball.y,ball.z)-projectedX(0,ball.y,ball.z);
    if(Math.abs(span)>1)pose.targetX=clamp(pose.x-(sx-center)/span,-4,4);
   }else pose.targetX=pose.x;
   pose.x=lerp(pose.x,pose.targetX,clamp(7.5*dt,0,1));
  }
  applyCamera();
 }
 setPreset('classic');
 return {begin,move,end,update,setPreset,pose,pointer};
}
