// A layered, animated postcard. City names and SVG attributes come only from
// local artwork constants. Each instance owns its gradients and patterns.
const row=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('');
const at=(x,y,k,art)=>`<g transform="translate(${x} ${y}) scale(${k})">${art}</g>`;
const rect=(x,y,w,h,c,r=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
const circle=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const path=(d,c)=>`<path d="${d}" fill="${c}"/>`;
const stroke=(d,c,w=3)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const text=(x,y,s,txt,c)=>`<text x="${x}" y="${y}" text-anchor="middle" fill="${c}" font-family="system-ui,sans-serif" font-size="${s}" font-weight="900">${txt}</text>`;
const red='#ee4432',ruby='#ae2333',gold='#ffd069',white='#fff6dd',ink='#09283d',mint='#6ee0ce';
const lamp=(x,y,r)=>circle(x,y,r*6,'url(#v-glow)')+circle(x,y,r,'#fff6ae');
const glint=(x,y,k)=>at(x,y,k,path('M0 -12 Q1 -1 9 0 Q1 1 0 12 Q-1 1 -9 0 Q-1 -1 0 -12',white));
const shadow=(x,y,r)=>`<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r*.16}" fill="#071a38" opacity=".48"/>`;
const lights=(length,drop)=>stroke(`M0 0 Q${length/2} ${drop*2} ${length} 0`,ink,3)+row(10,i=>{
  const t=(i+.5)/10, y=4+4*drop*t*(1-t);
  return i%3===1?circle(length*t,y,5,i%2?mint:'#ff7360'):lamp(length*t,y,4);
});
const parcel=(x,y,s,c)=>at(x,y,s,shadow(0,0,41)+rect(-32,-46,64,46,c,3)+rect(-32,-42,64,11,'#17223c44')+
  rect(-35,-53,70,14,c,3)+rect(-5,-53,11,53,gold)+stroke('M0 -52 Q-30 -58 -19 -68 Q-11 -76 0 -52 Q10 -77 20 -67 Q28 -55 0 -52',gold,5));
const fir=(x,y,s)=>at(x,y,s,rect(-8,-50,16,50,'#884343')+row(3,i=>at(0,-i*32,1-.21*i,
  path('M-58 -16 L0 -98 58 -16 Q0 5 -58 -16','#064443')+path('M-58 -16 L0 -98 34 -49 Q16 -28 -58 -16','#118670')+
  stroke('M-39 -40 Q1 -8 39 -40',gold,2)+row(5,j=>circle(j*19-38,-39+15*Math.sin(j*Math.PI/4),5,j%2?red:white))))+
  path('M0 -151 6 -137 21 -136 10 -125 13 -110 0 -117 -14 -110 -10 -125 -21 -136 -6 -137',gold)+lamp(0,-130,5));

function santa(){
  const sack=path('M-69 -97 Q-122 -92 -123 -41 Q-120 -6 -58 -17 L-32 -72 -54 -100 -46 -120 -79 -125Z','#9b243c')+
    stroke('M-69 -99 L-55 -99',gold,8)+glint(-97,-59,.8)+glint(-85,-73,.4);
  const boots=row(2,i=>at(i*45-26,0,1,rect(-11,-40,26,38,ink,6)+rect(-11,-18,38,18,ink,8)+rect(-11,-6,38,6,'#061a2b',3)));
  const coat=rect(-50,-102,104,79,red,30)+rect(-53,-38,108,15,white,7)+rect(-50,-58,104,14,ink)+
    rect(1,-62,27,21,gold,4)+rect(7,-56,15,9,ink,2)+stroke('M-32 -97 -58 -72',ruby,25)+circle(-56,-74,14,mint)+
    stroke('M37 -87 69 -65',red,24)+circle(67,-66,15,white)+circle(76,-63,15,'#0f967a')+circle(72,-74,7,'#0f967a');
  const head=circle(0,-123,59,'#dbe9e1')+circle(-26,-96,26,white)+circle(34,-95,26,white)+circle(6,-92,30,white)+
    rect(-34,-158,86,51,'#ffba85',24)+circle(-38,-125,11,'#ffa579')+circle(-18,-118,8,'#f38563')+circle(43,-117,7,'#f38563')+
    row(2,i=>at(-6+39*i,-130,1,rect(-3,-4,7,11,ink,3)+stroke('M-6 -9 Q-1 -13 5 -10',white,5)))+
    circle(14,-101,10,'#722e35')+path('M13 -117 Q-1 -120 -20 -105 Q-8 -95 14 -107 Q28 -94 46 -104 Q29 -121 13 -117',white)+
    rect(3,-122,21,14,'#f38059',7)+path('M-54 -151 Q-33 -219 15 -200 Q41 -192 52 -151Z',red)+
    path('M-7 -199 Q-58 -217 -77 -163 L-45 -172Z',ruby)+circle(-77,-163,15,white)+rect(-57,-161,116,20,white,10);
  return shadow(-16,1,107)+boots+'<g class="v-bob">'+sack+coat+head+'</g>';
}

function cat(x,y,s,color){
  return at(x,y,s,shadow(0,0,39)+stroke('M-14 -10 Q-56 -13 -38 -47',color,10)+rect(-21,-50,42,50,color,19)+
    path('M-26 -50 -28 -84 -10 -71 10 -71 28 -84 26 -50',color)+rect(-27,-69,54,39,color,18)+
    row(2,i=>circle(23*i-12,-54,6,gold)+circle(23*i-12,-54,3,ink)+rect(20*i-16,-8,14,8,white,4))+
    path('M-5 -48 H5 L0 -43','#ffb8aa')+stroke('M-16 -29 H16',red,5)+circle(0,-26,5,gold));
}
const districts={
  'toa-payoh':['TOA PAYOH','#f59675'],'tampines':['TAMPINES','#77cbac'],yishun:['YISHUN','#ebaaa8'],
  woodlands:['WOODLANDS','#72bfc3'],chinatown:['CHINATOWN','#d46550'],'marina-bay':['MARINA BAY','#88bad7'],
  'kuala-lumpur':['SERI KL','#ec936f'],'petaling-jaya':['SS2 • PJ','#e9b563'],'george-town':['GEORGE TOWN','#92c5c1'],
  'johor-bahru':['JB','#8bb0db'],melaka:['MELAKA','#da7257'],kuching:['KUCHING','#84c699']
};

function skyline(sg,city){
  const tower=rect(-2,-177,4,51,white)+row(7,i=>rect(-7-2*i,-142+i*10,14+4*i,10,'url(#v-bars)'))+
    rect(-21,-72,42,170,'url(#v-bars)')+lamp(0,-177,3);
  const kl=at(74,207,1,tower)+at(139,207,1,tower)+rect(94,163,25,9,'#9cd6df')+
    path('M206 298 217 131 226 131 239 298','#8bafd0')+rect(219,66,5,68,white)+lamp(222,66,3)+
    path('M189 116 H253 L235 145 H207',gold)+rect(185,112,72,10,'#ff6743',4)+rect(182,113,78,3,white);
  const bay=row(3,i=>rect(23+i*47,124,36,170,'url(#v-bars)')+rect(25+i*47,124,4,170,'#b1d8e3'))+
    path('M3 109 Q77 101 171 105 Q166 124 144 124 H31 Q12 122 3 109',gold)+stroke('M6 110 Q73 101 170 106',white,5)+
    stroke('M190 283 230 160 270 283','#92b7be',6)+circle(230,160,56,'#8cd9de')+circle(230,160,53,'#275979')+
    row(24,i=>`<g transform="translate(230,160) rotate(${i*15})">${stroke('M0 0 V-54','#82afc0',1)+rect(-4,-58,8,6,i%2?gold:mint,2)}</g>`)+lamp(230,160,6);
  const far=row(25,i=>{
    const y=171+(i*37)%77;
    return rect(i*35,y,34,180,'#225578')+row(5,j=>rect(i*35+6,y+8+j*12,22,4,(i+j)%4?'#417497':gold));
  });
  const straits=['melaka','george-town','chinatown'].includes(city);
  const houses=straits?row(4,i=>at(-15+i*85,245,1,rect(0,0,85,80,['#ed7758','#74c6bd','#ffba71','#f6989b'][i])+
    path('M-4 0 11 -24 H74 L89 0','#ab3241')+rect(-3,-4,91,6,white)+row(3,j=>rect(8+j*24,11,18,30,ink,8)+rect(11+j*24,18,12,17,gold)))):'';
  const bridge=stroke('M-5 181 H342','#a7d6d9',8)+row(2,i=>at(40+144*i,0,1,
    stroke('M0 188 V92 M13 188 V92','#bbe1df',6)+row(5,j=>stroke(`M0 101 L${-16-j*13} 177 M13 101 L${29+j*13} 177`,gold,1.5))+lamp(6,89,3)));
  const riverside=rect(0,206,335,110,'#32778a')+row(19,i=>rect(i*97%287,220+i*7%80,18+(i%3)*10,3,i%4?'#519cac':gold));
  const hills=path('M0 202V128 Q68 85 144 151 Q210 119 330 203','#16616b');
  let local=sg?bay:kl;
  if(city==='george-town')local=hills+riverside+bridge;
  if(city==='melaka')local=riverside+at(86,199,1,rect(-19,-63,38,63,'#e4674a')+path('M-26 -63 0 -108 26 -63',ruby)+circle(0,-41,13,white)+stroke('M0 -51 V-41 L8 -37',ink));
  if(city==='kuching')local=hills+riverside+at(119,206,1,rect(-59,-51,118,51,'#cf7159')+row(3,i=>at(0,-i*21,1-i*.23,path('M-83 -48 0 -113 83 -48Z',gold)+stroke('M-83 -48 H83',white,4))));
  if(city==='johor-bahru')local=riverside+bridge+rect(175,69,49,110,'url(#v-bars)')+path('M175 69 212 33 224 69',mint);
  return far+local+houses;
}

function rail(sg,train,step){
  const scale=train?1:.54;
  const car=rect(0,0,220,98,white,15)+rect(0,10,220,46,sg?'#132a41':'#1768ac',7)+
    row(5,j=>rect(12+41*j,16,32,31,j%2?'#ffbe7b':'#ffe391',5))+
    rect(0,61,220,9,red)+rect(85,12,50,83,'#baceda',3)+rect(109,12,3,83,ink)+
    row(2,j=>rect(89+j*24,20,17,28,ink,3))+text(43,88,16,sg?'MRT':'LRT',ink);
  const cars=row(5,i=>at(i*226,0,1,car));
  return rect(0,train?316:293,800,21,ink)+at(train?-40-step*18:0,train?216:240,scale,
    train?cars:`<g class="v-local">${cars+at(1130,0,1,cars)}</g>`);
}

function block(name,color,route,step){
  const lift=route==='lift';
  const front=rect(0,38,277,309,color)+rect(-14,28,291,16,white)+
    row(3,i=>at(0,60+i*90,1,row(4,j=>rect(16+j*64,0,48,60,ink,3)+
      rect(19+j*64,3,42,54,(j+i)%3?'url(#v-window)':'#294c65')+
      rect(38+j*64,1,3,58,ink)+rect(16+j*64,20,48,3,ink))+
      rect(-10,62,288,13,white)+rect(-4,75,280,5,'#31254644')));
  const doors=rect(37,106,196,229,ink,6)+rect(46,116,178,209,'#35607c')+
    row(2,j=>rect(47+j*89,118,86,202,'#88a6bb')+path(`M${47+j*89} 185 l86 -43 v60 l-86 43Z`,'#b6c7ce'))+
    rect(100,59,70,39,ink,6)+text(135,87,25,'▼ 8',gold)+rect(239,181,28,64,ink,6)+
    circle(253,198,7,mint)+lamp(253,225,7)+fir(35,334,.96);
  const washing=at(-49,98+(step%3)*23,1,stroke('M-190 5 Q-24 85 185 15',ink,4)+
    row(4,i=>at(-149+93*i,20+Math.sin(i)*18,1,
      (i%2?path('M-29 0 H30 L38 76 H9 L0 27 -6 76 H-36Z','#305ba0'):
        path('M-15 0 Q0 21 15 0 L44 18 32 41 22 34 V72 H-22 V34 L-32 41 -44 18Z',i?red:mint))+
      rect(-16,-6,6,14,gold,2)+rect(12,-6,6,14,gold,2))));
  return at(532,0,1,front+(lift?doors:route==='pole'?washing:'')+rect(17,7,228,40,ink,7)+
    text(131,35,23,name,white)+at(0,45,1,lights(264,lift?3:23)));
}

const umbrella=stroke('M0 -274 V-51 Q1 -33 -14 -44','#fbc572',6)+
  path('M-118 -204 Q-100 -274 0 -269 Q100 -274 118 -204 Q78 -229 51 -204 Q0 -229 -51 -204 Q-79 -229 -118 -204',red)+
  path('M-51 -204 Q-43 -262 0 -269 Q43 -262 51 -204 Q0 -229 -51 -204',white)+circle(0,-272,6,gold);
function action(route,step,sg){
  const x=264+step*27;
  const floor=rect(0,321,800,79,'#246271')+rect(0,318,800,8,'#9cb9ae')+
    row(8,i=>stroke(`M${i*115} 327 l${(i-3)*20} 75`,'#205265',2))+rect(0,361,800,2,'#205265');
  if(route==='train')return floor+at(625,0,1,rect(-7,44,14,281,ink)+rect(-71,108,142,64,white,10)+rect(-65,114,130,52,sg?red:'#1864a0',7)+text(0,151,34,sg?'MRT':'LRT',white))+
    at(x,359,1,santa())+parcel(x+81,374,.95,'#10927c');
  if(route==='pole')return floor+stroke('M144 328 L504 46',white,11)+stroke('M144 332 L504 50','#8bc7d4',4)+
    at(316-19*step,229+19*step,.86,santa())+parcel(502,362,.95,red);
  return floor+at(x,361,1,(route==='rain'?at(77,-11,1,umbrella):'')+santa())+parcel(x+88,371,.87,'#069883')+
    (route==='cats'?cat(568,373,1.2,'#fb9e50')+cat(688,362,1,ink)+cat(628,393,.87,'#ded6bc'):
      route==='rain'?row(5,i=>`<ellipse cx="${100+i*177}" cy="${348+i%2*34}" rx="43" ry="5" fill="none" stroke="#70cbd1" stroke-width="2"/>`):
      parcel(744,373,.9,red));
}
const defs=`<defs>
<linearGradient id="v-sky" x2="0" y2="1"><stop stop-color="#0c2149"/><stop offset=".53" stop-color="#216288"/><stop offset="1" stop-color="#ff9762"/></linearGradient>
<linearGradient id="v-window" x2="0" y2="1"><stop stop-color="#ffac5d"/><stop offset="1" stop-color="#fff1a6"/></linearGradient>
<radialGradient id="v-glow"><stop stop-color="#ffcf64" stop-opacity=".78"/><stop offset="1" stop-color="#ffb858" stop-opacity="0"/></radialGradient>
<pattern id="v-bars" width="44" height="8" patternUnits="userSpaceOnUse"><rect width="44" height="8" fill="#32608a"/><rect width="44" height="3" fill="#9fe7fd"/></pattern>
</defs>
<style>
@keyframes vBob{to{transform:translateY(-4px)}}
@keyframes vTrain{to{transform:translateX(-1130px)}}
@keyframes vDrip{to{transform:translate(-28px,72px)}}
@keyframes vGleam{to{opacity:.26}}
@media (prefers-reduced-motion:no-preference){
.v-bob{animation:vBob .92s ease-in-out infinite alternate}
.v-local{animation:vTrain 9s linear infinite}
.v-drip{animation:vDrip .4s linear infinite}
.v-gleam{animation:vGleam 1.4s ease-in-out infinite alternate}
}
</style>`;
let serial=0;
export function scene({region,route='lift',step=0,city}){
  const sg=region==='sg';
  const [name,color]=districts[Object.hasOwn(districts,city)?city:sg?'toa-payoh':'kuala-lumpur'];
  const beat=Math.max(0,Math.min(5,Math.trunc(step)||0));
  const train=route==='train';
  const localRail=sg||!['melaka','kuching','george-town','johor-bahru'].includes(city);
  const sky=rect(0,0,800,400,'url(#v-sky)')+circle(422,94,114,'url(#v-glow)')+circle(422,94,43,'#ffe6a1')+
    '<g class="v-gleam">'+row(43,i=>circle(i*109%550,i*i*113%197,1+i%2,white))+glint(315,68,.8)+glint(173,47,.5)+glint(485,129,.52)+'</g>';
  const rain=route==='rain'?'<g class="v-drip" opacity=".42">'+row(7,i=>at(-i*28,i*72-72,1,
    row(18,j=>stroke(`M${j*61} ${j*19%69} l-9 23`,'#b6e7f1',2))))+'</g>':'';
  const art=defs+sky+skyline(sg,city)+(train||(localRail&&city!=='chinatown')?rail(sg,train,beat):'')+(train?'':block(name,color,route,beat))+
    at(0,-6,1,lights(244,32))+at(244,-6,1,lights(291,44))+(train?at(535,-6,1,lights(265,31)):'')+
    action(route,beat,sg)+fir(51,383,1.31)+parcel(56,398,.7,red)+parcel(117,390,.56,'#0da28b')+rain;
  const prefix='vc'+(++serial)+'-';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 400" aria-hidden="true" style="display:block;width:100%;height:auto">${art.replaceAll('id="v-','id="'+prefix).replaceAll('#v-','#'+prefix)}</svg>`;
}
