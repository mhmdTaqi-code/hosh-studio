import * as T from 'three'
import {finish,drifting,batches,panelTexture,enamel,limit} from './mill.js?v=104'
import {runs,rampHeight,treadSpeed} from './ride-path.js?v=66'
const ramps=runs(false),visitors=runs(true)
const pi=Math.PI,Y=new T.Vector3(0,1,0)
// Retain the native solid truss, glass rails and comb plates. Replace only
// the old fixed steps in the two metre-wide lanes on the live walk copy.
export function removeTreads(o){
 if(!o.name.endsWith('5 m rise / Escalator')||o.material.name==='laminate')return
 const g=o.geometry,v=g.getAttribute('position').array,inds=g.index.array,kept=[]
 for(let j=0;j<inds.length;j+=3){
  let cut=true
  for(let k=j;k<j+3;k++){
   const a=3*inds[k],x=Math.abs(v[a]),u=v[a+1],z=v[a+2]
   if(x<.422||x>1.478||Math.abs(u)>5.844||Math.abs(z-limit(2.5+.57735*(u+.315),0,5))>.518){cut=false;break}
  }
  if(!cut)kept.push(inds[j],inds[j+1],inds[j+2])
 }
 delete g.userData.cells
 g.setIndex(kept)
}
export function machines(scene,reduce,lite,hospitalOnly=false){
 const plant=new T.Group(),hospital=new T.Group(),mall=new T.Group()
 plant.name='Passenger movement';plant.add(hospital,mall);scene.add(plant)
 const mat={
  comb:finish(0xd2ad56,.329,.451),
  riser:finish(0x4d5150,.536,.416),steel:finish(0xb4b4b0,.316,.483),warm:finish(0x927556,.297,.582),
  rubber:finish(0x1b2022,.482,.061),panel:finish(0x988d7d,.29,.512),step:finish(0xe5e3de,.344,.267),
  glass:finish(0x9cd4e4,.149,.314,{transparent:true,opacity:.204,depthWrite:false,side:T.DoubleSide,forceSinglePass:true}),
  dim:new T.MeshBasicMaterial({color:0xffefdc}),ok:new T.MeshBasicMaterial({color:0x39dbac}),
  no:new T.MeshBasicMaterial({color:0xd75236})
 }
 mat.step.map=panelTexture(256,256,(g,w,h)=>{
  g.fillStyle='#565a59';g.fillRect(0,0,w,h)
  for(let i=0;i<64;i++){g.fillStyle='#a4a8a2';g.fillRect(0,i*4,w,2);g.fillStyle='#c0c2bd';g.fillRect(0,i*4,w,1)}
  g.fillStyle='#d5a53b';g.fillRect(0,0,w,5);g.fillRect(0,h-5,w,5);g.fillRect(0,0,9,h)
 })
 drifting([mat.step],!reduce)
 const staticH=batches(hospital,mat,192)
 const B=staticH.put
 const r=visitors[0]
 function slope(m,from,to,side,width,thick,h){
  const a=rampHeight(r,from),b=rampHeight(r,to)
  B(m,r.x+(from+to)*.5,r.y+side,(a+b)*.5+h,Math.hypot(to-from,b-a)+.012,width,thick,new T.Quaternion().setFromAxisAngle(Y,-Math.atan2(b-a,to-from)))
 }
 const D=Math.sqrt(3)*2.5
 for(const [a,b]of [[-5.402,-D],[-D,D],[D,5.402]]){
  slope('panel',a,b,0,2.703,.443,-.367)
  for(const s of [-1,1]){
   for(const d of [.075,1.268]){
    const p=d*s
    slope('steel',a,b,p,.144,.348,.089)
    slope('glass',a,b,p,.034,.913,.633)
    slope('warm',a,b,p,.056,.031,.319)
    slope('rubber',a,b,p,.111,.086,1.081)
    slope('dim',a,b,p,.116,.018,1.018)
    if(d===1.268)slope('steel',a,b,p,.142,.604,-.237)
   }
  }
 }
 for(const s of [-1,1]){
  const z=s===1?5.034:.033
  const X=r.x+s*5.402
  B('steel',X+s*.256,r.y,z-.007,.851,2.675,.054)
  for(let k=-4;k<=4;k++)B('riser',X+s*(.341+k*.066),r.y,z+.022,.012,2.644,.006)
  for(const side of [-1,1]){
   const a=r.y+side*r.lane
   B('comb',X-s*.105,a,z+.026,.19,1.056,.018)
   for(const k of [-1,1]){
    const b=r.y+side*(side===k?1.268:.075)
    // Return the handrail through the newel at both ends. Half-round glass,
    // dark rubber and the light strip share a tangent with the straight run.
    const center=r.base+(s>0?5:0)+.696,rad=.385
    for(let i=0;i<16;i++){
     const t=(i+.5)*pi/16,si=Math.sin(t),co=Math.cos(t)
     const rot=new T.Quaternion().setFromAxisAngle(Y,s*t)
     for(const [id,R,w,h] of [['rubber',rad,.111,.086],['dim',rad-.063,.094,.018]]){
       B(id,X+s*si*R,b,center+co*R,2*R*Math.tan(pi/32)+.009,w,h,rot)
     }
    }
    const pane=new T.Mesh(new T.CircleGeometry(rad-.045,18,s>0?-pi*.5:pi*.5,pi),mat.glass)
    pane.rotation.x=pi*.5;pane.position.set(X,b,center);pane.renderOrder=4;hospital.add(pane)
    B('steel',X+s*.178,b,z+.165,.5,.144,.303)
    B('warm',X+s*.182,b,z+.283,.49,.148,.018)
    B('rubber',X+s*.432,b,z+.173,.022,.129,.186)
    const u=X+s*.446
    if(s===-side){
      B('ok',u,b,z+.163,.007,.015,.088)
      for(const dir of [-1,1])B('ok',u,b+dir*.019,z+.192,.007,.061,.015,new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-dir*.785))
    }else B('no',u,b,z+.167,.007,.081,.019)
   }
  }
  B('steel',r.x,r.y+s*1.393,5.569,10.735,.051,.053)
  B('glass',r.x,r.y+s*1.393,5.278,10.712,.022,.552)
 }
 staticH.commit()
 const hosts=[[hospital,visitors]]
 if(!hospitalOnly)hosts.push([mall,ramps])
 let active=[],date=0,walked=-1e5,distance=0
 for(const [root,set]of hosts)for(const r of set){
  r.M=batches(root,mat,84)
  for(let s of [-1,1]){
   // Small travelling-direction signs seen from the landing.
   const X=r.x+r.s*s*(r.med?6.299:6.877),Y=r.y-s*r.lane
   const strip=enamel(root,X,Y,r.base+(s>0?5:0)+.037,r.s*s<0?-pi/2:pi/2,.694,.259,s>0?'↓   DOWN':'↑   UP','',{bg:'#125b48',size:.616,pixels:256})
   strip.rotation.x=0
   const green=enamel(root,X-s*r.s*.44,Y,r.base+(s>0?5:0)+.047,r.s*s<0?-pi/2:pi/2,.617,.395,'↑','',{bg:'#087251',size:.85,pixels:192})
   green.rotation.x=0
   const red=enamel(root,X,Y+2*r.lane*s,r.base+(s>0?5:0)+.04,0,.46,.27,'━','',{bg:'#8a3425',size:.85,pixels:128})
   red.rotation.x=0
   const plate=new T.Mesh(new T.BoxGeometry(.282,.721,.016),mat.warm);plate.position.set(X,Y,strip.position.z-.012);root.add(plate)
  }
  march(r,0)
 }
 function march(r,phase){
  const {M,lip}=r
  M.clear()
  for(let s of [-1,1]){
   const delta=phase*s,step=.4
   for(let i=-15;i<=15;i++){
    const u=i*step+delta%step
    if(Math.abs(u)>lip+.209)continue
    const a=Math.max(-lip,u-step*.496),b=Math.min(lip,u+step*.496)
    if(b-a<.01)continue
    const z=rampHeight(r,u)+.021,X=r.x+r.s*(a+b)*.5,y=r.y+s*r.lane
    M.put('riser',X,y,z-.161,b-a,.998,.303)
    M.put('step',X,y,z-.023,b-a,1.002,.046,r.s>0?0:pi)
   }
  }
  M.commit()
 }
 function zone(kind,lv){
  hospital.visible=kind==='clinic'&&lv<=1
  mall.visible=kind==='gallery'
  active=hospital.visible?visitors:mall.visible?ramps:[]
  date=0;walked=performance.now()
 }
 function tick(x,y,z,now,activity,assisted,dt,inSight){
  if(!active.length||reduce&&!assisted)return false
  // Same simulation clock for rider and treads, including low frame rates and pauses.
  distance=(distance+treadSpeed*dt)%40
  if(activity||assisted)walked=now
  if(!assisted&&!activity){
   if(now-walked>(inSight?37000:lite?2837:4682)||now-date<(inSight?71:lite?109:65))return false
  }
  let moving=false
  for(const r of active){
   if(Math.hypot(x-r.x,y-r.y,z-r.base-2.5)>18&&!assisted)continue
   march(r,distance);moving=true
  }
  date=now
  return moving
 }
 return {zone,tick}
}
