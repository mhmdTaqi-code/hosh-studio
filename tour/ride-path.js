// All measurements in the local Revit coordinates. Each ramp has two different
// lanes. The lane on the passenger's left or right is determined by its placement.
export const runs=clinic=>clinic?hospital:mall
const mall=[
 {x:265.906,y:163.087,s:-1,shift:.315,lane:.95,base:.73,lip:5.606,start:7.91,end:10,up:'escalator',down:'malldown'},
 {x:269.495,y:167.489,s:1,shift:.315,lane:.95,base:5.73,lip:5.606,start:7.95,end:8.45,up:'upperstep',down:'upperdown'}
]
const hospital=[{x:-17.086,y:95.533,s:1,shift:0,lane:.657,base:.039,lip:5.35,start:6.92,end:6.92,med:true,up:'hospitalstep',down:'hospitaldown'}]
export const treadSpeed=.693
const bound=x=>Math.min(Math.max(x,0),1)
const ease=t=>(t=bound(t))*t*(3-2*t)
export const rampHeight=(r,u)=>r.base+5*bound(.5+(u+r.shift)*.115470053838)
export function approachLane(med,lv,x,y){
 const tracks=runs(med)
 for(let j=0;j<tracks.length;j++){
  if(lv!==j&&lv!==j+1)continue
  const r=tracks[j],side=lv===j?1:-1,dir=r.s*side
  const gap=(r.x-x)*dir,across=y-r.y,offset=across-r.lane*side
  if(gap<3||gap>(med?8.7:11.1)||Math.abs(across)>r.lane+1.02)continue
  return {r,j,side,dir,gap,offset,aligned:Math.abs(offset)<(med?.52:.55),threshold:med?6.06:7.75}
 }
 return null
}
export function boarding(a,dx,dy){
 return !!(a&&a.aligned&&a.gap<=a.threshold&&a.dir*dx>.032&&Math.abs(dy)<Math.abs(dx)*1.6)
}
// A free-standing passenger rides at exactly the horizontal step speed. Ease out
// of the normal stride before the first comb and back up to stride speed outside it.
export function beginRide(info,z){
 const {side,r,gap}=info
 return {...info,initial:z,travel:-gap,finish:side>0?r.end:r.start}
}
export function advance(a,dt){
 const {side,r,finish,initial,offset,gap}=a
 const d=a.travel
 const pace=treadSpeed+(1.44-treadSpeed)*ease((Math.abs(d)-r.lip+.03)/.83)
 const u=a.travel=Math.min(finish,d+dt*pace)
 const progress=bound((u+gap)/(finish+gap)),entry=ease((u+gap)/Math.min(1.17,Math.max(gap-4.94,.35)))
 const exit=ease((u-r.lip)/Math.max(.36,finish-r.lip))
 const face=side*u
 // Dampen the change in pitch at the curved tracks under the upper/lower landings.
 const deck=(rampHeight(r,face-.25)+2*rampHeight(r,face)+rampHeight(r,face+.25))*.25
 return {x:r.x+a.dir*u,y:r.y+side*r.lane+offset*(1-entry),
  z:initial+(deck+.021-initial)*entry+((r.med?-.039:-.006)-.021)*exit,
  look:entry*(1-ease((u-1.9)/3.5)),progress,done:u>=finish,travel:u}
}