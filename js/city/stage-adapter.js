// Canonical translation of core/coordinate_system.py and core/stage_loader.py.
// The raw JSON remains unchanged; gameplay state is created separately.
export const STAGE_WORLD_WIDTH=20, STAGE_X_MARGIN=.8, STAGE_NEAR_Z=5.5, STAGE_DEPTH=18.5;
export function addressToWorld(stage,col,row){
 const g=stage.stage_geometry||{},cols=stage.grid_width,rows=stage.grid_height;
 const usable=STAGE_WORLD_WIDTH-STAGE_X_MARGIN*2;
 const x=(-STAGE_WORLD_WIDTH/2+STAGE_X_MARGIN+usable*(col+.5)/cols)*(g.block_x_spread_scale??1);
 const z=STAGE_NEAR_Z+STAGE_DEPTH*((rows-1-row)+.5)/rows+(g.row_depth_offsets?.[String(row)]??0);
 return {x,z};
}
export function parseStage(raw){
 if(raw.format_version!==1)throw Error('unsupported stage format: '+raw.format_version);
 const cols=raw.grid_width,rows=raw.grid_height;
 if(!Number.isInteger(cols)||!Number.isInteger(rows)||cols<1||cols>8||rows<1||rows>8)throw Error('invalid stage grid');
 const seen=new Set(),entries=[];let layers=0;
 for(const item of raw.buildings||[]){
  const {address_x:x,address_z:z}=item,idx=x+','+z;
  if(!Number.isInteger(x)||!Number.isInteger(z)||x<0||z<0||x>=cols||z>=rows||seen.has(idx))throw Error('invalid or duplicate address '+idx);
  seen.add(idx);
  if(!Array.isArray(item.layers)||!item.layers.length||item.layers.length>7)throw Error('invalid layers '+item.building_id);
  item.layers.forEach((layer,i)=>{
   if(layer.layer_index!==i||!['normal','special','indestructible'].includes(layer.block_type))throw Error('invalid layer '+item.building_id);
  });
  layers+=item.layers.length;
  const id=item.visual?.design_id;
  if(!['B01','B03','B04'].includes(id))throw Error('unsupported design '+id+' in '+item.building_id);
  const maxHp=Math.max(1,Math.floor(item.max_hp||1));
  const eligible=item.layers.map((v,i)=>v.block_type==='indestructible'?-1:i).filter(v=>v>=0);
  const hp=item.layers.map((layer,i)=>{
   if(layer.block_type==='indestructible')return Infinity;
   const rank=eligible.indexOf(i);return Math.floor(maxHp/eligible.length)+(rank<maxHp%eligible.length?1:0);
  });
  entries.push({id:item.building_id,design:id,visual:item.visual||{},address_x:x,address_z:z,position:addressToWorld(raw,x,z),layers:item.layers.map((layer,i)=>({...layer,hp:hp[i]})),maxHp,currentHp:hp.reduce((sum,h)=>sum+(Number.isFinite(h)?h:0),0)});
 }
 if(layers>100)throw Error('stage exceeds 100 layers');
 return {id:raw.stage_id,name:raw.stage_name,grid_width:cols,grid_height:rows,background_color:raw.background_color||'#08111a',entries,raw};
}
export function activeFloors(b){return b.layers.filter(l=>l.hp>0).length}
export function targetCount(stage){return stage.entries.filter(b=>b.layers.some(l=>Number.isFinite(l.hp)&&l.hp>0)).length}
export function hitBuilding(b,damage=1){
 // Temporary footprint collider: chooses top remaining destructible layer.
 // Layer-level hit geometry and collapse physics are NOT yet implemented.
 for(let i=b.layers.length-1;i>=0;i--){
  const l=b.layers[i];if(!Number.isFinite(l.hp)||l.hp<=0)continue;
  l.hp=Math.max(0,l.hp-damage);b.currentHp=Math.max(0,b.currentHp-damage);
  return {layer:i,destroyed:l.hp===0,special:l.block_type==='special'?l.special_type:null};
 }
 return null;
}
