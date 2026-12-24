import * as THREE from 'three';
import { rooftop } from './rooftop.js';

// Local +X points towards the lead reindeer. Batch all the little painted parts
// by geometry, including the moving legs and the sparks behind the runners.
export function buildSleigh({walking=false}={}) {
  const group=new THREE.Group();
  const shapes={
    bead:new THREE.SphereGeometry(1,12,8),
    block:new THREE.BoxGeometry(2,2,2),
    rod:new THREE.CylinderGeometry(1,1,1,7),
    hat:new THREE.ConeGeometry(1,1,12),
  };
  const gold=0xffbc27, red=0xff1426, snow=0xfff6dd, boot=0x281a29;
  const star=new THREE.Shape();
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4,r=i%2 ? .29 : 1;
    star[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r);
  }
  shapes.star=new THREE.ShapeGeometry(star);
  const paint=new THREE.MeshLambertMaterial({emissive:0x351f17});
  const light=new THREE.MeshBasicMaterial({side:THREE.DoubleSide});
  const batches=Object.fromEntries(Object.keys(shapes).map(k=>[k,[]]));
  const parts=new THREE.Group();
  function part(parent,kind,color,x,y,z,w,h,d,tilt=0) {
    const node=new THREE.Object3D();
    node.position.set(x,y,z);
    node.scale.set(w,h,d);
    node.rotation.z=tilt;
    parent.add(node);
    batches[kind].push({node,color});
    return node;
  }
  const bead=(p,...args)=>part(p,'bead',...args);
  const axis=new THREE.Vector3(0,1,0);
  function rod(p,color,r,a,b) {
    const delta=new THREE.Vector3().subVectors(b,a);
    const mid=a.clone().lerp(b,.5);
    const node=part(p,'rod',color,mid.x,mid.y,mid.z,r,delta.length(),r);
    node.quaternion.setFromUnitVectors(axis,delta.normalize());
  }
  function line(p,color,r,...coords) {
    const points=coords.map(a=>new THREE.Vector3(...a));
    for(let i=1;i<points.length;i++) rod(p,color,r,points[i-1],points[i]);
  }
  const cart=new THREE.Group();
  parts.add(cart);
  if(!walking){
    // Curled runners, lacquered tub and presents.
    for(const z of [-.46,.46]){
      line(cart,gold,.062,[-3.82,-.79,z],[-1.01,-.79,z],[-.81,-.65,z],[-.74,-.4,z],[-.87,-.32,z]);
      for(const x of [-3.27,-1.69]) line(cart,gold,.064,[x,-.79,z],[x+.09,-.43,z]);
      part(cart,'block',red,-2.46,-.18,z,1.2,.33,.095);
      line(cart,gold,.067,[-3.81,.48,z],[-3.46,.15,z],[-1.47,.15,z],[-1.15,.4,z]);
      bead(cart,red,-3.58,.03,z,.21,.55,.11,.37);
      bead(cart,red,-1.31,-.01,z,.18,.5,.11,-.41);
      part(cart,'star',gold,-2.4,-.17,z*1.23,.25,.25,.25);
    }
    part(cart,'block',0xc41932,-2.46,-.29,0,1.19,.22,.46);
  }
  // One articulated pilot for the chase, dismount and walk. These groups
  // still feed the same instanced geometry batches as the reindeer.
  const pilot=new THREE.Group(), torso=new THREE.Group(), sack=new THREE.Group();
  cart.add(pilot,sack);
  pilot.add(torso);
  bead(torso,red,0,.06,0,.59,.6,.49);
  bead(torso,boot,0,-.09,0,.6,.112,.5);
  part(torso,'block',gold,.58,-.08,0,.052,.095,.14);
  bead(torso,snow,0,-.31,0,.51,.105,.44);
  bead(torso,snow,.09,.69,0,.49,.49,.48);
  bead(torso,0xffb488,.27,.73,0,.4,.38,.421);
  const beard=bead(torso,snow,.4,.39,0,.43,.39,.42);
  const mouth=bead(torso,0x59152a,.812,.446,0,.045,.019,.134);
  bead(torso,0xe56c49,.68,.66,0,.126,.106,.116);
  part(torso,'hat',red,-.05,1.34,0,.565,.94,.55,.37);
  bead(torso,snow,.04,1,0,.605,.147,.538,.09);
  bead(torso,snow,-.33,1.72,0,.18,.18,.18);
  const limbs=[-1,1].map(side=>{
    bead(torso,boot,.59,.79,.196*side,.052,.071,.047);
    bead(torso,snow,.574,.575,.148*side,.162,.092,.172,.12);
    const leg=new THREE.Group();
    leg.position.set(0,-.22,side*.236);
    pilot.add(leg);
    bead(leg,red,0,-.206,0,.19,.29,.19);
    bead(leg,boot,.02,-.477,0,.19,.177,.19);
    bead(leg,boot,.104,-.57,0,.285,.135,.197);
    const arm=new THREE.Group();
    torso.add(arm);
    arm.position.set(.02,.28,side*.4);
    const sleeve=bead(arm,red,0,0,0,.198,.3,.199);
    const cuff=bead(arm,snow,0,0,0,.2,.108,.2);
    const hand=bead(arm,0x07453e,0,0,0,.184,.201,.186);
    const z=side*.4;
    if(!walking)line(parts,gold,.025,[-1.53,.43,z],[-.6,.04,z],[.65,.37,z*.55],[1.63,.22,z*.6],[3.28,.57,z*.55]);
    return {leg,arm,side,sleeve,cuff,hand};
  });
  bead(sack,0x037957,0,-.09,0,.65,.7,.58);
  bead(sack,0x075e43,0,.44,0,.44,.34,.39);
  bead(sack,gold,0,.48,0,.424,.074,.392);
  for(const [x,z,c,tilt] of [[-.22,-.05,0xff3749,-.29],[.16,.09,0x279ee8,.21],[.06,-.22,0xff9014,.06]]){
    part(sack,'block',c,x,.76,z,.178,.254,.17,tilt);
    part(sack,'block',gold,x,.76,z,.045,.26,.178,tilt);
  }
  for(const side of [-1,1]) part(sack,'star',gold,0,-.06,.582*side,.28,.28,.28);
  function posePilot(seconds){
    const {hips,yaw,bag,step,stand,button,stride,jump,reach,hoist,lean,walk}=rooftop(seconds);
    pilot.position.copy(hips);
    pilot.rotation.y=yaw;
    torso.rotation.z=-.36*lean-.12*walk-.1*button;
    sack.position.copy(bag);
    sack.rotation.z=.17*hoist+.085*Math.sin(stride);
    for(const {leg,arm,side,sleeve,cuff,hand} of limbs){
      leg.rotation.z=1.24*(1-stand)+side*(.49*Math.sin(stride)+jump*.61);
      const target=new THREE.Vector3(.71-.54*stand-side*.42*Math.sin(stride),-.08-.26*stand,.43*side);
      if(side===-1){
        const knot=bag.clone().add(new THREE.Vector3(0,.48,-.29)).sub(hips);
        knot.applyAxisAngle(axis,-yaw).applyAxisAngle(new THREE.Vector3(0,0,1),-torso.rotation.z);
        target.lerp(knot,reach);
      }else target.lerp(new THREE.Vector3(.94,.64,.55),button);
      reachTo(arm,sleeve,cuff,hand,target);
    }
  }
  function reachTo(arm,sleeve,cuff,hand,target){
    const dir=target.sub(arm.position);
    const length=dir.length();
    arm.quaternion.setFromUnitVectors(axis,dir.normalize());
    sleeve.scale.y=length*.46;
    sleeve.position.y=length*.36;
    cuff.position.y=length*.75;
    hand.position.y=length;
  }

  // Ground poses use feet as the origin. Hand targets are in the torso frame.
  function walk({stride,lean,hands,climb,speech=0}){
    mouth.scale.y=.019+.098*speech;
    mouth.scale.z=.134-.023*speech;
    mouth.position.y=.446-.033*speech;
    beard.position.y=.39-.046*speech;
    pilot.position.set(0,.925+.07*Math.abs(Math.sin(stride)),0);
    torso.rotation.z=lean;
    sack.position.set(-.83,1.39+.05*Math.cos(stride),0);
    sack.rotation.z=.16+.08*Math.sin(stride);
    for(const {leg,arm,side,sleeve,cuff,hand} of limbs){
      leg.rotation.z=side*.55*Math.sin(stride)+climb*.56;
      const target=hands(side)??[.17-side*.45*Math.sin(stride),-.26,.47*side];
      reachTo(arm,sleeve,cuff,hand,new THREE.Vector3(...target));
    }
    sync();
  }

  const team=walking?[]:[0,1].map(i=>{
    const deer=new THREE.Group(),legs=[];
    parts.add(deer);
    const brown=i?0xb96630:0x995127,antler=0xffd186;
    bead(deer,brown,0,0,0,.76,.35,.32);
    bead(deer,snow,-.71,.16,0,.22,.105,.12,-.56);
    bead(deer,brown,.56,.28,0,.236,.53,.26,-.43);
    bead(deer,red,.54,.29,0,.256,.098,.28,.38);
    bead(deer,gold,.81,.16,0,.094,.094,.094);
    bead(deer,brown,.79,.77,0,.37,.32,.28);
    bead(deer,0xffd5a0,1.03,.69,0,.25,.165,.21);
    bead(deer,i?red:boot,1.25,.74,0,.127,.126,.126);
    for(const side of [-1,1]){
      const z=side*.19;
      bead(deer,boot,.9,.835,z*1.32,.054,.064,.053);
      bead(deer,brown,.54,.93,z,.185,.08,.115,-.53);
      line(deer,antler,.048,[.69,.96,z],[.55,1.28,z*1.68],[.32,1.47,z*1.95],[.27,1.68,z*2.3]);
      line(deer,antler,.044,[.56,1.24,z*1.62],[.77,1.51,z*1.88]);
      line(deer,antler,.044,[.34,1.45,z*1.87],[.05,1.55,z*2.1]);
      for(const sign of [-1,1]){
        const leg=new THREE.Group();
        leg.position.set(sign*.45,-.12,z);
        deer.add(leg);
        line(leg,brown,.088,[0,0,0],[.08*sign,-.35,0],[-.05,-.68,0]);
        bead(leg,boot,-.05,-.695,0,.1,.119,.092);
        legs.push({leg,sign,side});
      }
    }
    return {deer,legs};
  });
  const glitter=walking?[]:Array.from({length:52},(_,i)=>part(parts,'star',[0xffce42,0xfffdda,0x86ffed][i%3],0,0,0,1,1,1));
  const meshes=Object.entries(batches).map(([kind,nodes])=>{
    const mesh=new THREE.InstancedMesh(shapes[kind],kind==='star'?light:paint,nodes.length);
    mesh.frustumCulled=false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    nodes.forEach(({color},i)=>mesh.setColorAt(i,new THREE.Color(color)));
    group.add(mesh);
    return {mesh,nodes};
  });
  function pose(t,rest=0,seconds=0) {
    posePilot(seconds);
    cart.position.y=.052*Math.sin(t*3)*(1-rest);
    team.forEach(({deer,legs},i)=>{
      const phase=t*6-i*1.56;
      deer.position.set(.13+i*2.58,(.055+i*.25+.098*Math.sin(phase))*(1-rest)+.08*rest,0);
      deer.rotation.z=.1*Math.sin(phase+.7)*(1-rest);
      for(const {leg,sign,side} of legs) leg.rotation.z=sign*((.78+.55*Math.sin(phase+side*.54))*(1-rest)+.1*rest);
    });
    glitter.forEach((spark,i)=>{
      const a=(i*.618+t*.69)%1;
      spark.position.set(-3.45-4.5*a,-.57+a*(.72*Math.sin(i*44)-.35)+.18*Math.sin(a*8+t*3),.46*Math.cos(i));
      spark.scale.setScalar((1-rest)*(i%4 ? .145 : .29)*Math.sqrt(1-a)*(.72+.28*Math.cos(t*8+i)));
      spark.rotation.z=.55*Math.sin(t*4+i);
    });
    sync();
  }
  function sync(){
    parts.updateMatrixWorld();
    for(const {nodes,mesh} of meshes){
      nodes.forEach(({node},i)=>mesh.setMatrixAt(i,node.matrixWorld));
      mesh.instanceMatrix.needsUpdate=true;
    }
  }
  if(walking)return {group,walk};
  pose(0);
  return {group,pose};
}

