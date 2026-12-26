// The same rules run in both editions. Only presentation depends on the language.
const neighbourhoods = {
  sg: [
    ['toa-payoh','Toa Payoh','大巴窑'], ['tampines','Tampines','淡滨尼'],
    ['yishun','Yishun','义顺'], ['woodlands','Woodlands','兀兰'],
    ['chinatown','Chinatown','牛车水'], ['marina-bay','Marina Bay','滨海湾']
  ],
  my: [
    ['kuala-lumpur','Kuala Lumpur','吉隆坡'], ['petaling-jaya','Petaling Jaya','八打灵再也'],
    ['george-town','George Town','乔治市'], ['johor-bahru','Johor Bahru','新山'],
    ['melaka','Melaka','马六甲'], ['kuching','Kuching','古晋']
  ]
};
const gates = [0,60,150,260,390,550];
const routes = ['lift','pole','cats','rain','train'];
const points = [0,1,2];
const total = 6;
const language = lang => (en,ms,zh) => lang==='zh-Hans' ? zh : lang==='ms' ? ms : en;
function validate(region, route) {
  if (!Object.hasOwn(neighbourhoods,region)) throw new RangeError('Unknown region');
  if (!routes.includes(route)) throw new RangeError('Unknown route');
}

export function catalog(region,lang='en') {
  validate(region,'lift');
  const t=language(lang);
  const train=region==='sg'?'MRT':'LRT';
  const entries=[
    [t('Lift roulette','Lif misteri','电梯大转盘'),t('Decode the lift buttons.','Pecahkan kod butang lif.','解开电梯按钮的密码。')],
    [t('Laundry slalom','Celah ampaian','晾衣杆闯关'),t('Dodge the wet laundry.','Elak kain basah.','避开湿衣服。')],
    [t('Cat patrol','Ronda kucing','猫咪巡逻队'),t('Win over the corridor cats.','Pujuk kucing koridor.','讨好走廊里的猫咪。')],
    [t('Monsoon dash','Redah hujan','雨中冲刺'),t('Keep the presents dry.','Pastikan hadiah tak basah.','别让礼物淋湿。')],
    [t('Last '+train,train+' terakhir','末班'+train),t('Catch the Christmas express.','Kejar ekspres Krismas.','赶上圣诞特快列车。')]
  ];
  return {
    routes:entries.map(([name,description],i)=>({id:routes[i],name,description})),
    districts:neighbourhoods[region].map(([id,name,zh],i)=>({id,name:t(name,name,zh),xp:gates[i]}))
  };
}

function runId() {
  const crypto=globalThis.crypto;
  if(crypto?.randomUUID) return crypto.randomUUID();
  const bytes=new Uint8Array(16);
  if(crypto?.getRandomValues) crypto.getRandomValues(bytes);
  else for(let i=0;i<bytes.length;i++) bytes[i]=Math.random()*256;
  bytes[6]=(bytes[6]&15)|64;
  bytes[8]=(bytes[8]&63)|128;
  return Array.from(bytes,(v,i)=>([4,6,8,10].includes(i)?'-':'')+v.toString(16).padStart(2,'0')).join('');
}

// Six base-three digits independently place each correct choice. The scoreboard
// can replay the moves without storing prompts, captions or player identities.
function slot(seed,i) { return Math.floor(seed/(3**i))%3; }
export function replay(seed,route,history) {
  if(!Number.isInteger(seed)||seed<0||seed>2147483647||!routes.includes(route)||
      !Array.isArray(history)||history.length>total) throw new RangeError('Invalid round');
  let lives=3,hits=0;
  for(const [i,id] of history.entries()) {
    if(!lives||!['0','1','2'].includes(id)) throw new RangeError('Invalid move');
    if(id===String(slot(seed,i))) hits++;
    else lives--;
  }
  const won=lives>0 && history.length===total;
  return {lives,done:won||!lives,won,score:hits*15+(won?10:0)};
}
export function start(region,route,district,seed=Math.floor(Math.random()*2147483648)) {
  validate(region,route);
  district??=neighbourhoods[region][0][0];
  if(!neighbourhoods[region].some(([id])=>id===district)) throw new RangeError('Unknown district');
  return {id:runId(),region,route,district,seed,history:[],...replay(seed,route,[])};
}
export function move(state,actionId) {
  if(state.done) return state;
  const history=[...state.history,actionId];
  return {...state,history,...replay(state.seed,state.route,history)};
}

