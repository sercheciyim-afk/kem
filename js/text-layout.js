// Keep a whole caption beat clear of Kem's path, not just the current frame.
export function textTouchesKem(rect,pose,gap=12){
 const rx=pose.r*1.46+gap,ry=pose.r*1.24+gap;
 const dx=Math.max(rect.x-pose.x,0,pose.x-(rect.x+rect.w));
 const dy=Math.max(rect.y-pose.y,0,pose.y-(rect.y+rect.h));
 return (dx/rx)**2+(dy/ry)**2<1;
}
export function rectsOverlap(a,b,gap=8){return a.x<b.x+b.w+gap&&a.x+a.w+gap>b.x&&a.y<b.y+b.h+gap&&a.y+a.h+gap>b.y;}
export function placeText({w,h,width,height,preferred,poses=[],obstacles=[]}){
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const candidates=[];
 const add=(x,y)=>{const rect={x:clamp(x,18,w-width-18),y:clamp(y,68,h-height-22),w:width,h:height};
  const kemHits=poses.reduce((n,p)=>n+Number(textTouchesKem(rect,p)),0);
  const objectHits=obstacles.reduce((n,p)=>n+Number(rectsOverlap(rect,p)),0);
  const distance=Math.hypot(rect.x-preferred.x,rect.y-preferred.y);
  candidates.push({...rect,score:kemHits*1e7+objectHits*1e5+distance});};
 add(preferred.x,preferred.y);
 for(const dy of[height+24,-height-24,2*(height+24),-2*(height+24)])for(const dx of[0,-width-20,width+20])add(preferred.x+dx,preferred.y+dy);
 for(const y of[.76,.86,.66,.56,.46,.36,.26,.16])for(const x of[.5,.4,.6,.3,.7,.2,.8])add(w*x-width/2,h*y-height/2);
 candidates.sort((a,b)=>a.score-b.score);const {score,...rect}=candidates[0];return rect;
}
