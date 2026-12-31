// Keep the two download/decompression pipelines busy without inflating the
// district and every interior batch together on a phone.
export async function loadBatches(keys,load,current){
 let cursor=0
 async function next(){
  while(cursor<keys.length&&current())await load(keys[cursor++])
 }
 await Promise.all([next(),next()])
}

// Keep full resolution on every device that can hold it. When walking runs late,
// spend less on edge samples first and on resolution last; a standing view is
// always drawn in full. If none of it helps it is undone, so a slow processor
// never costs sharpness.
export function motionBudget(sharp=false,touch=false){
 const steps=touch?[[1,0],[.9,0],[.8,0]]:sharp?[[1,8],[1,2],[.86,2],[.74,2]]:[[1,2],[.9,2],[.8,0]]
 let level=0,frames=0,sum=0,first=0,locked=0,lastMotion=-Infinity
 return (now,ms,moving)=>{
  if(!moving){
   if(now-lastMotion>150)frames=sum=0
   if(now-lastMotion>25000&&level){level--;first=0;lastMotion=now}
   return steps[0]
  }
  if(now-lastMotion<200&&ms<140){
   sum+=ms
   if(++frames>=14){
    const mean=sum/frames
    frames=sum=0
    if(mean>21.5&&now>locked){
     if(!level)first=mean
     if(level<steps.length-1)level++
     else if(mean>first*.93){level=0;locked=now+30000}
    }
   }
  }
  lastMotion=now
  return steps[level]
 }
}
