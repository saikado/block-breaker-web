export function createCityBuilders({b01,b03,b04,put,hex,state}){
 function facadeWindow(kind,x,y,z,ww,wh,lit,side=false){
  const ry=side?Math.PI/2:Math.PI;
  put(kind,'glass',x,y,z,ww,wh,1,lit?0xf3db9c:0x243a4a,ry);
  if(state.lod==='full'&&!side){
   put(kind,'shade',x,y,z-.004,ww,wh,1,0xffffff,ry);
   if(lit)put(kind,'warm',x,y,z-.022,ww*1.65,wh*1.6,1,0xffe3a0,ry);
  }
 }
 function buildB01(x,z,seed,options={}){
  const d=b01,g=d.geometry,f=d.facade,w=g.default_width,dep=g.default_depth,fh=g.floor_height;
  const two=(options.floors!==undefined?options.floors>=2:seed%3===0),h=two?fh*2:g.default_height,front=z-dep/2,r=d.roof,e=d.entrance,win=d.windows;
  put('B01','shell',x,h/2,z,w,h,dep,hex(f.base_color));
  put('B01','trim',x,.035,front-.02,w,.07,.045,0x504431);
  put('B01','trim',x,h+r.thickness/2+r.slope/2,z,w+2*r.overhang,r.thickness,dep+2*r.overhang,0xdcb476);
  if(state.lod==='silhouette')return;
  const dw=Math.max(e.min_width,Math.min(e.max_width,w*e.width_ratio)),dh=Math.max(e.min_height,Math.min(e.max_height,fh*e.height_ratio));
  put('B01','pane',x,dh/2+.03,front-.041,dw,dh,1,0xbec1ab,Math.PI);
  put('B01','trim',x,dh+.07,front-.085,dw*1.35,.08,.14,0x5e97ba);
  put('B01','trim',x,.03,front-.13,dw*1.12,.06,.2,0x82857d);
  const ww=w*win.width_ratio,wh=fh*win.height_ratio;
  const n=two?3:2;
  for(let j=0;j<n;j++){
   const xx=x+(j-(n-1)/2)*w*.31,yy=two?fh+fh*win.y_ratio:g.default_height*win.y_ratio;
   facadeWindow('B01',xx,yy,front-.055,ww,wh,state.lights&&((seed*17+j*13)%5!==0));
  }
  if(two)facadeWindow('B01',x+w*.25,fh*.54,front-.055,ww,wh,state.lights&&seed%4!==0);
  if(state.lod==='full'){
   const ribs=Math.max(6,Math.round(w/f.corrugation_spacing));
   for(let i=1;i<ribs;i++)put('B01','line',x-w/2+w*i/ribs,h/2,front-.027,.012,h-.1,.016,0x8b6c46);
  }
 }
 function buildB03(x,z,seed,options={}){
  const d=b03,g=d.geometry,f=d.facade,w=g.default_width,dep=g.default_depth,fh=g.floor_height,floors=options.floors??g.floors,h=fh*floors,front=z-dep/2,win=d.windows,e=d.entrance,b=d.balcony;
  put('B03','shell',x,h/2,z,w,h,dep,hex(f.base_color));
  put('B03','trim',x,.05,front-.018,w,.1,.05,hex(f.foundation_color));
  put('B03','trim',x,h+d.roof.thickness/2,z,w+2*d.roof.overhang,d.roof.thickness,dep+2*d.roof.overhang,hex(f.top_color));
  if(state.lod==='silhouette')return;
  for(let floor=1;floor<floors;floor++){
   const y=floor*fh,slabY=y-.045;
   put('B03','trim',x,y,front-.029,w+.02,b.floor_band_height,.055,hex(f.floor_band_color));
   put('B03','trim',x,slabY,front-b.depth,w,b.slab_height,b.depth*2,hex(f.balcony_color));
   if(state.lod==='full'){
    const railY=slabY+b.slab_height*.5+b.rail_height;
    put('B03','line',x,railY,front-b.depth*2,w,.025,.025,hex(b.rail_color));
    for(const offset of [-.46,.46])put('B03','line',x+w*offset,railY-b.rail_height/2,front-b.depth*2,.025,b.rail_height,.025,hex(b.rail_color));
   }
  }
  const dw=w*e.width_ratio*.82,dh=fh*e.height_ratio*.88,cy=.03+dh/2;
  put('B03','pane',x,cy,front-.063,dw+.16,dh+.09,1,0x171b20,Math.PI);
  put('B03','pane',x,cy,front-.071,dw*.94,dh*.9,1,0x252b30,Math.PI);
  put('B03','trim',x,.03+dh+.06,front-e.canopy_depth*.45,dw*1.24,e.canopy_height*.76,e.canopy_depth*.9,hex(e.canopy_color));
  for(let i=0;i<d.steps.count;i++)put('B03','trim',x,(i+.5)*d.steps.height,front-.11-i*d.steps.depth,dw*(1-i*.08),d.steps.height,d.steps.depth,hex(f.floor_band_color));
  const ww=w*win.width_ratio,wh=fh*win.height_ratio;
  for(let floor=0;floor<floors;floor++){
   if(state.lod==='light'&&floor===0)continue;
   for(let col=0;col<win.front_count;col++){
    if(floor===0&&col===Math.floor(win.front_count/2))continue;
    facadeWindow('B03',x+(col-(win.front_count-1)/2)*w*.275,floor*fh+fh*win.y_ratio,front-.054,ww,wh,state.lights&&((seed*19+floor*11+col*7)%7!==0));
   }
  }
 }
 function buildB04(x,z,seed,options={}){
  const d=b04,g=d.geometry,w=g.default_width,dep=g.default_depth,fh=g.floor_height,floors=options.floors??g.floors,h=fh*floors,front=z-dep/2,r=d.roof;
  put('B04','shell',x,h/2,z,w,h,dep,0x192e40);
  put('B04','trim',x,h+r.thickness/2,z,w+2*r.overhang,r.thickness,dep+2*r.overhang,0x405e72);
  put('B04','trim',x,h+r.thickness+r.parapet_height/2,front-r.overhang,w+2*r.overhang,r.parapet_height,.055,0x243d50);
  if(state.lod==='silhouette')return;
  const lw=w*.86,lh=fh*.72,ly=.065+lh/2;
  put('B04','pane',x,fh*.48,front-.029,w,fh*.93,1,0x152738,Math.PI);
  put('B04',state.lights?'lobby':'pane',x,ly,front-.064,lw,lh,1,state.lights?0xffffff:0x20384b,Math.PI);
  if(state.lod==='full'&&state.lights)put('B04','warm',x,ly,front-.09,lw*1.1,lh*1.2,1,0xffbf70,Math.PI);
  put('B04','trim',x,fh*.93,front-.20,w*.96,.075,.37,0x425a6e);
  const bh=fh*Math.min(d.windows.band_height_ratio,.44),bw=w*.975;
  for(let floor=1;floor<floors;floor++){
   const y=floor*fh+fh*d.windows.band_y_ratio,lit=state.lights&&((seed*13+floor*11)%13!==0);
   put('B04','pane',x,floor*fh,front-.032,bw,fh-bh+.014,1,0x192c3b,Math.PI);
   put('B04',lit?'ribbon':'pane',x,y,front-.044,bw,bh,1,lit?0xffffff:0x21455d,Math.PI);
   if(state.lod==='full'&&lit)put('B04','cool',x,y+bh*.3,front-.07,bw*1.04,bh*.46,1,0x5ac9ff,Math.PI);
   for(const side of [-1,1]){
    const sx=x+side*(w/2+.026);
    put('B04','pane',sx,floor*fh,z,dep*.95,fh-bh+.01,1,0x142838,Math.PI/2);
    put('B04',lit?'ribbon':'pane',sx,y,z,dep*.95,bh,1,lit?0xffffff:0x21455d,Math.PI/2);
   }
  }
 }

 return {buildB01,buildB03,buildB04};
}
