import {walkURL} from '../tour/spawn.js?v=113'
import * as T from 'three'
import {OrbitControls} from '../tour/OrbitControls.js'
import {load} from './read.js?v=105'
import {machines} from '../tour/conveyors.js?v=105'
let escalators
import {light} from './light.js?v=105'
import {sectors} from '../tour/sectors.js?v=105'
import {settled} from '../tour/early.js?v=105'
import {firstDraw} from '../tour/firstdraw.js?v=104'
import {prepare} from '../tour/roam.js?v=105'
import {frameSite} from './framing.js?v=1'
import {meshLane,afterView,motionBudget} from '../tour/orbit-stream.js?v=112'
import {beforeScene,cooldown,pace} from '../tour/preview-heat.js?v=3'
import visits from './visits.js?v=99'
import {detail} from '../tour/deep.js?v=3'
const $=x=>document.querySelector(x),all=x=>[...document.querySelectorAll(x)],V=(...p)=>new T.Vector3(...p)
const prefix=new URL(location.href),q=prefix.searchParams,en=q.has('en')||q.get('lang')==='en'
const compact=!q.has('full')&&matchMedia('(pointer:coarse),(max-width:760px)').matches
const lite=q.has('lite')||compact||(!q.has('full')&&(navigator.deviceMemory||8)<5)
const enqueue=meshLane(lite)
let dragging=false,loadingContext=0,lastDrag=-Infinity
const movement=matchMedia('(prefers-reduced-motion: reduce)')
let slow=movement.matches
const lang=pair=>pair[Number(en)],tr=(ar,eng)=>en?eng:ar,svg=id=>'<svg><use href="#'+id+'"/></svg>',pad=i=>('0'+i).slice(-2)
const root=$('#atlas'),stage=$('#stage'),can=$('#world'),pins=$('#markers'),label=$('#hint'),menu=$('#listall'),photos=$('#photograph'),still=$('#still')
if(en){
 document.documentElement.lang='en';document.documentElement.dir='ltr'
 document.title='The Spine Hospital • Atifiya, Baghdad'
 $('#title').textContent='The Spine Hospital';$('#address').textContent='Designed by Mohammed Taqi';$('#en').textContent='ع'
 for(const [k,t] of Object.entries({floor:'Floors',model:'Model',render:'Tour',movie:'Film'}))$('#'+k+' span').textContent=t
 for(const [k,t] of Object.entries({'exit-site':'Projects',menu:'All stops',more:'Zoom in',less:'Zoom out',home:'Reset view',expand:'Full screen',world:'Interactive model'}))$('#'+k).setAttribute('aria-label',t)
 $('#exit-site').href='../?lang=en#work'
}
$('#en').onclick=()=>{const u=new URL(location.href);u.searchParams.delete('lang');if(en)u.searchParams.delete('en');else u.searchParams.set('en','1');location.assign(u.href)}
$('#expand').onclick=()=>document.fullscreenElement?document.exitFullscreen():root.requestFullscreen?.()
if(!document.fullscreenEnabled)$('#expand').hidden=true
const info=await fetch('guide.json',{cache:'no-store'}).then(r=>r.json()).catch(error=>{window.modelIntro?.failed();throw error})
const order=Object.keys(visits).filter(k=>k!=='floors'&&(!visits[k].wait||info.decor))
const tour=[...new Set(('site main south portico gate welcome steps tea scan roofgarden westglass garden fold eastglazing eastlounge centralcab cabin eastcab eastwindow inpatientband wards carewing room emergency ambulance park manawi chai river medicalcity rail karkh karkhdoor karkher mudallal lanehomes riverrow depot orchard shops bustan pass overpass masjid bratha').split(' ').concat(order))].filter(k=>order.includes(k)&&info.shots[k])
const itinerary=()=>mode==='photo'?tour:order
function advance(k,direction){
 const seq=itinerary(),n=seq.indexOf(k)
 return seq[(n+direction+seq.length)%seq.length]
}
const route=$('#route'),index=$('.index')
let mode='model',current='',level=0,previous='site',nodes=[],scene,cam,renderer,orbit,sun,control,flight,spin,finalPaint=0,stamp=0,serial=0,time=0,last='site',tipTime=0
const groups=new Map(),queue=new Map()
let visibility=null,firstLook=null
function message(str,err){
 if(err)window.modelIntro?.cancel()
 clearTimeout(tipTime);label.hidden=!str;$('#hint span').textContent=str||'';$('#hint i').hidden=!!err
 if(err)tipTime=setTimeout(()=>label.hidden=true,4400)
}
function to(k,l,view){return '#'+(k==='floors'?'level-'+l:k)+(view==='photo'?'/view':'')}
function go(k,l=level,m=mode,replace=false){
 if(!visits[k])k=order[0]
 if(m==='photo'&&!info.shots[k]){if(k==='floors')m='floor';else return}
 const hash=to(k,l,m)
 if(location.hash!==hash)history[replace?'replaceState':'pushState'](null,'',hash)
 start()
}
function locationState(){
 let [name,m]=location.hash.slice(1).split('/')
 if(name.startsWith('level-')){level=T.MathUtils.clamp(parseInt(name.slice(6))||0,0,9);name='floors'}
 if(!name)name='site'
 const k=visits[name]?name:'site'
 if(m==='view'&&k!=='floors')return[info.shots[k]?k:info.primary,'photo']
 return [k,k==='floors'?'floor':'model']
}
let lastSize=0,lastHeight=0
function setSize(){
 if(!renderer)return
 const w=stage.clientWidth,h=stage.clientHeight
 if(!w||!h||lastSize===w&&lastHeight===h)return
 cam.aspect=w/h;cam.updateProjectionMatrix()
 resolution(false)
 renderer.setSize(w,h,false);sun.resize();lastSize=w;lastHeight=h;refresh()
}
function init(){
 if(renderer)return
 T.Object3D.DEFAULT_UP.set(0,0,1)
 renderer=new T.WebGLRenderer({canvas:can,antialias:true,powerPreference:'low-power',alpha:false})
 renderer.setPixelRatio(Math.min(devicePixelRatio,lite?1.4:1.875))
 scene=new T.Scene()
 cam=new T.PerspectiveCamera(41,1,.1,4300)
 cam.up.set(0,0,1);cam.position.set(-180,-383,225)
 orbit=new OrbitControls(cam,can);orbit.target.set(-25,101,2)
 orbit.enableDamping=false;orbit.zoomToCursor=false;orbit.dampingFactor=.083;orbit.screenSpacePanning=false
 orbit.rotateSpeed=.5;orbit.zoomSpeed=.91
 orbit.maxPolarAngle=Math.PI*.495;orbit.update()
 sun=light(renderer,scene,cam,lite)
 // Leave out what lies beyond the frame, or is finer than the screen can show.
 visibility=sectors(cam,renderer,groups,()=>{},false,null,true)
 sun.quick.cull=()=>{
  const plain=mode==='model'
  sun.quick.on=plain
  cam.updateMatrixWorld()
  if(!!visibility.update.open===plain)visibility.invalidate()
  visibility.update.open=!plain;visibility.update()
 }
 firstLook=firstDraw(renderer,scene,cam,(o,g)=>visibility.prime(o,g))
 setSize()
 orbit.addEventListener('change',refresh)
 orbit.addEventListener('start',()=>{
  if(compact){dragging=true;pins.style.visibility='hidden'}
  pauseMotion();moved=true;flight=null;spin=null;refresh()
 })
 orbit.addEventListener('end',()=>{
  if(compact){dragging=false;pins.style.visibility='';refresh()}
 })
 can.addEventListener('webglcontextlost',e=>{e.preventDefault();message(tr('تعذّر عرض المجسّم، جرّب إعادة فتح الجولة','Graphics paused. Please reopen the tour.'),true)})
 can.addEventListener('webglcontextrestored',()=>location.reload())
}
function request(id){
 if(!queue.has(id))queue.set(id,load(id,lite).then(group=>{
  groups.set(id,settled(group));scene.add(group);group.visible=false;return group
 }).catch(e=>{queue.delete(id);throw e}))
 return queue.get(id)
}
// The two aerial LODs share the survey, instance transforms and materials of
// shell, grounds, structure and district. Never display duplicate surfaces.
const aerial=()=>mode==='model'&&current==='site'&&!q.has('full')
let closeCampus=false,closeCity=false,openDistance=0,detailTicket=0
async function loadCloseup(){
 if(loadingContext===serial||dragging)return
 const ticket=++detailTicket,id=serial
 const valid=()=>ticket===detailTicket&&id===serial&&moved&&aerial()
 const {x,y}=orbit.target,d=cam.position.distanceTo(orbit.target)
 const outside=x< -220||x>145||y<38||y>175
 const campus=!outside&&d<Math.max(240,openDistance*(closeCampus?.77:.61))
 const city=outside&&info.area&&(d<390||Math.hypot(x+35,y-103)>330)
 const list=[]
 if(campus&&!closeCampus)list.push('shell','grounds','structure')
 if(city&&!closeCity)list.push('district')
 if(campus&&d<125&&info.decor&&!groups.has('inside'))list.push('inside')
 if(!list.length&&closeCampus===campus&&closeCity===city)return
 try{
  const fresh=list.filter(k=>!groups.has(k))
  await Promise.all(list.map(k=>enqueue(()=>request(k),valid)))
  for(const k of fresh){
   if(!valid()||dragging)return
   // Hand the part to the graphics card in small pieces, unseen, while the light one still shows.
   const g=groups.get(k)
   if(g.visible)continue
   await prepare(renderer,scene,cam,g)
   await firstLook(true,new Set(g.children))
  }
  if(!valid()||dragging)return
  if(!escalators){
   escalators=machines(scene,true,lite,true);escalators.zone('',0)
   const plant=scene.getObjectByName('Passenger movement'),all=new Set()
   plant.traverse(o=>all.add(o))
   await prepare(renderer,scene,cam,plant)
   await firstLook(true,all)
  }
  if(!valid()||dragging)return
  closeCampus=campus;closeCity=city
  toggleParts();renderer.shadowMap.needsUpdate=true;refresh()
 }catch(e){console.warn(e)}
}
function neighbours(k){
 const s=visits[k]
 if(k==='floors')return level===0?s.to:level===1?['wards','welcome']:['room','carewing','wards']
 return s.to.filter(x=>visits[x]&&(!visits[x].wait||info.decor))
}
function active(id,on){const el=$('#'+id);el.classList.toggle('active',on);el.setAttribute('aria-pressed',String(on))}
for(const [i,k]of order.entries()){
 const btn=document.createElement('button');btn.textContent=lang(visits[k].label);btn.dataset.name=k
 btn.onclick=()=>go(k);route.append(btn)
 const line=document.createElement('button');line.dataset.name=k
 line.innerHTML='<b>'+pad(i+1)+'</b>'+(info.shots[k]?'<img alt="" loading="lazy" src="'+info.shots[k].thumb+'">':'')+'<span>'+lang(visits[k].title)+'</span>'
 line.onclick=()=>{menu.close();go(k)};index.append(line)
}
function frameRoute(immediate=false){
 const b=route.querySelector('button.active')
 if(!b||b.hidden)return
 const a=route.getBoundingClientRect(),box=b.getBoundingClientRect()
 const dx=(box.left+box.right-a.left-a.right)/2
 if(Math.abs(dx)>1)route.scrollBy({left:dx,behavior:slow||immediate?'instant':'smooth'})
}
function controls(k){
 const seq=itinerary(),s=visits[k],n=seq.indexOf(k),floor=k==='floors'
 const site=k==='site'&&mode==='model'
 root.classList.toggle('overview',site)
 $('#motion').hidden=!site
 root.classList.toggle('elevation',mode==='photo'&&!!elevationStops[k]);root.classList.toggle('inside',!!s.inside);root.classList.toggle('picture',mode==='photo')
 $('#kicker').textContent=lang(s.kind)
 $('#now').textContent=floor&&level?tr('الطابق '+level,'Floor '+level):lang(s.title)
 $('#desc').textContent=floor&&level>=2?tr('مخطط الرقود المتكرّر من منسوب ١٠ إلى ٤٥ م وفق قطاع المشروع.','The typical inpatient layout repeats from +10 to +45 m, following the section.'):lang(s.body)
 $('#no').textContent=floor?'L '+pad(level):pad(n+1)+'  /  '+pad(seq.length)
 $('#plate').hidden=!floor
 $('#lvlText').textContent=tr('المنسوب','Level')
 $('#lvlVal').textContent=(level?'+':'')+(level*5)+' m'
 $('#raised').disabled=level>=9;$('#lowered').disabled=level<=0
 $('#render').hidden=!Object.keys(info.shots).length
 $('#movie').hidden=!info.clips
 for(const key of ['model','floor','render'])active(key,key==='render'?mode==='photo':key===mode)
 for(const btn of all('[data-name]')){
  const pos=seq.indexOf(btn.dataset.name)
  btn.hidden=pos<0;btn.style.order=pos
  if(btn.firstElementChild?.tagName==='B')btn.firstElementChild.textContent=pad(pos+1)
  if(btn.dataset.name===k)btn.setAttribute('aria-current','step');else btn.removeAttribute('aria-current')
  btn.classList.toggle('active',btn.dataset.name===k)
 }
 if(route.dataset.mode!==mode){
  const orderButtons=host=>{const items=new Map([...host.children].map(btn=>[btn.dataset.name,btn]));for(let id of seq)if(items.has(id))host.append(items.get(id))}
  orderButtons(route);orderButtons(index);route.dataset.mode=mode
  frameRoute(true)
 }else frameRoute()
 
 $('#walk').href=walkURL('hospital',en,floor?'':k,!floor&&['garden','roofgarden'].includes(k)?'garden0':'')
 $('#walk span').textContent=tr('المشي','Walk')
 $('#walk').title=!floor&&['garden','roofgarden'].includes(k)?tr('ابدأ من حديقة الاستشفاء','Start in the healing garden'):tr('ابدأ المشي من المدخل الرئيسي','Walk from the main entrance')
 $('#eyes').setAttribute('aria-label',tr('إخفاء أو إظهار الأدوات','Show or hide controls'))
 $('#sources').href='sources.html'+(en?'?en=1':'')
 $('#sources').title=tr('المراجع ودرجة المطابقة','Sources and accuracy')
 $('#sources').setAttribute('aria-label',$('#sources').title)
 $('#download').hidden=mode!=='photo'
 if(mode==='photo'){
  const a=$('#download')
  a.title=tr('فتح الصورة كاملة','Open full size')+' · '+info.shots[k].width+' × '+info.shots[k].height
  a.setAttribute('aria-label',a.title)
  a.href='https://raw.githubusercontent.com/mhmdTaqi-code/hosh-studio/main/originals/hospital/'+info.shots[k].base+'full.jpg'
 }
 const next=floor?(level>1?'room':level===1?'wards':'welcome'):advance(k,1)
 $('#playnext span').textContent=lang(visits[next].label)
 $('#playnext').onclick=()=>go(next)
}
// Both storeys share the original east curtain mesh. Slice it in world Z with
// local materials so the adjoining wing, reflections and shadows stay intact.
const cutMaterials=new WeakMap()
const cutRange=[new T.Plane(V(0,0,1)),new T.Plane(V(0,0,-1))]
function returnVisible(o,slice,lv){
 const portal=o.name==='Patient services / Travertine portal'
 if(!portal&&!o.name.startsWith('Inpatient return / '))return !slice
 let pair=cutMaterials.get(o)
 if(slice&&!pair){
  const original=o.material,cut=original.clone()
  cut.defines={...original.defines}
  cut.onBeforeCompile=original.onBeforeCompile
  cut.customProgramCacheKey=original.customProgramCacheKey
  cut.clippingPlanes=cutRange
  cut.clipShadows=true
  pair={original,cut}
  cutMaterials.set(o,pair)
 }
 if(pair)o.material=slice?pair.cut:pair.original
 return !slice||!portal||lv===0
}
function toggleParts(){
 const s=visits[current],floor=mode==='floor',inside=!!s.inside,lv=floor?level:(s.l??0)
 const slice=floor&&lv<2
 const lobby=current==='steps'
 const overview=aerial(),distant=overview&&!closeCampus
 if(!distant&&!escalators)escalators=machines(scene,true,lite,true)
 escalators?.zone(distant?'':'clinic',lv)
 renderer.localClippingEnabled=slice
 if(slice){cutRange[0].constant=-5*lv;cutRange[1].constant=5*(lv+1)}
 for(const [k,g]of groups){
  g.visible=k==='shell'?!floor||slice:floor?['structure','equipment','inside'].includes(k):k!=='equipment'||inside
  if(k==='campus')g.visible=distant
  else if(k==='context')g.visible=!floor&&(overview?!closeCity:!groups.has('district'))
  else if(k==='district')g.visible=!floor&&(!overview||closeCity)
  else if(distant)g.visible=false
  if(!g.visible)continue
  for(const o of g.children){
   const {level:j,role}=o.userData
   let on=true
   if(k==='shell')on=returnVisible(o,slice,lv)
   else if(floor)on=j===lv
   else if(k==='structure')on=(role==='plate'?(!inside||j<=lv+1):(inside?j===lv:j<=1||/Partitions|Structure/.test(o.name)))
   else if(k==='equipment')on=j===lv
   else if(k==='inside'){
    const planted=/Garden •/.test(o.name+' '+o.userData.group)
    on=planted&&!inside?j<=1:j===lv
   }
   if((lobby||current==='garden')&&j<=1&&['structure','inside','equipment'].includes(k))on=true
   if(lobby&&k==='structure'&&role==='plate'&&j===2)on=true
   if(floor&&role==='decoration'&&/ceiling|soffit|suspended|cove/i.test(o.name))on=false
   o.visible=on
  }
 }
 visibility?.invalidate()
}
// On the long elevations, keep the ribbon windows, the bay and the
// skylights clear. Mark the adjacent approaches; exact anchors stay on
// the geometry in model mode.
const elevationStops={
 site:{gate:[.587,.652],emergency:[.139,.762],park:[.228,.343],fold:[.734,.379],inpatientband:[.646,.112],roofgarden:[.378,.318],south:[.304,.689],karkhdoor:[.084,.194],river:[.827,.084],shops:[.829,.878]},
 main:{emergency:[.158,.825],portico:[.511,.762],gate:[.697,.804],fold:[.862,.558],south:[.424,.365],inpatientband:[.705,.212],site:[.236,.276]}
}
function screenPins(k){
 pins.replaceChildren()
 const overview=mode==='model'&&k==='site'
 const choices=mode==='photo'?(info.shots[k].links||[]).filter(q=>info.shots[q.tag]):(overview&&compact?['gate','wards','emergency']:neighbours(k)).map(tag=>({tag}))
 if(mode==='photo'&&visits[k].closeups)choices.unshift(...visits[k].closeups.map(([name,x,y,z])=>({name,x,y,z})))
 nodes=choices.map(({tag,x,y,name,z})=>{
  if(mode==='photo'&&elevationStops[k]?.[tag])[x,y]=elevationStops[k][tag]
  const b=document.createElement('button')
  if(name){
   b.className='mark dark'
   b.setAttribute('aria-label',tr('تكبير ','Zoom in on ')+lang(name))
   b.innerHTML=svg('view')+'<span>'+lang(name)+'</span>'
   b.onclick=()=>lens.aim(x,y,z)
   pins.append(b);return {b,x,y}
  }
  b.className='mark'+(tag==='gate'||tag==='welcome'?' dark':'')
  b.setAttribute('aria-label',lang(visits[tag].title))
  b.innerHTML=svg(visits[tag].inside?'view':tag==='floors'?'plan':'plus')+'<span>'+lang(visits[tag].label)+'</span>'
  b.onclick=()=>go(tag,tag==='floors'?(k==='wards'?2:visits[k].l||0):level)
  const pt=V(...visits[tag].pin)
  if(mode==='floor')pt.z=level*5+1.2
  if(mode==='floor'&&tag==='garden')pt.z=level*5+1.22
  if(mode==='floor'&&tag==='welcome')pt.set(-15.9,86.59,1.2)
  if(mode==='floor'&&tag==='room')pt.set(31,130.7,level*5+1.3)
  if(mode==='floor'&&tag==='emergency')pt.set(-178.6,80.58,1.2)
  pins.append(b);return {b,pt,x,y}
 })
}
function placePins(still=false){
 const w=stage.clientWidth,h=stage.clientHeight,occupied=[]
 const floor=mode==='floor',isSmall=w<752
 const blocked=['#zoom','#tools','#plate'].map(x=>$(x).getBoundingClientRect()).filter(r=>r.width>0&&r.height>0)
 const barOffset=stage.getBoundingClientRect().top
 const footTop=$('#foot').getBoundingClientRect().top-barOffset
 const pinBottom=footTop>0?Math.min(h-25,footTop-25):h-30
 const overlap=(x,cy,l=24,up=24)=>{const y=cy+barOffset;return blocked.some(r=>x+l>r.left&&x-l<r.right&&y+24>r.top&&y-up<r.bottom)}
 const d=V()
 for(const {b,pt,x,y}of nodes){
  let cx,cy,valid=true
  if(mode==='photo'){
   const frame=lens.frame()
   cx=frame.left+x*frame.w;cy=frame.top+y*frame.h
   valid=lens.get().zoom<=1.55
  }else{
   d.copy(pt).project(cam)
   cx=(1+d.x)*.5*w;cy=(1-d.y)*.5*h;valid=d.z>=-1&&d.z<=1
  }
  let gap=isSmall?40:52
  const close=occupied.some(([u,v])=>Math.abs(cx-u)<gap&&Math.abs(cy-v)<gap)
  b.hidden=!valid||close||overlap(cx,cy)||cx<(floor?86:23)||cx>w-29||cy<Math.max(22,(isSmall?120:90)-barOffset)||cy>pinBottom||!!flight||!!spin
  if(b.hidden)continue
  const expand=!(mode==='model'&&current==='site')&&(mode!=='photo'||(!elevationStops[current]&&occupied.length<3))&&!overlap(cx,cy,69,73)&&(!isSmall||!occupied.length)&&!occupied.some(([u,v])=>Math.abs(cx-u)<119&&Math.abs(cy-v)<75)&&cx>71&&cx<w-71&&cy>Math.max(72,(isSmall?166:128)-barOffset)
  occupied.push([cx,cy])
  b.style.left='0';b.style.top='0'
  b.style.transform='translate3d('+cx+'px,'+cy+'px,0) translate(-50%,-50%)'
  b.setAttribute('aria-expanded',String(expand))
 }
}
const motion=$('#motion')
let playing=false,siteFrame=null,phase=0,lastTick=0,interacted=false,moved=false
function switchMotion(on){
 playing=on
 lastTick=0
 const text=on?tr('إيقاف الحركة','Pause motion'):tr('تشغيل الحركة','Play motion')
 motion.title=text
 motion.setAttribute('aria-label',text)
 motion.querySelector('path').setAttribute('d',on?'M8 6v12m8-12v12':'M7 5l11 7-11 7Z')
}
function pauseMotion(){
 interacted=true
 if(playing){switchMotion(false);refresh()}
}
motion.onclick=()=>{
 if(playing){pauseMotion();return}
 if(!renderer||!siteFrame||current!=='site')return
 if(moved||flight||spin){spin=null;point('site',true)}
 switchMotion(true);refresh()
}
movement.addEventListener('change',e=>{slow=e.matches;if(slow)pauseMotion()})
addEventListener('pointerdown',e=>{if(!window.modelIntro&&!motion.contains(e.target))pauseMotion()},true)
addEventListener('keydown',e=>{if(!window.modelIntro&&!motion.contains(e.target))pauseMotion()},true)
function fitSite(p,a){
 const {width:w,height:h,top}=stage.getBoundingClientRect()
 const foot=$('#foot').getBoundingClientRect()
 const bars=[$('#tools'),$('#zoom')].map(b=>b.getBoundingClientRect())
 const horizontal=bars.some(b=>b.width>b.height)
 const bottom=foot.height?Math.min(h,foot.top-top-8):h-10
 const head=horizontal?Math.max(...bars.map(b=>b.bottom-top))+8:10
 const side=horizontal?11:Math.max(12,...bars.map(b=>Math.min(b.right,w-b.left)+10))
 siteFrame=frameSite(w,h,Math.max(w*.5,w-2*side),Math.max(h*.4,bottom-head))
 // Offset only the projection. The orbit pivot stays in the building.
 cam.setViewOffset(w,h,0,(h-bottom-head)/2,w,h)
 a.fromArray(siteFrame.aim);p.fromArray(siteFrame.position(phase))
 openDistance=p.distanceTo(a)
 if(aerial()&&(closeCampus||closeCity)){
  closeCampus=closeCity=false;toggleParts()
 }
 moved=false
 return siteFrame.fov
}
addEventListener('baghdad-surface',()=>refresh())
const travelBudget=motionBudget(compact)
function resolution(moving){
 if(!compact)return
 // Only the moving buffer changes. Retain the full-size ambient occlusion
 // target between gestures and restore the original ratio on the last paint.
 const ratio=Math.min(devicePixelRatio,moving?(playing?1.12:1):1.4)*travelBudget(moving)
 if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio)
}
function refresh(){
 if(!renderer||mode==='photo'||document.hidden||cooldown())return
 if(!stamp)stamp=requestAnimationFrame(draw)
 clearTimeout(finalPaint)
 if(!playing)finalPaint=setTimeout(()=>{
  if(!flight&&!spin&&!playing&&!dragging&&renderer&&mode!=='photo'&&!document.hidden){
   resolution(false)
   sun.paint(true,orbit.target);placePins(true)
   if(moved&&aerial())loadCloseup()
  }
 },174)
}
addEventListener('preview-resume',refresh)
document.addEventListener('visibilitychange',()=>{lastTick=0;refresh()})
function draw(t){
 stamp=0
 if(!renderer||mode==='photo'||document.hidden||cooldown())return
 if(dragging&&t-lastDrag<pace(32)){stamp=requestAnimationFrame(draw);return}
 lastDrag=t
 if(playing&&siteFrame){
  if(lastTick&&t-lastTick<pace(compact?32:21)){stamp=requestAnimationFrame(draw);return}
  if(lastTick)phase+=Math.min(90,t-lastTick)*Math.PI/11500
  lastTick=t
  cam.position.fromArray(siteFrame.position(phase))
 }
 if(flight){
  const a=flight,f=Math.min(1,(t-a.start)/a.dur),e=.5-.5*Math.cos(Math.PI*f)
  cam.position.lerpVectors(a.from,a.to,e)
  cam.position.z+=Math.sin(Math.PI*e)*a.lift
  orbit.target.lerpVectors(a.old,a.aim,e)
  cam.fov=T.MathUtils.lerp(a.before,a.after,e)
  if(f>=1)flight=null
 }
 if(spin){
  const a=spin,f=Math.min(1,(t-a.start)/a.dur),e=.5-.5*Math.cos(Math.PI*f)
  cam.position.lerpVectors(a.from,a.to,e)
  if(f>=1)spin=null
 }
 const dist=cam.position.distanceTo(orbit.target)
 cam.near=visits[current]?.inside?.036:Math.max(.075,Math.min(22,dist*.022))
 cam.far=Math.max(3000,dist*7.5);cam.updateProjectionMatrix()
 orbit.update();cam.updateMatrixWorld()
 resolution(dragging||playing||flight||spin)
 sun.paint(false,orbit.target);if(!dragging)placePins()
 if(siteFrame && current==='site' && label.hidden && !cooldown())window.modelIntro?.ready()
 if(flight||spin||playing)refresh()
}

