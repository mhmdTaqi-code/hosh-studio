// Isolate the same registered bridge meshes used in the two skyline views.
import * as T from 'three'
export const segmentOf=(name)=>{const m=/^Baghdad\s*\/\s*([a-z]+)\s*\/\s*(deck|tunnel|works)\s*(\d+)/i.exec(name);return m?{id:m[1],way:Number(m[3])}:null}
export const fromRoad=(q,en)=>'roads.html?'+(en?'en=1&':'')+(q.has('hospital')?'hospital&':'')+'v=1#'+q.get('roads')+'/'+(Number(q.get('segment'))||0)
export async function includeRoads(places,q){
 const k=q.get('roads')
 const a=(await fetch('routes.json?v=1').then(r=>r.json())).roads
 for(const [id,data]of Object.entries(a)){
  if(id==='nisour')continue
  const slot=id===k&&data.routes[Number(q.get('segment'))]?Number(q.get('segment')):0
  const road={id,slot,items:data.routes,solo:false}
  places['rd-'+id]={n:'study',h:data.name,c:'BAGHDAD    /    '+String(Object.keys(a).indexOf(id)+1).padStart(2,'0'),
    width:500,zoom:39,pins:[],road,photo:id==='bratha'||id==='sarafiya'?'passby':'skysite',o:[],
    d:['مجسّم معزول لمسارات الطريق. المناسيب والدعامات تقديرية.','Isolated road geometry. Support details and levels are estimates.']}
 }
}
export function frameRoad(group,active,aspect){
 const r=active.road,chosen=r.items[r.slot]
 const b=new T.Box3(),p=new T.Vector3(),c=new T.Vector3()
 for(const o of group.children){
   const m=segmentOf(o.name)
   o.visible=m?.id===r.id&&(!r.solo||m.way===chosen.id)
   if(o.visible){
     o.updateMatrixWorld(true)
     if(!o.geometry.boundingBox)o.geometry.computeBoundingBox()
     b.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld))
   }
 }
 if(b.isEmpty())throw Error('No matching way for '+r.id)
 b.getCenter(c)
 // Sightline chosen transverse to the centreline. Catch straight chords and sharply curved ramps.
 let best=Infinity,eye=new T.Vector3()
 const fwd=new T.Vector3(),right=new T.Vector3(),up=new T.Vector3(),Z=new T.Vector3(0,0,1),tan=Math.tan(active.zoom*Math.PI/360)
 for(let a=.16;a<Math.PI;a+=Math.PI/16){
   const direction=new T.Vector3(Math.cos(a),Math.sin(a),.83).normalize()
   right.crossVectors(Z,direction).normalize();up.crossVectors(direction,right)
   let d=30
   for(const o of group.children){
     if(!o.visible)continue
     const pos=o.geometry.getAttribute('position'),skip=Math.max(1,Math.floor(pos.count/820))
     for(let i=0;i<pos.count;i+=skip){
       p.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld).sub(c)
       d=Math.max(d,p.dot(direction)+Math.max(Math.abs(p.dot(right))/(tan*aspect*(aspect<.8?.79:.775)),Math.abs(p.dot(up))/(tan*(aspect<.8?.51:.677))))
     }
   }
   if(d<best){best=d;eye.copy(direction)}
 }
 active.a=c.toArray();active.p=c.clone().addScaledVector(eye,best).toArray();active.ground=b.min.z-.1;active.width=Math.min(1600,best*tan*Math.max(1,aspect))
 return b
}
export function studyActions(road,t,box,btn,run,q){
 const choose=i=>{
   road.slot=i
   q.set('segment',i)
   history.replaceState(history.state,'','?'+q+'#rd-'+road.id);run()
 }
 const count=road.items.length
 if(count>1){
  box.append(btn(t('كل المسارات','All paths'),()=>{road.solo=false;run()},!road.solo))
  box.append(btn(t('عزل مسار','Isolate path')+' '+(road.slot+1),()=>{road.solo=true;run()},road.solo))
  box.append(btn(t('المسار التالي','Next path'),()=>{road.solo=true;choose((road.slot+1)%count)}))
 }
 box.append(btn(t('خريطة الطرق','Road map'),()=>location.assign(fromRoad(q,document.documentElement.lang==='en'))))
}
