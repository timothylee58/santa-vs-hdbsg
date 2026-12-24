import * as THREE from 'three';
import { VIEW_ANGLE, scenery } from './city.js';
import { CHASE_SECONDS } from './flight.js';

export const ROOF_Y=11.9;
export const SLEIGH_SCALE=.78;
const touchdown=ROOF_Y+.852*SLEIGH_SCALE;
const up=new THREE.Vector3(0,1,0);
const cityPoint=([x,y,z])=>new THREE.Vector3(x,y,z).applyAxisAngle(up,VIEW_ANGLE).add(new THREE.Vector3(1.2,0,0));
// Two seconds per knot. The skyline has its own rotated origin. The last
// knots are estate coordinates and avoid the lift housing, wreath and sign.
const route=new THREE.CatmullRomCurve3([
  ...[[-47,19,-6],[-39,17,-15],[-30,15,-24],[-19,14.8,-30],
    [-5,16.4,-33],[8,17.8,-39],[18,19,-42],[26,20,-38],
    [29,20,-27],[24,18,-15]].map(cityPoint),
  new THREE.Vector3(12,15.7,-6.5),new THREE.Vector3(6.7,13.72,-1.25),
  new THREE.Vector3(1.45,touchdown,-.47)
]);
const ease=(t,a,b)=>THREE.MathUtils.smoothstep(t,a,b);
const limit=t=>THREE.MathUtils.clamp(t,0,1);
const progress=t=>{
  const brake=limit((t-20)/4);
  return limit((t+4*brake*brake*(1-brake))/CHASE_SECONDS);
};
export function chasePose(t) {
  const f=progress(t);
  const point=route.getPoint(f);
  // Clear the raised lift machinery before flaring above the roof.
  point.y+=.58*ease(t,20,22.1)*(1-ease(t,22.45,23.75));
  const heading=route.getTangent(f);
  const ahead=route.getTangent(progress(t+.55));
  const past=route.getTangent(progress(t-.55));
  const parked=ease(t,21.6,24);
  const rest=parked*(1-ease(t,28,29));
  const bank=THREE.MathUtils.clamp(past.cross(ahead).y*.54,-.32,.32)*(1-parked);
  const yaw=Math.atan2(-heading.z,heading.x);
  const pitch=Math.asin(heading.y)*(1-parked);
  const turn=yaw+Math.atan2(Math.sin(Math.PI-yaw),Math.cos(Math.PI-yaw))*parked;
  const orientation=new THREE.Euler(bank,turn,pitch,'YXZ');
  const forward=new THREE.Vector3(Math.cos(turn),0,-Math.sin(turn));
  const right=forward.clone().cross(up);
  const eye=point.clone().addScaledVector(forward,-8.5).addScaledVector(right,3.1*Math.cos(t*.31));
  eye.y+=3.2;
  // Crane around the runners to show the final contact and the skyline beyond.
  const swing=ease(t,19,24);
  eye.lerp(point.clone().add(new THREE.Vector3(2.1,4.1,9.1)),swing);
  const aim=point.clone().addScaledVector(forward,1.4*(1-swing));
  aim.y+=1.28-.96*swing;
  aim.addScaledVector(right,-1.65*ease(t,11.5,13.6)*(1-ease(t,14,15.6)));
  // Leave the camera on the roof as the team rises for the next delivery.
  point.y+=4*ease(t,28,31);
  point.x-=.86*Math.max(0,t-29)**2;
  return {point,orientation,eye,aim,bank,rest};
}

export function landmark(t){
  if(t<6.35) return 'Menara Berkembar Petronas';
  if(t<10.65) return 'Menara KL';
  if(t<14.15) return 'Merdeka 118';
  return 'Pangsapuri Seri KL';
}

// Extra night scenery for the rear-facing views beyond the normal game camera.
export function chaseSet(scene){
  const set=new THREE.Group();
  scene.add(set);
  const city=scenery(set,'Night streets');
  city.box(0x0a263a,0,-.04,0,235,.08,235);
  let seed=118;
  const random=()=> (seed=seed*16807%2147483647)/2147483647;
  for(let k=0;k<64;k++){
    const angle=2*Math.PI*k/64, r=64+random()*21;
    const x=Math.cos(angle)*r,z=Math.sin(angle)*r;
    const h=7+random()*18;
    city.box(0x102743,x,h/2,z,5,h,5);
    city.box(0x255279,x,h,z,3,.8,3);
    for(let y=1;y<h;y+=1.3){
      const tint=random()>.67?0xffcd7b:0x498db5;
      if(random()>.4) city.box(tint,x,y,z,5.05,.19,5.05);
    }
  }
  for(let x=-54;x<=54;x+=9){
    for(let z=-54;z<=45;z+=9){
      if(Math.abs(x)<20 && Math.abs(z)<17)continue;
      const h=1+random()*4.5;
      city.box(0x1e3d54,x,h/2,z,5,h,5);
      city.box(0x102a45,x,h+.15,z,3,.3,3);
      city.box(0x3f94ad,x,h*.7,z,5.04,.16,5.04);
      city.box(0xffce69,x+3.8,.05,z,.075,.08,7.7);
      city.box(0xe76c3c,x,.05,z+3.7,7.7,.08,.07);
    }
  }
  city.finish();
  const sky=new THREE.Mesh(new THREE.SphereGeometry(145,40,32),new THREE.ShaderMaterial({
    side:THREE.BackSide,depthWrite:false,
    vertexShader:'varying float altitude; void main(){altitude=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying float altitude;
      void main(){
        vec3 c=mix(vec3(.35,.13,.12),vec3(.023,.093,.22),smoothstep(-.15,.06,altitude));
        gl_FragColor=vec4(mix(c,vec3(.002,.009,.046),smoothstep(.035,.36,altitude)),1.);
        #include <colorspace_fragment>
      }`
  }));
  sky.renderOrder=-2;
  set.add(sky);
  const stars=[];
  for(let i=0;i<1300;i++){
    const a=random()*Math.PI*2,h=.04+random()*.72;
    stars.push(Math.cos(a)*100,h*100,Math.sin(a)*100);
  }
  const points=new THREE.BufferGeometry();
  points.setAttribute('position',new THREE.Float32BufferAttribute(stars,3));
  set.add(new THREE.Points(points,new THREE.PointsMaterial({color:0xffe2ae,size:.42,fog:false})));
  return set;
}
