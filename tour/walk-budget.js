// Keep the two download/decompression pipelines busy without inflating the
// district and every interior batch together on a phone.
export async function loadBatches(keys,load,current,streams=2){
 let cursor=0
 async function next(){
  while(cursor<keys.length&&current())await load(keys[cursor++])
 }
 await Promise.all(Array.from({length:Math.min(keys.length,streams)},next))
}

// Only the approach can be seen from these street-level starts. Direct visits
// inside, including a lift or escalator arrival, always get their full room.
export function arrivalBatches(keys,mobile,zone,stop,nearStreet){
 const deferred=mobile&&zone==='clinic'&&(stop==='gate'||nearStreet)?
  ['H/inside','H/equipment']:[]
 return {front:keys.filter(key=>!deferred.includes(key)),later:deferred.filter(key=>keys.includes(key))}
}

// Yield through a real paint before a background job can start decoding or
// submitting meshes. No outstanding timer should keep a background tab alive.
export async function afterPaint(current){
 await new Promise(done=>requestAnimationFrame(()=>setTimeout(done,0)))
 return current()
}

// Frames are joined on the full screen grid, so a walking picture stays sharp at
// any of these scales; only how fast it settles changes. Without that pass the
// scale is the sharpness. Reserve the last rung for sustained severe stalls.
export function motionBudget(sharp=false,touch=false,joins=false){
 const steps=joins?(touch?[[.72,0],[.62,0],[.54,0],[.46,0]]:[[.77,0],[.67,0],[.58,0],[.5,0]]):touch?[[1,0],[.9,0],[.76,0]]:sharp?[[1,4],[1,2],[.9,2]]:[[1,2],[.9,2]]
 let level=joins?1:0,frames=0,sum=0,easy=0,lastMotion=-Infinity,lag=0
 return (now,ms,moving,goal=16.8)=>{
  if(!moving){if(now-lastMotion>150)frames=sum=lag=0;return steps[level]}
  // The former 140 ms outlier rejection skipped *every* sample on a 5 fps
  // device. Reject an isolated stall, not a sustained run of late frames.
  const gap=now-lastMotion,severe=touch&&gap<800&&ms>Math.max(55,goal*1.75)
  if(!severe)lag=0
  if(severe&&++lag>=3){
   level=Math.min(steps.length-1,level+1)
   lag=frames=sum=easy=0
  }else if(gap<200&&ms<140){
   sum+=ms
   if(++frames>=16){
    const mean=sum/frames
    frames=sum=0
    const normal=steps.length-(touch?2:1)
    if(mean>goal*1.22){easy=0;if(level<normal)level++}
    else if(mean<goal*1.04){if(++easy>(level>normal?3:22)&&level){level--;easy=0}}
   }
  }
  lastMotion=now
  return steps[level]
 }
}

// Even steps on any screen. A 165 Hz panel shows a new picture every second or
// third refresh; choosing one of them and keeping it feels lighter than hopping
// between the two, even when the average is the same.
export function cadence(floor=10.4){
 let tick=16.7,seen=0,last=0,every=1,late=0,count=0,held=0,retry=6000
 const fit=()=>Math.max(1,Math.ceil(floor/tick-.08))
 return {
  // Called on every animation frame, drawn or not.
  beat(now){
   const d=now-last;last=now
   if(d>2.5&&d<34){
    if(seen<40){tick=seen?Math.min(tick,d*.5+tick*.5):d;if(++seen===40)every=Math.max(every,fit())}
    else if(d<tick*1.4)tick+=(d-tick)*.02
   }
  },
  due(now,time){return now-time>=(every-.45)*tick},
  drew(now,ms){
   if(ms>140)return
   if(ms>(every+.6)*tick)late++
   if(++count<45)return
   const most=Math.max(fit(),Math.ceil(24/tick))
   if(late>13&&every<most){every++;held=now;retry=Math.min(60000,retry*1.8)}
   else if(late<2&&every>fit()&&now-held>retry){every--;held=now}
   late=count=0
  },
  get goal(){return Math.max(16.8,every*tick)},
  get state(){return [every,+tick.toFixed(2)]}
 }
}
