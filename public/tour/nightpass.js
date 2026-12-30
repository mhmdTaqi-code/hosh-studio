import * as T from 'three'

// The actual spline, portal intervals and traffic placements come from the Blender scene.
// The near-camera layer is fetched on demand. All shading is static between input events.
let db
export async function references(){
 if(!db)db=await fetch('driver.json?v=1').then(r=>{if(!r.ok)throw Error('Missing street profile');return r.json()})
}
function basis(track){
 const {road,L,vehicles}=track
 const boxes=new Map()
 const index=(x,y)=>Math.floor(x/15)*4096+Math.floor(y/15)
 for(let i=0;i<road.length;i++){
  const [x,y]=road[i]
  for(let v=-1;v<2;v++)for(let u=-1;u<2;u++){
   const id=index(x+u*15,y+v*15)
   if(!boxes.has(id))boxes.set(id,[])
   boxes.get(id).push(i)
  }
 }
 const step=L/(road.length-1)
 return (geo)=>{
  const p=geo.attributes.position
  const arr=new Float32Array(p.count*3)
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i),group=boxes.get(index(x,y))
   let near=-1,d2=120
   if(group)for(const j of group){
    const row=road[j],a=x-row[0],b=y-row[1],s=a*a+b*b
    if(s<d2){near=j;d2=s}
   }
   if(near<0){arr[i*3+1]=85;continue}
   let r=road[near]
   const dt=((x-r[0])*r[3]+(y-r[1])*r[4])/step
   const j=Math.max(0,Math.min(near+(dt>0?1:-1),road.length-1))
   arr[3*i]=(near+dt)*step
   arr[3*i+1]=(y-r[1])*r[3]-(x-r[0])*r[4]
   arr[3*i+2]=z-(r[2]+Math.abs(dt)*(road[j][2]-r[2]))
  }
  return new T.BufferAttribute(arr,3)
 }
}
const vehicleID=(x,y,z)=>Math.round(x*100)+'/'+Math.round(y*100)+'/'+Math.round(z*100)
const idAt=(m,i=0)=>vehicleID(m[i+12],m[i+13],m[i+14])
const square=x=>x*x
function lightMap(track){
 // Soft tyre contacts, rear lamp and dipped beam spill, in longitudinal / crossfall coordinates.
 const {L,w,vehicles}=track
 const cols=128,rows=Math.ceil(L*5),pix=new Uint8Array(cols*rows*4)
 for(const [x,y,z,s,u,l,b] of vehicles){
  for(let i=Math.max(0,Math.floor((s-9)*rows/L));i<Math.min(rows,(s+20)*rows/L);i++){
   const a=(i+.5)*L/rows-s,d=Math.max(Math.abs(a)-.396*l,0),t=a-l/2
   for(let j=0;j<cols;j++){
    const k=4*(cols*i+j),v=Math.abs((j+.5)*14/cols-7-u)
    const h=Math.max(v-b*.375,0),shade=Math.exp(-3.04*(d*d+h*h))
    const tight=Math.exp(-8.4*(d*d+h*h))
    const front=t<0?0:Math.exp(-.19*t-square(v-b*.351)/(.322+.107*t+.016*t*t))
    const tail=a>-l*.438?0:Math.exp(-.71*Math.max(0,-a-l*.5)-square(v-b*.37)/.247)
    pix[k]=Math.max(pix[k],Math.round(shade*151+tight*98))
    pix[k+1]=Math.max(pix[k+1],Math.round(front*243))
    pix[k+2]=Math.max(pix[k+2],Math.round(tail*217))
   }
  }
 }
 const t=new T.DataTexture(pix,cols,rows)
 t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter
 t.generateMipmaps=true;t.needsUpdate=true
 return t
}
let grain
function noise(){
 if(grain)return grain
 const arr=new Uint8Array(65536)
 let a=5581
 for(let i=0;i<arr.length;i++){a^=a<<13;a^=a>>>17;a^=a<<5;arr[i]=a&255}
 grain=new T.DataTexture(arr,256,256,T.RedFormat)
 grain.wrapS=grain.wrapT=T.RepeatWrapping
 grain.magFilter=T.LinearFilter;grain.minFilter=T.LinearMipmapLinearFilter
 grain.generateMipmaps=true;grain.needsUpdate=true;return grain
}
function sign(track,i){
 const [x,y,z,t]=track.panel
 const messages=[null,['القادسية','Al-Qadisiyah'],['شارع دمشق','Damascus St'],['ساحة النسور','Nisour Sq'],['شارع بيروت','Beirut St'],['شارع يافا','Yafa St']]
 const canvas=document.createElement('canvas');canvas.width=1184;canvas.height=392
 const g=canvas.getContext('2d')
 const ink=g.createLinearGradient(0,0,0,392);ink.addColorStop(0,'#175958');ink.addColorStop(1,'#0b4444')
 g.fillStyle=ink;g.fillRect(0,0,1184,392)
 g.lineWidth=9;g.strokeStyle='#eee9ce';g.strokeRect(9,9,1166,374)
 g.fillStyle='#fffdeb';g.textAlign='center';g.direction='rtl'
 g.font='bold 146px Arial';g.fillText(messages[i][0],512,171,829)
 g.direction='ltr';g.font='bold 106px Arial';g.fillText(messages[i][1],512,311,850)
 g.beginPath();g.moveTo(1045,78);g.lineTo(1136,187);g.lineTo(1079,187);g.lineTo(1079,311);g.lineTo(1011,311);g.lineTo(1011,187);g.lineTo(954,187);g.closePath();g.fill()
 const stamp=new T.CanvasTexture(canvas);stamp.colorSpace=T.SRGBColorSpace;stamp.anisotropy=4
 const item=new T.Mesh(new T.PlaneGeometry(5.941,2.015),new T.MeshBasicMaterial({map:stamp,toneMapped:false}))
 item.position.set(x,y,z)
 item.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(Math.sin(t),-Math.cos(t),0),new T.Vector3(0,0,1),new T.Vector3(-Math.cos(t),-Math.sin(t),0)))
 item.name='Bilingual wayfinding · '+i
 item.userData={role:'signface',level:i,bottom:z}
 return item
}
// Light strips are at the pitch and offsets of the actual fittings in flyover.py.
// Areas beyond the covered box use daylight. The approach is still sunlit.
const tunnelIllumination=`
{
 float distS=vStation.x;
 float trans=abs(vStation.y);
 float above=vStation.z;
 float edge=roadDimensions.z-trans;
 float toFace=min(distS-roadDimensions.x,roadDimensions.y-distS);
 float inBox=smoothstep(-2.0,6.5,toFace);
 float centreHit=1.0-smoothstep(.025,.195,abs(above));
 float alongLight=abs(mod(distS-roadDimensions.x-.46+3.62,7.24)-3.62);
 float rel=max(alongLight-1.04,0.0);
 float under=max(4.987-above,0.);
 float lampReach=exp2(-(rel*rel+(edge-1.032)*(edge-1.032))/(1.02+under*.77+under*under*.135));
 float beamLine=exp2(-.177*rel*rel);
 vec2 uvLane=vec2(vStation.y/14.+.5,distS/roadDimensions.w);
 vec3 grip=texture2D(trafficInk,uvLane).rgb;
 vec2 baseS=vec2(distS,vStation.y+above*.713);
 float flake=texture2D(fleck,baseS*.456).r-.50;
 float spot=texture2D(fleck,baseS*.0771).r-.50;
 float mark=texture2D(fleck,baseS*.0091).r-.50;
 vec3 fillColor=vec3(.75,.827,.964),copper=vec3(1.,.839,.607);
 vec3 tintRoad=vec3(.154,.176,.226)+copper*(.12+.32*lampReach+.107*beamLine);
 float nearMouth=1.-smoothstep(0.,24.,toFace);
 vec3 rawBody=diffuseColor.rgb;
 vec3 finalStreet=outgoingLight;
#ifdef ITS_METAL
 float towardsCam=abs(dot(normalize(normal),normalize(vViewPosition)));
 float sheen=pow(1.-towardsCam,3.);
 vec3 glint=normalize(reflect(-normalize(vViewPosition),normal));
 float lineShine=exp(-180.*pow(abs(abs(glint.x)-.479),2.0))*smoothstep(.05,.66,glint.y);
 vec3 moody=rawBody*(tintRoad+.19*lampReach+fillColor*.23)*(.643+.37*smoothstep(-.3,.72,normal.y));
 moody+=outgoingLight*(.208+.13*lampReach+.2*sheen);
 moody+=copper*(.005+.078*sheen+.18*lineShine)*(.4+.6*beamLine);
 #ifdef ITS_GLASS
  moody=moody*.647+fillColor*.017+copper*lineShine*.235;
 #endif
 #ifdef ITS_PAINT
  moody+=copper*lineShine*.29;
 #endif
 #ifdef ITS_PATINA
  moody=moody*.79;
 #endif
 #ifdef ITS_TAIL
  moody=vec3(1.87,.039,.004)*(.67+.33*beamLine);
  finalStreet+=vec3(.31,.01,.0);
 #endif
 #ifdef ITS_LENS
  moody=vec3(1.78,1.565,1.203);
 #endif
 finalStreet=mix(finalStreet,moody,inBox);
#else
 float sideShine=exp(-max(0.,edge-.23)*1.5);
 float underSlab=smoothstep(4.79,5.19,above)*(1.-smoothstep(5.2,5.51,above));
 float ledProx=exp2(-2.5*(rel*rel+pow(abs(edge-1.032),2.)+pow(abs(4.977-above),2.)));
 vec3 dull=rawBody;
 vec3 midnight=dull*(tintRoad+vec3(.036,.06,.115))*(1.+.105*mark+.085*spot+.126*flake);
 // Pale precast panels and wash of the lights on the sawcut retaining walls.
 float wallArea=smoothstep(.32,.84,above)*(1.-smoothstep(4.97,5.24,above));
 float wallMask=smoothstep(roadDimensions.z-1.08,roadDimensions.z-.42,trans);
 float scallop=exp2(-rel*rel/(.49+.883*under));
 vec3 wallLight=fillColor*.234+copper*(.118+.067*beamLine+(.213+.925*smoothstep(.54,5.,above))*scallop);
 vec3 warm=dull*wallLight*(.95+.13*mark+.083*spot+.074*flake);
 warm*=.756+.244*smoothstep(.2,1.97,above);
 warm*=1.-.24*exp2(-sqB(above-4.58)*51.);
 midnight=mix(midnight,warm,wallMask);
 midnight*=1.-.25*wallMask*(1.-smoothstep(.2,1.21,above));
 midnight=mix(midnight,rawBody*vec3(.127,.144,.18)+rawBody*copper*(.071+.339*lampReach),underSlab);
 midnight+=ledProx*vec3(.411,.31,.19);
 float studs=step(rawBody.g*3.5+.012,rawBody.r)*wallMask*step(above,.79);
 midnight+=vec3(.236,.012,.003)*studs;
 // Slightly polished ruts, lamp reflections and finite contact patches.
 vec3 asp=rawBody*vec3(.85,.90,.934);
 float rut=abs(abs(trans-(roadDimensions.z-.85)*.5)-.79);
 float trackNoise=(spot*.203+mark*.148+flake*.367-.098*exp2(-rut*rut*9.));
 float verge=1.-.56*(1.-smoothstep(.42,1.22,edge));
 float bands=1.+trackNoise;
 float draw=exp2(-sqB(edge-1.176)*1.514);
 vec3 floorShade=asp*(tintRoad+.102*fillColor)*bands;
 floorShade+=copper*(.012+.054*draw)*(.43+.57*beamLine+.41*spot);
 floorShade*=verge;
 floorShade+=(vec3(.158,.151,.123)*grip.g+vec3(.109,.003,.001)*grip.b);
 floorShade*=1.-grip.r*.898;
 midnight=mix(midnight,floorShade,centreHit);
 finalStreet*=1.+centreHit*trackNoise*.86+(1.-centreHit)*(.05*mark+.044*spot+.082*flake);
 finalStreet*=mix(1.,verge*(1.-grip.r*.848),centreHit);
 midnight+=fillColor*(rawBody*.334+vec3(.033))*nearMouth;
 finalStreet=mix(finalStreet,midnight,inBox);
 #ifdef ITS_LIGHT
  finalStreet=mix(finalStreet*1.48,vec3(3.51,2.643,1.687),inBox);
 #endif
#endif
 float nearExit=smoothstep(51.,199.,length(vViewPosition))*.196*inBox;
 vec3 veil=mix(vec3(.178,.165,.162),vec3(.957,.941,.91),nearMouth);
 float inBounds=step(.02,edge)*step(-.17,above)*step(above,5.513);
 outgoingLight=mix(outgoingLight,mix(finalStreet,veil,nearExit),inBounds);
}
`
function roadMaterial(state,base,car){
 const key=(car?'auto.':'lane.')+base.name
 if(state.mats.has(key))return state.mats.get(key)
 const mat=base.clone()
 const flag=car?'ITS_METAL':base.name==='shine'?'ITS_LIGHT':'ITS_SCENE'
 const paint=car&&base.name==='vehicle'
 const kind=({vehicle:'ITS_PAINT',windshield:'ITS_GLASS',solid:'ITS_PATINA',stop:'ITS_TAIL',head:'ITS_LENS'})[base.name]||'ITS_SILVER'
 mat.customProgramCacheKey=()=> 'Nisour.Window6.'+key
 mat.onBeforeCompile=src=>{
  src.uniforms.trafficInk={value:state.tape}
  src.uniforms.fleck={value:noise()}
  src.uniforms.roadDimensions={value:state.params}
  const vcode=car?'vStation=lanePlace+position;':'vStation=lanePlace;'
  src.vertexShader='attribute vec3 lanePlace; varying vec3 vStation;\n'+(paint?'attribute vec3 coachTint; varying vec3 vCoach;\n':'')+src.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+vcode+(paint?'vCoach=coachTint;':''))
  src.fragmentShader='#define '+flag+'\n#define '+kind+'\nvarying vec3 vStation; uniform sampler2D fleck; uniform sampler2D trafficInk; uniform vec4 roadDimensions; float sqB(float x){return x*x;}\n'+(paint?'varying vec3 vCoach;\n':'')+src.fragmentShader.replace('#include <opaque_fragment>',tunnelIllumination+'\n#include <opaque_fragment>')
  if(paint)src.fragmentShader=src.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=vCoach;')
 }
 state.mats.set(key,mat)
 return mat
}
const passes=new Map()
let cleanup=null
function roll(o,state){
 const group=o.geometry,instances=o.isInstancedMesh
 const meta=Array.from({length:instances?o.count:1},(_,i)=>{
  const key=instances?idAt(o.instanceMatrix.array,16*i):vehicleID(o.position.x,o.position.y,o.position.z)
  const pos=state.byPlace.get(key)
  if(!pos)throw Error('Placement missing at '+key)
  return pos
 })
 function attribute(name,expand){
  const hex=meta.flatMap(expand)
  if(instances)group.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(hex),3))
  else{
   const v=new Float32Array(group.attributes.position.count*3)
   for(let i=0;i<v.length;i+=3)v.set(hex,i)
   group.setAttribute(name,new T.BufferAttribute(v,3))
  }
 }
 attribute('lanePlace',k=>[k[3],k[4],.022])
 if(o.material.name==='vehicle')attribute('coachTint',k=>k.slice(7,10))
}
function manageCars(o,state,undo){
 if(!o.isInstancedMesh){
  if(state.byPlace.has(vehicleID(o.position.x,o.position.y,o.position.z))){
   const v=o.visible;o.visible=false;undo.push(()=>{o.visible=v})
  }
  return
 }
 const n=o.count,m=o.instanceMatrix.array
 let k=0,original
 for(let i=0;i<n;i++){
  if(state.byPlace.has(idAt(m,i*16))){
   if(!original)original=m.slice()
   continue
  }
  if(k!==i)m.copyWithin(k*16,i*16,i*16+16)
  k++
 }
 if(original){
  o.instanceMatrix.needsUpdate=true;o.count=k
  undo.push(()=>{m.set(original);o.instanceMatrix.needsUpdate=true;o.count=n})
 }
}
export function streetLight(id,groups){
 if(cleanup){cleanup();cleanup=null}
 if(!id)return
 const track=db[id],extras=groups.get('carriages'),district=groups.get('district')
 if(!passes.has(id)){
  const state={id,track,params:new T.Vector4(track.a,track.b,track.w,track.L),tape:lightMap(track),mats:new Map(),
   byPlace:new Map(track.vehicles.map(row=>[vehicleID(...row),row])),map:basis(track),coords:new WeakMap()}
  extras.add(sign(track,id))
  passes.set(id,state)
 }
 const state=passes.get(id),undo=[]
 const grade=(o,car=false)=>{
  const base=o.material,received=o.receiveShadow
  o.material=roadMaterial(state,base,car)
  // Self-acne on the raking panels is avoided by the fitted lights and local contact field.
  o.receiveShadow=false
  const geom=o.geometry
  if(car){if(!geom.hasAttribute('lanePlace'))roll(o,state)}
  else{
   if(!state.coords.has(geom))state.coords.set(geom,state.map(geom))
   geom.setAttribute('lanePlace',state.coords.get(geom))
  }
  undo.push(()=>{o.material=base;o.receiveShadow=received})
 }
 cleanup=()=>{for(const fn of undo)fn()}
 const idPrefix=new RegExp('^Nisour\\s+/\\s+0'+id+'\\s+/')
 for(const o of district.children){
  if(/^Cars \//.test(o.name))manageCars(o,state,undo)
  if(idPrefix.test(o.name)||/^Nisour\s+\/\s+(Black and yellow|Divider lines)/.test(o.name))grade(o)
 }
 for(const item of extras.children){
  item.visible=item.userData.level===id
  if(!item.visible||item.userData.role==='signface')continue
  grade(item,item.userData.role==='roller')
 }
}
