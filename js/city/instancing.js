export function createInstancingBatcher(THREE,scene,specs){
 const positions=new THREE.Object3D(),groups=new Map();let meshes=[];
 function put(kind,role,x,y,z,sx,sy,sz,color=0xffffff,ry=0){
  const key=kind+':'+role;if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push([x,y,z,sx,sy,sz,color,ry]);
 }
 function clear(){for(const mesh of meshes){scene.remove(mesh);mesh.dispose()}meshes=[];groups.clear()}
 function draw(){
  for(const [key,instances] of groups){
   if(!instances.length)continue;
   const spec=specs[key],m=new THREE.InstancedMesh(spec.geo,spec.mat,instances.length);
   m.frustumCulled=false;
   const role=key.split(':')[1];
   if(role==='shade')m.renderOrder=2;
   if(role==='warm'||role==='cool')m.renderOrder=3;
   instances.forEach(([x,y,z,sx,sy,sz,color,ry],i)=>{
    positions.position.set(x,y,z);positions.rotation.set(0,ry,0);positions.scale.set(sx,sy,sz);positions.updateMatrix();
    m.setMatrixAt(i,positions.matrix);m.setColorAt(i,new THREE.Color(color));
   });
   m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;scene.add(m);meshes.push(m);
  }

  return meshes.length;
 }
 return {put,clear,draw};
}
