import {CONFIG,LAYOUTS,ENTRANCES,cinemaTarget,rectFor} from './config.js';
import {Dialogue} from './dialogue.js';
import {Kem,KemFallback} from './kem.js?v=4.2';
import {clamp,ease,mix,bezier,fitCover,closeupPose,releaseFrame,introDuration} from './scene.js';
import {placeText} from './text-layout.js?v=4';
const $=s=>document.querySelector(s);
const dom={main:$('#experience'),stage:$('#stage'),entry:$('#entry'),room:$('#room'),entryHit:$('#entry-hit'),glassHit:$('#glass-hit'),cinemaHit:$('#cinema-hit'),leaf:$('#door-leaf'),void:$('#door-void'),glassFront:$('#glass-front'),glassBack:$('#glass-back'),caption:$('#caption'),sound:$('#sound'),fade:$('#fade')};
const previewStarted=performance.now();
dom.entryHit.disabled=true;dom.sound.disabled=true;
const reduced=matchMedia('(prefers-reduced-motion:reduce)');
let layout,kind,scale=1,offset={x:0,y:0},state='entrance',stateAt=0,clock=0,last=performance.now(),visible=!document.hidden,beatStarted=false,noticeUntil=0,roomRevealed=false,near=0;
let viewportW=innerWidth,viewportH=innerHeight,closeup,kem;
let captionAnchorKey='',captionAnchor=null;
// Text is placed in screen coordinates: it never grows with the photographic scene.
dom.main.append($('#entry-hint'),$('#cinema-hint'));
try{kem=new Kem($('#kem-canvas'));}catch(error){const old=$('#kem-canvas'),canvas=document.createElement('canvas');canvas.id='kem-canvas';canvas.setAttribute('aria-hidden','true');old.replaceWith(canvas);kem=new KemFallback(canvas);dom.main.dataset.renderer='canvas';}
const dialogue=new Dialogue(CONFIG.audio,text=>{
 dom.caption.classList.remove('visible');
 if(text){dom.caption.textContent=text;captionPosition();requestAnimationFrame(()=>{if(dialogue.caption===text)dom.caption.classList.add('visible');});}
 else setTimeout(()=>{if(!dialogue.caption)dom.caption.textContent='';},220);
});
function soundUI(){dom.sound.setAttribute('aria-pressed',String(dialogue.enabled));dom.sound.setAttribute('aria-label',dialogue.enabled?'Выключить голос Кэма':'Включить голос Кэма');dom.sound.title=dom.sound.getAttribute('aria-label');}
soundUI();
dom.sound.addEventListener('click',()=>{dialogue.toggle();soundUI();$('#sound-notice').textContent=dialogue.enabled?'Голос включён':'Без звука';$('#sound-notice').classList.add('visible');noticeUntil=clock+2000;});
function box(el,r){Object.assign(el.style,{left:r.x+'px',top:r.y+'px',width:r.w+'px',height:r.h+'px'});}
function point(el,p){el.style.left=p.x+'px';el.style.top=p.y+'px';}
function onScreen(p){return {x:offset.x+p.x*scale,y:offset.y+p.y*scale};}
function screenPose(p){return {...onScreen(p),r:p.r*scale};}
function pathForBeat(){
 if(state==='greeting'||state==='release')return [screenPose(closeup)];
 if(state==='flying')return Array.from({length:61},(_,i)=>screenPose(bezier([closeup,layout.released,...layout.waypoints,layout.destination],i/60)));
 if(state==='door'||state==='leaving')return [screenPose(layout.destination)];
 return [screenPose(layout.kem),screenPose(layout.glassNear)];
}
function positionHint(el,handle){
 const p=onScreen(handle),isCinema=el.id==='cinema-hint';
 const width=el.offsetWidth||85,height=20;
 const poses=isCinema&&roomRevealed?[screenPose(layout.destination)]:[];
 const preferred={x:p.x-width-12,y:p.y+(isCinema?Math.max(34,layout.destination.r*scale*1.28+20):24)};
 const obstacles=isCinema&&captionAnchor?[captionAnchor]:[];
 const r=placeText({w:viewportW,h:viewportH,width,height,preferred,poses,obstacles});
 // The CSS hint has a right-aligned anchor, so its x is its right edge.
 point(el,{x:r.x+width,y:r.y+height/2});
}
function captionPosition(){
 if(!layout)return;
 const isGreeting=state==='greeting'||state==='release';
 const width=Math.min(kind==='mobile'?170:218,viewportW-40),height=54;
 const key=[state,viewportW,viewportH,scale,offset.x,offset.y].join(':');
 if(key!==captionAnchorKey){
  const target=isGreeting?screenPose(closeup):state==='door'?screenPose(layout.destination):screenPose(layout.glassNear);
  const preferred=state==='flying'?{x:viewportW*.5-width/2,y:viewportH*.8}:
   isGreeting?{x:target.x-width/2,y:target.y+target.r*1.24+24}:
   state==='door'?{x:target.x-width-32,y:target.y+target.r*1.24+25}:
   {x:target.x+target.r*1.46+20,y:target.y-20};
  const painting=kind==='mobile'?{x:152,y:145,w:60,h:130}:{x:306,y:38,w:85,h:160};
  const obstacles=[rectFor(painting,scale,offset)];
  const handle=onScreen(layout.handle);obstacles.push({x:handle.x-20,y:handle.y-20,w:40,h:40});
  obstacles.push(rectFor(layout.glass,scale,offset));
  if(state==='flying'||state==='door')obstacles.push(rectFor(layout.cinema,scale,offset));
  captionAnchor=placeText({w:viewportW,h:viewportH,width,height,preferred,poses:pathForBeat(),obstacles});
  captionAnchorKey=key;
 }
 dom.caption.style.width=width+'px';dom.caption.style.left=captionAnchor.x+'px';dom.caption.style.top=captionAnchor.y+'px';
 dom.caption.dataset.placement=isGreeting?'closeup':state;
 if(state==='door')positionHint($('#cinema-hint'),layout.handle);
}
function resize(){
 viewportW=dom.main.clientWidth;viewportH=dom.main.clientHeight;
 kind=viewportW<viewportH?'mobile':'desktop';layout=roomRevealed?LAYOUTS[kind]:ENTRANCES[kind];
 ({scale,offset}=fitCover(viewportW,viewportH,layout,roomRevealed));
 Object.assign(dom.stage.style,{width:layout.width+'px',height:layout.height+'px',transform:`translate(${offset.x}px,${offset.y}px) scale(${scale})`});
 closeup=closeupPose(viewportW,viewportH,scale,offset);
 box(dom.leaf,layout.entry);box(dom.void,layout.entry);box(dom.entryHit,layout.entry);
 dom.leaf.style.backgroundImage=`url('./assets/entrance-${kind}-v2.png')`;
 dom.leaf.style.backgroundSize=`${layout.width}px ${layout.height}px`;
 dom.leaf.style.backgroundPosition=`-${layout.entry.x}px -${layout.entry.y}px`;
 box(dom.glassFront,layout.glass);box(dom.glassBack,{x:layout.glass.x+8,y:layout.glass.y+22,w:layout.glass.w-16,h:layout.glass.h-28});
 box(dom.glassHit,layout.glass);box(dom.cinemaHit,layout.cinema);
 point($('#entry-glint'),layout.entryHandle);point($('#cinema-glint'),layout.handle);
 positionHint($('#entry-hint'),layout.entryHandle);positionHint($('#cinema-hint'),layout.handle);
 kem.resize(layout.width,layout.height,layout.width*scale,layout.height*scale);captionPosition();
}
function setState(next){state=next;stateAt=clock;beatStarted=false;dom.main.dataset.state=next;captionPosition();}
function enableCinema(){dom.cinemaHit.disabled=false;}
function showCinemaHint(){$('#cinema-hint').classList.add('shown');$('#cinema-glint').style.display='block';positionHint($('#cinema-hint'),layout.handle);}
function enter(){if(state!=='entrance')return;dialogue.unlock();dom.entryHit.disabled=true;$('#entry-hint').classList.remove('shown');$('#entry-glint').style.display='none';dom.entry.classList.add('opening');setState('entering');}
function release(){if(state!=='glass')return;dialogue.unlock();dialogue.stop();dom.glassHit.disabled=true;dom.glassHit.blur();setState('release');}
function goCinema(){if(!['flying','door'].includes(state))return;dialogue.unlock();dialogue.stop();dom.cinemaHit.disabled=true;$('#cinema-hint').classList.remove('shown');setState('leaving');}
dom.entryHit.addEventListener('click',enter);dom.glassHit.addEventListener('click',release);dom.cinemaHit.addEventListener('click',goCinema);
function setGlass(lift){const y=-(kind==='mobile'?108:103)*lift;dom.glassFront.style.transform=`translateY(${y}px)`;dom.glassBack.style.transform=`translateY(${y}px)`;dom.room.dataset.cloche=lift<.001?'seated':'raised';}
function render(now){
 const delta=visible?Math.max(0,now-last):0;last=now;clock+=delta;
 if(!visible){requestAnimationFrame(render);return;}
 if(viewportW!==dom.main.clientWidth||viewportH!==dom.main.clientHeight)resize();
 const elapsed=clock-stateAt;
 let pose={...layout.kem,visible:!['entrance','entering'].includes(state)},moving=false;
 if(state==='entering'){
  const duration=reduced.matches?650:2500,p=clamp(elapsed/duration);
  dom.leaf.style.transform=`rotateY(${-84*ease(p/.5)}deg)`;
  dom.leaf.style.filter=`brightness(${1-.55*p})`;
  dom.entry.style.transform=`scale(${1+ease(p)*.5})`;
  // One photograph at a time. Change camera framing at the dark threshold.
  const darkness=p<.62?ease((p-.36)/.26):1-ease((p-.62)/.38);
  dom.fade.style.opacity=String(darkness);
  if(p>=.62&&!roomRevealed){roomRevealed=true;dom.entry.hidden=true;dom.entry.setAttribute('aria-hidden','true');dom.room.setAttribute('aria-hidden','false');dom.room.style.opacity='1';resize();}
  if(roomRevealed)dom.room.style.transform=`scale(${1+(1-ease((p-.62)/.38))*.07})`;
  if(p>=1){dom.fade.style.opacity='0';dom.room.style.transform='none';setState('glass');dom.glassHit.disabled=false;}
 }
 if(state==='glass'){
  pose=mix(layout.kem,layout.glassNear,ease((clock-stateAt)/1100));
  if(clock-stateAt>=550&&!beatStarted){dialogue.play('glass',clock);beatStarted=true;}
 }
 if(state==='release'){
  const frame=releaseFrame(clock-stateAt,layout,closeup);pose=frame.pose;near=frame.near;moving=frame.moving;setGlass(frame.lift);
  if(frame.finished){setState('greeting');dialogue.play('free',clock);}
 }
 if(state==='greeting'){
  pose={...closeup,visible:true};near=1;setGlass(0);
  if(clock-stateAt>=introDuration(CONFIG.audio.free.duration)){setState('flying');dialogue.play('fly',clock);enableCinema();}
 }
 if(state==='flying'){
  const p=ease((clock-stateAt)/(CONFIG.audio.fly.duration*1000+900));
  pose=bezier([closeup,layout.released,...layout.waypoints,layout.destination],p);moving=true;near=1-ease((clock-stateAt)/2000);setGlass(0);
  if(p>=1){setState('door');dialogue.play('door',clock);showCinemaHint();}
 }
 if(state==='door'){pose={...layout.destination,visible:true};near=0;}
 if(state==='leaving'){
  pose={...layout.destination,visible:true};const p=ease(elapsed/(reduced.matches?300:1100));dom.fade.style.opacity=String(p);dom.room.style.transform=`scale(${1+p*.12})`;dom.room.style.transformOrigin=`${layout.handle.x}px ${layout.handle.y}px`;
  if(p>=1){state='navigating';location.assign(cinemaTarget(CONFIG.cinemaUrl,dialogue.enabled,location.href));}
 }
 dom.room.style.setProperty('--near',near.toFixed(3));dom.room.classList.toggle('kem-front',near>0);
 const amplitude=dialogue.update(clock);kem.draw(clock/1000,pose,amplitude,moving,reduced.matches);
 if(dialogue.caption)captionPosition();
 if(noticeUntil&&clock>noticeUntil){$('#sound-notice').classList.remove('visible');noticeUntil=0;}
 requestAnimationFrame(render);
}
window.addEventListener('resize',resize);new ResizeObserver(resize).observe(dom.main);
document.addEventListener('visibilitychange',()=>{visible=!document.hidden;last=performance.now();if(visible)dialogue.resume();else dialogue.pause();});
window.addEventListener('pageshow',event=>{if(event.persisted)location.reload();});
resize();
Promise.all([...document.images].map(img=>img.decode().catch(()=>{}))).then(async()=>{
 await document.fonts.ready;
 await new Promise(resolve=>setTimeout(resolve,Math.max(0,2400-(performance.now()-previewStarted))));
 dom.main.classList.add('ready');dom.main.dataset.loading='false';dom.main.setAttribute('aria-busy','false');
 $('#entry-hint').classList.add('shown');dom.entryHit.disabled=false;dom.sound.disabled=false;
 setTimeout(()=>{$('#loading-preview').hidden=true;$('#loading-preview').setAttribute('aria-hidden','true');},700);
});
dialogue.preload();requestAnimationFrame(render);
