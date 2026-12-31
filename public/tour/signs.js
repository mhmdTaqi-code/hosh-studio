// Shop signs, set from real type. The packed letter meshes were decimated until
// counters closed and strokes tore. One distance-field sheet stays sharp at any
// reading distance and draws every sign in the mall in a single call.
import * as T from 'three'
export async function shopSigns(dirty){
 const [data,map]=await Promise.all([
  fetch('./passages/signs.json?v=1').then(r=>{if(!r.ok)throw Error('No signs');return r.json()}),
  new T.TextureLoader().loadAsync(new URL('./light/signs.webp?v=1',import.meta.url).href)
 ])
 map.colorSpace=T.NoColorSpace;map.flipY=false;map.anisotropy=8;map.needsUpdate=true
 const [W,H]=data.size,pos=[],uv=[],index=[]
 for(const [word,x,y,z,nx,ny,w,h] of data.signs){
  const [X,Y,tw,th,pad,aspect]=data.words[word]
  // Keep the surveyed letter height; Arabic takes its own natural width.
  let high=h,wide=h*aspect
  if(wide>w*1.18){high*=w*1.18/wide;wide=w*1.18}
  const px=high/(th-2*pad),a=wide/2+pad*wide/(tw-2*pad),b=high/2+pad*px
  const ux=-ny,uy=nx,cx=x+nx*.006,cy=y+ny*.006,n=pos.length/3
  for(const [s,t] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
   pos.push(cx+ux*a*s,cy+uy*a*s,z+b*t)
   uv.push((X+(s+1)/2*tw)/W,(Y+(1-t)/2*th)/H)
  }
  index.push(n,n+1,n+2,n,n+2,n+3)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index)
 g.computeBoundingBox();g.computeBoundingSphere()
 const m=new T.MeshBasicMaterial({name:'letters',map,color:new T.Color(1.32,1.12,.86),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})
 m.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
   float sdf=texture2D(map,vMapUv).r,edge=clamp(fwidth(sdf)*.75,.004,.5);
   float face=smoothstep(.5-edge,.5+edge,sdf);
   // A faint halo on the panel, as from a back-lit letter.
   float halo=.07*smoothstep(.02,.5,sdf)*smoothstep(.02,.5,sdf);
   diffuseColor.a*=max(face,halo);
   if(diffuseColor.a<.004)discard;`)
 }
 const o=new T.Mesh(g,m)
 o.name='Shop signs';o.userData={role:'interior'};o.renderOrder=1
 dirty?.()
 return o
}
