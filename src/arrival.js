import { HOME_STOP, STOPS, schedule } from './tracker.js';

// Approximate city centres for the fictional delivery route. Never send a player's location to a server.
export const places = [
  ['Toa Payoh',1.333,103.849],
  ['Changi',1.36,103.99],['Tampines',1.353,103.945],['Bedok',1.324,103.93],
  ['East Coast',1.302,103.91],['Marina Bay',1.283,103.86],['Woodlands',1.436,103.786],
  ['Jurong East',1.333,103.742],['Yishun',1.43,103.835],['Punggol',1.405,103.902],
  ['Queenstown',1.294,103.806],['Bishan',1.35,103.848],['Bukit Batok',1.349,103.749]
];

const routeCities = places.filter(([name])=>STOPS.some(([city])=>city===name));
export const hubs = [
  ...routeCities,
  ['Kota Kinabalu',5.98,116.07],['Miri',4.4,113.99],['Kuching',1.55,110.35],
  [HOME_STOP,1.333,103.849],['Bangkok',13.75,100.5],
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
  if(stop && stop.distance<=600) {
    const hub=schedule(year).find(s=>s.name===stop.name);
    if(hub) return hub.at+Math.round(stop.distance/60)*60000;
  }
  return new Date(year,11,25,0,0,0).getTime();
}

export function areaFor(coords) {
  const {latitude,longitude}=coords;
  let area, min=100;
  for(const [name,x,y] of places) {
    const distance=km(latitude,longitude,x,y);
    if(distance<min) {min=distance;area=name;}
  }
  const stop=nearestStop(coords);
  // Don't label visitors in nearby countries as residents of a Singaporean city.
  return {...stop,area:min<5 && min<=stop.distance+1 ? area : null};
}
