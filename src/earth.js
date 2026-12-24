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
