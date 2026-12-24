// Natural Earth shorelines for the Malaysia approach. Exported only at build time.
import {feature} from 'topojson-client';
import detail from 'world-atlas/countries-10m.json' with {type:'json'};
import region from 'world-atlas/countries-50m.json' with {type:'json'};
const features=[];
for(const atlas of [detail,region]){
  const local=atlas===detail;
  for(const c of feature(atlas,atlas.objects.countries).features){
    const name=c.properties.name;
    if(local!==['Malaysia','Singapore','Brunei'].includes(name)) continue;
    const polygons=c.geometry.type==='MultiPolygon'?c.geometry.coordinates:[c.geometry.coordinates];
    const rings=polygons.filter(([ring])=>ring.some(([x,y])=>x>91&&x<131&&y>-8&&y<22));
    if(!rings.length) continue;
    features.push({type:'Feature',properties:{name},geometry:{type:'MultiPolygon',coordinates:rings}});
  }
}
export const coast=JSON.stringify(features,(_,n)=>typeof n==='number'?+n.toFixed(3):n);
