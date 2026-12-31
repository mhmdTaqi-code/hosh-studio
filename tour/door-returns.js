import * as T from 'three'

// The partitions at these suite doors used to stop at the edge of the cut.
// Profiles are distances from each jamb axis to the two faces of the folded
// facade at 0, 1, 2, 3 and 4.26 m above its deck. On the south wall the
// return runs perpendicular to the partition, leaving the vision pane clear.
// BIM index, door id, handedness, perpendicular return, pairs of lengths.
const profiles=[
 [11,909,-1,true, [.621,.596,.572,.548,.524,.499,.475,.45,.415,.39]],
 [14,906,-1,false,[1.907,2.03,1.787,1.901,1.668,1.778,1.556,1.662,1.419,1.519]],
 [15,906,-1,false,[1.343,1.438,1.242,1.33,1.136,1.219,1.029,1.184,.887,1.205]],
 [16,905, 1,false,[2.069,2.022,1.885,1.834,1.698,1.644,1.509,1.453,1.27,1.211]],
 [24,903, 1,false,[2.509,2.337,2.211,2.036,1.911,1.732,1.611,1.429,1.237,1.049]],
 [24,905,-1,true, [.347,.323,.39,.367,.435,.411,.48,.457,.537,.514]],
 [25,903,-1,false,[2.546,2.787,2.247,2.507,1.939,2.218,1.613,1.914,1.173,1.509]]
]
export function jambReturns(schedule){
 const levels=new Map()
 for(const [level,id,hand,turn,ranges] of profiles){
  const key='high'+level
  const door=schedule[key]?.find(d=>d[6]===id&&d[4]==='suite')
  if(!door)continue
  const [x,y,a]=door,c=Math.cos(a),s=Math.sin(a)
  function point(u,v){
   const dx=hand*(turn?v:u),dy=turn?-u:v
   return [x+c*dx-s*dy,y+s*dx+c*dy]
  }
  const rings=[-.005,1,2,3,4.26].map((h,i)=>{
   const low=turn?.675:-.105,high=turn?.875:.105,start=turn?-.104:.67
   return [point(start,low),point(ranges[2*i],low),point(ranges[2*i+1],high),point(start,high)].map(p=>[...p,h])
  })
  if(!levels.has(key))levels.set(key,[])
  levels.get(key).push({rings,level})
 }
 // The blind at the corner of level 13 originally crossed the end of the
 // partition. Trim its fabric and lower rail together at the reveal.
 function trimBlind(group){
  const mesh=group.children.find(o=>o.userData.level===14&&o.userData.role==='soffit'&&o.material.name==='solid')
  if(!mesh)return
  const {position:p,color}=mesh.geometry.attributes
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i)
   if(Math.abs(x-91.098)>.016||Math.abs(y-144.608)>.016||p.getZ(i)<78.98||color.getX(i)>.082)continue
   p.setXY(i,x+.512,y+.512*.508/1.063)
  }
  p.needsUpdate=true
 }
 function install(group){
  trimBlind(group)
  for(const list of levels.values())for(const {rings,level} of list){
   const plate=group.children.find(o=>o.userData.level===level&&o.userData.role==='plate'&&o.material.name==='solid')
   if(!plate)continue
   const xyz=[],col=[],faces=[]
   const z=level*5+5.824
   for(const [i,ring] of rings.entries()){
    for(const [j,[x,y,h]] of ring.entries()){
     xyz.push(x,y,z+h)
     col.push(...(i?[133,124,107,255]:[93,87,75,255]))
     if(i){
      const a=i*4+j,b=i*4+(j+1)%4
      faces.push(a-4,b-4,b,a-4,b,a)
     }
    }
   }
   faces.push(0,2,1,0,3,2,16,17,18,16,18,19)
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
   geo.setAttribute('color',new T.Uint8BufferAttribute(col,4,true))
   geo.setIndex(faces);geo.computeVertexNormals();geo.computeBoundingBox();geo.computeBoundingSphere()
   const wall=new T.Mesh(geo,plate.material)
   wall.name='Plate / suite return';wall.userData={level,role:'partition'}
   wall.receiveShadow=wall.castShadow=true
   group.add(wall)
  }
 }
 // Apply the same footprint to collision, the route finder and the minimap.
 function protect(field,key){
  for(const {rings} of levels.get(key)||[]){
   const {grid,res,w,h}=field
   for(const ring of rings.slice(0,3)){
    const xs=ring.map(p=>p[0]),ys=ring.map(p=>p[1])
    const x0=Math.max(0,Math.floor((Math.min(...xs)-field.x-.6)*res)),x1=Math.min(w,Math.ceil((Math.max(...xs)-field.x+.6)*res))
    const y0=Math.max(0,Math.floor((Math.min(...ys)-field.y-.6)*res)),y1=Math.min(h,Math.ceil((Math.max(...ys)-field.y+.6)*res))
    for(let j=y0;j<y1;j++)for(let i=x0;i<x1;i++){
     let dist=1,inside=false
     const x=field.x+i/res,y=field.y+j/res
     for(let k=0;k<4;k++){
      const [a,b]=ring[k],[u,v]=ring[(k+1)%4],dx=u-a,dy=v-b
      if((b>y)!==(v>y)&&x<a+dx*(y-b)/dy)inside=!inside
      const t=T.MathUtils.clamp(((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy),0,1)
      dist=Math.min(dist,Math.hypot(x-a-t*dx,y-b-t*dy))
     }
     const n=j*w+i
     if(inside)grid[n]=0
     else if(dist<.56)grid[n]=Math.min(grid[n],Math.floor(dist*40))
    }
   }
  }
  return field
 }
 return {install,protect}
}
