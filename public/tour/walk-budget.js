// Keep the two download/decompression pipelines busy without inflating the
// district and every interior batch together on a phone.
export async function loadBatches(keys,load,current){
 let cursor=0
 async function next(){
  while(cursor<keys.length&&current())await load(keys[cursor++])
 }
 await Promise.all([next(),next()])
}

// Two slower moving-image settings, only after sustained frame misses.
// Keep the original pixel density for stationary details and screenshots.
export function motionBudget(){
 let scale=1,frames=0,late=0,lastMotion=-Infinity
 return (now,ms,moving)=>{
  if(!moving){
   if(now-lastMotion>300){frames=late=0;scale=1}
  }else{
   lastMotion=now
   if(ms<185&&scale>.76){
    if(ms>45)late++
    if(++frames>=16){
     if(late>=10)scale=scale===1?.87:.76
     frames=late=0
    }
   }
  }
  return scale
 }
}