// A close-up camera keeps the tiny moving pilot readable over the geographic pin.
export function sleighMarker(pilot,still) {
  const canvas=document.createElement('canvas');
  const context=canvas.getContext('webgl2',{alpha:true,antialias:true});
  if(!context){
    pilot.replaceChildren(document.querySelector('#flyover svg').cloneNode(true));
    return;
  }
  const renderer=new THREE.WebGLRenderer({canvas,context,alpha:true,antialias:true});
  renderer.setSize(480,176,false);
  const scene=new THREE.Scene();
  const camera=new THREE.OrthographicCamera(-8,4.3,2.9,-1.61,.1,50);
  camera.position.z=12;
  scene.add(new THREE.HemisphereLight(0xfffaff,0xffcbcd,1.9));
  const key=new THREE.DirectionalLight(0xffedd0,2.15);
  key.position.set(4,7,5);
  const {group,pose}=buildSleigh();
  scene.add(key,group);
  pilot.replaceChildren(canvas);
  let frame,last=0,onscreen=false;
  function animate(ms){
    if(!onscreen || document.hidden) return;
    const t=still.matches?0:ms/1000;
    if(!last || ms-last>=33 || still.matches){
      pose(t);
      group.rotation.set(.12,-.24+Math.sin(t*.9)*.16,.055*Math.sin(t*2));
      renderer.render(scene,camera);
      last=ms;
    }
    if(!still.matches) frame=requestAnimationFrame(animate);
  }
  function refresh(){
    cancelAnimationFrame(frame);
    if(onscreen && !document.hidden) frame=requestAnimationFrame(animate);
  }
  new IntersectionObserver(([entry])=>{onscreen=entry.isIntersecting;refresh();}).observe(pilot);
  document.addEventListener('visibilitychange',refresh);
  still.addEventListener('change',refresh);
}
