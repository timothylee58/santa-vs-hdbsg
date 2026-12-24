import { translate, language } from './language.js';

// The server chooses the outcome. All beats and positions are sampled from
// one local clock so that a slow frame never changes the order of the jokes.
export const duration=17;
export const step=(t,a,b)=>{
  const u=Math.max(0,Math.min(1,(t-a)/(b-a)));
  return u*u*(3-2*u);
};
export const scripts={
  lift:[
    [0,'Santa','Tingkat lapan. Senang je!','Level eight. Easy lah!','八楼而已，容易啦！'],
    [2.8,'Santa','Eh, siapa tekan semua butang?','Eh, who pressed every button?','咦，谁把每层都按了？'],
    [5.5,'Uncle','Bang, turun mamak? Tapau satu roti!','Going to the mamak? Tapau one roti!','要去嘛嘛档？帮我打包一份印度煎饼！'],
    [8.6,'Santa','Saya hantar hadiah, bukan roti!','I deliver presents, Uncle. No roti!','叔叔，我送礼物，不送煎饼啦！'],
    [11.5,'Auntie','Ha, parcel saya! Dah bayar online!','My parcel! I paid online already!','我的包裹！我已经线上付款了！'],
    [14.2,'Santa','Auntie! Itu untuk 8B. Ini 8A!','Auntie! That’s for 8B. This is 8A!','阿姨！那是给8B的，这里是8A！']
  ],
  pole:[
    [0,'Santa','Jalan pintas ke tingkat lapan!','Shortcut to level eight!','抄近路去八楼！'],
    [2.6,'Uncle','Oi! Ini tingkat tujuh lah!','Oi! This is level seven lah!','喂！这里是七楼啦！'],
    [5.2,'Santa','Aduh… kena panjat balik.','Aiyo… back up I go.','哎哟……又得爬上去。'],
    [8,'Auntie','Santa, jangan tarik! Baru jemur!','Santa, don’t pull! Just hung those up!','圣诞老人，别拉！我刚晾的！'],
    [11,'Auntie','Wah, masuk bakul terus!','Wah, straight into my basket!','哇，直接掉进我的篮子了！'],
    [14,'Santa','Siapa bagi saya seluar ni?','Who gave me shorts for Christmas?','谁送我一条圣诞短裤啊？']
  ]
};
export function dialogue(route,t,lang=language){
  const [,speaker,ms,en,zh]=scripts[route].findLast(([start])=>t>=start)??scripts[route][0];
  return [translate(lang,speaker),lang==='en'?en:lang==='zh-Hans'?zh:ms];
}

export const levelHeight=3.65;
export function liftBeat(t){
  const enter=step(t,.35,2.22);
  const ninth=step(t,3,5.75),eighth=step(t,8.25,10.5);
  const floor=11-2*ninth-eighth;
  const doors=1-step(t,2.22,2.96)+step(t,5.7,6.25)-step(t,7.55,8.23)+step(t,10.45,11.12);
  return {enter,floor,doors,y:(floor-8)*levelHeight,exit:step(t,11,12.15),
    grab:step(t,12.15,13.14),leave:step(t,13.28,15.9)};
}
export function poleBeat(t){
  const slide=step(t,.85,3.33);
  const progress=step(t,4.72,9.41);
  const cycle=progress*5;
  const grip=step(t,.18,.87)*(1-step(t,9.41,10.1));
  const y=levelHeight*(3-4*slide+progress)+.07*Math.sin(cycle*Math.PI*2);
  const toss=step(t,9.7,11.44);
  const snag=step(t,11.74,13.03);
  return {slide,progress,cycle,grip,y,toss,snag};
}
