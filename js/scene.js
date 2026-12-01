export const clamp=v=>Math.min(1,Math.max(0,v));
export const ease=v=>{v=clamp(v);return v*v*(3-2*v);};
export function mix(a,b,p){return {x:a.x+(b.x-a.x)*p,y:a.y+(b.y-a.y)*p,r:a.r+(b.r-a.r)*p,visible:true};}
export function bezier(points,t){let p=points.map(v=>({...v}));for(let k=p.length-1;k>0;k--)for(let i=0;i<k;i++)p[i]=mix(p[i],p[i+1],t);return p[0];}
// The entire viewport is covered. Pan within the image, never expose a border.
export function fitCover(w,h,layout,inside=false){
 const scale=Math.max(w/layout.width,h/layout.height);
 const focus=inside&&layout.width===360?.585:.5;
 return {scale,offset:{x:Math.max(w-layout.width*scale,Math.min(0,w/2-layout.width*focus*scale)),y:(h-layout.height*scale)/2}};
}
export function closeupPose(w,h,scale,offset){
 return {x:(w*.5-offset.x)/scale,y:(h*.405-offset.y)/scale,r:Math.min(w*.18,h*.18,136)/scale,visible:true};
}
export function releaseFrame(elapsed,layout,closeup){
 const lift=ease(elapsed/1300)*(1-ease((elapsed-2700)/1300));
 const pose=elapsed<2500?mix(layout.glassNear,layout.released,ease((elapsed-1100)/1400)):mix(layout.released,closeup,ease((elapsed-2500)/1500));
 return {pose,lift,near:ease((elapsed-2500)/1500),moving:elapsed>1100&&elapsed<4000,finished:elapsed>=4000};
}
export function introDuration(audioDuration){return audioDuration*1000+1800;}
