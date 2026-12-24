// Miniature theatre sets. The monitor and its viewfinder buttons share the
// same artwork through SVG <use>, with a single clock driving the entire set.
const row=(n,make)=>Array.from({length:n},(_,i)=>make(i)).join('');
const at=(x,y,k,art)=>`<g transform="translate(${x} ${y}) scale(${k})">${art}</g>`;
const rect=(x,y,w,h,c,r=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
const dot=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const path=(d,c)=>`<path d="${d}" fill="${c}"/>`;
const snow='#f7f4de',gold='#ffcb56',red='#db3735',ink='#152846',pine='#087561';
const bulb=(x,y,r)=>dot(x,y,6*r,'url(#lamp)')+dot(x,y,r,'#fff2a6');
const star=(x,y,r)=>at(x,y,r,`<path fill="#ffda69" d="M0-1 .25-.31 1 0 .25.3 0 1-.27.27-1 0-.25-.3Z"/>`);
const garland=row(33,i=>{
  const y=3+33*Math.abs(Math.sin(i/32*Math.PI*3));
  return dot(i*20,y,16,'#095546')+dot(i*20-6,y+5,10,pine)+(i%2?bulb(i*20,y+14,4):dot(i*20,y+13,6,red));
});
function parcel(x,y,k,c){
  return at(x,y,k,rect(-25,-38,50,38,c,3)+rect(-28,-43,56,11,c,3)+rect(-25,-32,50,4,'#431a3138')+
    rect(-4,-43,8,43,gold)+`<path d="M0 -43Q-23 -67 -18 -49Q-14 -43 0 -43Q22 -66 17 -49Q11 -43 0 -43" stroke="${gold}" stroke-width="5" fill="none"/>`);
}
function fir(x,y,k){
  return at(x,y,k,rect(-6,-42,12,42,ink)+row(3,i=>at(0,-i*35,1-i*.18,
    path('M-58 -8 0 -94 58 -8Q0 9 -58 -8','#075363')+path('M-51 -17 0 -94 51 -17 24 -28 0 -15 -21 -32','#bfdcee')+path('M-45 -27 0 -94 30 -47 0 -65 -12 -43',snow)))+
    row(8,i=>bulb(Math.sin(i*2.35)*(36-i*3),-15-i*13,2.4))+star(0,-131,13));
}
const night=rect(0,0,640,360,'url(#arctic)')+row(45,i=>dot(i*237%640,i*i*23%220,1+i%3*.35,'#fcf3d4'))+
  dot(456,101,94,'url(#lamp)')+dot(456,101,39,'#fff2bf');
const drifts=row(65,i=>dot(i*79%640,(i*137)%410,1+i%3*.76,'#fbfdffe0'));
const flurry=`<g class="flurry">${drifts}${at(0,-410,1,drifts)}</g>`;
const hills=path('M0 251 113 131 167 189 248 126 386 241 539 145 640 261V360H0','#567cac')+
  path('M0 241 108 154 83 197 120 184 167 203 247 138 213 196 262 177 387 252 543 162 490 248 640 237V360H0','#a8c9eb')+
  path('M0 268Q161 191 402 262L640 229V360H0','#dbeaf3');
function cabin(x,y,k){
  return at(x,y,k,rect(-54,-72,108,72,'#a0413e')+rect(22,-114,14,52,ink)+
    path('M-67 -68 0 -128 67 -68',ink)+path('M-72 -69 0 -134 72 -69 57 -65 0 -111 -58 -63',snow)+
    row(3,i=>rect(-43+31*i,-54,23,32,gold,3)+rect(-33+31*i,-54,3,32,'#ae4837')+rect(-43+31*i,-41,23,3,'#ae4837')+dot(-32+31*i,-39,36,'url(#lamp)'))+bulb(0,-86,6));
}
function elf(x,y,k,coat,skin){
  return at(x,y,k,`<g class="helper">`+rect(-38,-84,76,88,coat,30)+rect(-39,-40,78,11,ink)+rect(-10,-43,20,17,gold,2)+
    dot(-42,-118,12,skin)+dot(42,-118,12,skin)+dot(0,-117,45,skin)+
    path('M-44 -134 Q-7 -234 64 -173Q22 -181 44 -134',coat)+dot(61,-175,10,gold)+rect(-50,-148,100,19,snow,9)+
    row(2,i=>dot(34*i-17,-116,4,ink)+dot(56*i-28,-101,7,'#e67c62'))+
    '<path d="M-8 -101Q0 -91 8 -101" fill="none" stroke="#713132" stroke-width="3" stroke-linecap="round"/>'+
    dot(-36,-41,15,snow)+dot(36,-41,15,snow)+'</g>');
}
function workshop(){
  const shelves=rect(0,0,640,360,'url(#wood)')+row(16,i=>rect(40*i,0,3,360,'#3217274d'))+
    row(2,i=>row(2,j=>at(i*466,130+78*j,1,rect(0,0,174,13,'#4b2330')+rect(0,0,174,5,'#de834e')+
      row(3,n=>parcel(29+n*56,0,1-n%2*.2,[red,pine,'#438ed2'][(i+j+n)%3])))));
  return shelves+rect(202,24,236,178,'#ffb465',12)+rect(211,33,218,160,'url(#arctic)',8)+
    dot(367,84,25,snow)+fir(258,193,.8)+fir(389,194,.52)+cabin(328,184,.55)+
    rect(315,32,10,162,'#dd834a')+rect(209,106,222,9,'#dd834a')+
    garland+dot(328,191,210,'url(#lamp)')+elf(169,278,1,pine,'#f1af74')+elf(470,275,.88,red,'#b96b42')+
    rect(0,277,640,83,'#572638')+rect(0,276,640,12,'#ffbf63')+
    row(14,i=>dot(i*48,311,16,'#935646')+dot(i*48,311,7,'#e29956'))+
    '<g class="parcels">'+row(12,i=>parcel(18+i*90,276,1.28,[red,'#2a9a87','#4995e2'][i%3]))+'</g>'+
    rect(0,335,640,26,'#37182b')+fir(593,319,1.69);
}
const deer=path('M-18 2 -31 41 -24 42 -7 20 14 22 28 41 34 39 23 4','#804431')+
  rect(-36,-17,65,42,'#b96532',22)+rect(13,-44,22,51,'#b96532',10)+
  '<path d="M21 -48 9 -69 12 -84 M10 -68 -6 -76 M32 -46 41 -69 38 -79 M41 -67 53 -74" stroke="#f9b965" stroke-width="6" stroke-linecap="round" fill="none"/>'+
  dot(29,-42,20,'#c6763b')+dot(37,-45,3,ink)+dot(47,-35,10,'#ffe5b9')+dot(55,-38,6,red)+rect(10,-22,29,7,red)+bulb(28,-17,4);
const team='<path d="M15 0Q90 32 225 -16 M-111 44H47Q73 44 70 24M-72 19V43M25 23V44" fill="none" stroke="#ffcd56" stroke-width="6"/>'+
  parcel(-76,-10,.94,pine)+parcel(-38,-12,1.25,red)+
  dot(0,-39,28,snow)+dot(6,-47,21,'#f0ac70')+dot(13,-50,3,ink)+dot(8,-28,20,snow)+
  path('M-28 -58Q-17 -108 26 -58',red)+rect(-30,-62,59,9,snow,4)+dot(-15,-81,7,snow)+
  path('M-117 -41Q-61 -8 24 -11L58 -31Q57 26 19 29H-82Z',red)+
  path('M-117 -41Q-61 -8 24 -11L58 -31 54 -21 26 -4Q-61 1 -114 -32',gold)+star(-33,10,14)+at(120,-4,1,deer)+at(222,-10,1,deer);
function dock(){
  return night+hills+fir(503,256,1.14)+cabin(334,231,.84)+fir(112,259,1.37)+
    path('M0 350 213 246H420L640 346V360H0','#985139')+row(6,i=>rect(0,247+i*i*4,640,3,'#532b30'))+flurry+
    rect(0,0,44,360,'#703837')+rect(596,0,44,360,'#703837')+
    path('M0 0H640V110L320 18 0 110','#5a2730')+garland+
    '<g class="atDock">'+at(235,242,1.15,team)+'</g>'+
    '<g class="away">'+elf(299,286,.65,pine,'#ffbf84')+'</g>'+
    parcel(86,303,1.3,red)+parcel(149,311,.84,pine)+parcel(556,320,1.45,'#249382');
}
function sky(){
  return night+'<g class="aurora">'+path('M-30 137Q98 2 267 103T690 39V-80H-30','url(#curtain)')+'</g>'+
    hills+row(7,i=>cabin(82+i*82,267+Math.sin(i)*24,.46+i%2*.23))+
    path('M0 263Q252 324 640 241V360H0','#d2ebfa')+
    fir(54,347,1.85)+fir(583,334,1.27)+fir(638,317,1.84)+fir(109,313,.84)+
    '<g class="airborne">'+at(256,149,.93,team)+row(16,i=>star(i*8,166+7*Math.sin(i),2+i%5))+'</g>'+flurry;
}
function home(){
  // Marina Bay Sands, with a continuous cantilevered SkyPark above three towers.
  const sands='<g id="marina-bay-sands">'+row(3,i=>at(22+49*i,102,1,
    rect(0,0,37,196,'#296190')+rect(3,0,5,196,'#538ab8')+
    row(30,j=>rect(0,4+j*6,37,1.7,j%5?'#97dcee':gold))+
    rect(0,0,2,196,snow)+rect(35,0,2,196,snow)))+
    row(13,i=>dot(29+i*10,86,4+i%4,'#36ad8c'))+
    path('M5 86H180Q176 100 158 104H30Q13 102 5 86',snow)+
    rect(5,84,175,5,'#71ebe7',2)+rect(20,96,149,4,gold,2)+'</g>';
  const flyer='<g id="singapore-flyer" transform="translate(556 153)">'+
    path('M-36 144 -4 -4H4L36 144H26L0 17 -26 144Z','#a2cfe2')+
    '<circle r="67" fill="none" stroke="#ffe49d" stroke-width="3"/>'+
    row(28,i=>`<g transform="rotate(${i*360/28})">`+
      (i%2?'':rect(-.6,-67,1.2,67,'#8cb6dc'))+
      rect(-5,-70,10,6,i%2?'#ff9386':'#78efff',3)+'</g>')+
    dot(0,0,8,snow)+bulb(0,0,5)+'</g>';
  return night+row(21,i=>{
    const y=160+(115*i)%87;
    return rect(i*32,y,31,210,'#173658')+row(7,j=>rect(i*32+4,y+7+12*j,21,4,(i+j)%3?'#4273a4':gold));
  })+sands+flyer+
    rect(172,167,308,202,'#ffa17a')+rect(153,147,345,23,red)+rect(209,110,236,41,'#a82832',5)+
    '<text x="327" y="138" font-family="sans-serif" font-weight="800" font-size="24" text-anchor="middle" fill="#fff5cf">BLK 1225</text>'+
    row(3,j=>row(7,i=>rect(190+41*i,180+49*j,29,38,(i+j)%4?'#ffdd89':'#39608a')+rect(203+41*i,180+49*j,3,38,ink))+
      rect(162,208+49*j,328,12,snow))+
    row(20,i=>bulb(165+i*17,167+8*Math.abs(Math.sin(i*.65)),3))+
    '<g class="delivered">'+parcel(442,146,.97,pine)+'</g>'+
    rect(0,326,640,34,ink)+'<g class="rail">'+at(0,289,1,row(3,i=>rect(i*137,0,132,38,snow,8)+rect(i*137,25,132,7,red)+row(5,j=>rect(i*137+6+j*25,5,20,14,ink,3))))+'</g>';
}

export const feeds=[['workshop','Bengkel',workshop],['dock','Kereta luncur',dock],['sky','Langit',sky],['home','Bumbung Block 1225',home]];
export function artwork(){
  return `<svg width="0" height="0" aria-hidden="true" style="position:absolute"><defs>
    <linearGradient id="arctic" x2="0" y2="1"><stop stop-color="#091c46"/><stop offset=".58" stop-color="#286c98"/><stop offset="1" stop-color="#efadba"/></linearGradient>
    <linearGradient id="curtain" x2=".1" y2="1"><stop stop-color="#0bb792" stop-opacity="0"/><stop offset="1" stop-color="#44ffca" stop-opacity=".84"/></linearGradient>
    <linearGradient id="wood" x2="0" y2="1"><stop stop-color="#51283c"/><stop offset="1" stop-color="#be5730"/></linearGradient>
    <radialGradient id="lamp"><stop stop-color="#ffd658" stop-opacity=".69"/><stop offset="1" stop-color="#ffc14d" stop-opacity="0"/></radialGradient>
    ${feeds.map(([id,,draw])=>`<g id="pole-${id}">${draw()}</g>`).join('')}
  </defs></svg>`;
}
