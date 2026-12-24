import * as THREE from 'three';

// Local +X points towards the lead reindeer. Batch all the little painted parts
// by geometry, including the moving legs and the sparks behind the runners.
export function buildSleigh() {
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
  for(const [x,y,c] of [[-3.38,.51,0x00996b],[-3.06,.33,0x12afde]]){
    part(cart,'block',c,x,y,0,.248,.37,.39);
    part(cart,'block',gold,x,y,0,.06,.38,.41);
  }
  bead(cart,red,-2.29,.46,0,.62,.69,.52);
  bead(cart,snow,-2.18,1.07,0,.5,.51,.49);
  bead(cart,0xffad75,-2.04,1.13,.15,.43,.37,.38);
  bead(cart,snow,-1.94,.86,.2,.41,.33,.37);
  bead(cart,0xd86144,-1.69,1.12,.34,.114,.102,.108);
  bead(cart,boot,-1.89,1.24,.49,.053,.065,.05);
  part(cart,'hat',red,-2.34,1.78,0,.56,.95,.55,.37);
  bead(cart,snow,-2.21,1.41,0,.58,.155,.54,.09);
  bead(cart,snow,-2.56,2.15,0,.17,.17,.17);
  for(const z of [-.4,.4]){
    bead(cart,red,-1.98,.48,z,.43,.16,.17,-.19);
    bead(cart,snow,-1.66,.42,z,.1,.21,.18);
    bead(cart,0x07453e,-1.5,.44,z,.17,.16,.17);
    line(parts,gold,.025,[-1.53,.43,z],[-.6,.04,z],[.65,.37,z*.55],[1.63,.22,z*.6],[3.28,.57,z*.55]);
  }

  const team=[0,1].map(i=>{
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
  const glitter=Array.from({length:52},(_,i)=>part(parts,'star',[0xffce42,0xfffdda,0x86ffed][i%3],0,0,0,1,1,1));
  const meshes=Object.entries(batches).map(([kind,nodes])=>{
    const mesh=new THREE.InstancedMesh(shapes[kind],kind==='star'?light:paint,nodes.length);
    mesh.frustumCulled=false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    nodes.forEach(({color},i)=>mesh.setColorAt(i,new THREE.Color(color)));
    group.add(mesh);
    return {mesh,nodes};
  });
  function pose(t,rest=0) {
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
    parts.updateMatrixWorld();
    for(const {nodes,mesh} of meshes){
      nodes.forEach(({node},i)=>mesh.setMatrixAt(i,node.matrixWorld));
      mesh.instanceMatrix.needsUpdate=true;
    }
  }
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
