import * as T from 'three';
import {lane,frame} from './arcade.js';

export function theatre(canvas,actors,region,city,route){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'low-power'});
 renderer.setPixelRatio(Math.min(1.65,devicePixelRatio));
 const world=new T.Scene(), camera=new T.PerspectiveCamera(40,1,.1,170);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const gold=0xffbc36,cream=0xfff2cd,pine=0x096254,red=0xc62c28,ink=0x132746,glow=0x69ffda;
 const group=(parent=world,x=0,y=0,z=0)=>{
   const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g;
 };
 const box=new T.BoxGeometry(),ball=new T.SphereGeometry(1,14,10),cone=new T.ConeGeometry(1,1,12);
 const colors=new Map();
 function shape(parent,c,x,y,z,w,h,d,geo=box,lit=false){
   const k=c+':'+lit;
   if(!colors.has(k))colors.set(k,lit?new T.MeshBasicMaterial({color:c}):new T.MeshStandardMaterial({color:c,roughness:.73}));
   const m=new T.Mesh(geo,colors.get(k));parent.add(m);m.position.set(x,y,z);m.scale.set(w,h,d);return m;
 }
 function label(parent,str,x,y,z,w,h,bg='#103d43'){
   const c=document.createElement('canvas');c.width=512;c.height=128;
   const g=c.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,512,128);g.fillStyle='#fff4cc';
   g.textAlign='center';g.font='900 100px sans-serif';g.save();g.translate(256,0);g.scale(2,1);g.fillText(str,0,101,232);g.restore();
   const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
   const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}));
   parent.add(m);m.position.set(x,y,z);return m;
 }
 world.add(new T.HemisphereLight(0xfff4ee,0xb9cfff,1.95));
 const key=new T.DirectionalLight(0xffedbc,2.15);key.position.set(-5,9,6);world.add(key);
 const cityGroup=group(world,0,-1.6,-4);
 cityGroup.scale.y=region==='sg'?.65:.54;
 const halo=document.createElement('canvas');halo.width=halo.height=64;
 const ctx=halo.getContext('2d'),gradient=ctx.createRadialGradient(32,32,1,32,32,32);
 gradient.addColorStop(0,'white');gradient.addColorStop(1,'transparent');ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64);
 const map=new T.CanvasTexture(halo);
 const cityTick=actors.buildCity(cityGroup,(color,opacity)=>new T.SpriteMaterial({map,color,opacity,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
 cityGroup.children[0].rotation.y=0;
 cityGroup.children[0].position.x=0;
 const decor=actors.scenery(world,'Promenade');
 // Keep the selected neighbourhood visible even during a camera move.
 canvas.setAttribute('aria-label',city.replaceAll('-',' ')+' · '+route);
 const {box:B,tier}=decor;
 B(0x344967,0,-.39,0,24,.7,7);
 for(let i=-14;i<=14;i++)B(i%2?0x607382:0x576c7f,i*.81,-.03,0,.79,.06,6.9);
 for(const z of [1.42,-1.53])B(gold,0,.008,z,19,.02,.06);
 for(let i=-12;i<=12;i++){
  B(ink,i,1,-3.3,.065,2,.08);
  B(i%2?0xffd15b:0xff7362,i,2,-3.3,.15,.15,.15);
 }
 B(ink,0,1.86,-3.3,25,.12,.12);
 for(const side of [-1,1]){
  const x=side*5.85;
  B(0x714023,x,.5,-1,.45,1,.45);
  for(let i=0;i<4;i++){
   tier([0x065348,0x08745f,0x118c75,0x28b28e][i],x,1.1+i*.75,-1,1.24-i*.19,0,2,10);
   for(let n=0;n<12;n++){
    const a=n*Math.PI/6,r=1.14-i*.18;
    B([gold,red,cream][n%3],x+r*Math.sin(a),.28+i*.75,-1+r*Math.cos(a),.14,.16,.14);
   }
  }
  B(gold,x,4.44,-1,.42,.42,.36,0,.785);
  for(let i=0;i<3;i++){
   const px=side*(5.35+i*.78);
   B([red,pine,gold][i],px,.36,.26,.74,.73,.8);
   B(cream,px,.36,.26,.13,.76,.82);
   B(cream,px,.37,.26,.76,.12,.83);
  }
 }
 decor.finish();
 const drops=new Float32Array(300*3);
 for(let i=0;i<drops.length;i+=3)drops.set([Math.random()*17-8.5,Math.random()*9,Math.random()*8-6],i);
 const dust=new T.Points(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(drops,3)),new T.PointsMaterial({color:cream,size:.047}));
 world.add(dust);
 const avatar=actors.buildSleigh({walking:true});world.add(avatar.group);
 const shadow=shape(world,0x263345,0,.022,.45,.8,.022,.44,ball);
 const marker=group();
 const ring=new T.Mesh(new T.TorusGeometry(.95,.065,6,36),new T.MeshBasicMaterial({color:gold}));
 ring.rotation.x=Math.PI/2;ring.position.y=.06;marker.add(ring);
 const arrow=shape(marker,gold,0,3,-.25,.25,.45,.25,cone,true);arrow.rotation.z=Math.PI;
 const props=group(),detour=group();
 const doors=[];
 for(let j=0;j<3;j++){
   const x=lane(j);
   shape(detour,pine,x,.88,-1.7,1.86,1.72,.8);
   shape(detour,gold,x,.9,-1.7,.2,1.85,.84);
   shape(detour,red,x,1.61,-1.7,1.96,.3,.88);
   label(detour,String(j+1),x,3.37,-1.5,1.4,.82);
   if(route==='lift'){
    const g=group(props,x,0,-1.85);
    shape(g,ink,0,1.6,0,3.17,3.2,.4);
    shape(g,0xffcb7b,0,1.45,.22,2.66,2.9,.05,box,true);
    for(const dir of [-1,1]){
     const panel=group(g,dir*.67,1.45,.31);
     shape(panel,0xb5c7c8,0,0,0,1.32,2.87,.12);
     shape(panel,0x506989,0,.38,.07,.85,1.18,.04);
     shape(panel,pine,0,-.41,.07,1.31,.14,.04);
     doors.push({j,dir,panel});
    }
    label(g,['A','B','C'][j],0,3.26,.44,1.06,.51);
   }
   if(route==='pole'){
    shape(props,cream,x,1.21,-1.9,.1,2.42,.1);
    shape(props,0x704a42,x,2.4,-1.85,3.28,.08,.1);
    for(const dir of [-1,1]){
     shape(props,dir===1?0x3ac0bf:red,x+dir,1.86,-1.8,.89,1.12,.07);
     shape(props,cream,x+dir,1.46,-1.75,.9,.09,.05);
    }
   }
 }
 const obstacle=group(props);
 const umbrella=group();
 shape(umbrella,cream,.4,1.76,0,.054,1.9,.054);
 for(let i=0;i<10;i++){
   const slice=new T.ConeGeometry(1.34,.64,2,1,true,i*Math.PI/5,Math.PI/5);
   const panel=shape(umbrella,i%2?cream:red,0,2.85,0,1,1,1,slice);
   panel.material.side=T.DoubleSide;
 }
 if(route==='cats'){
   const orange=0xff9834;
   shape(obstacle,orange,0,.5,0,.52,.56,.49,ball);
   shape(obstacle,orange,0,1,0,.59,.48,.47,ball);
   for(const side of [-1,1]){
    shape(obstacle,orange,side*.34,1.45,0,.22,.54,.18,cone);
    shape(obstacle,ink,side*.2,1.07,.44,.065,.093,.045,ball);
    shape(obstacle,cream,side*.19,.12,.28,.16,.12,.24,ball);
   }
   shape(obstacle,cream,0,.9,.4,.25,.13,.13,ball);
   shape(obstacle,0x9b404b,0,.97,.54,.072,.05,.04,ball);
   shape(obstacle,orange,.61,.5,-.22,.13,.66,.12,ball).rotation.z=-.5;
 }
 if(route==='train'){
   const car=actors.scenery(obstacle,'Christmas express');
   car.box(cream,0,1.4,-.56,17,2.8,1);
   car.box(region==='sg'?red:0x1f5a9b,0,.52,0,17,.34,.12);
   for(let i=-5;i<=5;i++)if(i)car.box(ink,i*1.51,1.73,0,1.25,1.1,.15);
   car.box(pine,0,1.23,.07,1.69,2.46,.15);
   car.box(gold,0,1.2,.18,1.47,2.35,.08);
   car.finish();
   label(obstacle,region==='sg'?'MRT':'LRT',0,2.8,.26,1.72,.51);
 }
 if(route==='rain'){
   shape(obstacle,0x8998ba,0,4.01,0,1.57,.51,.83,ball);
   shape(obstacle,0xbccbdd,-.41,4.33,0,.79,.54,.61,ball);
   shape(obstacle,0xa7b6d1,.52,4.26,0,.65,.48,.68,ball);
 }
 const streaks=group(obstacle);
 if(route==='rain')for(let i=0;i<24;i++)shape(streaks,0x64dfff,Math.sin(i*17)*.97,0,.6,.033,.3,.035,box,true);
 const handle=group(obstacle);
 if(route==='pole'){
   shape(handle,gold,0,2.66,.56,1.49,.15,.16);
   for(const side of [-1,1])shape(handle,cream,.56*side,3.86,.56,.055,2.42,.055);
 }
 const bowl=group();
 shape(bowl,red,0,0,0,.37,.17,.34,ball);
 shape(bowl,gold,0,.1,0,.32,.11,.3,ball);
 const parcel=group();
 shape(parcel,red,0,0,0,.67,.64,.65);shape(parcel,gold,0,0,0,.14,.68,.69);
 shape(parcel,gold,0,0,0,.69,.12,.69);
 let stride=0,clock=0,yaw=-1.57;
 const eye=new T.Vector3();
 function draw(s,dt,held,speech,hit){
   const width=canvas.clientWidth,height=canvas.clientHeight;
   if(!width||!height)return;
   const aspect=width/height;
   if(camera.aspect!==aspect||canvas.width!==Math.floor(width*renderer.getPixelRatio())){
     camera.aspect=aspect;camera.updateProjectionMatrix();renderer.setSize(width,height,false);
   }
   clock+=dt;
   const f=frame(s),success=hit?.ok,p=hit?.progress??0,jump=success?Math.sin(p*Math.PI):0;
   const travel=success?p*p*(3-2*p):0;
   const goal=s.incident?lane(Math.max(0,Math.min(2,Math.round(s.x/3.25)+1))):f.target;
   props.visible=!s.incident;detour.visible=s.incident;
   marker.position.set(goal,0,-.27);
   ring.material.color.set(hit?(success?glow:red):f.ready||s.incident?glow:gold);
   arrow.material=ring.material;
   arrow.position.y=(route==='lift'||route==='train'?3.91:2.91)+(reduced?0:.1*Math.sin(clock*5));
   arrow.visible=!s.incident&&route!=='rain';
   obstacle.position.set(goal,route==='cats'?.04*Math.sin(clock*9):0,route==='rain'?-.3:-1.55);
   for(const {j,dir,panel} of doors)panel.position.x=dir*(.67+(s.goal===j?.58*f.offset:0));
   streaks.children.forEach((m,i)=>m.position.y=3.85-((i*.71+clock*6)%3.55));
   const running=Math.abs(s.v)>.3;
   const pole=!s.incident&&route==='pole',rain=!s.incident&&route==='rain';
   const board=!s.incident&&['train','lift'].includes(route),feed=!s.incident&&route==='cats';
   const walkIn=board?travel:0;
   const px=s.x+(goal-s.x)*travel;
   const pz=.56-1.9*walkIn-(board?0:jump*.65);
   stride+=dt*(Math.abs(s.v)*1.95+walkIn*15);
   yaw+=((running?(s.v>0?-.22:-2.92):-1.4)-yaw)*Math.min(1,dt*15);
   avatar.group.rotation.y=yaw+(1.57-yaw)*Math.min(1,walkIn*3);
   avatar.group.position.set(px,hit&&!success?.15*Math.sin(p*12):jump*(pole?1.23:feed?-.16:.23),pz);
   avatar.walk({stride:running||walkIn?stride:0,lean:feed&&jump?-.42*jump:running?-.13:.035*Math.sin(clock*3),speech,climb:pole?jump:0,
     hands:side=>pole&&jump?[.31,.25+jump*.7,side*.44]:rain&&held&&side<0?[.4,.53,-.4]:undefined});
   shadow.position.set(px,.022,pz);
   bowl.visible=!!success&&feed;bowl.position.set(px+.55*(1-travel),1.1-.93*travel,pz-1.25*travel);
   handle.visible=pole;
   umbrella.visible=rain&&held;umbrella.position.x=s.x;
   parcel.visible=!!hit&&success&&!feed&&!board&&!pole;
   parcel.position.set(s.x,1.65+jump*1.5,.9-p*2.21);parcel.rotation.y=p*5;
   cityTick(reduced?0:clock);
   if(!reduced){
    for(let i=1;i<drops.length;i+=3)drops[i]=(drops[i]+9-dt*.52)%9;
    dust.geometry.attributes.position.needsUpdate=true;
   }
   const intro=reduced?0:Math.max(0,1-s.age/(s.index?1.05:1.75))**2;
   const pan=reduced?0:s.x*.22,zoom=reduced?0:jump;
   eye.set(pan+intro*(s.index%2?-3.6:3.6)+zoom*(s.x>0?-2:2),3.32+intro*3.55+zoom*.8,Math.max(8.65,16/aspect)+intro*2-zoom*1.6);
   camera.position.copy(eye);
   camera.lookAt(pan+zoom*(s.x-pan)*.66,1.86+zoom*.41,-.42);
   renderer.render(world,camera);
 }
 return {draw,dispose(){
   world.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose();if(o.isInstancedMesh)o.dispose()});
   map.dispose();renderer.dispose();renderer.forceContextLoss();
 }};
}