function xpFor(state){
  if(!state.done) return 0;
  return state.won ? state.score-20 : state.score/3;
}
const memory=new Map();
function profile(raw) {
  const count=x=>Number.isSafeInteger(x)&&x>=0?x:0;
  const xp=count(raw?.xp);
  const best=Object.fromEntries(routes.map(r=>[r,Math.min(100,count(raw?.best?.[r]))]));
  return {xp,level:1+Math.floor(xp/100),plays:count(raw?.plays),wins:count(raw?.wins),best,
    badges:routes.filter(r=>best[r]>=70),
    recent:Array.isArray(raw?.recent)?raw.recent.filter(x=>typeof x==='string').slice(-32):[]};
}
const key=region=>'santa-v2-profile-'+region;
export function loadProfile(region) {
  validate(region,'lift');
  try {
    const raw=JSON.parse(globalThis.localStorage.getItem(key(region)));
    const session=memory.get(region);
    return profile(session && session.plays>(raw?.plays??0)?session:raw);
  } catch { return profile(memory.get(region)); }
}
export function finish(state) {
  const p=loadProfile(state.region);
  if(!state.done||p.recent.includes(state.id)) return p;
  const round=replay(state.seed,state.route,state.history);
  if(!round.done) return p;
  const saved=profile({...p,xp:p.xp+xpFor(round),plays:p.plays+1,wins:p.wins+Number(round.won),
    best:{...p.best,[state.route]:Math.max(round.score,p.best[state.route])},recent:[...p.recent,state.id]});
  memory.set(state.region,saved);
  try { globalThis.localStorage.setItem(key(state.region),JSON.stringify(saved)); } catch { /* Private mode. */ }
  return saved;
}

// Shuffle the scenario independently of the order of the three buttons.
// Four route challenges are interleaved with two different neighbourhood events.
function indexFor(state,turn,n) {
  let x=state.seed+Math.imul(turn+1,0x9e3779b1);
  x=Math.imul(x^(x>>>16),0x7feb352d);
  x=Math.imul(x^(x>>>15),0x846ca68b);
  return ((x^(x>>>16))>>>0)%n;
}
function incident(state,i,t) {
  const sg=state.region==='sg';
  const tea=sg?t('kopi O','kopi O','咖啡乌'):t('teh tarik','teh tarik','拉茶');
  const first=indexFor(state,1,10);
  const id=i===1 ? first : (first+1+indexFor(state,4,9))%10;
  const events=[
    [t('Supper mix-up','Pesanan tertukar','宵夜点错了'),
      t('Uncle wants '+tea+'. Which order is his?','Pakcik pesan '+tea+'. Mana satu?','叔叔点了'+tea+'，哪杯是他的？'),
      sg?t('Black coffee','Kopi tanpa susu','黑咖啡'):t('Pulled milk tea','Teh susu berbuih','起泡奶茶'),
      t('Iced Milo','Milo ais','冰美禄'),t('Barley water','Air barli','薏米水')],
    [t('Wrong door','Salah pintu','敲错门'),
      t('Auntie at 8A claims the gift. The tag reads 8B.','Makcik di 8A nak hadiah itu. Label tertera 8B.','8A的阿姨来拿礼物，标签却写着8B。'),
      '8B','8A','8D'],
    [t('Guard on duty','Pondok pengawal','保安亭'),
      t('“Visitors, sign in here.” Santa left his pen at home.','“Pelawat, sila daftar.” Santa tertinggal pen.','“访客请登记。”圣诞老人忘了带笔。'),
      t('Borrow a pen','Pinjam pen','借支笔'),t('Race past','Pecut masuk','冲过去'),t('Hide in the sack','Sorok dalam guni','躲进袋子')],
    [t('Durian alert','Musim durian','榴梿警报'),
      t('A durian rolls down the ramp. Protect the wrapping!','Durian bergolek di cerun. Jaga kertas hadiah!','榴梿滚下斜坡，别让它刺破包装！'),
      t('Lift the gift','Angkat hadiah','举起礼物'),t('Roll it back','Golek balik','滚回去'),t('Use gift as brake','Brek dengan hadiah','用礼物挡住')],
    [t('Slipper maze','Selipar berselerak','拖鞋迷阵'),
      t('Auntie mopped the corridor. Which path is dry?','Makcik baru mop koridor. Mana yang kering?','阿姨刚拖完地，哪条路是干的？'),
      t('Dry mat','Alas kering','干地垫'),t('Wet tiles','Jubin basah','湿地砖'),t('Puddle','Lopak','水洼')],
    [t('Parcel swap','Parcel tertukar','包裹调换'),
      t('The rider took the blue box. Yours has a star, not a bell.','Rider ambil kotak biru. Kotak Santa bertanda bintang.','骑手拿走蓝盒。你的盒子上有颗星星。'),
      t('Star','Bintang','星星'),t('Bell','Loceng','铃铛'),t('Moon','Bulan','月亮')],
    [t('Missing ribbon','Reben hilang','丝带不见了'),
      t('Three gifts need two bows each. How many bows?','Tiga hadiah perlu dua ikatan setiap satu. Berapa ikatan?','三份礼物，每份系两个蝴蝶结，一共几个？'),
      '6','5','8'],
    [t('Power cut','Bekalan terputus','停电了'),
      t('The corridor goes dark. No flames near wrapping paper!','Koridor gelap. Jauhkan api daripada kertas hadiah!','走廊停电，包装纸要远离火源！'),
      t('Torch','Lampu suluh','手电筒'),t('Candle','Lilin','蜡烛'),t('Match','Mancis','火柴')],
    [t('Baby asleep','Bayi tidur','宝宝睡了'),
      t('“Baby sleeping lah!” Which signal is silent?','“Bayi tengah tidur!” Beri isyarat senyap.','“宝宝睡着了！”怎么悄悄通知邻居？'),
      t('Wave','Lambai','挥手'),t('Ring bell','Bunyikan loceng','摇铃'),t('Ho ho ho!','Ho ho ho!','吼吼吼！')],
    [sg?t('MRT detour','Lencongan MRT','地铁改道'):t('LRT detour','Lencongan LRT','轻快铁改道'),
      t('Exit A is shut. Exit C is flooded. Where next?','Pintu A tutup. Pintu C banjir. Ikut mana?','A出口关闭，C出口积水，该走哪个出口？'),
      'B','A','C']
  ];
  const [headline,prompt,...answers]=events[id];
  return {headline,prompt,answers,incident:true,incidentId:id,meter:t('Detour','Lencongan','突发状况')};
}

