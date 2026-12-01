export const SOUND_KEY='kami-design:sound';
export function savedSound(){try{return localStorage.getItem(SOUND_KEY)==='on';}catch{return false;}}
export class Dialogue {
 constructor(clips,onCaption){
  this.clips=clips;this.onCaption=onCaption;this.enabled=savedSound();this.current=null;this.source=null;this.buffers=new Map();this.envelopes=new Map();this.caption='';this.now=0;this.paused=false;this.generation=0;
 }
 async preload(){
  // Decode locally: no speech service or network audio dependency at runtime.
  const AudioContext=window.AudioContext||window.webkitAudioContext;
  if(!AudioContext)return;
  this.ctx=new AudioContext();this.analyser=this.ctx.createAnalyser();this.analyser.fftSize=256;
  this.analyser.connect(this.ctx.destination);this.samples=new Uint8Array(this.analyser.fftSize);
  await Promise.all(Object.entries(this.clips).map(async([key,clip])=>{
   try{const response=await fetch(clip.src);if(!response.ok)throw Error(response.status);const buffer=await this.ctx.decodeAudioData(await response.arrayBuffer());this.buffers.set(key,buffer);
    const channel=buffer.getChannelData(0),step=Math.floor(buffer.sampleRate/30),env=[];
    for(let i=0;i<channel.length;i+=step){let sum=0;for(let j=i;j<Math.min(i+step,channel.length);j++)sum+=channel[j]*channel[j];env.push(Math.min(1,Math.sqrt(sum/step)*7));}
    this.envelopes.set(key,env);if(this.current?.key===key&&this.enabled&&!this.paused)this.syncVoice();
   }catch{ /* Missing audio must never block progression or subtitles. */ }
  }));
 }
 unlock(){if(this.ctx?.state==='suspended')this.ctx.resume().catch(()=>{});}
 toggle(){this.enabled=!this.enabled;try{localStorage.setItem(SOUND_KEY,this.enabled?'on':'off');}catch{};if(this.enabled){this.unlock();this.syncVoice();}else this.stopVoice();return this.enabled;}
 play(key,now){this.stop();this.now=now;this.current={key,start:now};this.syncVoice();}
 stopVoice(){this.generation++;if(this.source){try{this.source.stop();}catch{}this.source.disconnect();this.source=null;}}
 stop(){this.stopVoice();this.current=null;this.setCaption('');}
 setCaption(text){if(text!==this.caption){this.caption=text;this.onCaption(text);}}
 syncVoice(){
  this.stopVoice();if(!this.current||!this.enabled||this.paused||!this.ctx)return;
  const {key,start}=this.current,buffer=this.buffers.get(key),offset=Math.max(0,(this.now-start)/1000);
  if(!buffer||offset>=buffer.duration)return;
  const generation=this.generation;
  const startSource=()=>{if(generation!==this.generation||!this.enabled||this.paused||this.current?.key!==key)return;const currentOffset=Math.max(0,(this.now-start)/1000);if(currentOffset>=buffer.duration)return;const source=this.ctx.createBufferSource();source.buffer=buffer;source.connect(this.analyser);source.start(0,currentOffset);this.source=source;};
  if(this.ctx.state==='running')startSource();else this.ctx.resume().then(startSource).catch(()=>{});
 }
 update(now){
  this.now=now;if(!this.current)return 0;
  const elapsed=(now-this.current.start)/1000,clip=this.clips[this.current.key];
  const cue=clip.cues.find(c=>elapsed>=c.start&&elapsed<c.end);this.setCaption(cue?.text||'');
  if(elapsed>=clip.duration){this.stop();return 0;}
  if(!cue)return 0;
  if(this.enabled&&this.source&&this.ctx?.state==='running'){this.analyser.getByteTimeDomainData(this.samples);let sum=0;for(const sample of this.samples)sum+=((sample-128)/128)**2;return Math.min(1,Math.sqrt(sum/this.samples.length)*7);}
  const env=this.envelopes.get(this.current.key);return env?.[Math.floor(elapsed*30)]??(.3+.5*Math.abs(Math.sin(elapsed*12)));
 }
 pause(){this.paused=true;this.stopVoice();}
 resume(){this.paused=false;this.syncVoice();}
}
