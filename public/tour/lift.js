import * as T from 'three'
import {batches,finish,veneer,smooth,moveTo,enamel,recycle,limit} from './mill.js?v=105'
const pi=Math.PI,code=n=>n<0?'B1':n===0?'G':'L'+String(n).padStart(2,'0')
const dir=(v,w)=>Math.atan2(Math.sin(v-w),Math.cos(v-w))
// A wide, softly reflected lobby light follows the eye over the brushed face.
// Local coordinates stay attached to each telescopic panel as it retracts.
function champagne(){
 const m=veneer(0xf0dfca,.53,true)
 m.roughness=.31
 m.metalness=.664
 m.envMapIntensity=1.18
 m.name='Satin brass • lift leaves'
 m.onBeforeCompile=s=>{
  s.vertexShader='varying vec2 faceUV;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n faceUV=position.xz+0.5;')
  s.fragmentShader='varying vec2 faceUV;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 eye=normalize(vViewPosition);
    float r=faceUV.y+.116*eye.y+.014*eye.x;
    float side=(1.-smoothstep(.008,.066,min(faceUV.x,1.-faceUV.x)));
    float header=exp(-111.*(r-.804)*(r-.804));
    float windowGlow=exp(-29.*(r-.226)*(r-.226));
    float floorBand=exp(-520.*(r-.061)*(r-.061));
    float edgeGlow=exp(-1600.*(r-.883)*(r-.883));
    vec3 warmBand=vec3(.75,.616,.46)*(.296*header+.108*windowGlow+.059*edgeGlow+.036*floorBand+.019);
    outgoingLight=outgoingLight*(.925-.18*side)+warmBand*(1.-side*.56);
    #include <opaque_fragment>
  `)
 }
 return m
}
// An etched, smoked panel in the bed lift. Project the rectangular light wells,
// oak panels, handrails and doorway using the reflected ray in cabin space.
// No second camera or screen-sized reflection buffer on the visitor's GPU.
function smokedCabin(open){
 const m=finish(0xacb5b3,.282,.59,{envMapIntensity:.29})
 m.onBeforeCompile=s=>{
  s.uniforms.liftOpen=open
  const io='varying vec2 glassPoint; varying vec3 lookRay;\n'
  s.vertexShader=io+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   mat4 pCab=modelMatrix*instanceMatrix;
   vec3 rayCab=(pCab*vec4(position,1.)).xyz-cameraPosition;
   glassPoint=vec2(3.137*position.x,1.692+1.152*position.z);
   lookRay=vec3(dot(rayCab,normalize(pCab[0].xyz)),dot(rayCab,normalize(pCab[1].xyz)),rayCab.z);
  `)
  s.fragmentShader=io+'uniform float liftOpen;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   vec2 slopeCab=lookRay.xz/max(.047,abs(lookRay.y));
   float sideCab=(1.59-sign(slopeCab.x)*glassPoint.x)/max(.001,abs(slopeCab.x));
   float capCab=(2.315-glassPoint.y)/max(.001,slopeCab.y);
   float dc=min(min(sideCab,capCab),3.24);
   vec2 hitCab=glassPoint+dc*slopeCab;
   float hx=abs(hitCab.x);
   vec3 steelCab=vec3(.23,.222,.19)*(1.-.29*smoothstep(.565,1.,hx));
   steelCab+=vec3(.158,.135,.093)*exp(-12.*(hitCab.y-1.83)*(hitCab.y-1.83));
   vec3 windowCab=vec3(.33,.34,.337)+vec3(.227,.212,.171)*smoothstep(.8,1.94,hitCab.y);
   windowCab-=.085*smoothstep(.2,.5,abs(fract(hitCab.x*2.)-.5));
   float openCab=1.-smoothstep(.0,.126,hx-.86*liftOpen+.09);
   vec3 farCab=mix(steelCab,windowCab,openCab);
   farCab*=1.-.43*smoothstep(.818,.997,hx);
   farCab*=1.-.74*smoothstep(2.02,2.174,hitCab.y);
   float planks=1.-smoothstep(.025,.146,abs(fract(dc*1.375)-.5));
   vec3 oak=vec3(.298,.22,.147)*(.87-.15*planks+.076*hitCab.y);
   oak+=vec3(.11,.105,.096)*exp(-dc*1.87);
   vec3 sidesCab=mix(farCab,oak,1.-smoothstep(3.03,3.28,sideCab));
   float tray=(1.-smoothstep(1.17,1.39,hx))*smoothstep(.172,.318,dc)*(1.-smoothstep(2.918,3.16,dc));
   tray*=.34+.66*smoothstep(.003,.076,abs(dc-1.548));
   vec3 glass=mix(sidesCab,vec3(.276,.26,.222)+vec3(.637,.563,.452)*tray,1.-smoothstep(min(3.24,sideCab)-.097,min(3.24,sideCab)+.082,capCab));
   outgoingLight=mix(outgoingLight,glass*vec3(.876,.956,.94)+vec3(.029,.033,.033),.672);
   #include <opaque_fragment>
  `)
 }
 return m
}
export function liftBank(scene,points,reduce,ui){
 const {t,box,show,close,go,transport,load,readout,sound}=ui
 let root,trim,face,units=[],here=null,current=0,med=false,level=0,ride=null,justLeft=false,arrive=false,pending=false
 const angleLight={value:0}
 const dict={
  bronzePanel:smokedCabin(angleLight),
  stone:finish(0xc9bea8,.352),dark:finish(0x202a2c,.319,.414),steel:veneer(0xefebdd,.819,true),
  door:champagne(),cast:finish(0x968876,.295,.59),brass:finish(0xcd9959,.268,.618),
  walnut:veneer(0x996343),pale:veneer(0xd6b78f),tile:finish(0xe2dbcb,.231,.125),
  black:finish(0x152020,.175,.586),go:finish(0x63e1bf,.198,.019,{emissive:0x368762}),
  cove:new T.MeshBasicMaterial({color:0xfff2db}),mirror:finish(0x9eafad,.131,.69,{envMapIntensity:.583})
 }
 function wingCab(u,B){
  // The two large bed lifts use the traced, opposing staircases. Architectural
  // jambs, indicator, etched labels and the hall call plate are in the room file.
  const {x,y,a,w,d,W}=u,h=u.h=2.386
  const z=level
  B('dark',0,-d*.5,.019,W,d,.037)
  B('tile',0,-d*.5,.041,W-.163,d-.203,.026)
  B('steel',0,-.013,.023,w+.151,.434,.046)
  for(let j=-2;j<=2;j++)B('dark',0,-.024+j*.059,.047,w+.03,.012,.009)
  for(const s of [-1,1]){
   B('brass',s*(W*.5-.201),-d*.518,.056,.011,d-.522,.003)
   B('brass',0,-d*.5+s*(d*.5-.261),.056,W-.405,.011,.003)
   const left=(W-w)*.5,u0=W*.5-.044
   B('steel',s*(W+w)*.25,-.233,h*.515,left+.012,.101,h+.081)
   B('black',s*(w*.5+.013),-.141,h*.504,.068,.174,h+.033)
   B('steel',s*u0,-d*.515,h*.5,.109,d-.042,h)
   B('dark',s*(u0-.048),-d*.508,.127,.065,d-.276,.168)
   for(let i=0;i<4;i++){
    const t=(d-.533)*.25,l=-.37-(i+.5)*t
    B('pale',s*(u0-.059),l,1.253,.048,t-.014,2.04)
    B('steel',s*(u0-.082),l,.783,.015,t-.014,.135)
   }
   B('cast',s*(u0-.148),-d*.619,.914,.045,d-.987,.049)
   for(const i of [-1,1])B('steel',s*(u0-.096),-d*.619+i*(d-.975)*.464,.914,.131,.036,.035)
   B('cove',s*(u0-.089),-d+.153,1.326,.046,.035,2.069)
   B('cove',s*(u0-.09),-d*.548,.186,.026,d-.722,.018)
   B('dark',s*(u0-.091),-.637,1.294,.051,.348,.938)
   B('black',s*(u0-.118),-.637,1.326,.025,.311,.839)
   for(let i=0;i<2;i++){
    B(i===current?'go':'steel',s*(u0-.141),-.635,1.143+i*.136,.035,.172,.092)
   }
   B('cove',s*(u0-.146),-.635,1.589,.026,.132,.021)
   B('dark',s*.984,-.927,h-.022,.069,.412,.045)
   B('cove',s*.984,-.927,h-.037,.041,.376,.022)
   B('black',s*.162,-.028,h-.068,.021,.061,.032)
  }
  B('steel',0,-d,1.245,W,.088,2.471)
  B('dark',0,-d+.065,1.225,W-.206,.052,2.315)
  B('bronzePanel',0,-d+.095,1.693,W-.219,.033,1.152)
  B('pale',0,-d+.092,.613,W-.226,.037,.96)
  B('brass',0,-d+.117,1.095,W-.224,.022,.013)
  B('steel',0,-d+.174,.916,W-.31,.047,.05)
  B('dark',0,-d/2,h+.049,W+.121,d+.07,.135)
  B('tile',0,-d/2,h+.011,W-.24,d-.166,.057)
  for(const t of [-1,1])B('cove',0,-d*.515+t*.729,h-.029,W-.777,1.397,.022)
  B('dark',0,-.318,2.223,w+.569,.12,.279)
  enamel(root,x,y+d-.129,z+1.713,0,1.016,.221,'مستشفى العمود الفقري','تصميم محمد تقي',{bg:'#243e3c',color:'#fcf9e9'})
  B('brass',0,-.387,2.216,.659,.029,.179)
  u.display=enamel(root,x,y+.408,z+2.216,pi,.631,.153,code(current)+'    ·    '+(u.wing===1?'B':'C'),null,{bg:'#102423',color:'#fcf2cf',size:.561,pixels:256})
 }
 function furnish(u,index,key){
  const {x,y,a,w,d,W,c,casework}=u,base=level
  const B=trim.axis(x,y,base,a),mini=key==='parking'
  if(u.wing)return wingCab(u,B)
  const h=u.h=mini?2.128:key.startsWith('gallery')?2.479:2.376
  const copper=med?'cast':'brass',tone=med?'pale':'walnut'
  const shell=mini?2.343:key==='high4'||key==='high39'?3.235:4.179
  if(casework){
   for(const s of [-1,1])B('stone',s*(W*.5+.091),-d*.5,shell*.5,.164,d+.241,shell)
   B('stone',0,-d-.096,shell*.5,W+.353,.187,shell)
   B('dark',0,-d*.5,shell-.129,W+.326,d+.192,.296)
   B(tone,0,-.047,(shell+h)*.5,W+.136,.263,shell-h)
  }
  B('steel',0,-.124,.025,W+.052,.517,.043)
  for(let i=-2;i<=2;i++)B('dark',0,-.047+i*.042,.048,W,.018,.009)
  B('dark',0,-d*.52,.019,W,d*.961,.034)
  B('tile',0,-d*.521,.037,W-.193,d-.27,.025)
  B(copper,0,-d*.5,.041,W-.247,.018,.014)
  B('steel',0,-d,h*.509,W+.132,.126,h*1.021)
  B(tone,0,.067,h+.087,W+.153,.163,.223)
  B('cast',0,.136,h+.017,w+.195,.112,.165)
  B('cove',0,.19,h-.04,w+.036,.027,.023)
  B('dark',0,-d*.5,h+.092,W+.026,d+.039,.157)
  B('tile',0,-d*.5,h+.014,W-.085,d-.134,.042)
  B('cove',0,-d*.54,h-.017,W*.658,d*.611,.028)
  B('dark',0,-d+.08,h*.5,W-.13,.069,h-.202)
  B('mirror',0,-d+.124,h*.706,W-.195,.031,h*.465)
  B(tone,0,-d+.116,h*.258,W-.18,.036,h*.455)
  B('cast',0,-d+.211,.917,W-.246,.043,.051)
  for(const side of [-1,1]){
   const px=side*(W*.5-.046),X=side*(w*.5+.065)
   B('steel',px,-d*.5,h*.5,.098,d,h)
   for(let i=0;i<4;i++)B(tone,px-side*.046,-.217-(i+.5)*(d-.336)/4,h*.5,.029,(d-.372)/4,h-.268)
   B('dark',px-side*.066,-d*.5,.152,.026,d-.277,.179)
   B('cast',px-side*.121,-d*.56,.917,.045,d*.695,.044)
   B('steel',px-side*.086,-d*.736,.916,.127,.042,.044)
   B('steel',px-side*.086,-d*.343,.916,.127,.042,.044)
   B('steel',px,-d*.095,h*.5,.089,d*.179,h)
   B('dark',px-side*.078,-.459,1.324,.045,.215,.749)
   for(let k=0;k<6;k++)for(const s of [-1,1]){
    B(k===4&&s===1?'go':'steel',px-side*.104,-.459+s*.049,1.1+k*.093,.026,.054,.054)
   }
   B('cove',px-side*.08,-d+.171,h*.514,.029,.037,h-.229)
   B('cast',X,.017,h*.5,.146,.342,h+.046)
   B(copper,X+side*.073,.181,h*.49,.023,.035,h*.975)
   B('dark',side*(w*.5+.011),.094,h*.496,.033,.061,h-.014)
   const left=(W-w)*.5-.092
   if(left>.012)B('steel',side*(w*.5+.098+left*.5),-.119,h*.508,left,.138,h*1.018)
   if(key==='parking'||key.startsWith('high')||med){
    if(left>.019)B(tone,side*(w*.5+.121+left*.5),.029,h*.508,left+.092,.238,h*1.016)
   }
   const call=side*(w*.5+(left>.235?.254:.082))
   if(side===1){
    B('black',call,.211,1.216,.131,.064,.338)
    for(const r of [-1,1])B(r===1?'go':'steel',call,.247,1.216+.072*r,.061,.022,.047)
   }
  }
  if(!key.startsWith("gallery")){
  const top=h+(mini?.118:.235)
  B('dark',0,.166,top,.616,.083,.224)
  enamel(root,x-.216*Math.sin(a),y+.216*Math.cos(a),level+top,a+pi,.551,.185,code(current),null,{bg:'#102321',color:'#f0dfb2',size:.74,pixels:192})
  }
  // Graphic centred on the back wall, visible in the open car.
  const Y=-d+.152
  enamel(root,x-Y*Math.sin(a),y+Y*Math.cos(a),level+1.752,a+pi,W*.579,.287,med?'مستشفى العمود الفقري':'برج الزمن','تصميم محمد تقي',{bg:med?'#294744':'#352b23'})
 }
 function redraw(){
  if(!face)return
  face.clear()
  angleLight.value=here?.wing?here.f:0
  for(const u of units){
   const {x,y,a,w,d,W,c,f,h}=u
   const B=face.axis(x,y,level,a),open=smooth(f)
   // Telescoping pairs nest inside the jambs instead of protruding into the next shaft.
   for(const s of [-1,1]){
    const n=u.wing?2:3,panel=w/(2*n),travel=w*.497
    for(let i=0;i<n;i++){
     const from=(i+.5)*panel,px=s*(from+open*(travel+panel*.5-from)),Y=(u.wing?-.068:.058)-i*.048
     B('door',px,Y,h*.503,panel+.016,.041,h-.083)
     B(i===0?'dark':'cast',px-s*panel*.493,Y,h*.496,.019,.047,h-.105)
     B('cast',px,Y,.085,panel+.011,.045,.066)
     if(!u.wing)B('cast',px,Y,h-.139,panel+.011,.045,.034)
    }
   }
  }
  face.commit()
 }
 function zone(key,n,z,arrival){
  med=key.startsWith('clinic')
  current=med?n:key==='parking'?-1:key.startsWith('high')?n-1:n
  level=z
  if(root)recycle(root)
  root=new T.Group();root.name='Passenger lift bank';scene.add(root)
  trim=batches(root,dict,192);face=batches(root,dict,128)
  const rows=[...(points[med?'clinic':key.startsWith('gallery')?'gallery':key]||[]),...(med?ui.bed?.[n]||[]:[])]
  units=(rows||[]).map(([x,y,a,w,d,W,casework,wing],index)=>({x,y,a,w,d,W,wing,c:Math.cos(a),s:Math.sin(a),casework,f:0,index}))
  units.forEach((u,i)=>furnish(u,i,key))
  trim.commit();redraw()
  here=null;ride=null;pending=false;justLeft=false;arrive=false
  readout.hidden=true
  if(arrival&&units.length){
   here=units[arrival.index%units.length]
   justLeft=true;arrive=true;sound?.('open')
   const [x,y]=point(here,-here.d*.52)
   return {x,y,yaw:-here.a,pitch:-.04}
  }
 }
 const point=(u,b)=>[u.x-u.s*b,u.y+u.c*b]
 function coordinates(u,x,y){return [(x-u.x)*u.c+(y-u.y)*u.s,-(x-u.x)*u.s+(y-u.y)*u.c]}
 function tick(x,y,z,dt,autowalk){
  if(!units.length||ride?.busy)return false
  let best=Infinity,u0=null,b=99
  if(Math.abs(z-level)<.497)for(const u of units){
   const [q,v]=coordinates(u,x,y)
   if(v<-u.d||v>(u.wing?3.998:med&&current===0?2.233:3.55)||Math.abs(q)>u.W*.5+.544||v<-.167&&Math.abs(q)>u.W*.5)continue
   const score=q*q+v*v*.259
   if(score<best){best=score;u0=u;b=v}
  }
  let moved=here!==u0,change=false
  if(ride)u0=ride.u
  if(here!==u0){pending=false;justLeft=false;arrive=false}
  here=u0
  for(const u of units){
   const q=u===here&&!ride&&(b<(med?1.568:2.115)||u.f>0&&b<(med?1.737:2.387))
   const step=moveTo(u.f,q?1:0,reduce?1:dt*1.236)
   if(step!==u.f){
    if(q&&u.f===0&&!arrive)sound?.('call')
    u.f=step;change=true
   }
  }
  if(change)redraw()
  if(ride)return true
  if(here){
   here.inside=b<-.426
   if(b>.335){justLeft=false;arrive=false}
   if(dt>0&&here.inside&&here.f===1&&!justLeft&&!autowalk){
    justLeft=true;pending=false;panel()
   }
  }
  return moved||change
 }
 const idFor=n=>here?.wing?(['','centralcab','eastcab'][here.wing]+(n?'1':'')):med?n===0?'lifts':n===1?'lifts1':n===2?'room':'clinic'+n:n===-1?'parking':n===0?'elevators':n<=2?'elevators'+n:'high'+(n+1)
 function panel(){
  if(!here||ride)return
  justLeft=true
  if(!show(here.wing?t('مصعد '+(here.wing===1?'الردهة':'الجناح الشرقي'),'Lift '+(here.wing===1?'B  ·  Central':'C  ·  East')):t('المصعد  ·  اختار الطابق','Lift  ·  Select floor'),'liftpanel'))return
  const title=(n)=>here.wing?(n===0?t('الأرضي','Ground floor'):t('الطابق الأول','First floor')):med?({0:t('الاستقبال','Reception'),1:t('الحديقة','Garden')})[n]||t('الرقود','Inpatients'):
   ({'-1':t('السرداب','Garage'),0:t('البهو','Lobby'),1:t('الجسر','Gallery'),2:t('الشرفة','Balcony'),3:t('السطح السفلي','Transfer'),13:t('الإطلالة','View'),38:t('السطح','Roof')})[n]||(n>=34?t('الخدمات','Services'):t('البرج','Tower'))
  box.classList.toggle('two-landings',!!here.wing)
  box.classList.toggle('local-bank',med)
  const info=document.createElement('div');info.className='liftinfo'
  info.textContent=t('أنت الآن في ','Now on ')+code(current)+'  ·  '+title(current)
  box.append(info)
  const all=document.createElement('div');all.className='liftlevels';box.append(all)
  for(let n=med?0:-1;n<=(here.wing?1:med?9:38);n++){
   const b=document.createElement('button')
   const a=document.createElement('strong');a.textContent=code(n);a.dir='ltr';b.append(a)
   b.setAttribute('aria-label',code(n)+' '+title(n))
   const desc=document.createElement('span');desc.textContent=title(n);b.append(desc)
   if(n===current){b.className='sel';b.disabled=true;b.setAttribute('aria-current','true')}
   b.onclick=()=>{
    const u=here
    if(!u)return
    const destination=idFor(n)
    close()
    const trip=ride={from:current,to:n,elapsed:0,u,id:destination,ready:false,
     duration:reduce?.337:1.069+Math.log1p(Math.abs(n-current))*.712}
    sound?.('close')
    readout.hidden=false
    readout.textContent=code(current)+'   '+(n>current?'↑':'↓')+'   '+code(n)
    load(destination).then(()=>{trip.ready=true}).catch(()=>{if(ride===trip){ride=null;readout.hidden=true;ui.failed()}})
   }
   all.append(b)
  }
  const quit=document.createElement('button');quit.className='liftleave'
  quit.textContent=t('اخرج من المصعد','Exit lift')
  quit.onclick=()=>{close();leave()};box.append(quit)
  all.querySelector('.sel')?.scrollIntoView({block:'nearest'})
 }
 function during(dt,visitor){
  const r=ride
  if(!r||r.busy)return null
  const u=r.u
  if(!u.f)r.elapsed+=dt
  const t=limit(r.elapsed/r.duration,0,1)
  const label=code(Math.round(r.from+(r.to-r.from)*smooth(t)))
  const text=label+'   '+(r.to>r.from?'↑':'↓')+'   '+code(r.to)
  if(text!==readout.textContent)readout.textContent=text
  if(u.display&&u.last!==label){
   u.last=label
   const tex=u.display.material.map,cn=tex.image,g=cn.getContext('2d')
   g.fillStyle='#112725';g.fillRect(0,0,cn.width,cn.height)
   g.fillStyle='#ffefce';g.font='600 36px Segoe UI';g.direction='ltr';g.textAlign='center';g.textBaseline='middle'
   g.fillText(label+'    '+(r.to>r.from?'↑':'↓')+'    '+(u.wing===1?'B':'C'),cn.width*.5,cn.height*.5);tex.needsUpdate=true
  }
  const [X,Y]=point(u,-u.d*.52)
  const k=reduce?1:1-Math.exp(-dt*7.84)
  const yaw=visitor.yaw+limit(dir(-u.a,visitor.yaw),-3.68*dt,3.68*dt)
  const next={x:visitor.x+(X-visitor.x)*k,y:visitor.y+(Y-visitor.y)*k,yaw:reduce?-u.a:yaw,pitch:visitor.pitch+(-.052-visitor.pitch)*k}
  if(t===1&&r.ready){
   r.busy=true
   transport(r.id,{index:u.index})
  }
  return next
 }
 function leave(){
  if(!here)return
  let p=point(here,med&&current===0?1.045:1.324)
  go(...p,'@out')
  arrive=false
 }
 function engage(){
  if(!here||ride)return
  if(here.inside){if(arrive)leave();else panel();return}
  pending=true
  go(...point(here,-here.d*.52),'@in')
 }
 function allows(x,y,X,Y){
  if(ride)return false
  if(!here)return true
  const [a,b]=coordinates(here,X,Y)
  if(Math.abs(b)>.147||Math.abs(a)>here.W*.5)return true
  return Math.abs(a)+.191<here.w*.497*smooth(here.f)
 }
 function hint(){
  if(!here||ride)return ''
  if(!here.inside)return t('ادخل المصعد','Enter lift')
  return arrive?t('اخرج من المصعد','Exit lift'):t('اختار الطابق','Select floor')
 }
 function route(x,y){
  const d=units.slice().sort((u,v)=>Math.hypot(u.x-x,u.y-y)-Math.hypot(v.x-x,v.y-y))
  if(!d.length)return
  go(...point(d[0],-.51*d[0].d),'@in')
 }
 return {zone,tick,allows,hint,during,engage,panel,route,
  // A slight turn reveals the return and handrail while stepping into a bed lift.
  get glance(){return here?.wing?-here.a+pi+limit((innerWidth/Math.max(innerHeight,1)-.79)*.385,0,.334):null},
  // Where the cabs stand on this floor, for the map.
  get places(){return units.map(u=>({centre:point(u,-u.d*.5),front:point(u,1.5)}))},
  get closed(){return !!ride&&ride.u.f===0&&ride.elapsed>.128},get available(){return units.length>0},get near(){return !!here},get inside(){return !!here?.inside}, get riding(){return !!ride}}
}