function challenge(state,i,t) {
  if(i===1||i===4) return incident(state,i,t);
  const stage=[0,null,1,2,null,3][i];
  const x=indexFor(state,i,3);
  const sg=state.region==='sg';
  const side=[t('Left','Kiri','左'),t('Middle','Tengah','中'),t('Right','Kanan','右')];
  const target=values=>[values[x],values[(x+1)%3],values[(x+2)%3]];
  switch(state.route) {
    case 'lift': {
      const floor=12-stage;
      const shift=x-1;
      const meter=t('Level ','Tingkat ','')+floor+' → '+(floor-1)+t('','','楼');
      const prompt=[
        t('Each button stops one floor LOWER than its number. Which gets you there?','Lif berhenti satu tingkat DI BAWAH nombor butang. Tekan yang mana?','电梯比按钮数字低一层停靠，按几楼？'),
        t('The buttons work normally. Choose the next floor down.','Butang berfungsi seperti biasa. Turun satu tingkat.','按钮正常，往下一层。'),
        t('Each button stops one floor HIGHER than its number. Which gets you there?','Lif berhenti satu tingkat DI ATAS nombor butang. Tekan yang mana?','电梯比按钮数字高一层停靠，按几楼？')
      ][x];
      const answer=floor-1-shift;
      return {meter,prompt,answers:[answer,answer===floor?floor-2:floor,answer===floor-1?floor-2:floor-1].map(String)};
    }
    case 'pole': {
      const blocked=[side[(x+1)%3],side[(x+2)%3]].sort((a,b)=>side.indexOf(a)-side.indexOf(b)).join(' + ');
      const clothes=[t('Towels','Tuala','毛巾'),t('Bedsheets','Cadar','床单'),t('Shorts','Seluar pendek','短裤'),t('Socks','Stoking','袜子')][stage];
      return {meter:t('Level ','Tingkat ','')+(11-stage)+t('','','楼'),
        prompt:t(clothes+' block '+blocked+'. Grab the clear pole!',clothes+' halang '+blocked+'. Pilih galah kosong!',clothes+'挡住了'+blocked+'，抓住空杆！'),answers:target(side)};
    }
    case 'cats': {
      const names=sg?['Kaya','Milo','Kopi','Toast']:['Oyen','Milo','Manja','Tompok'];
      const want=(x+stage)%4;
      const needs=[
        [t('A kitten paws at an empty water bowl.','Si comel menepuk mangkuk air kosong.','小猫拍着空水碗。'),t('Water','Air','清水')],
        [t('This cat wants to chase something round.','Kucing ini nak kejar benda bulat.','猫咪想追圆滚滚的东西。'),t('Ball','Bola','小球')],
        [t('A sleepy cat needs a soft bed.','Si bulus mengantuk. Cari tempat empuk.','小猫困了，需要软软的床。'),t('Cushion','Kusyen','软垫')],
        [t('Hungry meows! The cat sniffs your food bag.','Si bulus lapar, asyik menghidu beg makanan.','猫咪饿得直叫，正闻着食物袋。'),t('Kibble','Makanan kucing','猫粮')]
      ];
      const [prompt,answer]=needs[want];
      const others=needs.filter((_,i)=>i!==want).map(([,item])=>item);
      return {meter:names[stage],prompt,answers:[answer,others[x],others[(x+1)%3]]};
    }
    case 'rain': {
      const gust=[t('from the left','dari kiri','左侧'),t('straight down','dari atas','正上方'),t('from the right','dari kanan','右侧')][x];
      return {meter:t('Shelter','Pondok','雨棚')+' '+(stage+1)+'/4',
        prompt:t('Rain is coming '+gust+'. Face the umbrella into the rain.','Hujan '+gust+'. Halakan payung ke arah hujan.','雨从'+gust+'打来。伞面朝向来雨方向。'),
        answers:target([side[0],t('Up','Atas','上'),side[2]])};
    }
    case 'train': {
      const time=m=>'23:'+String(m).padStart(2,'0');
      const now=30+stage*6;
      const earliest=now+x+1;
      return {meter:(sg?'MRT':'LRT')+' · '+time(now),
        prompt:t('Allow '+(x+1)+' min to board. Catch the earliest possible train.','Perlu '+(x+1)+' minit untuk menaiki tren. Pilih tren paling awal yang sempat.','上车需要'+(x+1)+'分钟，选赶得上的最早班次。'),
        answers:[earliest,earliest-1,earliest+2].map(time)};
    }
  }
}
export function view(state,lang='en') {
  const t=language(lang);
  const {region,route,done,won,score,lives,history}=state;
  const {routes:menu,districts}=catalog(region,lang);
  const title=menu.find(item=>item.id===route).name;
  const district=districts.find(item=>item.id===state.district).name;
  const i=history.length;
  let feedback='';
  if(i) {
    const right=Number(history[i-1])===slot(state.seed,i-1);
    feedback=right ? t('Nice one!','Cun!','漂亮！')+' +15'
      : t('Oops! Try ','Alamak! Jawapan ','哎呀！正确答案是')+challenge(state,i-1,t).answers[0]+' · −1 ♥';
  }
  const common={step:Math.min(i+1,total),total,lives,score,done,won,feedback,xp:xpFor(state),incident:false};
  if(done) {
    const endings={
      lift:t('Auntie got her parcel before the doors even opened!','Pintu belum buka, makcik dah dapat parcel!','门还没开，阿姨就收到包裹啦！'),
      pole:t('Gift delivered. Santa gained a pair of shorts.','Hadiah sampai. Santa dapat seluar pendek pula.','礼物送到了，圣诞老人还多了一条短裤。'),
      cats:t('The cats kept the box. Of course.','Kotak jadi milik kucing. Macam biasa.','猫咪果然留下了纸箱。'),
      rain:t('Dry parcel. Soaked beard.','Parcel kering. Janggut basah kuyup.','包裹没湿，胡子却湿透了。'),
      train:t('Last train caught, just in time for Christmas!','Sempat naik tren terakhir untuk Krismas!','赶上末班车，刚好过圣诞！')
    };
    return {...common,step:i,headline:won?t('Delivered!','Dah sampai!','送达啦！'):t('Out of hearts','Hati habis','爱心用完了'),
      prompt:won?endings[route]:t('The elves have your gift. Try again!','Hadiah selamat dengan bunian. Cuba lagi!','精灵们保管着礼物，再试一次吧！'),
      meter:district,choices:[]};
  }
  const {answers,...scene}=challenge(state,i,t);
  const position=slot(state.seed,i);
  const choices=points.map(n=>({id:String(n),label:answers[(n-position+3)%3]}));
  return {...common,headline:title,...scene,choices};
}
