// Change this to the real lesson page. Sound preference is added as ?sound=on/off.
export const CONFIG = {
  cinemaUrl: './cinema.html',
  audio: {
    glass: { src: './assets/1.mp3', duration: 4.493, cues: [
      { start: 0, end: 1.15, text: 'Мир тебе!' },
      { start: 1.30, end: 4.493, text: 'Выпустишь меня? Просто нажми на стекло.' }
    ] },
    free: { src: './assets/2.mp3', duration: 5.982, cues: [
      { start: 0, end: 1.65, text: 'ДжазакиЛляху хайран!' },
      { start: 2.02, end: 2.86, text: 'Я Кэм.' },
      { start: 3.05, end: 5.982, text: 'Добро пожаловать в мастерскую Amatullah.' }
    ] },
    fly: { src: './assets/3.mp3', duration: 8.255, cues: [
      { start: 0, end: 3.12, text: 'Ты за уроком? Пойдём, он в кинотеатре.' },
      { start: 3.28, end: 5.94, text: 'Там разберёмся, умер ли веб-дизайн' },
      { start: 5.94, end: 8.255, text: 'и что на самом деле меняет вайбкодинг.' }
    ] },
    door: { src: './assets/4.mp3', duration: 7.367, cues: [
      { start: 0, end: 2.16, text: 'А после урока ты соберёшь' },
      { start: 2.16, end: 4.57, text: 'свой первый экран, ин ша Аллах.' },
      { start: 4.77, end: 7.367, text: 'Ну что, откроешь дверь?' }
    ] }
  }
};
// All coordinates refer to the corresponding original frame, never screen pixels.
export const LAYOUTS = {
 desktop: {
   width: 624, height: 408,
   entry: {x:224,y:29,w:178,h:366}, entryHandle:{x:378,y:209},
   glass: {x:188,y:152,w:101,h:163}, base:{x:239,y:309},
   cinema:{x:462,y:54,w:125,h:283}, handle:{x:567,y:208},
   kem:{x:239,y:246,r:24}, glassNear:{x:252,y:239,r:25},
   released:{x:310,y:248,r:25}, destination:{x:533,y:213,r:21},
   waypoints:[{x:319,y:266,r:27},{x:398,y:291,r:27},{x:462,y:257,r:24}],
   captions:{glass:{x:320,y:210,w:118},free:{x:312,y:251,w:142},fly:{x:318,y:253,w:170},door:{x:331,y:215,w:142}},
 },
 mobile: {
   width:360,height:640,
   entry:{x:74,y:39,w:218,h:571}, entryHandle:{x:264,y:325},
   glass:{x:94,y:275,w:100,h:161}, base:{x:144,y:432},
   cinema:{x:254,y:180,w:85,h:239},handle:{x:269,y:304},
   kem:{x:144,y:373,r:24},glassNear:{x:157,y:365,r:24},
   released:{x:211,y:385,r:23},destination:{x:292,y:300,r:19},
   waypoints:[{x:204,y:402,r:24},{x:233,y:372,r:24},{x:287,y:350,r:21}],
   captions:{glass:{x:112,y:478,w:222},free:{x:112,y:478,w:222},fly:{x:107,y:478,w:226},door:{x:108,y:467,w:226}},
 }
};
export function cinemaTarget(href, enabled, base) {
 const url = new URL(href,base);
 if(!['http:','https:'].includes(url.protocol)) throw new Error('Cinema URL must use HTTP(S).');
 url.searchParams.set('sound', enabled ? 'on':'off');
 return url.href;
}
export function rectFor(r,scale,offset){return {x:offset.x+r.x*scale,y:offset.y+r.y*scale,w:r.w*scale,h:r.h*scale};}

// The restored entrance is framed independently from the room photograph.
export const ENTRANCES = {
 desktop:{...LAYOUTS.desktop,entry:{x:226,y:30,w:174,h:363},entryHandle:{x:378,y:209}},
 mobile:{...LAYOUTS.mobile,width:360,height:962.19,entry:{x:40,y:89,w:278,h:747},entryHandle:{x:300,y:463}}
};