function point(k,instant=false){
 const s=visits[k],floor=k==='floors',upper=floor&&level>=2,inside=!!s.inside
 let p=V(...s.p),a=V(...s.a),w=s.w,f=s.f||39
 orbit.minDistance=inside?.61:floor?10:3.2;orbit.maxDistance=inside?22:2350
 orbit.minPolarAngle=inside?.258:.006;orbit.maxPolarAngle=inside?2.93:floor?1.09:s.area?1.983:1.554
 orbit.enablePan=!inside
 if(floor){
  if(upper){p.set(41,38,level*5+151);a.set(41,108,level*5);w=76}
  else {p.set(-29,-16,362);a.set(-29,104,level*5)}
 }
 cam.clearViewOffset()
 if(k==='site'){
  f=fitSite(p,a)
  instant=true
 }else if(s.portrait){
  // The normal dolly-back moves the observer into a tree. Stay in front of
  // the canopy and fit the door plus all nine bays with the lens instead.
  if(cam.aspect<1.04){p.fromArray(s.portrait.p);a.fromArray(s.portrait.a)}
  const width=cam.aspect<1.04?s.portrait.w:w
  f=Math.max(f,Math.min(126,360/Math.PI*Math.atan(width/(2*p.distanceTo(a)*cam.aspect))))
 }else if(!inside){
  const d=p.distanceTo(a),target=w*(floor?1.16:1.079)/(2*Math.tan(f*Math.PI/360)*cam.aspect)
  if(target>d&&(!s.area||cam.aspect>.88))p.sub(a).multiplyScalar(target/d).add(a)
 }else if(cam.aspect<1)f=Math.min(89,f*1.25)
 let delta=p.distanceTo(cam.position)
 sun.exposure(a,Math.max(w,inside?20:w),-.715,!floor&&info.area,inside,k==='garden')
 if(scene.fog)scene.fog=null
 if(info.area&&!floor)scene.fog=new T.FogExp2(0xdddcd3,inside?.000688:.000791)
 if(instant||slow||inside||floor||delta>1020){cam.fov=f;cam.position.copy(p);orbit.target.copy(a);flight=null}
 else flight={from:cam.position.clone(),to:p,old:orbit.target.clone(),aim:a,before:cam.fov,after:f,start:performance.now(),dur:Math.min(944,410+delta*.96),lift:Math.min(88,delta*.221)}
 refresh()
}
const lens=detail(photos,still,(_,p)=>{root.classList.toggle('detail',p.zoom>1.425);placePins()})
function photoAdjust(){if(lens.get().zoom===1&&info.shots[current])lens.reset(info.shots[current]);else lens.adjust()}
function magnify(f){
 pauseMotion();moved=true
 if(mode==='photo'){lens.enlarge(f);return}
 if(!orbit)return
 if(visits[current].inside){cam.fov=T.MathUtils.clamp(cam.fov*f,31,103);refresh();return}
 const from=cam.position.clone(),to=from.clone().sub(orbit.target).multiplyScalar(f).add(orbit.target)
 if(slow)cam.position.copy(to);else spin={from,to,start:performance.now(),dur:215}
 refresh()
}
function home(){
 pauseMotion();phase=0
 if(mode==='photo'){lens.reset(info.shots[current])}
 else if(renderer)point(current,true)
}
async function start(){
 const id=++serial,[key,type]=locationState(),first=!current,fresh=first||mode!==type||visits[current]?.inside||visits[key]?.inside
 if(key!=='site'||type!=='model')window.modelIntro?.cancel()
 let old=current
 flight=spin=null
 switchMotion(false);siteFrame=null;phase=0;moved=false
 closeCampus=closeCity=false
 current=key;mode=type
 if(current!=='floors')last=current
 const s=visits[key]
 controls(key);pins.replaceChildren();nodes=[]
 try{
  if(mode==='photo'){
   const active=info.shots[key]
   active.elevation=!!elevationStops[key]
   message(tr('تحميل اللقطة','Opening view'))
   const preview=new Image();preview.src=active.src;await preview.decode()
   if(id!==serial)return
   still.src=active.src;still.alt=lang(s.title);await still.decode()
   if(id!==serial)return
   photos.hidden=false;can.hidden=true;screenPins(key);home()
   if(!slow&&old!==key)photos.animate([{opacity:.51},{opacity:1}],{duration:242,easing:'ease-out'})
  }else{
   lens.clear();root.classList.remove('detail')
   if(!renderer)await beforeScene()
   if(id!==serial)return
   init()
   const list=aerial()?['campus']:type==='floor'?['structure','equipment']:s.inside?['structure','equipment','shell','grounds']:['shell','grounds','structure']
   if(type==='floor'&&level<2)list.push('shell')
   const direct=first&&type==='model'&&key==='site'
   const interior=type==='floor'||s.inside||['gate','portico','roofgarden','eastglazing','westglass'].includes(key)
   if(info.decor&&!aerial()&&(interior||q.has('full')))list.push('inside')
   if(info.area&&type!=='floor'){
    if(s.area||q.has('full')||['eastwindow','eastlounge','tea','room','wards','river','rail','bratha','medicalcity'].includes(key))list.push('district')
    else if(aerial()||!groups.has('district'))list.push('context')
   }
   if(list.some(k=>!groups.has(k)))message(tr('تحميل المجسّم','Opening model'))
   const later=lite&&aerial()&&list.includes('context')&&!groups.has('context')
   const primary=later?list.filter(k=>k!=='context'):list
   const valid=()=>id===serial
   if(direct)window.modelIntro?.begin(primary)
   await Promise.all(primary.map(k=>enqueue(()=>request(k),valid)))
   if(id!==serial)return
   toggleParts();screenPins(key)
   if(direct&&!slow&&!interacted&&!q.has('embed')&&q.get('look')!=='film')switchMotion(true)
   can.hidden=false;photos.hidden=true;point(key,!!fresh)
   if(later){
    loadingContext=id
    message('')
    try{
     if(!await afterView(valid,()=>dragging))return
     const g=await enqueue(()=>request('context'),valid)
     if(!valid()||!g)return
     await prepare(renderer,scene,cam,g)
     if(!valid())return
     await firstLook(true,new Set(g.children))
     if(!await afterView(valid,()=>dragging))return
     toggleParts();renderer.shadowMap.needsUpdate=true;refresh()
    }catch(error){console.warn('Site context',error)}
    finally{if(loadingContext===id)loadingContext=0}
    return
   }
  }
  message('')
 }catch(e){
  console.error(e)
  if(id!==serial)return
  message(tr('تعذّر فتح المشهد، أعد المحاولة','Could not open this view. Please retry.'),true)
  if(info.shots[key]&&type!=='photo')go(key,level,'photo',true)
 }
}
new ResizeObserver(()=>{if(mode==='photo'){photoAdjust();return}setSize()}).observe(stage)
$('#eyes').onclick=()=>root.classList.toggle('clean')
$('#home').onclick=home
$('#more').onclick=()=>magnify(.735)
$('#less').onclick=()=>magnify(1.339)
$('#raised').onclick=()=>go('floors',Math.min(9,level+1),'floor')
$('#lowered').onclick=()=>go('floors',Math.max(0,level-1),'floor')
$('#model').onclick=()=>go(current==='floors'?(level>=2?'wards':last):current,level,'model')
$('#floor').onclick=()=>go('floors',current==='wards'?2:visits[current].l??level,'floor')
$('#render').onclick=()=>go(info.shots[current]?current:info.primary,level,'photo')
$('#menu').onclick=()=>{$('#listall h2').textContent=tr('محطّات الجولة','Tour stops');menu.showModal()}
for(const b of all('[data-dismiss]'))b.onclick=()=>b.closest('dialog').close()
for(const d of all('dialog'))d.addEventListener('click',e=>{if(e.target===d)d.close()})
const cinema=$('#theatre'),video=$('#theatre video'),cuts=info.chapters||[],jump=$('#cutOpen')
let cut=-1
for(const b of all('[data-dismiss]'))b.setAttribute('aria-label',tr('إغلاق','Close'))
$('#movie').setAttribute('aria-label',tr('الفيلم','Film'))
cinema.setAttribute('aria-label',tr('من المستشفى إلى دجلة','From the hospital to the Tigris'))
$('#cutBack').setAttribute('aria-label',tr('المشهد السابق','Previous shot'))
$('#cutNext').setAttribute('aria-label',tr('المشهد التالي','Next shot'))
$('#cutOpen small').textContent=tr('ادخل إلى','Open')
function activeCut(){
 if(!cuts.length)return
 let i=0
 while(i+1<cuts.length&&cuts[i+1].start<=video.currentTime+.0002)i++
 if(i===cut)return
 cut=i
 const d=cuts[cut]
 $('#cutOpen strong').textContent=lang(d.name)
 $('#cutCount').textContent=pad(cut+1)+' / '+pad(cuts.length)
}
function changeCut(offset){
 if(!cuts.length||!video.readyState)return
 video.currentTime=cuts[(cut+offset+cuts.length)%cuts.length].start+.01
 activeCut()
}
for(const n of ['loadedmetadata','play','timeupdate','seeking','seeked','pause'])video.addEventListener(n,activeCut)
$('#cutBack').onclick=()=>changeCut(-1)
$('#cutNext').onclick=()=>changeCut(1)
jump.onclick=()=>{
 activeCut()
 const target=cuts[cut]?.id
 if(!target)return
 cinema.close()
 go(target,level,'photo')
}
cinema.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||e.target===video)return
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();changeCut((e.key==='ArrowRight'?1:-1)*(en?1:-1))}
 if(e.code==='Space'&&e.target!==jump){e.preventDefault();if(video.paused)video.play().catch(()=>{});else video.pause()}
})
function movie(auto=false) {
 if(!info.clips||cinema.open)return
 if(!video.src){video.poster=info.shots[cuts[0]?.id||'site'].src;video.src=info.clips}
 if(video.ended)video.currentTime=0
 cinema.showModal()
 activeCut()
 video.play().catch(()=>{
  if(!auto||!cinema.open)return
  video.muted=true
  video.play().catch(()=>{})
 })
}
$('#movie').onclick=()=>movie()
cinema.onclose=()=>{
 video.pause()
 if(new URL(location.href).searchParams.get('look')==='film'){
  const url=new URL(location.href)
  url.searchParams.delete('look')
  history.replaceState(history.state,'',url)
 }
}
video.onerror=()=>{cinema.close();message(tr('تعذّر تحميل الفيلم','Could not load film'),true)}
window.addEventListener('keydown',e=>{
 if(window.modelIntro||document.querySelector('dialog[open]')||e.altKey||e.metaKey||e.ctrlKey)return
 const key=e.key
 if(key.toLowerCase()==='i')root.classList.toggle('clean')
 if(key==='Escape'){root.classList.remove('clean');if(mode==='floor')go(last,level,'model');else home()}
 if(key==='+'||key==='=')magnify(.86)
 if(key==='-')magnify(1.16)
 if(['ArrowLeft','ArrowRight'].includes(key)&&!e.repeat){
  e.preventDefault();const dir=(key==='ArrowRight'?1:-1)*(en?1:-1)
  go(advance(current,dir))
 }
 if(mode==='floor'&&key==='ArrowDown')$('#lowered').click()
 if(mode==='floor'&&key==='ArrowUp')$('#raised').click()
})
let resizeTimer
let viewWidth=innerWidth
addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{
 const widthChanged=viewWidth!==innerWidth
 viewWidth=innerWidth
 frameRoute(true);setSize()
 if(mode==='photo')photoAdjust()
 else if(renderer&&(widthChanged||!compact||!moved))point(current,true)
},95)})
document.fonts.ready.then(()=>frameRoute(true))
addEventListener('hashchange',start)
start()
if(q.get('look')==='film')movie(true)

