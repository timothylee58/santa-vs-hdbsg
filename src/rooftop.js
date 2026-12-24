import { MathUtils, Vector3 } from 'three';
const ease=(s,a,b)=>MathUtils.smoothstep(s,a,b);
const mix=MathUtils.lerp;

// Seconds from touchdown. Positions use the sleigh frame, facing local +X.
// The roof is at -.852, the near runner is at z=-.46.
export function rooftop(s){
  const stand=ease(s,1,1.85), step=ease(s,1.65,3.25);
  const turn=ease(s,3,4.3), reach=ease(s,3.55,4.48);
  const hoist=ease(s,4.55,6.15), walk=ease(s,6.25,9.65);
  const button=ease(s,9.5,10.1)*(1-ease(s,10.35,10.8));
  const stride=walk*Math.PI*6;
  const jump=Math.sin(step*Math.PI);
  const bounce=.076*Math.abs(Math.sin(stride));
  const lean=reach*(1-hoist);
  const hips=new Vector3(-2.29-.38*turn-3.12*walk,
    .46+.38*stand-.77*step+.52*jump+bounce-.12*lean,
    -1.52*step+.2*walk);
  const yaw=1.57*ease(s,1,2.2)+2.43*turn-.86*hoist;
  const bag=new Vector3(mix(-3.42,hips.x+.91,hoist),
    mix(.55,hips.y+.51,hoist)+.93*Math.sin(hoist*Math.PI),
    mix(0,hips.z-.13,hoist)+.45*Math.sin(hoist*Math.PI));
  return {hips,yaw,bag,step,stand,button,stride,jump,reach,hoist,lean,walk};
}

export function roofCamera(s,eye,aim){
  const close=ease(s,0,2.85), pan=ease(s,5.4,9.85);
  // Drift past his shoulder so the pickup is visible behind the sleigh.
  const arc=ease(s,2.05,4.6)*(1-ease(s,4.8,7.9));
  eye.lerp(new Vector3(2.6+.65*pan+3.18*arc,14.42-.43*pan+.46*arc,5.25-.66*pan-.85*arc),close);
  aim.lerp(new Vector3(3.34+2.42*pan,12.92+.09*pan,.22+.16*pan),close);
}
