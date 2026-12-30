// Revit plan coordinates, metres. Rotations point from the seat towards its table.
export function furnish(field,rows){
 const seats=rows.map(([x,y,z,t,kind,access])=>({x,y,z,access,kind:kind||'terrace',u:Math.sin(t),v:-Math.cos(t),yaw:Math.PI-t}))
 const {res,w,h,grid}=field
 function stamp(x,y,r){
  const i=(x-field.x)*res,j=(y-field.y)*res,m=Math.ceil((r+.53)*res)
  for(let a=Math.max(0,Math.floor(i-m));a<Math.min(i+m+1,w);a++){
   for(let b=Math.max(0,Math.floor(j-m));b<Math.min(j+m+1,h);b++){
    const d=40*(Math.hypot(a-i,b-j)/res-r)
    const ix=a+b*w
    grid[ix]=Math.min(grid[ix],Math.max(0,Math.floor(d)))
   }
  }
 }
 for(const s of seats){
  // The indoor and bench footprints are baked directly from their finished geometry.
  if(s.kind!=='terrace')continue
  stamp(s.x,s.y,.259)
  const d=s.x>0?.714:.876
  stamp(s.x+s.u*d,s.y+s.v*d,.363)
 }
 return seats
}
export function closeBy(seats,x,y){
 if(!seats)return false
 return seats.some(s=>(x-s.x)**2+(y-s.y)**2<(s.kind==='bench'?26:36))
}
export function approach(field,x,y,heading){
 const options=[]
 for(const chair of field.tea){
  const {x:a,y:b,u,v}=chair,dist=Math.hypot(x-a,y-b)
  if(dist>6.21)continue
  const rear=1-((a-x)*Math.sin(heading)+(b-y)*Math.cos(heading))/Math.max(.01,dist)
  // Favor the river bank or the shopfront. Approach from the side, never over a table.
  const face=chair.kind==='cafe'?-v*2.35:chair.kind==='terrace'?(a>0?u*.856+v*.516:-u*.637-v*.769):.67
  // Hospital furniture has measured approaches. The last step also clears the head at seated height.
  if(chair.access?.length){
   for(const [rank,[p,q]]of chair.access.entries()){
    if(field.safe(p,q))options.push({chair,p,q,score:dist*.43+Math.hypot(p-x,q-y)*.54+rear*.42+rank*.053})
   }
   continue
  }
  if(chair.kind==='bench'||chair.kind==='lounge'){
   for(const lateral of [0,.55,-.55,.74,-.74]){
    const forward=chair.kind==='bench'?.627:Math.abs(lateral)>.4?.41:.721
    const p=a+forward*u-lateral*v,q=b+forward*v+lateral*u
    if(field.safe(p,q))options.push({chair,p,q,score:dist*.43+Math.hypot(p-x,q-y)*.54+rear*.42+Math.abs(lateral)*.29})
   }
   continue
  }
  const offsets=chair.kind==='office'?[[.552,-.179],[.701,-.156],[.565,-.308],[.748,-.268],[.819,-.478],[.502,-.437],[.576,-.598],[.391,-.706],[.174,-.726]]:chair.kind==='cafe'?[[.548,-.04],[.638,-.04],[.61,.055],[.592,-.167],[.74,.087],[.723,-.24]]:[[.72,-.04],[.86,-.04],[.662,-.185],[.644,.104],[.583,-.274],[.633,-.301],[.72,.246],[.565,.082],[.551,-.078]]
  for(const turn of [-1,1])for(const [r,bias] of offsets){
   const p=a-r*v*turn+bias*u,q=b+r*u*turn+bias*v
   if(!field.safe(p,q))continue
   // Approach from an open side and keep clear of planters, tables and neighbouring chairs.
   if(!field.safe(p*.955+a*.045,q*.955+b*.045))continue
   options.push({chair,p,q,score:dist*.46+Math.hypot(p-x,q-y)*.46+rear*.511+(.89-face)*.918+Math.abs(r-.72)*1.15+Math.abs(bias)*.7})
   break
  }
 }
 for(const o of options.sort((a,b)=>a.score-b.score).slice(0,17)){
  const path=field.route(x,y,o.p,o.q)
  if(!path)continue
  let a=x,b=y,len=0
  for(const [p,q]of path){len+=Math.hypot(p-a,q-b);a=p;b=q}
  if(len>9)continue
  return {chair:o.chair,path}
 }
 return null
}
