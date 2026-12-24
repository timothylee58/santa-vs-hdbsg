import { tr } from './language.js';
import { sleighMarker } from './sleigh.js';
import { STOPS } from './tracker.js';
import { earthRenderer } from './earth.js';
import { unit, along, distanceKm, KL, routePoints, klIndex } from './flight.js';

const rad=Math.PI/180;
const clamp=(v,low,high)=>Math.min(high,Math.max(low,v));
const wrap=v=>((v+180)%360+360)%360-180;
const legs=routePoints.slice(1).map((end,i)=>{
  const start=routePoints[i];
  const steps=Math.max(10,Math.ceil(distanceKm(start,end)/95));
  return Array.from({length:steps+1},(_,j)=>unit(along(start,end,j/steps)));
});

export function mountGlobe(root) {
  const $=id=>document.getElementById(id);
  const render=earthRenderer($('world'));
  const overlay=$('paths'), g=overlay.getContext('2d');
  const pilot=$('pilot');
  const modes=[...root.parentElement.querySelectorAll('[data-focus]')];
  const prefersStill=matchMedia('(prefers-reduced-motion: reduce)');
  sleighMarker(pilot,prefersStill);
  let width,height,ratio,radius;
  let flight,target,place,active='santa',visible=false,frame=0;
  let lon=126,lat=18,zoom=1,dirty=true,moving=null;
  const cssRadius=()=>Math.min(width*.445,height*.447)*zoom;

  // Earth coordinates are rotated by exactly the same angles as the WebGL sphere.
  function draw() {
    frame=0;
    if(!visible || !flight || !width || document.hidden) return;
    if(moving) {
      const t=clamp((performance.now()-moving.start)/660,0,1);
      const k=t*t*(3-2*t);
      lon=moving.x+moving.dx*k;
      lat=moving.y+moving.dy*k;
      zoom=moving.z+moving.dz*k;
      dirty=true;
      if(t===1) moving=null;
    }
    radius=cssRadius();
    if(dirty) {
      render(width,height,radius,ratio,lon,lat);
      dirty=false;
    }
    const cx=width/2,cy=height/2;
    const c=Math.cos(lon*rad),s=Math.sin(lon*rad),u=Math.cos(lat*rad),v=Math.sin(lat*rad);
    function project([x,y,z]) {
      const far=x*s+z*c;
      return [cx+radius*(x*c-z*s),cy-radius*(u*y-v*far),v*y+u*far];
    }
    g.clearRect(0,0,width,height);
    g.save();
    g.beginPath();
    g.arc(cx,cy,radius,0,2*Math.PI);
    const shadow=g.createRadialGradient(cx-radius*.32,cy-radius*.41,radius*.1,cx,cy,radius);
    shadow.addColorStop(0,'rgba(169,254,248,.21)');
    shadow.addColorStop(.55,'rgba(1,41,66,.02)');
    shadow.addColorStop(.93,'rgba(3,21,53,.57)');
    shadow.addColorStop(1,'rgba(78,200,242,.55)');
    g.fillStyle=shadow;
    g.fill();
    g.strokeStyle='#7edbff';
    g.shadowColor='#45bdff';
    g.shadowBlur=14;
    g.lineWidth=1.4;
    g.stroke();
    g.restore();

    function trace(points,color,lineWidth,dash=[]) {
      g.beginPath();
      let pen=false;
      for(const p of points) {
        const [x,y,z]=project(p);
        if(z<0){pen=false;continue;}
        if(pen) g.lineTo(x,y); else g.moveTo(x,y);
        pen=true;
      }
      g.lineWidth=lineWidth;
      g.strokeStyle=color;
      g.setLineDash(dash);
      g.stroke();
      g.setLineDash([]);
    }
    g.lineCap='round';
    const marker=unit(flight.point);
    for(let i=0;i<legs.length;i++) {
      const leg=legs[i];
      const future=i>=flight.index;
      const malaysia=i<klIndex;
      trace(leg,malaysia?'#ffcf60':'#99c6e3',malaysia?2:1.3,future?[4,5]:[]);
      if(i===flight.index && flight.phase==='flying'){
        const n=Math.floor((leg.length-1)*flight.fraction);
        trace([...leg.slice(0,n+1),marker],'#ffecab',3.2);
        // Glow along the travelled arc as well as the stars coming off the runners.
        g.save();
        g.shadowColor='#ffbf43';
        g.shadowBlur=9;
        const tail=leg.slice(Math.max(0,n-20),n+1);
        trace([...tail,marker],'#fff9dc',2.6);
        tail.forEach((p,j)=>{
          const [x,y,z]=project(p);
          if(z<0 || j%3) return;
          const size=1+j/tail.length*3;
          g.fillStyle='#ffe775';
          g.fillRect(x-size,y-1,2*size,2);
          g.fillRect(x-1,y-size,2,2*size);
        });
        g.restore();
      }
    }
    if(target!==KL) {
      const link=Array.from({length:81},(_,i)=>unit(along(flight.point,target,i/80)));
      trace(link,'#83ffdc',1.7,[2,5]);
    }
    function dot(x,y,r,color,border='#082c47') {
      g.beginPath();g.arc(x,y,r,0,Math.PI*2);
      g.fillStyle=color;g.fill();
      g.lineWidth=1.3;g.strokeStyle=border;g.stroke();
    }
    routePoints.forEach((coord,i)=>{
      const [x,y,z]=project(unit(coord));
      if(z>.01) dot(x,y,3.5,i<=klIndex?'#ffda71':'#c2deea');
    });
    const [sx,sy,sz]=project(marker);
    pilot.hidden=sz<0 || sx<0 || sx>width || sy<0 || sy>height;
    if(!pilot.hidden) {
      // Keep the exact point visible even when the sleigh nears the limb.
      const leg=legs[flight.index];
      const next=leg && project(leg[Math.min(leg.length-1,Math.floor(flight.fraction*(leg.length-1))+1)]);
      const sign=next && next[0]<sx ? -1 : 1;
      const w=pilot.offsetWidth, h=pilot.offsetHeight;
      const x=clamp(sx,w*.5+3,width-w*.5-3);
      const y=clamp(sy-h*.5,h*.5,height-h*.5);
      pilot.style.transform='translate(-50%,-50%) scaleX('+sign+')';
      pilot.style.left=x+'px';
      pilot.style.top=y+'px';
      g.beginPath();g.moveTo(x,y);g.lineTo(sx,sy);
      g.lineWidth=1.7;g.strokeStyle='#ffed94';g.stroke();
      dot(sx,sy,4,'#fff9ce','#ffb525');
    }
    const [tx,ty,tz]=project(unit(target));
    const [kx,ky,kz]=project(unit(KL));
    const near=Math.hypot(tx-kx,ty-ky)<68 && tz>0 && kz>0;
    function pin(x,y,z,title,colour,below) {
      if(z<0 || x<0 || y<0 || x>width || y>height) return;
      dot(x,y,6,colour,'#fff7dd');
      g.font='800 12px "Plus Jakarta Sans",sans-serif';
      const w=g.measureText(title).width+20;
      const left=clamp(x-w/2,4,width-w-4);
      const top=clamp(y+(below?15:-42),2,height-30);
      g.beginPath();g.moveTo(x,y);g.lineTo(x,top+13);
      g.strokeStyle=colour;g.stroke();
      g.fillStyle='#071f35';
      g.beginPath();g.roundRect(left,top,w,26,7);g.fill();
      g.fillStyle='#fff9e9';g.fillText(title,left+10,top+17);
    }
    const next=flight.index+1;
    if(next<routePoints.length && next!==klIndex && next!==routePoints.length-1) {
      const [nx,ny,nz]=project(unit(routePoints[next]));
      const clear=(x,y,z)=>z<0 || Math.abs(nx-x)>105 || Math.abs(ny-y)>76;
      if(ny>44 && nz>.14 && clear(sx,sy,sz) && clear(kx,ky,kz) && clear(tx,ty,tz)){
        pin(nx,ny,nz,tr(STOPS[next][0]),'#ffcb54',false);
      }
    }
    if(active!=='you' || !near) pin(kx,ky,kz,tr('Kuala Lumpur'),'#ff4b39',true);
    if(target!==KL && (active==='you'|| !near)) pin(tx,ty,tz,place,'#29e0b7',true);
    if(moving) request();
  }

  function request(){
    if(!frame && visible && !document.hidden) frame=requestAnimationFrame(draw);
  }
  function resize(){
    width=root.clientWidth;height=root.clientHeight;ratio=Math.min(devicePixelRatio,2);
    overlay.width=Math.round(width*ratio);overlay.height=Math.round(height*ratio);
    g.setTransform(ratio,0,0,ratio,0,0);
    dirty=true;
    request();
  }
  function mode(name) {
    active=name;
    for(const button of modes) button.setAttribute('aria-pressed',String(button.dataset.focus===name));
  }
  function focus(name,instant=false){
    mode(name);
    let center=name==='malaysia' ? [105,4] : target;
    let scale=name==='malaysia'?3.45:4;
    if(name==='santa'){
      // Frame the sleigh and KL together on the inbound journey.
      center=flight.index<klIndex && distanceKm(flight.point,KL)<15500
        ? along(flight.point,KL,.47) : flight.point;
      // Keep the Pacific route visible as Santa leaves the North Pole.
      if(flight.index===0) center=along([146,40],center,flight.fraction);
      scale=1;
    }
    if(name==='you'){
      // Fit both ends of the distance line, zooming in as Santa approaches.
      const angle=distanceKm(target,flight.point)/6371;
      if(angle<2.15) {
        center=along(target,flight.point,.5);
        scale=clamp(.69/Math.sin(angle/2),1,4);
      } else scale=1;
    }
    const [x,y]=center;
    if(instant && x===lon && y===lat && scale===zoom && !moving) return request();
    if(instant || prefersStill.matches){
      moving=null;
      lon=x;lat=y;zoom=scale;dirty=true;
    } else {
      moving={x:lon,y:lat,z:zoom,dx:wrap(x-lon),dy:y-lat,dz:scale-zoom,start:performance.now()};
    }
    request();
  }
  function adjust(dx,dy,factor=1){
    moving=null;mode(null);
    lon=wrap(lon+dx);
    lat=clamp(lat+dy,-90,90);
    zoom=clamp(zoom*factor,.82,7);
    dirty=true;request();
  }
  modes.forEach(b=>b.addEventListener('click',()=>focus(b.dataset.focus)));
  $('zoomIn').onclick=()=>adjust(0,0,1.42);
  $('zoomOut').onclick=()=>adjust(0,0,1/1.42);
  root.addEventListener('keydown',e=>{
    if(e.target!==root) return;
    const actions={ArrowLeft:[-12,0],ArrowRight:[12,0],ArrowUp:[0,10],ArrowDown:[0,-10],'+':[0,0,1.4],'=':[0,0,1.4],'-':[0,0,1/1.4]};
    if(e.key==='Home'){focus('santa');e.preventDefault();}
    if(Object.hasOwn(actions,e.key)){e.preventDefault();adjust(...actions[e.key]);}
  });
  let drag;
  root.addEventListener('pointerdown',e=>{
    if(e.target.closest('button')||!e.isPrimary||e.button!==0) return;
    root.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY};
  });
  root.addEventListener('pointermove',e=>{
    if(!drag||drag.id!==e.pointerId) return;
    const speed=68/cssRadius();
    adjust((drag.x-e.clientX)*speed,(e.clientY-drag.y)*speed);
    drag.x=e.clientX;drag.y=e.clientY;
  });
  root.addEventListener('lostpointercapture',()=>{drag=null;});
  new ResizeObserver(resize).observe(root);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;request();}).observe(root);
  document.addEventListener('visibilitychange',request);
  resize();
  $('globeLoading').hidden=true;
  return {
    update(next,destination,changed,title) {
      const first=!flight;
      flight=next;
      target=destination;
      place=title;
      modes[2].hidden=target===KL;
      if(first || changed) focus(target===KL?'santa':'you',first);
      else if((active==='santa'||active==='you') && !moving) focus(active,true);
      else request();
    }
  };
}
