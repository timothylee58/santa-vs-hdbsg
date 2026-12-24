import * as THREE from 'three';
import { buildSleigh } from './sleigh.js';
import { levelHeight as H, liftBeat, poleBeat, step } from './finale.js';

// A cutaway at character scale. Floor eight is the origin for both shots.
export function buildDelivery(labelTexture,glow){
  const scene=new THREE.Scene();
  scene.background=new THREE.Color(0x122c52);
  const camera=new THREE.PerspectiveCamera(42,1,.07,90);
  const light=new THREE.DirectionalLight(0xffedd3,2.1);
  light.position.set(4,7,6);
  scene.add(light,new THREE.HemisphereLight(0xfff3ee,0xffbfab,1.7));
  const block=new THREE.BoxGeometry(), sphere=new THREE.SphereGeometry(.5,16,12);
  const mats=new Map();
  const ink=0x142542,red=0xe33136,gold=0xffc445,cream=0xffefcf,green=0x008563;
  function group(parent,x=0,y=0,z=0){
    const g=new THREE.Group();
    parent.add(g);g.position.set(x,y,z);return g;
  }
  function mesh(parent,geo,c,x,y,z,w,h,d){
    if(typeof c==='number'){
      if(!mats.has(c))mats.set(c,new THREE.MeshLambertMaterial({color:c}));
      c=mats.get(c);
    }
    const m=new THREE.Mesh(geo,c);
    m.scale.set(w,h,d);m.position.set(x,y,z);parent.add(m);
    return m;
  }
  const box=(p,...a)=>mesh(p,block,...a);
  const bead=(p,...a)=>mesh(p,sphere,...a);
  const lit=new THREE.MeshBasicMaterial({color:0xffde81});
  const shade=new THREE.MeshBasicMaterial({map:glow,transparent:true,color:0x20162c,depthWrite:false,opacity:.84});
  function shadow(parent,x,z,w){
    const m=mesh(parent,new THREE.PlaneGeometry(),shade,x,.018,z,w,.68*w,1);
    m.rotation.x=-Math.PI/2;
    return m;
  }
  function plaque(p,word,x,y,z,w,h,bg='#112640'){
    const map=labelTexture([[word,166,187]],{bg,fg:'#ffdc82',w:Math.round(256*w/h),font:'sans-serif'});
    return mesh(p,new THREE.PlaneGeometry(),new THREE.MeshBasicMaterial({map}),x,y,z,w,h,1);
  }
  function string(p,x,y,z,n){
    for(let i=0;i<n;i++){
      const h=y-.15*Math.abs(Math.sin(i*.44));
      bead(p,green,x+i*.22,h,z,.37,.24,.26);
      if(i%2===0)bead(p,i%4?lit:red,x+i*.22,h-.14,z+.06,.118,.16,.115);
    }
  }
  function resident(x,y,z,auntie){
    const root=group(scene,x,y,z);
    shadow(root,0,0,1.65);
    const body=group(root);
    const skin=auntie?0xeb9b62:0xc67c4a;
    const fabric=auntie?0xdb3862:0x10a9a0;
    const hair=0x362740;
    const arms=[],feet=[];
    for(const sign of [-1,1]){
      const leg=group(body,sign*.144,.55,0);
      box(leg,ink,0,-.22,0,.23,.43,.25);
      bead(leg,0x362137,0,-.46,.05,.28,.19,.44);
      feet.push(leg);
      const arm=group(body,sign*.35,1.03,0);
      bead(arm,fabric,0,-.159,0,.26,.45,.265);
      bead(arm,skin,0,-.443,0,.205,.36,.208);
      bead(arm,skin,0,-.62,0,.233,.24,.24);
      arms.push(arm);
    }
    bead(body,fabric,0,.85,0,.83,.94,.56);
    if(auntie){
      mesh(body,new THREE.CylinderGeometry(.33,.45,.55,14),fabric,0,.547,0,1,1,.72);
      for(let i=0;i<6;i++)bead(body,gold,Math.sin(i)*.24,.46+.102*i,.264,.072,.075,.05);
    }else for(let i=0;i<3;i++)bead(body,cream,0,.74+i*.13,.274,.759,.045,.061);
    const head=group(body,0,1.48,0);
    bead(head,skin,0,0,0,.763,.79,.707);
    bead(head,hair,0,.167,-.065,.821,.584,.682);
    if(auntie)bead(head,hair,0,.449,-.13,.4,.395,.415);
    else {
      bead(head,hair,0,-.11,.35,.32,.075,.06);
      box(head,gold,0,.271,.275,.624,.05,.039);
    }
    bead(head,0xe47d52,0,-.043,.358,.119,.093,.084);
    const mouth=bead(head,0x752439,0,-.174,.319,.151,.067,.044);
    for(const sign of [-1,1]){
      bead(head,skin,sign*.362,0,0,.144,.216,.15);
      bead(head,hair,sign*.137,.014,.331,.064,.092,.058);
      bead(head,hair,sign*.139,.12,.316,.131,.027,.044).rotation.z=sign*.17;
      if(auntie){
        mesh(head,new THREE.TorusGeometry(.113,.012,6,22),ink,sign*.138,.012,.358,1,1,1);
        bead(head,gold,sign*.382,-.125,0,.07,.106,.068);
      }
    }
    return {root,act(t,talk,wave,stride=0,hold=0){
      head.rotation.z=.065*Math.sin(3*t)+talk*.12*Math.sin(t*9);
      head.rotation.x=talk*.1*Math.sin(11*t);
      mouth.scale.y=.023+.15*talk;
      mouth.scale.x=.155-.036*talk;
      body.position.y=.045*Math.abs(Math.sin(stride))+.038*wave*Math.abs(Math.sin(t*7));
      arms.forEach((arm,i)=>{
        const side=i?1:-1;
        const raised=(auntie?i===0:i===1)?wave:0;
        arm.rotation.z=side*(.18+raised*(2.03+.41*Math.sin(t*10)));
        arm.rotation.x=-hold*1.42-.13+side*.3*Math.sin(stride);
        feet[i].rotation.x=-side*.52*Math.sin(stride);
      });
    }};
  }

  const lift=group(scene), pole=group(scene);
  const landingDoors=[];
  const glass=new THREE.MeshLambertMaterial({color:0x78d8ff,transparent:true,opacity:.16,depthWrite:false});
  const pot=new THREE.CylinderGeometry(.25,.162,.34,10);
  const tile=0xa66348;
  // Common corridor, with a separate set of sliding doors at each floor.
  for(let i=-1;i<=3;i++){
    const landing=group(scene,0,i*H,0);
    const level=i===3?'B':String(i+8);
    for(const side of [-1,1]){
      const x=side*4.74;
      box(landing,0xfbb383,x,1.79,-1.39,5.6,H,.28);
      box(landing,0xc5a59b,x,-.12,.15,5.61,.24,3.54);
      box(landing,0x109786,x,-.155,1.92,5.61,.11,.08);
      box(landing,0x443251,x-side*1.34,1.27,-1.12,1.39,2.56,.21);
      box(landing,0x128879,x-side*1.34,1.23,-.988,1.19,2.41,.08);
      bead(landing,gold,x-side*.89,1.13,-.91,.125,.125,.12);
      plaque(landing,level+(side>0?'A':'B'),x-side*1.34,1.78,-.93,.714,.376);
      box(landing,ink,x+.64*side,1.62,-1.13,2.04,1.74,.26);
      for(let j=-1;j<=1;j++)box(landing,lit,x+.64*side+j*.624,1.62,-.982,.536,1.56,.03);
      box(landing,ink,x+.64*side,1.67,-.91,2,.081,.1);
      for(const j of [-1,0,1])box(landing,cream,x,.02,.25+j,5.51,.015,.016);
      box(landing,0x416798,side*3.42,.029,-.42,1.34,.053,.72);
      for(const dx of [-.11,.11]){
        bead(landing,tile,side*2.46+dx,.062,-.53,.16,.105,.384);
        bead(landing,gold,side*2.46+dx,.111,-.546,.166,.068,.128);
      }
      const plant=group(landing,side*4.52,0,.45);
      mesh(plant,pot,tile,0,.174,0,1,1,1);
      for(let j=-2;j<=2;j++)bead(plant,j%2?green:0x036452,.107*j,.564,.06*(j%2),.175,.65,.114).rotation.z=-j*.39;
      string(landing,side<0?-6.65:2.25,2.99,-.76,21);
      box(landing,0xee6f49,x,3.39,-.74,5.64,.23,1.44);
    }
    const bay=group(lift,0,i*H,0);
    box(bay,0x163552,0,1.72,-2.53,4.1,H,.3);
    box(bay,0x28516b,0,3.29,.91,4.13,.68,.23);
    box(bay,0xb4a597,0,-.12,1.59,3.93,.24,1.24);
    plaque(bay,level,0,3.27,1.044,.89,.465);
    const doors=[];
    for(const side of [-1,1]){
      box(bay,ink,side*1.95,1.54,.977,.26,3.13,.245);
      const door=group(bay,0,0,.886);
      box(door,glass,0,1.47,0,1.81,2.94,.106);
      box(door,0x91baca,-side*.842,1.47,.057,.08,2.94,.02);
      box(door,0x91baca,0,.17,.056,1.79,.19,.018);
      doors.push(door);
    }
    landingDoors.push({level:i,doors});
    const ledge=group(pole,0,i*H,0);
    box(ledge,0xffbd88,0,1.79,-1.39,4.06,H,.28);
    box(ledge,0xdfc9ae,0,-.12,.15,4.06,.24,3.54);
    box(ledge,green,0,-.15,1.93,4.1,.12,.092);
    plaque(ledge,level,-.98,1.56,-1.235,.97,.85);
    box(ledge,0xe96848,0,3.39,-.74,4.2,.23,1.44);
    for(const side of [-1,1]){
      box(ledge,0x2a5471,side*2.52,.96,1.83,2.92,.082,.083);
      for(let j=0;j<6;j++)box(ledge,0x396989,side*(1.09+j*.54),.47,1.83,.046,.94,.046);
    }
  }
  const cabin=group(lift);
  box(cabin,0x499098,0,1.46,-1.59,3.8,2.92,.135);
  box(cabin,0x254355,0,.88,-1.45,3.68,.085,.085);
  box(cabin,0xf8c271,0,-.08,-.35,3.88,.16,2.57);
  box(cabin,0x37516a,0,.46,-1.47,3.76,.91,.05);
  for(const side of [-1,1]){
    box(cabin,0xc1dbe3,side*1.09,1.42,-1.495,.034,2.82,.045);
    box(cabin,0xf1b662,side*.86,2.23,-1.484,.08,1.02,.062);
  }
  string(cabin,-1.66,2.68,-1.23,16);
  box(cabin,lit,0,2.81,-.35,3.64,.124,2.37);
  for(let j=0;j<6;j++)bead(cabin,lit,1.34+(j%2)*.19,1.23+.19*Math.floor(j/2),-1.44,.113,.108,.08);
  const uncle=resident(-2.65,H,1.38,false);
  const auntie=resident(2.48,0,1.36,true);
  const santa=buildSleigh({walking:true});
  scene.add(santa.group);
  santa.group.scale.setScalar(.754);
  const feet=shadow(scene,0,0,1.87);
  const gift=group(scene);
  box(gift,red,0,0,0,.624,.59,.62);
  box(gift,gold,0,0,0,.105,.61,.636);
  box(gift,gold,0,0,0,.635,.11,.639);
  for(const side of [-1,1])bead(gift,gold,side*.12,.353,0,.298,.129,.116).rotation.z=side*.48;

  // Laundry rack from the seventh floor to the roof, with a crossbar on eight.
  const shaft=new THREE.CylinderGeometry(.063,.063,1,12);
  mesh(pole,shaft,0xb6ccd6,0,H*1.5,2.73,1,5*H,1);
  for(let j=-1;j<=3;j++){
    mesh(pole,shaft,ink,0,j*H+.16,2.73,1.65,.22,1.65);
    box(pole,ink,0,j*H+.16,2.31,.118,.112,.85);
  }
  box(pole,0xe8c179,-1.69,2.61,2.04,3.5,.083,.08);
  box(pole,ink,0,2.61,2.38,.115,.118,.81);
  const shorts=group(pole);
  box(shorts,0x278ceb,0,0,0,.87,.456,.14);
  for(const side of [-1,1]){
    box(shorts,0x278ceb,side*.237,-.285,0,.398,.26,.144);
    box(shorts,cream,side*.237,-.39,0,.4,.04,.152);
    box(pole,gold,-1.27+side*.305,2.52,2.07,.083,.266,.126);
  }
  for(let j=0;j<7;j++)bead(shorts,cream,-.332+.11*j,j%2?.036:-.144,.079,.066,.066,.026);
  box(shorts,cream,0,.191,0,.89,.079,.148);
  for(const [x,col] of [[-3.42,green],[-2.42,0xff7582]]){
    const shirt=group(pole,x,2.57,2.04);
    box(shirt,col,0,-.47,0,.694,.94,.08);
    box(shirt,col,0,-.18,0,1.03,.31,.082);
    box(shirt,cream,0,-.73,0,.706,.08,.086);
    shirt.rotation.z=x*.048;
  }
  const basket=group(pole,1.52,0,1.36);
  box(basket,0x047361,0,.104,0,1.14,.208,.78);
  for(let j=-3;j<=3;j++)box(basket,green,j*.168,.349,.354,.089,.532,.07);
  box(basket,0x35c9ae,0,.61,.356,1.21,.122,.115);
  for(const side of [-1,1])box(basket,green,side*.56,.349,0,.07,.59,.79);
  const camTarget=new THREE.Vector3();
  const mix=THREE.MathUtils.lerp;
  const aim=(x,y,z,dx,dy,dz)=>{
    camTarget.set(x,y,z);
    camera.position.set(x+dx,y+dy,z+dz);
    camera.lookAt(camTarget);
  };

  function rideLift(t,lips){
    const {enter,y,doors,floor,exit,grab,leave}=liftBeat(t);
    cabin.position.y=y;
    for(const {level,doors:panels} of landingDoors){
      const open=doors*(1-step(Math.abs(floor-8-level),0,.15));
      panels.forEach((panel,i)=>{
        panel.scale.x=1-open;
        panel.visible=open<.995;
        panel.position.x=(i?1:-1)*(.91+.91*open);
      });
    }
    const wave=step(t,5.46,5.96)*(1-step(t,7.6,8.35));
    const walk=enter*6*Math.PI+exit*5*Math.PI;
    const x=-1.24+.69*enter+.55*exit,z=1.95-2.34*enter+1.93*exit;
    const turn=step(t,1.7,2.72);
    santa.group.position.set(x,y,z);
    santa.group.rotation.y=.85+.54*enter-3.21*turn-.48*wave+.97*exit-.56*step(t,14.1,15.23);
    const protest=step(t,13.84,14.24);
    santa.walk({speech:lips.Santa,stride:walk,lean:-.12*grab+.09*protest,climb:0,
      hands:side=>protest?[.43,.06+protest*(.68+.116*Math.sin(t*12)),side*.73]:
        [.704,.025+.06*Math.sin(t*3),side*.38]});
    feet.position.set(x,y+.026,z);
    uncle.root.position.set(-2.51+.34*wave,H,1.47);
    uncle.root.rotation.y=.67;
    uncle.act(t,lips.Uncle,wave);
    const approach=step(t,11.23,12.7);
    const ax=2.38-1.11*approach+2.25*leave;
    auntie.root.position.set(ax,0,1.41-.38*leave);
    auntie.root.rotation.y=-.97+2.34*step(t,13.15,14.47);
    auntie.act(t,lips.Auntie,step(t,10.3,11.22)*(1-approach),Math.PI*(approach*3+leave*6),grab);
    const angle=santa.group.rotation.y;
    gift.position.set(mix(x+.733*Math.cos(angle),ax+.65*Math.sin(auntie.root.rotation.y),grab),
      y+.724+.038*Math.abs(Math.sin(walk))+.16*Math.sin(Math.PI*grab),
      mix(z-.733*Math.sin(angle),auntie.root.position.z+.65*Math.cos(auntie.root.rotation.y),grab));
    gift.rotation.set(0,-.17+grab*auntie.root.rotation.y,0);
    const wide=step(t,2.16,3.74)*(1-step(t,9.8,11.86));
    const pan=step(t,10.6,12.48);
    aim(-.6+.31*enter-.78*wave+pan*(1.02+leave*.68),y+.99,1.55-1.42*enter+exit*1.26,
      2.43*(1-enter)-.31*wave+.41*pan,1.07-.68*wide,5.71+wide*1.36+leave*1.15);
  }

  function climbPole(t,lips){
    const {cycle,grip,y,toss,snag}=poleBeat(t);
    const u=step(t,0,.88),reach=step(t,9.08,9.86),land=step(t,8.84,9.88);
    const x=-1.38+.8*u+.053*Math.sin(cycle*Math.PI*2);
    const z=1.26+1.47*u-1.36*land;
    santa.group.position.set(x,y+.38*Math.sin(Math.PI*land),z);
    santa.group.rotation.y=-1.12*(1-u)-.16*land-1.43*snag;
    const kick=Math.PI*2*cycle;
    santa.walk({speech:lips.Santa,stride:kick,climb:grip,lean:.16*grip-.11*toss,
      hands:side=>{
        if(snag>.1)return [.51,1.14+Math.sin(t*14+side)*.18,side*.53];
        if(side===1 && reach)return [.81,.53+Math.sin(toss*Math.PI)*.71,.36];
        return [.47+.33*grip,.09+grip*(.61+side*.401*Math.cos(kick)),side*(.4-.31*grip)];
      }});
    feet.visible=t<.68 || land>.85;
    feet.position.set(x,y+.03,z);
    const fall=step(t,2.43,3.44)*(1-step(t,5.5,6.29));
    uncle.root.position.set(-2.37,-H,1.32);
    uncle.root.rotation.y=.45;
    uncle.act(t,lips.Uncle,fall);
    auntie.root.position.set(2.19,0,1.27);
    auntie.root.rotation.y=-.62;
    const reaction=step(t,7.62,8.1);
    auntie.act(t,lips.Auntie, reaction*(1-step(t,12.4,14)),0,step(t,13.2,14));
    // The parcel clears the rail and drops into the basket. The shorts
    // slip off their pegs a beat later and get caught on Santa's hat.
    gift.position.set(mix(x-.62+reach*1.2,1.55,toss),
      mix(y+1.45, .536,toss)+1.28*Math.sin(toss*Math.PI),
      mix(z+.236+.518*Math.sin(reach*Math.PI),1.36,toss));
    gift.rotation.set(0,.19+toss*Math.PI*2,.18*Math.sin(toss*Math.PI));
    shorts.position.set(mix(-1.27,x,snag),mix(2.34,y+1.627,snag)+.58*Math.sin(snag*Math.PI),
      mix(2.04,z+.433,snag));
    shorts.rotation.set(0,.132*Math.sin(t*3),.111*Math.sin(6*t)+snag*(Math.PI+.13));
    const pan=step(t,7,9.79);
    aim(x+1.3*pan-.82*fall,y+1.06,z-.18*pan,
      -1.92+2.32*u+1.04*Math.sin(t*.8)-1.12*fall,.45+.38*Math.cos(t*.6),5.63+pan*1.12-.67*snag);
  }
  return (renderer,aspect,route,t,lips)=>{
    camera.aspect=aspect;
    camera.fov=aspect<1.18?53:46;
    camera.updateProjectionMatrix();
    lift.visible=feet.visible=route==='lift';
    pole.visible=!lift.visible;
    if(lift.visible)rideLift(t,lips);else climbPole(t,lips);
    renderer.render(scene,camera);
  };
}
