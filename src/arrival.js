import { HOME_STOP, schedule } from './tracker.js';

// Approximate city centres for the fictional delivery route. Never send a player's location to a server.
export const hubs = [
  [HOME_STOP,3.14,101.69],['Singapore',1.29,103.85],['Bangkok',13.75,100.5],
  ['Manila',14.6,120.98],['Tokyo',35.68,139.69],['Auckland',-36.85,174.76],
  ['Sydney',-33.87,151.21],['Mumbai',19.08,72.88],['Dubai',25.2,55.27],
  ['Nairobi',-1.29,36.82],['Paris',48.86,2.35],['London',51.51,-.13],
  ['Rio de Janeiro',-22.91,-43.17],['New York',40.71,-74],['Los Angeles',34.05,-118.24],
  ['Honolulu',21.31,-157.86],['Kiritimati',1.87,-157.43]
];
const rad=Math.PI/180;
export function km(lat,lng,x,y){
  const a=Math.sin((lat-x)*rad/2)**2+Math.cos(lat*rad)*Math.cos(x*rad)*Math.sin((lng-y)*rad/2)**2;
  return 12742*Math.asin(Math.min(1,Math.sqrt(a)));
}

export function nearestStop({latitude,longitude}) {
  let best = null;
  for (const [name,lat,lon] of hubs) {
    const distance=km(latitude,longitude,lat,lon);
    if(!best || distance<best.distance) best={name,distance:Math.round(distance)};
  }
  return best;
}

// Within a stop's delivery area allow a minute per 60 km by sleigh.
// Elsewhere use the device's local Christmas midnight.
export function arrivalAt(year, stop) {
  if (stop?.east) {
    const manila = schedule(year).find(s=>s.name==='Manila');
    return manila.at+Math.min(11,Math.round(stop.distance/200))*60000;
  }
  if(stop && stop.distance<=600) {
    const hub=schedule(year).find(s=>s.name===stop.name);
    if(hub) return hub.at+Math.round(stop.distance/60)*60000;
  }
  return new Date(year,11,25,0,0,0).getTime();
}

export const places = [
  ['Kuala Lumpur',3.14,101.69],['Petaling Jaya',3.11,101.61],['Shah Alam',3.07,101.52],
  ['Putrajaya',2.93,101.69],['Seremban',2.73,101.94],['Melaka',2.19,102.25],
  ['Johor Bahru',1.49,103.74],['Ipoh',4.60,101.09],['George Town',5.41,100.33],
  ['Alor Setar',6.12,100.37],['Kangar',6.44,100.2],['Kuantan',3.81,103.33],
  ['Kuala Terengganu',5.33,103.14],['Kota Bharu',6.13,102.24],['Kuching',1.55,110.35],
  ['Miri',4.4,113.99],['Sibu',2.29,111.83],['Kota Kinabalu',5.98,116.07],
  ['Sandakan',5.84,118.12],['Tawau',4.25,117.89],['Labuan',5.28,115.24]
];

export function areaFor(coords) {
  const {latitude,longitude}=coords;
  let area, min=100;
  for(const [name,x,y] of places) {
    const distance=km(latitude,longitude,x,y);
    if(distance<min) {min=distance;area=name;}
  }
  // East Malaysia lies between the Manila and KL legs of Santa's route.
  if(area && longitude>108) {
    const distance=Math.round(km(latitude,longitude,14.6,120.98));
    return {name:'Manila',distance,area,east:true};
  }
  const stop=nearestStop(coords);
  // Don't label visitors in nearby countries as residents of a Malaysian city.
  return {...stop,area:min<22 && min<=stop.distance+1 ? area : null};
}
