// Orbit viewers share the same constrained-device policy. Do not start a
// second mesh download/decode while the previous one owns the worker.
// Check the destination at dispatch so quick navigation skips stale jobs.
export function meshLane(limited){
 let tail=Promise.resolve()
 return (load,valid)=>{
  if(!limited)return load()
  const task=tail.then(async()=>{
   if(!valid())return
   if(globalThis.scheduler?.yield)await scheduler.yield()
   else await new Promise(resolve=>setTimeout(resolve,0))
   if(valid())return load()
  })
  tail=task.then(()=>{},()=>{})
  return task
 }
}

// Sample completed motion frames only. Preserve the learned travel scale
// between gestures but always return to the original still buffer on release.
export function motionBudget(limited){
 let last=0,slow=0,fast=0,level=0
 return moving=>{
  if(!limited)return 1
  if(!moving){last=slow=fast=0;return 1}
  const now=performance.now(),ms=now-last
  if(last&&ms<1300){
   if(ms>55){slow+=ms>100?3:1;fast=0}
   else{slow=Math.max(0,slow-1);fast=ms<40?fast+1:0}
   if(slow>=6){level=Math.min(2,level+1);slow=0}
   else if(fast>=55){level=Math.max(0,level-1);fast=0}
  }else slow=fast=0
  last=now
  return [1,.81,.66][level]
 }
}

// Give the primary building a paint before the surrounding district begins.
// Leave the graphics queue to gestures and postpone work in background tabs.
export async function afterView(valid,busy){
 const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
 await frame()
 await frame()
 while(valid()&&(document.hidden||busy()))await frame()
 return valid()
}
