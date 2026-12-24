import * as THREE from 'three';
import { geoPath, geoOrthographic, geoEquirectangular, geoGraticule10 } from 'd3-geo';
import { feature } from 'topojson-client';
import atlas from 'world-atlas/countries-110m.json';

// Natural Earth coastlines packaged with the game. No map service or location requests.
const countries = feature(atlas,atlas.objects.countries);
const malaysia = countries.features.find(c=>c.properties.name==='Malaysia');
const grid = geoGraticule10();
function paint(g,projection,scale) {
  const path=geoPath(projection,g);
  function shape(data,fill,edge,width) {
    g.beginPath();
    path(data);
    if(fill) {g.fillStyle=fill; g.fill();}
    if(edge) {g.strokeStyle=edge;g.lineWidth=width*scale;g.stroke();}
  }
  shape({type:'Sphere'},'#105784');
  shape(countries,'#21887c','#53b89c',.55);
  shape(malaysia,'#ffcb54','#ffedb6',.95);
  shape(grid,null,'rgba(191,238,255,.14)',.55);
}

function texture() {
  const c=document.createElement('canvas');
  c.width=2048; c.height=1024;
  paint(c.getContext('2d'),geoEquirectangular().translate([1024,512]).scale(1024/Math.PI),1.5);
  const map=new THREE.CanvasTexture(c);
  map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=THREE.RepeatWrapping;
  return map;
}

export function earthRenderer(canvas) {
  const context=canvas.getContext('webgl2',{alpha:true,antialias:true});
  if(!context) {
    // Keep the same spherical rotation and marker projection without WebGL.
    const ctx=canvas.getContext('2d');
    const projection=geoOrthographic().precision(.4);
    return (w,h,r,dpr,lon,lat)=>{
      canvas.width=Math.round(w*dpr);
      canvas.height=Math.round(h*dpr);
      ctx.setTransform(dpr,0,0,dpr,0,0);
      paint(ctx,projection.translate([w/2,h/2]).scale(r).rotate([-lon,-lat]),1);
    };
  }
  const renderer=new THREE.WebGLRenderer({canvas,context,alpha:true,antialias:true});
  const camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,10);
  camera.position.z=4;
  const scene=new THREE.Scene();
  const globe=new THREE.Mesh(new THREE.SphereGeometry(1,128,96),new THREE.MeshBasicMaterial({map:texture()}));
  scene.add(globe);
  let lastSize='';
  return (w,h,r,dpr,lon,lat)=>{
    const key=[w,h,dpr].join('/');
    if(key!==lastSize) {
      lastSize=key;
      renderer.setPixelRatio(dpr);
      renderer.setSize(w,h,false);
    }
    camera.right=w/(2*r);
    camera.left=-camera.right;
    camera.top=h/(2*r);
    camera.bottom=-camera.top;
    camera.updateProjectionMatrix();
    globe.rotation.set(lat*Math.PI/180,-(90+lon)*Math.PI/180,0,'XYZ');
    renderer.render(scene,camera);
  };
}

// The close-up uses the same orthographic camera as the sphere. Reproject
// coastlines instead of magnifying the low resolution world texture.
export function regionalMap(redraw) {
  let atlas,loading=false;
  const projection=geoOrthographic().precision(.45);
  return (g,w,h,r,lon,lat,zoom)=>{
    if(zoom<3 || lon<95 || lon>126 || lat< -6 || lat>18) return;
    if(!loading){
      loading=true;
      import('virtual:coast').then(m=>{atlas=m.default;redraw();})
        .catch(()=>{ /* The globe texture remains available offline. */ });
    }
    if(!atlas || zoom<5 || lon<99 || lon>121 || lat<0 || lat>12) return;
    const opacity=Math.min(1,(zoom-5)/2);
    const path=geoPath(projection.translate([w/2,h/2]).scale(r)
      .rotate([-lon,-lat]).clipExtent([[0,0],[w,h]]),g);
    g.save();
    g.globalAlpha=opacity;
    g.fillStyle='#0b365b';
    g.fillRect(0,0,w,h);
    for(const feature of atlas){
      const my=feature.properties.name==='Malaysia';
      g.beginPath();path(feature);
      g.fillStyle=my?'#17685e':'#154951';
      g.fill();
      g.strokeStyle=my?'#ffce6f':'#36848e';
      g.lineWidth=my?1.8:.85;
      g.stroke();
    }
    g.beginPath();
    const step=zoom>40?.25:zoom>15?1:2;
    for(let a=0;a<2;a++){
      const center=a?lat:lon;
      const range=Math.max(w,h)*36/r+step;
      for(let i=Math.floor((center-range)/step);i<=(center+range)/step;i++){
        const line=[-1,0,1].map(f=>a?[lon+range*f,i*step]:[i*step,lat+range*f]);
        path({type:'LineString',coordinates:line});
      }
    }
    g.strokeStyle='#9ee9e91a';g.lineWidth=.85;g.stroke();
    g.restore();
  };
}
