// Keep the two download/decompression pipelines busy without inflating the
// district and every interior batch together on a phone.
export async function loadBatches(keys,load,current){
 let cursor=0
 async function next(){
  while(cursor<keys.length&&current())await load(keys[cursor++])
 }
 await Promise.all([next(),next()])
}

// Keep full resolution on capable phones. Use a rolling budget with
// hysteresis so a door, shader warm-up or a brief pause can't cause thrashing.
export function motionBudget(sharp=false){
 let level=0,frames=0,late=0,fast=0,lastMotion=-Infinity
 const ratios=sharp?[1,.85,.7,.58]:[1,.9,.80]
 return (now,ms,moving)=>{
  if(!moving){
   if(now-lastMotion>150)frames=late=fast=0
   if(now-lastMotion>6500)level=0
   return 1
  }else{
   if(now-lastMotion<200&&ms<240){
    if(ms>38)late++
    fast=ms<26?fast+1:0
    if(++frames>=12){
     if(late>=8&&level<ratios.length-1){level++;fast=0}
     else if(fast>=60&&level){level--;fast=0}
     frames=late=0
    }
   }
   lastMotion=now
  }
  return ratios[level]
 }
}
