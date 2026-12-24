// Draw a resolution-independent cut-paper view when WebGL is unavailable.
export function paintEstate(canvas, votes = -1) {
  // Realtime and polling can both report the same tally. All 56 windows light up by vote 14.
  votes = Math.min(14, votes);
  if (canvas.dataset.votes === String(votes)) return;
  canvas.dataset.votes = String(votes);
  const c = canvas.getContext('2d');
  canvas.width = 1536;
  canvas.height = 1080;
  c.scale(2, 2);
  const rect = (x,y,w,h,col) => { c.fillStyle=col; c.fillRect(x,y,w,h); };
  const disk = (x,y,r,col) => { c.fillStyle=col; c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.fill(); };
  const poly = (col,...points) => {
    c.fillStyle=col; c.beginPath();
    for(let i=0;i<points.length;i+=2) c.lineTo(points[i],points[i+1]);
    c.closePath(); c.fill();
  };
  const label = (text,x,y,size,col) => {
    c.textAlign='center'; c.fillStyle=col; c.font='bold '+size+'px sans-serif'; c.fillText(text,x,y);
  };
  const grad=c.createLinearGradient(0,0,0,405);
  for(const [n,col] of [[0,'#102d52'],[.45,'#286485'],[.82,'#e78567'],[1,'#ffba6f']])grad.addColorStop(n,col);
  rect(0,0,768,540,grad);
  let seed=43;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  for(let i=0;i<110;i++){
    const x=rand()*768,y=rand()*249,r=rand()*1.4;
    disk(x,y,r,'#fff0c9');
    if(i%11===0){rect(x-.6,y-5,1.2,10,'#fff0c9');rect(x-4,y-.6,8,1.2,'#fff0c9');}
  }
  for(const r of [68,54,44])disk(577,113,r,r===44?'#ffecb3':'#fbe1a516');
  for(const [x,y,w] of [[-4,133,143],[435,155,183],[684,195,139],[115,265,110]]){
    c.fillStyle='#ffdda433'; c.beginPath(); c.moveTo(x,y);
    c.bezierCurveTo(x+12,y-8,x+39,y-7,x+45,y-10);
    c.bezierCurveTo(x+63,y-35,x+85,y-27,x+97,y-8);
    c.lineTo(x+w,y);c.fill();
  }
  const tower='#244967', edge='#8aa5ac';
  // KLCC's paired stepped spires with the double-deck skybridge.
  for(const x of [105,163]){
    rect(x-1,103,2,48,edge);disk(x,104,2,'#ff9981');
    for(let j=0;j<7;j++){
      const w=5+j*5,h=j===6?142:13,y=137+j*13;
      rect(x-w/2,y,w,h,tower);rect(x-w/2,y,w*.28,h,'#44718b');
      for(let k=0;k<h;k+=6)rect(x-w/2-1,y+k,w+2,1.7,edge);
    }
    for(let j=0;j<16;j++) rect(x+4,226+j*6,6,2,'#f0b981');
  }
  rect(121,255,26,10,tower);rect(121,258,26,2,'#efb882');
  poly(tower,121,265,135,268,147,265,147,270,135,270,121,283);
  rect(652,106,3,70,'#ffcf9d');disk(653,106,2,'#f96a44');
  poly(tower,643,362,650,194,657,194,665,362);
  poly(tower,629,171,677,171,666,199,641,199);
  rect(630,173,46,4,'#ffca80');rect(636,184,34,3,edge);
  for(let layer=0;layer<2;layer++){
    for(let x=-20;x<768;){
      const w=20+Math.floor(rand()*46),h=38+Math.floor(rand()*90);
      const y=387-h+layer*34;
      rect(x,y,w,h+50,layer?'#173653':'#345572');
      for(let i=x+5;i<x+w-6;i+=8)for(let j=y+7;j<387;j+=11)if(rand()>.45)rect(i,j,4,5,rand()>.6?'#ffce82':'#62859c');
      x+=w+3;
    }
  }
  rect(0,387,768,153,'#265b53');
  rect(0,418,768,80,'#377e61');
  poly('#719a79',263,432,470,432,665,540,93,540);
  // Elevated train on a concrete viaduct.
  for(let x=18;x<800;x+=125)rect(x,360,15,60,'#6b8185');
  rect(0,352,768,12,'#c5bda8');rect(0,360,768,6,'#526777');
  for(let x=487;x<768;x+=94){
    rect(x,328,90,23,'#ffedc8');rect(x,343,90,4,'#d95436');
    for(let i=0;i<6;i++)rect(x+5+i*14,332,10,8,'#27546a');
  }
  // Side elevation and front corridors.
  const ink='#153b4b',wall='#f9d79f',rust='#c44732';
  poly('#934b40',191,178,240,158,240,444,191,425);
  rect(239,158,281,286,wall);rect(240,404,279,40,ink);
  rect(250,140,63,21,'#e7aa76');rect(260,134,46,6,ink);
  rect(375,119,4,38,ink);rect(361,123,32,3,ink);
  for(let i=0;i<8;i++){
    const y=168+i*30;
    rect(240,y,278,23,'#bc7656');
    for(let j=0;j<7;j++){
      const x=249+j*38;
      const lit=votes<0 ? rand()>.43 : ((i*7+j)*17%56<votes*4);
      rect(x,y+2,27,20,ink);rect(x+2,y+4,23,17,lit?'#ffca55':'#417481');
      rect(x+3,y+4,21,5,lit?'#fff1b2':'#63929a');rect(x+12,y+3,2,18,ink);
      rect(x,y+15,27,2,ink);
    }
    rect(239,y+22,282,6,wall);rect(239,y+28,282,2,'#ac604c');
    poly('#ec9669',191,y+18,239,y,239,y+6,191,y+24);
    rect(204,y+12,19,6,'#673c3b');
  }
  for(let x=242;x<509;x+=52)rect(x,406,7,38,wall);
  rect(240,153,290,12,rust);poly('#773933',185,175,240,153,240,165,185,187);
  rect(505,152,54,292,'#ed895c');rect(513,178,38,266,ink);
  for(let i=0;i<8;i++)rect(518,185+i*28,28,17,'#44818a');
  rect(513,410,38,34,'#a8c7be');rect(531,410,2,34,ink);
  label('LIF A',532,170,12,ink);
  rect(293,127,174,33,rust);label('PANGSAPURI SERI KL',380,149,15,'#fff1ce');
  for(let i=0;i<31;i++){
    const x=240+i*9.3,y=159+8*Math.abs(Math.sin(i*Math.PI/10));
    disk(x,y,3,['#ffcf45','#fdf9df','#ee6049','#5ada9c'][i%4]);
  }
  rect(546,279,92,5,ink);
  for(const [x,color] of [[558,'#ffe5ae'],[599,'#82d4be']]){
    poly(color,x,283,x+24,283,x+29,314,x+17,314,x+13,300,x+10,314,x-4,314);
    rect(x+2,277,4,10,rust);rect(x+19,277,4,10,rust);
  }
  for(const [x,y,s] of [[88,460,1],[710,460,1.18],[155,484,.7],[647,482,.62]]){
    c.save();c.translate(x,y);c.scale(s,s);
    poly('#563e38',-9,0,-7,-105,1,-110,6,0);
    for(let i=-2;i<3;i++){
      c.save();c.translate(-5,-104);c.rotate(i*.98);
      c.fillStyle=i%2?'#123e3b':'#1c5745';c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-26,-42,20,-72);c.quadraticCurveTo(6,-54,11,-20);c.fill();c.restore();
    }c.restore();
  }
  for(let i=0;i<64;i++){
    const x=rand()*800;if(x>165&&x<593)continue;
    disk(x,496+rand()*64,17+rand()*34,rand()>.5?'#164638':'#0d3935');
  }
}
