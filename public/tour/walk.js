import {galleryField} from '../hospital/garden.js?v=102'
import {clearReveals,clearThresholds,relocateSeat,guardFacade} from './openings.js?v=108'
import {keepOutdoors} from './indoors.js?v=108'
import {jambReturns} from './door-returns.js?v=103'
import {doorways,collect} from './hinges.js?v=108'
import {liftBank} from './lift.js?v=108'
import {machines,removeTreads} from './conveyors.js?v=105'
import {runs,approachLane,boarding,beginRide,advance} from './ride-path.js?v=66'
let lifts,doors,movingStairs
import {sectors} from './sectors.js?v=105'
import {motorpool} from './motorpool.js?v=105'
let visibility,depot
import {nearbyImage} from './nearview.js?v=13'
import {paper} from './plot.js?v=108'
import {grounding} from './contact.js?v=1'
import {approach,closeBy,furnish} from './terrace.js?v=6'
import * as T from 'three'
import {cityView} from '../nafas/sky-city.js?v=112'
let skylineView
import {riverLight} from './hydro.js?v=108'
import {enrich,illumination,sundown} from './sunrooms.js?v=108'
import {readField} from './footing.js?v=110'
import {load as mallMesh} from './maquette-load.js?v=108'
import {load as clinicMesh} from '../hospital/read.js?v=105'
import {light} from './maquette-light.js?v=108'
import {gi,adopt,fetchLight,giKey,useLight,lightInfo,lightOn,sunFrame} from './gi.js?v=105'
import {shift,north,front,street as streetSide,setStreet} from './seam.js?v=105'
import {lean} from './lean.js?v=105'
import {shopSigns} from './signs.js?v=1'
import {firstDraw,breathe} from './firstdraw.js?v=104'
import {sheet} from './plan.js?v=107'
import {arrive,walked,onLawn,sound,change as setSound,sample,watch as onSound} from './sound.js?v=106'
import {loadBatches,arrivalBatches,afterPaint,motionBudget,cadence} from './walk-budget.js?v=112'
const q=new URLSearchParams(location.search)
const $=s=>document.getElementById(s),en=q.has('en')||q.get('lang')==='en',t=(a,b)=>en?b:a
const keyMode=matchMedia('(pointer:fine)').matches
// A mouse can be the primary pointer on tablets, foldables and hybrid laptops.
const touchScreen=matchMedia('(any-pointer:coarse),(pointer:coarse),(max-width:760px),(max-width:1050px) and (max-height:505px)')
let usedTouch=false,touchMode=false
const touchAvailable=()=>q.has('touch')||usedTouch||touchScreen.matches||navigator.maxTouchPoints>0
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches
const clamp=T.MathUtils.clamp,pi=Math.PI,vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const host=$('game'),menu=$('menu'),box=$('content'),status=document.querySelector('.status')
const english=en?'?en=1':''
const lite=q.has('lite')||(!q.has('full')&&(!keyMode||touchAvailable()||(navigator.deviceMemory||8)<6))
const mobileBudget=lite&&touchAvailable()
// The compact models are fine on a computer, the soft picture is not. Draw at
// the screen's own resolution there and let the frame budget step it down.
const sharp=keyMode&&innerWidth>900&&!q.has('soft')
let dynamicScale=motionBudget(sharp,mobileBudget)
const beat=cadence()
let firstLook=async()=>{}
// Start maps while the door schedules are in flight on the two default landings.
const initialMaps=new Map()
if(mobileBudget&&['','#gate','#gatefront'].includes(location.hash)){
 for(const key of q.has('hospital')?['atifiya','clinic0']:['square']){
  initialMaps.set(key,readField(key).catch(()=>null))
 }
}
const [seats,passengers,bed]=await Promise.all([fetch('./passages/seats.json?v=110',{cache:'no-cache'}).then(r=>r.json()),collect(),fetch('./passages/bedlifts.json?v=1').then(a=>a.json())])
const partitions=jambReturns(passengers[2])
const sites={
 centralcab:['مصعد الردهة','Central lift · B','clinic0',15.077,114.116,15.06,118.018,.042,'centralcab'],
 cabin:['داخل مصعد الردهة','Inside lift B','clinic0',15.064,119.257,15.412,121.446,-.052,'cabin'],
 centralcab1:['مصعد الردهة · الأول','Central lift · B · L1','clinic1',15.077,114.116,15.06,118.018,.042,'garden'],
 eastcab:['مصعد الجناح الشرقي','East lift · C','clinic0',83.457,117.66,83.445,121.6,.042,'eastglazing'],
 eastcab1:['مصعد الجناح الشرقي · الأول','East lift · C · L1','clinic1',83.594,128.48,83.567,131.698,.042,'eastwindow'],
 eastlounge:['انتظار الجناح الشرقي','East waiting lounge','clinic0',80.28,101.249,84.234,96.672,-.194,'eastlounge'],
 eastentry:['باب خدمات المرضى','Patient services door','clinic0',68.58,80.554,68.58,88.17,.057,'eastglazing'],
 southward:['واجهة الرقود من الشارع','Ward wing from the street','clinic0',23.156,39.6,37.546,70.831,.401,'fold'],
 lifts:['مصاعد المستشفى','Hospital lifts','clinic0',53.509,102.073,53.774,100.218,.136,'welcome'],
 lifts1:['مصاعد المستشفى · الأول','Hospital lifts · L1','clinic1',53.509,102.073,53.774,100.218,.136,'garden'],
 lifts2:['مصاعد الرقود','Inpatient lifts','clinic2',53.509,102.073,53.774,100.218,.136,'room'],
 hospitalstep:['سلّم المستشفى المتحرك','Lobby escalator','clinic0',-25.36,96.186,-12.83,96.18,.114,'steps'],
 cafelink:['ممر الكافتيريا · الأول','Café corridor · L1','clinic1',-44.07,104.80,-41.68,107.08,-.19,'tea'],
 hospitaldown:['النزول للاستقبال','Down to reception','clinic1',-9.659,94.886,-18.73,94.876,-.33,'steps'],
 malldown:['النزول إلى الأتريوم','Down to the atrium','gallery1',255.906,162.137,268,162.137,-.283,'entry'],
 upperdown:['النزول من الشرفة','Down from the balcony','gallery2',278.495,166.539,268,166.539,-.314,'skywalk'],
 upperstep:['سلّم الشرفة','Upper escalator','gallery1',260.921,168.461,276.,168.41,.211,'bridgewalk'],
 high4:['السطح السفلي','Transfer terrace','high4',142.6,173.6,136,173.02,-.02,'l4'],
 garagehall:['ردهة مصاعد السرداب','Garage lifts','parking',133.11,176.179,131.753,173.902,-.087,'b1'],
 gate:['المدخل الرئيسي للمستشفى','Hospital entrance','clinic0',-15.931,59.5,-15.931,87.219,.065,'gate'],
 wardwest:['شباك الرقود الغربي','West ward window','clinic2',21.448,85.37,18.75,85.742,-.049,'inpatientband'],
 clinicwindow:['شباك العيادات','Clinic window','clinic1',-66.32,59.846,-66.27,57.24,.01,'south'],
 south:['أجنحة العيادات','Clinic wings','clinic0',-120,34,-94.37,79.312,.124,'south'],
 portico:['مدخل الحديقة','Garden entry','clinic0',-94.104,74.95,-93.99,88.371,.22,'portico'],
 westglass:['ركن الحديقة','Garden corner','clinic0',-132.897,158,-106.791,141.242,.182,'westglass'],
 eastglazing:['الجام يمّ المدخل الشرقي','East entrance glass','clinic0',68.581,72.26,76.301,87.471,.135,'eastglazing'],
 eastwindow:['جام الجناح الشرقي من الداخل','East wing outlook','clinic1',75.158,90.775,74.42,87.373,-.117,'eastwindow'],
 fold:['منحنى الرقود','Inpatient bay','clinic0',33.7,45,53.437,72.13,.506,'fold'],
 frontage:['شارع المحكمة','Al Mahkama','clinic0',-81.14,1.317,-15.36,77.353,.147,'main'],
 firstaid:['مدخل الطوارئ','Emergency entrance','clinic0',-181.249,51.462,-179.69,72.569,.124,'emergency'],
 ambulance:['ساحة الإسعاف','Ambulance court','clinic0',-188.313,135.51,-186.63,113.919,.064,'ambulance'],
 grounds:['حديقة المستشفى','Hospital grounds','clinic0',-136,161,-83.16,126.6,.042,'park'],
 mudallal:['شارع جامع المدلّل','Mudallal street','clinic0',-215.229,261.097,-193.811,361.09,.011,'mudallal'],
 marketwalk:['بيوت العطيفية والجامع','Homes and minaret','clinic0',-207.981,286.065,-187.88,357.05,.036,'mudallal'],
 grocer:['جامع عبد اللطيف المدلّل','Abd al Latif al Mudallal','clinic0',-180.944,335.619,-188.64,356.11,.441,'mudallal'],
 balconywalk:['بيت الشرفة','The curved balcony','clinic0',-213.572,276.171,-221.88,286.54,.207,'mudallal'],
 inlay:['واجهة المعينات','Stone and inlay','clinic0',-205.959,272.814,-198.58,283.256,.188,'mudallal'],
 atifiya:['دور العطيفية','Atifiya homes','clinic0',-146.164,211.983,-148.693,226.31,.136,'mudallal'],
 lanes:['الزقاق السكني','Residential lane','clinic0',-15.011,239.056,-23.51,255.262,.091,'lanehomes'],
 orchards:['من جهة النهر','Riverside row','clinic0',45.32,241.3,34.1,262,.1,'riverrow'],
 localrow:['خلف شارع المحكمة','Behind Al Mahkama','clinic0',-27.985,-74.729,-22.674,-83.715,.151,'bustan'],
 karkhdoor:['باب مستشفى الكرخ','Karkh gate','clinic0',-420.553,18.59,-420.66,31.32,.161,'karkhdoor'],
 karkher:['طوارئ الكرخ','Karkh emergency','clinic0',-385.63,242.16,-379.53,229.44,.113,'karkher'],
 depot:['ساحة الإسعاف المقابلة','Ambulance depot','clinic0',-289.11,17.3,-305.06,34.29,.076,'depot'],
 bustan:['كوفي البستان','Al Bustan','clinic0',-99.62,-20.819,-105.514,-29.511,-.076,'bustan'],
 fitness:['گولدن فتنس','Golden Fitness','clinic0',-96.416,-37.69,-96.426,-44.995,.329,'shops'],
 buratha:['تقاطع براثا','Buratha junction','clinic0',-453.56,11.88,-477.818,-.426,.111,'pass'],
 jami:['جامع براثا','Buratha Mosque','clinic0',-581.33,-100.56,-606.2,-59.6,.196,'masjid'],
 manawi:['مناوي باشا','Manawi Pasha','clinic0',131.104,324.772,147.1,334.398,-.138,'manawi'],
 quay:['كورنيش دجلة','Tigris bank','clinic0',185,277.1,413.4,428.6,-.065,'river'],
 staff:['إطلالة الرقود','Ward view','clinic2',27.268,141.451,26.69,144.56,-.062,'wards'],
 link:['الممر إلى البرج','Tower passage','gallery0',174.022,188.916,133.591,184.899,.009,'passage'],
 westcourt:['بهو البرج','Tower atrium','gallery0',154.526,188.912,138.313,193.112,.117,'spine'],
 westbridge:['شرفة البرج','Tower gallery','gallery1',153.687,183.338,134.81,195.708,-.114,'bridgewalk'],
 westsky:['الأتريوم الغربي','West lightwell','gallery2',140.641,203.354,144.416,188.471,-.173,'skywalk'],
 elevators:['مصاعد البرج','Tower lifts','gallery0',129.663,174.164,131.561,171.42,.11,'lounge'],
 elevators1:['مصاعد البرج · الأول','Tower lifts · L1','gallery1',129.663,174.164,131.561,171.42,.11,'lounge'],
 elevators2:['مصاعد البرج · الثاني','Tower lifts · L2','gallery2',129.663,174.164,131.561,171.42,.11,'lounge'],
 windows:['زجاج الكافيه','Café windows','gallery0',197.42,195.872,197.895,206.19,-.046,'galleriacafe'],
 waterway:['تراس النافورة','Garden terrace','gallery0',183.952,171.21,173.48,124.51,-.064,'garden'],
 hall:['الصالة والنافورة','Fountain court','gallery0',276.336,179.195,235.084,172.717,.081,'spine'],
 glass:['تحت السكاي لايت','Under the skylight','gallery0',228.228,179.178,207.919,182.812,.122,'passage'],
 escalator:['سلّم المول المتحرك','Mall escalator','gallery0',276.56,164.037,261.122,164.037,.083,'liftentry'],
 bridge:['جسر الصالة','Gallery bridge','gallery1',213.477,186.709,194.145,178.46,-.077,'bridgewalk'],
 sky:['الشرفة العلوية','Upper gallery','gallery2',246.238,180.749,260.756,172.7,.239,'skywalk'],
 parvis:['ساحة المدخل','Entry plaza','square',181.386,220.521,181.392,195.934,.151,'parvis'],
 gatefront:['المدخل الرئيسي للبرج','Tower entrance','square',181.389,211.115,181.389,195.931,.095,'gates'],
 forecourt:['خارج البرج','Leaving the tower','square',181.34,209.527,181.394,230.091,-.041,'parvis'],
 entrance:['عتبة البرج','Entrance hall','gallery0',206.973,200.167,206.975,188.743,.021,'threshold'],
 foyer:['بهو الدخول','Entry lobby','gallery0',206.974,199.281,205.525,181.44,-.019,'portico'],
 square:['حديقة البرج','Tower garden','square',139.592,113.874,145.21,127.26,.12,'garden'],
 parking:['السرداب','Parking','parking',324.589,115.315,324.317,142.539,-.06,'b1'],
 bayseat:['جلسة الإطلالة','Window lounge','high14',85.719,140.603,87.665,139.53,-.361,'lounge'],
 high14:['إطلالة بغداد','Baghdad view','high14',85.688,140.375,...seats['14'].slice(2),-.102,'lounge'],
 welcome:['استقبال المستشفى','Hospital reception','clinic0',-18.437,80.11,-15.967,87.219,-.031,'welcome'],
 scan:['الرنين المغناطيسي','MRI suite','clinic0',29.925,124.054,23.346,121.174,-.114,'scan'],
 garden:['شرفة الحديقة','Garden balcony','clinic1',-97.24,112.95,-97.286,126.4,-.249,'garden'],
 cascade:['إطلالة الشلّال','Waterfall overlook','clinic1',-100.71,145.52,-97.286,148.45,-.744,'garden'],
 cascade0:['الشلّال','Waterfall','clinic0',-96.724,144.77,-97.286,149.22,-.038,'garden'],
 garden0:['حديقة الاستشفاء','Healing garden','clinic0',-96.201,115.64,-97.911,136.025,.205,'garden'],
 teaup:['شرفة الكافتيريا','Café gallery','clinic1',-37.021,97.471,-34.277,91.546,-.373,'tea'],
 therapy:['التأهيل الحركي','Rehabilitation','clinic1',64.317,98.665,68.239,91.215,-.127,'carewing'],
 opd:['العيادات الخارجية','Outpatient clinics','clinic1',58.692,130.415,74.329,132.016,-.041,'wards'],
 tea:['الكافتيريا','Café','clinic0',-37.307,95.063,-35.19,73.01,-.077,'tea'],
 emergency:['الطوارئ','Emergency','clinic0',-179.687,74.21,-179.46,91.49,.015,'emergency'],
 reeds:['لوحة دجلة','The Tigris mural','clinic2',52.697,108.319,50.897,106.623,-.016,'carewing'],
 wardwalk:['ممر الرقود','Ward corridor','clinic2',51.906,104.719,52.14,125.164,-.023,'carewing'],
 wardwindow:['شباك الغرفة','Patient window','clinic2',61.478,106.516,84.163,113.64,-.102,'room'],
 bedview:['من الطابق التاسع','Upper window','clinic2',61.478,106.516,84.163,113.64,-.242,'wards'],
 room:['غرف المرضى','Patient rooms','clinic2',58.531,108.949,60.194,104.642,-.074,'room']
}
const tower=['gatefront','entrance','foyer','hall','glass','link','westcourt','elevators','windows','waterway','escalator','malldown','upperstep','upperdown','bridge','westbridge','sky','westsky','high4','high14','bayseat','square','parking','garagehall']
const hospital=['gate','welcome','south','clinicwindow','portico','westglass','fold','southward','eastglazing','eastentry','eastlounge','eastwindow','centralcab','eastcab','wardwest','lifts','hospitalstep','hospitaldown','cafelink','tea','teaup','scan','opd','therapy','garden0','cascade0','garden','cascade','lifts1','lifts2','wardwalk','reeds','room','wardwindow','bedview','staff','emergency','firstaid','ambulance','grounds']
const surrounds=['frontage','mudallal','balconywalk','inlay','marketwalk','grocer','atifiya','lanes','orchards','localrow','karkhdoor','karkher','depot','bustan','fitness','buratha','jami','manawi','quay']
const fields=new Map(),cache=new Map(),entries=new Map(),buttons={}
let twilight=q.has('sunset'),evening,viewZoom=1,goalZoom=1
let daylight,scene,cam,gpu,lamp,field,site='',place,mode,lv,clinic=false,ready=false,job=0,force=true,rest=false
let entryLook=null
let x=0,y=0,z=0,yaw=0,pitch=0,xv=0,yv=0,time=0,turning=false,assisted=null,path=[],auto=false
let stick={x:0,y:0},drag=null,swipe=null,lastClick=null,lastMoved=0,motion=0,fx=0,fy=0,infoTimer,helpTimer,updateID=0
let forwardSince=null,running=false,cruise=false,routeRun=false,routeSpeed=0
const stickHint=t('ثبّت ↑ ثانيتين','Hold ↑ for 2s')
let mapLast=0,cap=sharp?2560:lite?1280:1670,dirty=true,destMark=null,locked=false
const held=new Set(),zones=['gallery','clinic','high','parking','square']
const setText=(k,s)=>$(k).querySelector('b').textContent=s
function ui(){
 if(en){document.documentElement.dir='ltr';document.documentElement.lang='en';document.title='Walk through the project | Mohammed Taqi'}
 for(const [k,name]of Object.entries({
  guide:t('طريقة المشي','How to walk'),reset:t('الرجوع للمدخل الرئيسي','Return to entrance'),back:t('رجوع للجولة','Back to tour'),full:t('ملء الشاشة','Full screen'),close:t('إغلاق','Close'),radar:t('المخطط ومسار المشي','Floor map and route'),game:t('المشي داخل المشروع','Walk through the project'),lift:t('تغيير الطابق','Change floors'),name:t('الانتقال إلى مكان آخر','Jump to another place')
 })){const e=$(k);e.title=name;e.setAttribute('aria-label',name)}
 host.removeAttribute('title')
 if(!document.documentElement.requestFullscreen||document.fullscreenEnabled===false)$('full').hidden=true
 setText('where',t('الوجهات','Places'))
 mouseState()
 syncTouch()
}
function syncTouch(){
 touchMode=touchAvailable()
 document.body.classList.toggle('touch-ui',touchMode)
 $('help').querySelector('span').textContent=touchMode?t('حرّك الدائرة للمشي. ثبّت ↑ ثانيتين للجري التلقائي، واسحب للتلفّت. اضغط الدائرة للتوقّف.','Drag to walk. Hold ↑ for 2 seconds to keep running. Swipe to look around. Tap the stick to stop.'):t('للمشي. اضغط مطوّلًا على W أو ↑ للجري، واسحب للتلفّت.','to walk. Hold W or ↑ to run. Drag to look around.')
 joy.setAttribute('aria-label',t('حرّك الدائرة للمشي. ثبّت ↑ ثانيتين للجري التلقائي، واسحب للتلفّت. اضغط الدائرة للتوقّف.','Drag to walk. Hold ↑ for 2 seconds to keep running. Swipe to look around. Tap the stick to stop.'))
 runLabel()
 if(!touchMode&&cruise)cancel()
 if(!touchMode)releaseStick()
}
function tell(text,delay=2945){
 clearTimeout(infoTimer);hideHelp()
 $('message').textContent=text;$('message').classList.add('on')
 infoTimer=setTimeout(()=>$('message').classList.remove('on'),delay)
}
function hideHelp(){clearTimeout(helpTimer);$('help').classList.remove('on')}
// Old gallery links used to drop visitors at a seat or on a stair.
function keyFromURL(first=false){
 const id=location.hash.slice(1)
 const start=q.has('hospital')?'gate':'gatefront'
 if(first&&(!id||q.has('via')&&q.get('start')===id&&q.get('v')==='66'||q.get('v')==='72'&&['hospitalstep','escalator'].includes(id))){
  const url=new URL(location.href)
  url.hash=start
  url.searchParams.set('v','89')
  if(q.has('via')){q.set('start',start);url.searchParams.set('start',start)}
  history.replaceState(null,'',url)
  return start
 }
 if(/^clinic[2-9]_(wardwalk|room|reeds|wardwindow|staff|lifts2)$/.test(id)||Object.hasOwn(sites,id)||/^high([5-9]|[12][0-9]|3[0-9])$/.test(id)||/^clinic[2-9]$/.test(id))return id
 return start
}
function row(id){
 if(sites[id])return sites[id]
 if(id.startsWith('clinic')){
  const n=+id[6]
  if(id[7]==='_')return sites[id.slice(8)]
  return [t('الرقود · ','Inpatients · ')+n,'Inpatients · '+n,'clinic2',...sites.room.slice(3)]
 }
 const i=+id.slice(4)
 const position=seats[i]|| (i>34?[86.166,154.44,84.88,124.54]:i<12?[80.212,143.451,79.389,108.827]:[79.314,143.181,244.624,-306.911])
 return [i===39?'السطح':'البرج · '+(i-1),i===39?'Roof':'Tower · '+(i-1),id,...position,-.084,'l'+i]
}
let outsideField=null,bistroList=null,furnitureBook
async function arrangeSeats(field,key){
 // One reusable floor mesh serves eight inpatient levels. The chairs retain
 // their actual world heights, and the campus seat list remains independent.
 if(field.teaBase===undefined)field.teaBase=field.tea||[]
 const index=key==="clinic2"?"clinic"+lv:key
 if(index===field.seatIndex)return
 const data=await(furnitureBook??=fetch('./passages/seating.json?v=108').then(r=>r.ok?r.json():{}).catch(()=>({})))
 field.tea=field.teaBase.concat(furnish(field,index==='high5'?relocateSeat(data[index]||[]):data[index]||[]))
 field.seatIndex=index
}
function seatPositions(){
 return bistroList??=fetch('passages/terraces.json?v=4').then(a=>a.json()).catch(()=>[])
}
async function campus(){
 if(!outsideField){
  outsideField=Promise.all([getField('atifiya'),getField('clinic0'),fetch('passages/quays.json?v=3').then(a=>a.json()),seatPositions(),fetch('passages/riverplan.json?v=1').then(r=>r.json()).catch(()=>null)]).then(([large,fine,rules,chairs,atlas])=>{
   large.inset=fine;large.rules=rules;large.tea=furnish(large,[...chairs,...gardenSeats()]);large.atlas=atlas
   large.paper=paper(large,large.makePaper(),large.stride)
   return large
  })
 }
 return outsideField
}
function contains(vertices,x,y){
 let ok=false
 for(let i=0,p=vertices[vertices.length-1];i<vertices.length;p=vertices[i++]){
  const a=vertices[i]
  if((p[1]>y)!==(a[1]>y)&&x<(a[0]-p[0])*(y-p[1])/(a[1]-p[1])+p[0])ok=!ok
 }
 return ok
}
// The five limestone risers and both sloping approaches use the exterior SKP datum.
function plazaHeight(X,Y){
 if(Y>207.1||Y<195.095||X<153.48||X>202.56)return .247
 if(Y<198.53)return .835
 if(Y<=202.974&&X>=155.193&&X<=201.72){
  if(X<169.776)return .247+.588*clamp((X-155.193)/14.583,0,1)
  if(X>192.423)return .247+.588*clamp((201.719-X)/9.296,0,1)
 }
 const inset=Math.min(206.973-Y,X-168.511-(Y-200)*.02375,193.746-X-(Y-200)*.003435)
 const h=clamp((inset+.16)/.408,0,5)
 return .247+.588*(.46*h+.54*clamp(Math.floor(inset/.408)+1,0,5))*.2
}
function ground(X,Y){
 if(mode==='square')return plazaHeight(X,Y)
 const rules=field.rules
 if(!rules)return z
 if(X>110&&X<162&&Y>300&&Y<354){
  const a=X-144.8065,b=Y-333.0331,u=-.51631*a+.8564*b,v=-.8564*a-.51631*b
  if(Math.abs(u)<1.889&&v>14.435&&v<19.705){
   // Taper the walking surface at both sides of the Manawi steps.
   const h=Math.min(1,(1.889-Math.abs(u))/1.22,Math.max(0,(v-14.435)/1.503),Math.max(0,(19.705-v)/1.606))
   return -.484+.615*(h*.67+.33*Math.ceil(4*h)*.25)
  }
 }
 for(const [a,b,dir,len,w] of rules.steps){
  const h=(Y-b)*dir,r=Math.abs(a-X)
  if(a===-110.4059){
   if(r>1.515||h<-.17||h>3.01)continue
   return .008-.427*clamp((h-1.642)/1.314,0,1)
  }
  if(a===68.58){
   if(h<-.15||h>len+1.12||X<a-2.55||X>a+5.01)continue
   if(h<1.886)return .021
   if(X>a+2.523)return .023-.455*clamp((h-1.77)/(len-.69),0,1)
   const stair=1-clamp((h-2.307)/(len-2.112),0,1)
   return -.432+.459*(.61*stair+.39*Math.ceil(3*stair)/3)
  }
  if(r>w/2+3.13||h<-.254||h>len+1.1)continue
  if(h<1.886)return .019
  if(r>w/2+.217)return .023-.455*clamp((h-1.77)/(len-.69),0,1)
  const s=1-clamp((h-2.112)/(len-2.112),0,1)
  return -.432+.459*(.62*s+.38*Math.ceil(s*3)/3)
 }
 if(rules.outline.some(a=>contains(a,X,Y)))return 0
 if(contains(rules.land,X,Y))return -.456
 if(Y>3&&Y<25||Math.abs(X+474)<12)return -.577
 return -.507
}
function outdoor(){return field?.rules&&(z<-.19||x>104)}
function deck(){
 if(mode==='high')return lv===39?t('السطح','Roof'):'L'+String(lv-1).padStart(2,'0')
 if(mode==='parking')return 'B1'
 if(mode==='square')return t('الساحة','Plaza')
 return lv?t('الطابق ','Level ')+lv:t('الأرضي','Ground')
}
function setup(){
 scene=new T.Scene()
 skylineView=cityView(scene,()=>{dirty=true;wakeWalk()},null)
 scene.fog=new T.FogExp2('#e7e1d7',.001)
 cam=new T.PerspectiveCamera(62,1,.052,2450)
 cam.up.set(0,0,1)
 gpu=new T.WebGLRenderer({canvas:host,alpha:false,antialias:false,powerPreference:sharp||mobileBudget?'high-performance':'low-power'})
 lamp=light(gpu,scene,cam,lite&&!sharp,!q.has('plain'))
 dynamicScale=motionBudget(sharp,mobileBudget,lamp.joins)
 if(!q.has('raw'))depot=motorpool(scene,mallMesh,()=>{visibility.invalidate();dirty=true},lite,()=>warm(true))
 visibility=sectors(cam,gpu,entries,()=>dirty=true,q.has("stats")&&!q.has("raw"),depot)
 lamp.watch?.(visibility.look)
 firstLook=firstDraw(gpu,scene,cam,(o,g)=>visibility.prime(o,g))
 gpu.shadowMap.autoUpdate=false
 gpu.debug.checkShaderErrors=q.has('debug')
 doors=doorways(scene,passengers,reduce,lite)
 lifts=liftBank(scene,passengers[3],reduce,{
  t,box,show,bed,close:()=>{menu.close();cancel();dirty=true},go:goTo,readout:$('panelReadout'),
  transport:(id,arrival)=>{
   history.replaceState(null,'','#'+id)
   openPlace(id,false,arrival).catch(fallback)
  },
  failed:()=>tell(t('تعذّر تجهيز الطابق، جرّب مرة ثانية','Could not load this floor. Try again.')),
  load:id=>{
   const key=row(id)[2]
   const need=key==='parking'?['T/walkb1']:key==='high4'?['T/landing','T/continuation','T/spire']:key.startsWith('high')?['T/spire','T/walkdecks']:key.startsWith('gallery')?['T/interior','T/continuation','T/spire']:[]
   return Promise.all([key==='clinic0'?campus():getField(key),loadBatches(need,getGroup,()=>true,mobileBudget?1:need.length)])
  }
 })
 movingStairs=machines(scene,reduce,lite)
 loadSky(twilight)
 if(!mobileBudget)loadSky(!twilight)
 scene.backgroundRotation.x=pi/2;scene.backgroundRotation.z=-1.718
 scene.environmentIntensity=.41
 resize()
 host.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false;fallback(new Error('WebGL'))})
 host.addEventListener('webglcontextrestored',()=>location.reload())
}
function loadSky(dusk){
 if(dusk?evening:daylight)return
 const map=new T.TextureLoader().load(dusk?'./light/evening.jpg':'./light/morning.webp',()=>{
  if(dusk!==twilight)return
  lamp.probe(map,dusk)
  dirty=true;wakeWalk()
  skyLit()
 })
 map.mapping=T.EquirectangularReflectionMapping;map.colorSpace=T.SRGBColorSpace
 if(dusk)evening=map;else daylight=map
}
function lensAngle(){
 const cross=site==='mudallal'||site==='marketwalk'
 cam.fov=clamp((2*180/pi)*Math.atan(Math.tan((cross?77:82)*pi/360)/Math.max(1,cam.aspect)),cross?45.7:56,83)
}
function resize(){
 if(!gpu)return
 cam.zoom=viewZoom
 cam.aspect=innerWidth/innerHeight
 lensAngle()
 cam.updateProjectionMatrix()
 const ratio=Math.min(devicePixelRatio,cap/Math.max(innerWidth,innerHeight),sharp?2:1.48)
 gpu.setDrawingBufferSize(innerWidth,innerHeight,ratio)
 lamp.resize();dirty=true;visibility.invalidate()
}
const gardenSeats=()=>[[-103.759,131.252,-1],[-92.437,129.387,1],[-92.649,113.371,1]].flatMap(([a,b,s])=>
 [-1,1].map(u=>[a+s*.255,b+u*.811,.039,s*pi*-.5+u*s*.512,'lounge']))
const getField=id=>{
 if(!fields.has(id))fields.set(id,id==='clinic1'?Promise.all([readField(id),seatPositions()]).then(([deck,chairs])=>{
  const balcony=chairs.filter(a=>a[4]==='cafe').map(([x,y,z,a,k])=>[x,y,z+5,a,k])
  galleryField(deck)
  deck.tea=furnish(deck,balcony)
  return clearThresholds(deck,id,passengers)
 }):(initialMaps.get(id)?.then(data=>data||readField(id))||readField(id)).then(data=>guardFacade(partitions.protect(clearThresholds(data,id,passengers),id),id,lite)))
 return fields.get(id)
}
// Cache installation as well as decoding so a doorway crossed in the middle
// of a background request waits for signage and visibility data too.
function getGroup(id){
 if(!cache.has(id))cache.set(id,installGroup(id).catch(error=>{cache.delete(id);throw error}))
 return cache.get(id)
}
async function installGroup(id){
 const [scope,file]=id.split('/')
 const g=await (scope==='H'?clinicMesh:mallMesh)(scope==='H'&&file==='structure'?'passages':file,lite||file==='district'||file==='crossings',mobileBudget&&file==='b1')
 if(!entries.has(id)){
  clearReveals(g,id,passengers)
  if(id==='T/walkdecks')partitions.install(g)
  g.userData.town=/^T\/(district|rahman|crossings|mansour|avenue)$/.test(id);g.visible=false
  for(const o of g.children){
   if(id==='T/interior')removeTreads(o)
   if(!q.has('plain'))enrich(o,id==='T/walkdecks'||id==='T/landing'?'T/plan':id,lite,()=>dirty=true)
   if(o.material.name==='shine'){o.material.emissive.set('#ffe4bc');o.material.emissiveIntensity=.74}
   if(o.material.name==='heliolite'&&scope==='H'){o.material.opacity=.108;o.material.metalness=.15;o.material.envMapIntensity=.63;o.material.depthWrite=false}
   if(o.material.name==='laminate'){o.material.opacity=scope==='H'?.093:.177;o.material.envMapIntensity=.745}
   // White trims, as downlights are made. Near-black housings read as specks.
   if(scope==='T'&&o.material.name==='solid'&&/recessed lighting/i.test(o.name)){
    const c=o.geometry.attributes.color
    for(let i=0;i<c.count;i++)c.setXYZ(i,.56,.51,.44)
   }
   // Decoded survey geometry is static. Animated equipment is separate.
   o.updateMatrix();o.matrixAutoUpdate=false
   if(scope==='H'&&o.name.includes('Doors'))o.castShadow=false
   if(scope==='H'&&o.name.includes('Hardware'))o.castShadow=false
   if(file==='rahman'||file==='district'&&(!/^Mudallal|^Atifiya . (?:iron|brick|house|canopies|lemon|roofs|street fa|forecourts)|Urban footprints . near|^Karkh|^Buratha|^Riverwalk|^Corniche|^Terrace|^Phoenix|^Canopy|^hazel|^olive-tree|Bustan|Near field|Golden Fitness/i.test(o.name)&&o.userData.role!=='traffic'))o.castShadow=false
  }
  if(id==='T/interior'){
   // Real type replaces the torn letter meshes; keep them only if it fails to load.
   const signs=await shopSigns(()=>dirty=true).catch(e=>{console.warn('Shop signs',e);return null})
   if(signs){for(const o of g.children.filter(o=>o.name.trim()==='Signage'))g.remove(o);g.add(signs)}
  }
  adopt(g)
  if(/^T\/(spire|mansour|avenue|rahman|district|crossings)$/.test(id))streetSide(g,true)
  if(/^(T\/b1|H\/(shell|grounds|district|context))$/.test(id))streetSide(g,false)
  if(id==='H/district')grounding(g)
  lean(g,scope==='H'?'':/^T\/(interior|continuation)$/.test(id)?'mall':'street')
  if(id==='T/spire')panes(g)
  // Only lifts can reach these floors. Their first visit goes through
  // openPlace and warm again. Keep both escalator landings ready together.
  if(mobileBudget&&(id==='H/inside'||id==='H/equipment'||id==='T/walkdecks'))g.userData.floorLoad=scope
  entries.set(id,g);scene.add(g)
  depot?.add(g)
 }
 return g
}
function sources(){
 if(mode==='gallery')return ['T/interior','T/continuation','T/spire']
 if(mode==='parking')return ['T/walkb1']
 if(mode==='square')return seamWanted()?['T/spire','T/b1','T/interior','T/continuation']:['T/spire','T/b1']
 if(mode==='high')return lv===4?['T/spire','T/landing','T/continuation']:['T/spire','T/walkdecks']
 return ['H/shell','H/structure','H/equipment','H/inside','H/grounds']
}
// Prepare materials and pictures before they are first seen. The driver builds
// them side by side while the loading page, or the current view, stays up.
let skyLit;const sky=new Promise(done=>skyLit=done)
const pause=ms=>new Promise(done=>setTimeout(done,ms)),warmed=new WeakMap()
// One at a time: a second caller must wait for materials already on their way.
let warming=Promise.resolve()
const warm=gently=>warming=warming.then(()=>prepare(gently))
async function prepare(gently=false){
 try{
  const spare=[]
  scene.traverse(o=>{for(const k of ['thin','lobbyGlass'])if(o.userData[k])spare.push(Object.create(o,{material:{value:o.userData[k]}}))})
  const everything={traverse:f=>{scene.traverse(f);spare.forEach(f)}}
  adopt(everything)
  // Models may still be arriving; draw only what this round has compiled.
  const fresh=[],here=new Set(),seen=new Set(),env=scene.environment
  everything.traverse(o=>{
   if(!o.isMesh&&!o.isPoints&&!o.isLine)return
   const layer=o.parent?.userData.floorLoad
   if(layer==='H'&&(!clinic||o.userData.level!==lv&&Math.max(o.userData.level,lv)>1))return
   if(layer==='T'&&(mode!=='high'||o.userData.level!==lv))return
   here.add(o)
   // One material can need several programs, depending on what wears it.
   const use=[!!o.isInstancedMesh,!!o.instanceColor,o.receiveShadow,o.geometry.attributes.color?.itemSize].join()
   for(const m of [].concat(o.material))if(m){
    let known=warmed.get(m)
    if(known?.env!==env)warmed.set(m,known={env,uses:new Set()})
    if(!known.uses.has(use)){known.uses.add(use);seen.add(m);fresh.push(o)}
   }
  })
  if(!fresh.length)return await firstLook(gently,here)
  const target=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType})
  const batch=gently?6:fresh.length
  for(let i=0;i<fresh.length;i+=batch){
   const part=fresh.slice(i,i+batch),was=gpu.getRenderTarget()
   gpu.setRenderTarget(target)
   gpu.compile({traverse:f=>part.forEach(f),traverseVisible(){}},cam,scene)
   gpu.setRenderTarget(was)
   if(gently)await pause(12)
  }
  target.dispose()
  const until=performance.now()+9000
  while(gpu.info.programs.some(p=>!p.isReady())&&performance.now()<until)await pause(20)
  const maps=new Set()
  for(const m of seen)for(const v of [...Object.values(m),...Object.values(gpu.properties.get(m).uniforms||{}).map(u=>u?.value)])
   if(v?.isTexture&&!v.isRenderTargetTexture&&v.image&&(v.image.complete??true))maps.add(v)
  for(const v of maps){
   if(gpu.properties.get(v).__version===v.version)continue
   // Unpack pictures off the main thread before handing them over.
   await v.image.decode?.().catch(()=>{})
   gpu.initTexture(v)
   if(gently)await pause(16)
  }
  await firstLook(gently,here)
 }catch(e){console.warn('Warm-up',e)}
}
async function readyLight(key){
 const book=await fetchLight(key)
 if(book)for(const map of [book.A,book.B,book.C,book.F])if(gpu.properties.get(map).__version!==map.version){await map.image.decode?.().catch(()=>{});gpu.initTexture(map);await pause(8)}
 return book
}
// The curtain wall has three finishes. Make them together, ready for warm().
function panes(g){
 for(const o of g.children)if(o.isMesh&&o.material.name==='envelope'){
  const src=o.userData.fullGlass=o.material
  const pane=src.clone()
  pane.name='envelope';pane.transparent=true;pane.depthWrite=false;pane.forceSinglePass=true
  pane.color.set('#98bed0');pane.opacity=.122;pane.metalness=.305;pane.roughness=.102;pane.envMapIntensity=.71
  o.userData.thin=pane
  if(!/^Entry hall/.test(o.name))continue
  const door=src.clone()
  door.defines={...src.defines};door.onBeforeCompile=src.onBeforeCompile;door.customProgramCacheKey=()=>src.customProgramCacheKey()+'|lobby'
  door.userData={...src.userData}
  door.transparent=true;door.depthWrite=false;door.forceSinglePass=true;door.opacity=.2;door.color.set('#7d959a')
  o.userData.lobbyGlass=door
 }
}
let nearWell=false,gardenLight=false
const inCourt=()=>clinic&&lv<=1&&Math.abs(y-130.07)<24&&Math.abs(x+97.286)<15
const well=()=>clinic&&lv<=1&&(Math.abs(y-95.53)<14&&Math.abs(x+17.086)<17||Math.abs(y-92.33)<19&&Math.abs(x+35.14)<11||inCourt())
const betweenRuns=(X,Y)=>256.82<X&&X<279.81&&161.667<Y&&Y<169.197
const nearFirst=(a,b)=>a.groupOrder-b.groupOrder||a.renderOrder-b.renderOrder||a.z-b.z||a.id-b.id
function configure(extra=[]){
 placeSeam()
 // Outdoors most of the mall hides behind the facade, so draw the nearest first.
 gpu.setOpaqueSort(mode==='square'?nearFirst:null)
 const names=sources().concat(extra)
 if(mode==='gallery'&&entries.has('T/spire')&&entries.has('T/continuation'))keepOutdoors(entries.get('T/spire'),entries.get('T/continuation'))
 nearWell=well()
 for(const [id,g]of entries){
  g.visible=names.includes(id)
  if(!g.visible)continue
  for(const o of g.children){
   let on=true
   const {role,level:l}=o.userData
   if(id==='H/structure'){
    if(/Doors|Hardware/.test(o.name))on=false
    else on=role==='plate'?lv===0||l===lv||l===lv+1:l===lv||lv===0&&l>0&&/Partitions|Structure/.test(o.name)
    if((nearWell||assisted?.r.med)&&l<=1&&!/Doors|Hardware/.test(o.name))on=true
    if((nearWell||assisted?.r.med)&&role==='plate'&&l===2)on=true
   }
   if(id==='H/equipment'||id==='H/inside'){
    const above=assisted?.r.med||nearWell&&!inCourt()
    on=l===lv||!!(above&&l<=1)
    if(inCourt()&&!above&&l<=1&&l!==lv){
     const b=o.isInstancedMesh?o.boundingBox:o.geometry.boundingBox
     on=!b||b.min.x+o.position.x< -80&&b.max.x+o.position.x> -110&&b.min.y+o.position.y<154&&b.max.y+o.position.y>107
    }
   }
   if(id==='T/walkdecks')on=l===lv
   if(id==='T/mansour'&&role==='mosque'&&names.includes('T/rahman'))on=false
   if(id==='T/mansour'&&names.includes('T/avenue')&&(role==='kerbCars'||role==='frontages'))on=false
   if(mode==='high'&&lv===4&&id==='T/continuation')on=l===3&&/Skylight/.test(o.name)
   if(id==='T/interior'){
    if(/Loadbearing outline|34\.754m|Low-iron insulating/.test(o.name))on=false
    // Only the mall is shifted to meet the plaza doors. Its high-rise shell
    // would otherwise appear a second time beside the street's own tower.
    if(mode==='square'&&/\/\s*(Ridges and perimeter folds|Pressure plates and silicone|Rain-screen panels|Vision glass)\s*\//.test(o.name))on=false
    if(/walker|hiker/.test(o.name)&&!o.userData.still){
      const M=new T.Matrix4()
      if(o.isInstancedMesh){
       for(let k=0;k<o.count;k++){
        o.getMatrixAt(k,M)
        if(betweenRuns(M.elements[12],M.elements[13]))o.setMatrixAt(k,M.makeTranslation(0,0,-525))
       }
       o.instanceMatrix.needsUpdate=true
      }else o.userData.onStairs=betweenRuns(o.position.x,o.position.y)
      o.userData.still=true
    }
    if(o.userData.onStairs)on=false
   }
   if(id==='T/spire'&&mode==='square'){
    if(o.name.includes('Arrival • sliding leaves'))on=false
    // The placeholder rooms give way to the surveyed mall once it has loaded.
    if(seamOn&&/^Lantern|^Courtyard|^Western vestibule|^Entry hall\s+\/\s+Interior floor/.test(o.name))on=false
   }
   if(id==='T/spire'&&/rooflight|folded roof|Standing seam|Lantern|Corner flashings|Ascending plinth|Western return/i.test(o.name)){
    // The surveyed mall has its own roof: two roofs would shade its floor twice.
    o.userData.casts??=o.castShadow
    o.castShadow=o.userData.casts&&!(mode==='square'&&seamOn)
   }
   if(id==='T/spire'&&mode==='gallery'){
    on=['site','water','gardens','traffic','vehicle'].includes(role)
    if(/Colonnade|Arcade piers|Bronze shoes|Entry canopy|^Entry hall\s+\/\s+Champagne/i.test(o.name))on=true
   }
   if(o.userData.indoors)o.geometry=mode==='gallery'?o.userData.indoors:o.userData.outdoors
   if(o.userData.skipIndoors)o.userData.hiSkip=mode==='gallery'?o.userData.skipIndoors:null
   if(id==='T/spire'&&o.material.name==='envelope'){
    const lobby=(seamOn||mode==='gallery')&&/^Entry hall/.test(o.name)
    o.material=mode==='high'?o.userData.thin:lobby?o.userData.lobbyGlass:o.userData.fullGlass
    o.castShadow=mode!=='high'&&!lobby
   }
   if(id==='T/b1'&&mode==='square')on=role==='ramp'||role==='parking'
   o.visible=on
  }
 }
 visibility.invalidate()
 scene.fog=new T.FogExp2('#e7e1d7',mode==='parking'?.002:mode==='gallery'?.001139:.000572)
}
let streetLight=false
// ---- One continuous place: the street and the mall share a doorway (seam.js)
const doorX=181.389,doorY=195.931,platform=.835
let seamOn=false,mallReady=false,mallField=null,plazaField=null
const seamWanted=()=>mode==='square'&&mallReady&&y>186
const lightKey=()=>mode==='square'?(mallReady?'gallery0':'square'):place[2]
function placeSeam(){
 seamOn=seamWanted()
 for(const id of ['T/interior','T/continuation']){
  const g=entries.get(id);if(!g)continue
  g.position.set(0,0,0);if(seamOn)g.position.sub(shift)
  g.updateMatrixWorld(true)
  g.userData.offset=seamOn?{x:-shift.x,y:-shift.y,z:-shift.z,from:-1e9}:null
 }
 const moved=mode==='gallery'
 setStreet(moved)
 for(const g of entries.values())if(g.userData.street)g.userData.offset=moved?{x:shift.x,y:shift.y,z:shift.z,from:north}:null
 gi.giShift.value.set(0,0,0);if(seamOn)gi.giShift.value.copy(shift)
 if(moved&&lv<3)gi.giClip.value.set(front.west+shift.x,front.east+shift.x,front.hall+shift.y,front.rest+shift.y)
 else gi.giClip.value.set(-1e6,1e6,seamOn?front.hall:1e6,seamOn?front.hall:1e6)
 gi.giHull.value=seamOn?1:0
}
// 0 on the plaza, 1 inside. The exposure follows the visitor through the door.
function indoors(){
 if(mode==='clinic')return outdoor()?0:1
 const S=T.MathUtils.smoothstep
 if(mode==='square')return seamOn&&Math.abs(x-doorX)<4?S(doorY-y,-2.6,6.4):0
 if(mode!=='gallery'||lv)return 1
 return 1-(1-S(doorY+shift.y-y,-2.6,6.4))*(1-S(Math.abs(x-doorX-shift.x),4,9))
}
const look={out:.78,in:.88,mix:1,polish:0,ground:0,film:false}
let lightGoal=null
const lightNow=()=>({S:lamp.sun.intensity,H:lamp.hemi.intensity,F:lamp.fill.intensity,E:scene.environmentIntensity,B:scene.backgroundIntensity,O:gi.giOuter.value,
 s:lamp.sun.color.clone(),h:lamp.hemi.color.clone(),g:lamp.hemi.groundColor.clone()})
function lightSet(a,b,k){
 const f=T.MathUtils.lerp
 lamp.sun.intensity=f(a.S,b.S,k);lamp.hemi.intensity=f(a.H,b.H,k);lamp.fill.intensity=f(a.F,b.F,k)
 scene.environmentIntensity=f(a.E,b.E,k);scene.backgroundIntensity=f(a.B,b.B,k);gi.giOuter.value=f(a.O,b.O,k)
 lamp.sun.color.lerpColors(a.s,b.s,k);lamp.hemi.color.lerpColors(a.h,b.h,k);lamp.hemi.groundColor.lerpColors(a.g,b.g,k)
}
// Eyes adapt over about a second instead of the light switching in one frame.
function lightStep(dt){
 let busy=false
 if(lightGoal){
  lightGoal.t=Math.min(1,lightGoal.t+dt/(reduce?.01:1.15))
  const k=lightGoal.t*lightGoal.t*(3-2*lightGoal.t)
  lightSet(lightGoal.from,lightGoal.to,k)
  busy=true
  if(lightGoal.t===1)lightGoal=null
 }
 if(look.film){
  const want=indoors(),d=want-look.mix
  if(Math.abs(d)>.0015){look.mix+=d*(reduce?1:1-Math.exp(-dt*(mode==='clinic'?1.7:9)));busy=true;grade()}
 }
 return busy
}
function grade(){lamp.lighting?.(look.ground,true,look.polish,twilight,T.MathUtils.lerp(look.out,look.in,look.mix))}
function radiance(snap=false){
 const from=lightNow()
 lamp.probe(twilight?evening:daylight,twilight)
 riverLight(twilight)
 const street=outdoor()&&mode==='clinic'
 streetLight=!!street
 const bistro=street&&closeBy(field.tea,x,y)
 // The entire two-storey court fits in one fixed daylight shadow map.
 gardenLight=inCourt()
 const centre=gardenLight?vec(-97.286,130.07,5):vec(x,y,z+1.6)
 // Both sides of the entrance use the same shadow frame.
 const lobby=mode==='gallery'&&lv===0&&Math.hypot(x-doorX-shift.x,y-doorY-shift.y)<15
 lamp.exposure(centre,mode==='square'||lobby?69:mode==='gallery'?42:bistro?16:23,z-.26,true,mode!=='square'&&!street,bistro,clinic)
 scene.background=twilight?evening:daylight;scene.backgroundIntensity=twilight?.912:1.07
 const S=lamp.sun,H=lamp.hemi,town=mode==='square'||mode==='gallery'
 S.color.set(twilight?'#ffb770':'#fff0dd')
 if(twilight)S.intensity=1.667
 H.intensity=mode==='parking'?1.56:clinic?1.629:town?1.36:1.243
 if(street&&!twilight)H.intensity=1.34
 H.color.set(clinic?'#fff3e6':'#e3edf3')
 H.groundColor.set(mode==='parking'?'#cec1ae':clinic?'#ddc7a9':'#d3bea2')
 scene.environmentIntensity=mode==='high'?.62:clinic?.50:.56
 if(street){H.color.set('#f1f0f2');H.groundColor.set('#dfcaa9');scene.environmentIntensity=.43}
 if(gardenLight&&!twilight){
  H.color.set('#edf5ff');H.groundColor.set('#e4cfb0')
  H.intensity=1.69;scene.environmentIntensity=.64
 }
 if(twilight){
   H.intensity*=clinic?.917:.796
   H.color.set(clinic?'#ffecd8':'#ecddf2')
   H.groundColor.set('#946655')
   scene.environmentIntensity*=.88
 }
 sundown(twilight)
 const roofed=mode!=='square'&&lv!==39
 const baked=town||clinic?lightInfo():null
 lightOn(!!baked&&(mode!=='square'||seamOn),clinic&&lv>2?5*(lv-2):0)
 look.film=town||clinic
 if(look.film){
  // The same sun on both sides of every threshold.
  S.intensity=twilight?(clinic?1.3:1.45):clinic?3.4:3.6
  S.color.setRGB(...(twilight?[1,.6,.34]:clinic?[1,.92,.8]:[1,.9,.76]))
  lamp.fill.intensity=0
  gi.giOuter.value=clinic&&!street?1:0
  look.ground=mode==='square'?platform:field.rules?0:z
  look.polish=.92
  look.out=twilight?.98:clinic?.74:.76
  look.in=baked?.exposure??(twilight?.9:.9)
  if(snap)look.mix=indoors()
  grade()
 }else{
  lamp.fill.intensity=.34;gi.giOuter.value=0
  lamp.lighting?.(field.rules?0:z,roofed,roofed?(mode==='parking'?.16:1.):0.,twilight)
 }
 adopt(scene);sunFrame(S)
 lightGoal=null
 if(!snap&&look.film){
  const to=lightNow()
  if(Math.abs(to.S-from.S)+Math.abs(to.H-from.H)+Math.abs(to.O-from.O)+Math.abs(to.E-from.E)>.02){lightSet(from,to,0);lightGoal={from,to,t:0}}
 }
 fx=x;fy=y;gpu.shadowMap.needsUpdate=true;dirty=true
}
function label(){
 const med=mode==='clinic'
 const fromStair=['escalator','malldown','upperstep','upperdown','hospitalstep','hospitaldown'].includes(site)
 for(const link of [$('toH'),$('toT')]){
  const isH=link.id==='toH'
  link.textContent=isH?t('المستشفى','Hospital'):t('البرج','Tower')
  link.setAttribute('aria-current',isH===med?'page':'false')
  link.href='walk.html?v=112'+(isH?'&hospital':'')+(lite?'&lite':'&full')+(en?'&en=1':'')+(twilight?'&sunset':'')+(q.has('touch')?'&touch':'')+'#'+(isH?'gate':'gatefront')
  link.title=isH===med?t('الرجوع للمدخل الرئيسي','Return to the entrance'):link.textContent
  link.onclick=isH===med?event=>{event.preventDefault();if(!assisted&&!lifts.riding)visit(isH?'gate':'gatefront')}:null
 }

 setText('name',place[+en]);setText('lift',deck())
 const via=q.get('via')||''
 const k=site===q.get('start')&&/^[a-z][a-z0-9-]{0,31}$/.test(via)?via:place[8]
 $('back').href='../review/?lang='+(en?'en':'ar')+'#'+(med?'hospital':'tower')+'/'+(fromStair?'steps':k)
 $('headline').textContent=place[+en]
}
function cancel(keepInput=false){
 routeRun=false;routeSpeed=0;motion=0
 routeID++;pending=null;xv=yv=0
 resetRun()
 if(keepInput!==true)clearManualInput()
 if(auto)path=[];auto=false;goalName='';turnGoal=null
}
async function openPlace(id,first=false,arrival=null,portal=null){
 const serial=++job
 if(menu.open)menu.close()
 const old=mode,keepRunning=portal?.walk===false&&cruise
 cancel(portal?.walk===false);sitting=null;settle=0;$('takeSeat').hidden=true;assisted=null;inLift=false;nearby=null;path=[];ready=false;hideHelp()
 const transition=routeID
 site=id;place=row(id);lensAngle();cam.updateProjectionMatrix()
 const fieldKey=place[2]
 mode=zones.find(k=>fieldKey.startsWith(k))
 // Improve far-ground depth at the elevated lookout. Near clearance remains within the pedestrian radius.
 cam.near=mode==='high'?.135:mode==='clinic'?.108:.088;cam.updateProjectionMatrix()
 lv=id==='wardwest'?8:id==='staff'||id==='bedview'?9:+(/^clinic[2-9](?:_|$)/.test(id)?id[6]:fieldKey.slice(mode.length))
 clinic=mode==='clinic'
 label()
 if(!arrival&&(first||old!==mode&&!portal))$('loading').classList.remove('off')
 if(portal){
  // Avoid flashing the full loading page at the double sliding doors.
  setTimeout(()=>{if(serial===job&&!ready)$('loading').classList.remove('off')},330)
 }
 status.textContent=t('تهيئة الممرات','Preparing walkways')
 const nearStreet=clinic&&(surrounds.includes(id)||['eastlounge','eastentry','eastglazing','eastwindow','southward'].includes(id))
 const building=mobileBudget&&clinic?['H/shell','H/inside','H/grounds','H/structure','H/equipment']:sources()
 // Retain nearby streets while walking. Load city-scale detail only for dedicated off-site stops.
 const compactView=lite&&!nearStreet&&mode!=='parking'
 const extras=mode==='parking'?[]:mode==='high'&&lv>4?['T/mansour']:clinic?[compactView?'H/context':'H/district']:
  !compactView?['T/district','T/rahman','T/crossings']:
  mode==='square'?['T/mansour','T/avenue']:mode==='high'?['T/mansour','T/rahman']:['T/mansour','T/avenue']
 if(compactView)building.splice(1,0,extras[0])
 fetchLight(giKey(lightKey(),twilight))
 const {front:priority,later}=arrivalBatches(building,mobileBudget,mode,id,surrounds.includes(id))
 const current=()=>serial===job
 const primary=mobileBudget?loadBatches(priority,getGroup,current):Promise.all(priority.map(getGroup))
 const district=nearStreet&&!mobileBudget?getGroup('H/district').catch(()=>null):null
 const results=await Promise.all([fieldKey==='clinic0'?campus():getField(fieldKey),primary,district])
 // An exterior destination needs the neighbourhood in its very first frame.
 if(serial===job&&nearStreet&&mobileBudget)await getGroup('H/district').catch(()=>null)
 if(serial!==job)return
 field=results[0]
 if(fieldKey==='gallery0'){mallField=field;mallReady=true}
 if(fieldKey==='square')plazaField=field
 // Desktop can preflight both sides. On phones show the approach first;
 // never run eight expensive offscreen rehearsals behind the loading page.
 const bothSides=!mobileBudget&&!arrival&&!portal&&!navigator.connection?.saveData&&(mode==='square'||fieldKey==='gallery0')
 if(bothSides&&!(mallReady&&plazaField)){
  status.textContent=t('نجهّز الشارع والمول سوه','Preparing the street and the mall together')
  await Promise.race([mode==='square'?prepareLobby():Promise.all([preparePlaza(),getGroup('T/b1')]).catch(console.warn),pause(15000)])
  if(serial!==job)return
 }
 field.makePaper?.();await breathe();field.inset?.makePaper?.();await breathe()
 useLight(await readyLight(giKey(lightKey(),twilight)))
 if(serial!==job)return
 await arrangeSeats(field,fieldKey)
 if(serial!==job)return
 status.textContent=t('تحضير الإضاءة','Preparing the light')
 z=field.z+(mode==='clinic'&&lv>2?5*(lv-2):0)
 if(!q.has('plain'))illumination(fieldKey,fieldKey==='clinic0'?0:z,()=>{dirty=true;wakeWalk()})
 const startY=id==='gate'&&cam.aspect<.51?56.5:place[4]
 const p=portal&&field.nearest(...portal.from,2)||field.nearest(place[3],startY,13,4)||field.nearest(place[3],startY,32)
 if(!p)throw Error('No clear space in '+fieldKey)
 ;[x,y]=p
 if(field.rules||mode==='square')z=ground(x,y)
 const datum=fieldKey==='clinic0'?0:z
 visibility.zone(fieldKey,datum)
 pitch=place[7];yaw=Math.atan2(place[5]-x,place[6]-y)
 // Leave room under the mobile controls for the sign and the door.
 // Settle to eye level over the approach, yielding to a deliberate look.
 entryLook=null
 if(!arrival&&!portal&&(site==='gate'||site==='gatefront')){
  const portrait=cam.aspect<1
  pitch=site==='gate'?(portrait?.322:.123):.095
  if(!reduce)entryLook={pitch,start:y,dir:site==='gate'?1:-1,run:site==='gate'?74.6-y:10.6}
 }
 movingStairs.zone(mode,lv);doors.zone(fieldKey,mode==='square'?.835:datum)
 const cabin=lifts.zone(fieldKey,lv,datum,arrival)
 if(cabin){
  x=cabin.x;y=cabin.y;z=datum;yaw=cabin.yaw;pitch=cabin.pitch
  tell(t('وصلت إلى ','Arrived on ')+deck(),1453)
 }
 doors.tick(x,y,z,portal?.instant?1:0);lifts.tick(x,y,z,0,false)
 configure(extras.filter(key=>entries.has(key)))
 if(seamOn&&!q.has('plain'))illumination('gallery0',mallField.z,()=>{dirty=true;wakeWalk()})
 await Promise.race([sky,pause(5000)])
 if(serial!==job)return
 radiance(true)
 updateCamera()
 await warm()
 if(serial!==job)return
 if(bothSides&&mallReady&&plazaField){await rehearse(serial);if(serial!==job)return}
 if(keepRunning&&transition===routeID&&!document.hidden&&document.hasFocus())lockRun()
 dirty=true;ready=true;rest=false
 updateCamera()
 if(!document.hidden&&!cooldown())lamp.paint(false)
 mapNow();wakeWalk()
 $('loading').classList.add('off');host.focus({preventScroll:true});arrive()
 if(portal?.walk)goTo(place[3],place[4],id)
 if(first&&q.has("sit")&&site==="manawi")takeSeat()
 if(!assisted&&!sitting)escalators()
 stairHint()
 if(!nearby&&first&&!interaction&&!seatInReach()){$('help').classList.add('on');helpTimer=setTimeout(hideHelp,6480)}
 // Escalators and lifts request their landing grid on boarding. On smaller
 // devices avoid decoding the other two 13 MB floors on every new visit.
 if(mode==='gallery'&&!mobileBudget){
  for(const id of ['gallery0','gallery1','gallery2'])getField(id).catch(console.warn)
 }
 // Once a visitor can walk, optional detail must not hold the entry module
 // open or put the whole tour back behind an error page after a late request.
 if(mobileBudget)finishArrival(serial,later,extras).catch(e=>console.warn('Street detail',e))
 else await finishArrival(serial,later,extras)
}
async function finishArrival(serial,later,extras){
 const current=()=>serial===job
 // Leave mall details demand-driven when the visitor starts across town.
 // Keep the light entrance shell until the whole lobby and its lights are ready.
 if(mobileBudget&&mode==='square'&&Math.hypot(x-doorX,y-doorY)<31){
  if(!await afterPaint(current))return
  await prepareLobby()
 }
 for(const extra of [...later,...extras]){
  if(entries.has(extra))continue
  if(mobileBudget&&!await afterPaint(current))return
  if(serial!==job)return
  try{await getGroup(extra)}catch(e){console.warn(e);continue}
  if(serial!==job)return
  await warm(true)
  if(serial===job){
   // Do not replace an arrived full street with the proxy after a fast walk.
   const active=clinic&&entries.get('H/district')?.visible?['H/district']:extras.filter(k=>entries.has(k))
   configure(active);gpu.shadowMap.needsUpdate=true;dirty=true;wakeWalk()
  }
 }
 if(!mobileBudget&&serial===job&&mode==='square')prepareLobby()
}
function fallback(err){
 console.error(err);ready=false
 const e=$('loading');e.className='error'
 $('headline').textContent=t('تعذّر فتح المشي هنا','Walk unavailable')
 status.textContent=t('تگدر تكمل الجولة بالصور من هذا الجهاز.','Continue with the rendered views on this device.')
 const a=document.createElement('a');a.href=$('back').href;a.textContent=t('افتح الجولة','Open the tour');e.append(a)
}
function visit(id){
 if(menu.open)menu.close()
 if(location.hash==='#'+id)openPlace(id).catch(fallback)
 else location.hash=id
}
addEventListener('hashchange',()=>openPlace(keyFromURL()).catch(fallback))
addEventListener('baghdad-surface',()=>dirty=true)
addEventListener('resize',resize)
function mapNow(){
 const plan=field.inset&&z>-.026&&field.inset.safe(x,y)?field.inset:field
 // Out in the open there is little within 13 m, so the round map shows more ground.
 plan.draw($('map'),x,y,yaw,path,mode==='square'||field.rules&&plan===field?54:26);mapLast=performance.now()
}

// The local longitudinal axis of each 5 m rise is transformed with the linked escalator.
let inLift=false,nearby=null
let districtJob=0
function approachDistrict(){
 if(districtJob===job||!entries.get('H/context')?.visible||!(x< -204||x>114||y<24||y>176))return
 const ticket=districtJob=job
 getGroup('H/district').then(()=>warm(true)).then(()=>{
  if(ticket!==job||!ready)return
  configure(['H/district']);gpu.shadowMap.needsUpdate=true;dirty=true;wakeWalk()
 }).catch(error=>console.warn('Street detail',error))
}
const readyExtras=()=>['H/district','H/context','T/district','T/mansour','T/avenue','T/rahman','T/crossings'].filter(k=>entries.get(k)?.visible)
function escalators(dx=0,dy=0){
 if((mode!=='gallery'&&!clinic)||assisted||lifts.riding||sitting)return false
 const n=nearby=approachLane(clinic,lv,x,y)
 if(!boarding(n,dx,dy))return false
 const {r,side}=n
 const goal=mode+(lv+side)
 cancel(true);path=[];auto=false
 const journey=assisted=beginRide(n,z)
 journey.looked=false
 journey.name=side>0?r.down:r.up
 journey.dest=lv+side
 nearby=null;dirty=true
 const next=goal==='clinic0'?campus():getField(goal)
 next.then(async target=>{
  if(assisted!==journey)return
  await arrangeSeats(target,goal)
  if(assisted===journey)journey.next=target
 }).catch(()=>{
  if(assisted!==journey)return
  assisted=null;visit(side>0?r.up:r.down)
  tell(t('تعذّر تحميل الطابق','Could not load floor'))
 })
 if(clinic)configure(readyExtras())
 hideHelp();$('message').classList.remove('on')
 return true
}
function ride(dt){
 const a=assisted
 const p=advance(a,dt)
 x=p.x;y=p.y;z=p.z
 if(!a.looked&&!drag&&!reduce){
  const onward=a.dir*pi*.5
  yaw+=shortest(onward-yaw)*(1-Math.exp(-dt*3.6))
  const aim=a.side>0?.19:-.417
  pitch+=((-.068+(aim+.068)*p.look)-pitch)*(1-Math.exp(-dt*3.25))
 }
 if(!p.done||!a.next)return
 const n=a.next.nearest(x,y,1.02)
 if(!n){visit(a.name);return}
 lv=a.dest;field=a.next;[x,y]=n;z=clinic?5*lv:field.z
 const key=mode+lv
 if(!q.has('plain'))illumination(key,z,()=>dirty=true)
 site=a.name;place=row(site)
 history.replaceState(null,'','#'+site)
 assisted=null;nearby=null;cancel(true)
 visibility.zone(key,z);movingStairs.zone(mode,lv);doors.zone(key,z);lifts.zone(key,lv,z)
 configure(readyExtras());radiance();label()
 // Keep looking in the same direction. Never spin a rider around on arrival.
 setText('name',t('بسطة السلّم','Landing')+' · '+deck())
 tell(t('وصلت إلى ','Arrived on ')+deck(),1800)
}
function aimAtStairs(screenX){
 if(!nearby||Math.sin(yaw)*nearby.dir<.34||Math.abs(screenX-innerWidth/2)>innerWidth*.26)return false
 const {r,side,dir,threshold}=nearby
 goTo(r.x-dir*(threshold-.23),r.y+r.lane*side)
 return true
}
function stairHint(){
 const el=$('onBelt'),a=assisted||nearby
 if(!a||sitting||pending||cruise||auto||lifts.riding||!ready||!assisted&&(Math.sin(yaw)*a.dir<.26||Math.abs(a.offset)>a.r.lane*2+.62)){
  el.hidden=true;return
 }
 hideHelp()
 el.hidden=false;el.classList.toggle('riding',!!assisted)
 const up=a.side>0
 const next=lv+a.side
 const target=next===0?t('الأرضي','Ground'):t('الطابق ','Level ')+next
 const key=(assisted?'r':a.aligned?'a':'w')+target
 if(el.dataset.stage!==key){
  el.dataset.stage=key
  el.querySelector('i').textContent=up?'↗':'↘'
  el.querySelector('b').textContent=assisted?(up?t('صعود إلى ','Up to '):t('نزول إلى ','Down to '))+target:
   a.aligned?(up?t('امشِ للأمام للصعود','Walk forward to ride up'):t('امشِ للأمام للنزول','Walk forward to ride down')):
   t('اتبع السهم الأخضر','Follow the green arrow')
 }
 const p=assisted?(a.travel+a.gap)/(a.finish+a.gap):0
 el.style.setProperty('--trip',String(p))
}
const shortest=u=>Math.atan2(Math.sin(u),Math.cos(u))
function step(dx,dy){
 const count=Math.max(1,Math.ceil(Math.hypot(dx,dy)*(field.inset?16:field.res)*1.7))
 dx/=count;dy/=count
 const prevX=x,prevY=y
 for(let j=0;j<count;j++){
  // The two lanes are separated by a handrail. Never pull a pedestrian
  // across it, or allow a wrong-way approach to clip into the escalator.
  if((clinic||mode==='gallery')&&nearby){
   const n=approachLane(clinic,lv,x+dx,y+dy)
   if(n&&Math.abs(n.offset+n.side*n.r.lane)<n.r.lane+.58&&n.gap<n.r.lip+.25&&dx*n.dir>0)dx=0
  }
  if(!doors.allows(x,y,x+dx,y+dy)||!lifts.allows(x,y,x+dx,y+dy))break
  if(field.safe(x+dx,y+dy)){x+=dx;y+=dy;continue}
  if(field.safe(x+dx,y)){x+=dx;continue}
  if(field.safe(x,y+dy)){y+=dy;continue}
  // Slide tangentially along a diagonal wall.
  const h=field.step
  let nx=field.room(x+h,y)-field.room(x-h,y),ny=field.room(x,y+h)-field.room(x,y-h)
  const length=nx*nx+ny*ny
  if(length>0){
   const d=(dx*nx+dy*ny)/length
   const a=x+dx-d*nx,b=y+dy-d*ny
   if(field.safe(a,b)){x=a;y=b}
  }
 }
 return Math.hypot(prevX-x,prevY-y)
}
let sitting=null,settle=0,pending=null
// Avoid advertising a desk behind a wall or a chair behind the camera.
function seatInReach(){
 const sx=Math.sin(yaw),sy=Math.cos(yaw)
 return field.tea?.some(seat=>{
  const u=seat.x-x,v=seat.y-y,d=Math.hypot(u,v)
  if(d>2.95||d>1.12&&u*sx+v*sy<.34*d)return false
  for(let i=.17;i<d-.63;i+=.15)if(field.room(x+i*u/d,y+i*v/d)<2)return false
  return true
 })
}
function chairHint(){
 const button=$('takeSeat')
 button.hidden=!ready||!!assisted||(!sitting&&!pending&&(interaction||auto||nearby||!seatInReach()))
 if(button.hidden)return
 const label=pending?t('توقّف','Stop'):sitting?.standing?t('جلوس','Sit'):sitting?t('انهض','Stand up'):t('اقعد على كرسي','Take a seat')
 if(button.querySelector('b').textContent!==label)button.querySelector('b').textContent=label
 button.setAttribute('aria-pressed',String(!!sitting&&!sitting.standing))
 if($('help').classList.contains('on'))hideHelp()
}
function takeSeat(){
 if(!ready||assisted||menu.open)return
 if(sitting){sitting.standing=!sitting.standing;turnGoal=null;dirty=true;chairHint();return}
 if(pending){cancel();dirty=true;chairHint();return}
 if(!seatInReach()||interaction)return
 const dest=approach(field,x,y,yaw)
 if(!dest){tell(t('اقترب من جانب الكرسي','Move beside a chair'));return}
 cancel()
 pending=dest.chair;auto=true;path=dest.path;dirty=true;motion=0
 if(!path.length)arrived()
 chairHint()
}
$('takeSeat').onclick=takeSeat
function posture(dt,f,d){
 if(!sitting)return false
 if(f||d||path.length){sitting.standing=true;turnGoal=null}
 const a=settle
 settle=clamp(settle+(sitting.standing?-1:1)*(reduce?1:dt*1.16),0,1)
 if(a!==settle)dirty=true
 if(!settle)sitting=null
 return !!sitting
}
function atGarden(){return clinic&&lv<=1&&x>-106.87&&x<-88.4&&y>112&&y<150.6}
let interaction=''
function actionHint(){
 let hint='',icon='iGame'
 interaction=''
 if(assisted||lifts.riding||!ready||pending||sitting&&!sitting.standing){}
 else if(cruise||auto&&path.length){
  hint=t('توقّف','Stop');interaction='stop';icon='iClose'
 }else if(lifts.near&&!auto){
  hint=lifts.hint();interaction='cabin';icon='iLayers'
 }
 else if(nearby){
  // The non-interactive direction hint replaces the old action button.
 }else if(!auto&&clinic&&lv===0&&Math.abs(x+15.931)<4.2&&y>54&&y<77.85&&Math.cos(yaw)>.38){
  hint=t('ادخل المستشفى','Enter hospital');interaction='@hospital'
 }else if(!auto&&mode==='square'&&Math.abs(x-181.389)<6.132&&y>195.273&&y<215.713&&Math.cos(yaw)<-.26){
  hint=t('ادخل برج الزمن','Enter the tower');interaction='@enter'
 }else if(!auto&&mode==='gallery'&&lv===0&&Math.abs(x-206.976)<3.323&&y>199.186&&y<206.51&&Math.cos(yaw)>.29){
  hint=t('اخرج للساحة','Exit to the plaza');interaction='@exit'
 }else if(atGarden()){
  const dest=y>142.9?'garden':'cascade'
  hint=lv===1?(dest==='garden'?t('ارجع للشرفة','Return to balcony'):t('إطلالة الشلّال','Waterfall overlook')):
   dest==='garden'?t('ارجع لمدخل الحديقة','Return to garden entry'):t('تمشّى للشلّال','Walk to waterfall')
  interaction=dest+(lv===0?'0':'')
 }
 const button=$('engage')
 button.hidden=!hint
 if(!hint)return
 if(button.querySelector('b').textContent!==hint){
  setText('engage',hint)
  button.querySelector('use').setAttribute('href','#'+icon)
 }
 if($('help').classList.contains('on'))hideHelp()
}
function engage(){
 if(!ready||assisted||menu.open||!interaction)return
 if(interaction==='@hospital'){
  if(reduce)visit('welcome')
  else goTo(-15.931,82.7,'welcome')
  return
 }
 if(interaction==='@enter'||interaction==='@exit'){
  if(reduce)visit(interaction==='@enter'?'foyer':'forecourt')
  else if(interaction==='@enter')goTo(181.389,195.872,'@enter')
  else goTo(206.974,205.381,'@exit')
  return
 }
 if(interaction==='stop'){cancel();dirty=true;return}
 if(interaction==='cabin'){lifts.engage();return}
 const a=row(interaction)
 if(a)goTo(a[3],a[4],interaction)
}
$('engage').onclick=engage
function updateCamera(){
 actionHint();chairHint();stairHint()
 // A level eye line. Rocking the view with each step is what makes people queasy.
 cam.position.set(x,y,z+1.607)
 if(sitting){
  const k=settle*settle*(3-2*settle)
  cam.position.x+=(sitting.x+sitting.u*.036-cam.position.x)*k
  cam.position.y+=(sitting.y+sitting.v*.036-cam.position.y)*k
  cam.position.z+=(sitting.z+1.184-cam.position.z)*k
 }
 cam.lookAt(cam.position.x+Math.sin(yaw)*Math.cos(pitch),cam.position.y+Math.cos(yaw)*Math.cos(pitch),cam.position.z+Math.sin(pitch))
 cam.updateMatrixWorld()
 skylineView(cam.position,mode==='high'||(mode==='clinic'&&lv>=4),twilight)
 if(!q.has('raw')&&!lifts.closed)visibility.update()
}
const down=k=>held.has(k)?1:0
function runLabel(){
 joy.classList.toggle('running',running)
 joy.classList.toggle('cruise',cruise)
 joy.querySelector('span').textContent=cruise?t('اضغط للتوقّف','Tap to stop'):running?t('استمرّ للتثبيت','Keep holding'):stickHint
}
function lockRun(){
 cruise=running=true
 runLabel()
}
function resetRun(){
 forwardSince=null
 if(!running&&!cruise)return
 running=cruise=false
 runLabel()
}
function forwardRun(f,now){
 if(cruise)return 1
 if(f<.8||sitting||swipe!==null&&!stick.top){resetRun();return 0}
 forwardSince??=now
 const ms=now-forwardSince
 if(swipe!==null&&stick.top&&ms>=2000){lockRun();return 1}
 const blend=T.MathUtils.smoothstep(ms,650,1120)
 if(blend&&!running){running=true;runLabel()}
 return blend
}
// What the visitor walks on, for the sound of the steps.
function underfoot(){
 if(mode==='parking')return 'deck'
 if(mode==='square'||mode==='high'&&lv===39||atGarden())return 'pave'
 if(field?.rules&&outdoor())return onLawn(x,y)?'lawn':'pave'
 return 'hall'
}
function move(dt,now){
 if(menu.open||document.hidden)return false
 if(lifts.riding){
  const v=lifts.during(dt,{x,y,yaw,pitch})
  if(v){x=v.x;y=v.y;yaw=v.yaw;pitch=v.pitch}
  return true
 }
 if(assisted){for(let rest=dt;assisted&&rest>0;rest-=.032)ride(Math.min(rest,.032));return true}
 let f=down('KeyW')+down('ArrowUp')-down('KeyS')-down('ArrowDown')+stick.y
 let d=down('KeyD')-down('KeyA')+stick.x
 inLift=lifts.near
 const rot=down('ArrowRight')-down('ArrowLeft')+down('KeyE')-down('KeyQ')
 const elevation=down('PageUp')-down('PageDown')
 if(rot)yaw+=dt*rot*1.368
 if(elevation){entryLook=null;pitch=clamp(pitch+dt*elevation,-1.371,1.384)}
 const fast=held.has('ShiftLeft')||held.has('ShiftRight')
 if(cruise&&swipe===null){if(f||d)resetRun();else f=1}
 const length=Math.max(1,Math.hypot(f,d));f/=length;d/=length
 const run=forwardRun(f,now),stride=fast||auto&&routeRun?1:run
 let speed=T.MathUtils.lerp(1.54,3.86,stride)
 let tx=(f*Math.sin(yaw)+d*Math.cos(yaw))*speed,ty=(f*Math.cos(yaw)-d*Math.sin(yaw))*speed
 if(f||d||rot||elevation){routeRun=false;routeID++;pending=null;path=[];auto=false;goalName='';turnGoal=null;hideHelp()}
 if(turnGoal){
  const a=shortest(turnGoal[0]-yaw),b=turnGoal[1]-pitch,k=reduce?1:1-Math.exp(-dt*5.7)
  yaw+=reduce?a:clamp(a*k,-dt*1.89,dt*1.89)
  pitch+=b*k;dirty=true
  if(Math.abs(a)+Math.abs(b)<.003)turnGoal=null
 }
 if(posture(dt,f,d))return !!(rot||elevation)
 if(path.length){
  // Skip a corner only when the clearance field permits a direct segment.
  while(path.length>1&&Math.hypot(path[0][0]-x,path[0][1]-y)<.54&&field.segment(x,y,...path[1]))path.shift()
  const [px,py]=path[0],distance=Math.hypot(px-x,py-y)
  if(distance<.086){if(field.safe(px,py)&&field.segment(x,y,px,py)){x=px;y=py}xv=yv=0;path.shift();if(!path.length)arrived()}
  else{
   const limit=fast||routeRun?3.86:atGarden()?1.54:1.84
   const target=path.length===1?Math.min(limit,Math.sqrt(12*distance)):limit
   routeSpeed=Math.min(target,routeSpeed+dt*5.8)
   speed=Math.min(distance/Math.max(.00001,dt),routeSpeed)
   tx=(px-x)/distance*speed;ty=(py-y)/distance*speed
   if(!drag&&now-lastMoved>930){
    const glance=goalName==='@in'&&path.length===1&&distance<1.74&&!reduce?lifts.glance:null
    yaw+=clamp(shortest((glance??Math.atan2(tx,ty))-yaw),-dt*2.621,dt*2.621)
    if(glance!==null)pitch+=(-.119-pitch)*(1-Math.exp(-dt*4.372))
   }
   xv=tx;yv=ty
  }
 }
 // Follow the timed acceleration closely, preserving the usual easing for short steps.
 const a=1-Math.exp(-dt*(run?24:f||d?17:18))
 xv+=(tx-xv)*a;yv+=(ty-yv)*a
 const onFoot=Math.hypot(xv,yv)>.013
 if(!onFoot){xv=yv=0}
 if(onFoot&&escalators(xv,yv))return true
 const delta=onFoot?step(xv*dt,yv*dt):0
 walked(delta,dt,now,underfoot)
 if((path.length||cruise)&&delta<dt*.13&&Math.hypot(tx,ty)>.153){
  if((motion+=dt)>(cruise?.6:1.262)){cancel();dirty=true;tell(t('توقّف المسار عند حاجز','An obstacle blocks this route'))}
 }else motion=0
 const plank=lv===0&&atGarden()&&Math.abs(x+97.286)<.556&&[116.59,125.121,128.047,139.06].some(u=>Math.abs(y-u-.42)<.635)
 // Stream the interior on approach, keeping the outdoor camera responsive.
 if(mode==='square'&&delta>0&&Math.hypot(x-doorX,y-doorY)<30)prepareLobby()
 if(!auto&&(f||d)&&delta>.00001){
  if(mode==='square'&&Math.abs(x-181.389)<.94&&y<doorY&&y>194.6&&ty<-.121){
   crossEntry(true,false);return true
  }
  if(mode==='gallery'&&lv===0&&Math.abs(x-206.974)<1.321&&y>doorY+shift.y-(plazaField?.2:.42)&&y<206.9&&ty>.121){
   crossEntry(false,false);return true
  }
 }
 if(entryLook&&delta>0){
  const f=clamp((y-entryLook.start)*entryLook.dir/entryLook.run,0,1)
  pitch=T.MathUtils.lerp(entryLook.pitch,.018,f*f*(3-2*f))
  if(f===1||Math.abs(Math.cos(yaw))<.64)entryLook=null
 }
 const targetZ=(field.rules||mode==='square'?ground(x,y):clinic&&lv===1?5:z)+(plank?.115:0)
 const settling=Math.abs(z-targetZ)>.00045
 if(field.rules||mode==='square'||clinic&&lv===1)z+=(targetZ-z)*(reduce?1:1-Math.exp(-dt*13.4))
 if(clinic&&lv===0&&delta>.00001)approachDistrict()
 if(mode==='gallery'&&lv===0&&!plazaField&&Math.hypot(x-doorX-shift.x,y-doorY-shift.y)<26)preparePlaza()
 if(mode==='square'&&seamOn!==seamWanted()){configure(readyExtras());radiance()}
 if(nearWell!==well()){configure(readyExtras());radiance()}
 else if(gardenLight!==inCourt()||(!gardenLight&&Math.hypot(x-fx,y-fy)>(field.rules?10.65:14.634))||streetLight!==!!(clinic&&outdoor()))radiance()
 return !!(onFoot||rot||elevation||settling||path.length)
}
let studyLine
function inspectRoom(){
 if(!q.has('survey'))return
 if(!studyLine){
  studyLine=document.createElement('output')
  studyLine.style.cssText='position:fixed;bottom:4px;left:0;max-width:92%;font:12px/16px monospace;background:#123c;color:white;white-space:pre;direction:ltr;z-index:9;pointer-events:none'
  document.body.append(studyLine)
 }
 const sight=new T.Raycaster()
 sight.setFromCamera(new T.Vector2(0,0),cam);sight.far=17
 const list=[]
 scene.traverseVisible(e=>{if(e.isMesh&&!['foliage','urban','traffic'].includes(e.userData.role))list.push(e)})
 const hits=sight.intersectObjects(list,false).slice(0,5)
 const picture=list.find(k=>k.material.name==='watercolour')
 studyLine.textContent='Level '+lv+' • '+cam.position.toArray().map(i=>i.toFixed(3)).join(' ')+' | art '+(picture?.count??'off')+' map '+(picture?.material.map?.image?.width||0)+' '+(picture?.material.name||'')+'\n'+hits.map(({distance:d,object:e})=>d.toFixed(3)+' m  '+e.name+' / '+e.material.name).join('\n')
}
import {beforeScene,cooldown,pace as frameInterval} from './preview-heat.js?v=3'
addEventListener('preview-rest',()=>{clearManualInput();if(document.pointerLockElement===host)document.exitPointerLock?.()})
let idleTimer=0
function queueWalk(){
 if(!updateID&&ready&&!document.hidden&&!menu.open&&!cooldown())updateID=requestAnimationFrame(frame)
}
// Let a quiet mobile scene sleep between occasional checks for late textures.
// Touch input always wakes it immediately, with no accumulated motion.
function wakeWalk(){
 if(idleTimer){clearTimeout(idleTimer);idleTimer=0}
 if(!updateID)time=performance.now()-16
 queueWalk()
}
function resumeWalk(){dirty=true;time=performance.now();wakeWalk()}
addEventListener('preview-resume',resumeWalk)
addEventListener('pageshow',resumeWalk)
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){
  cancelAnimationFrame(updateID);updateID=0
  clearTimeout(idleTimer);idleTimer=0
 }else resumeWalk()
})
if(mobileBudget)for(const type of ['pointerdown','pointermove','wheel','keydown','resize','click'])
 addEventListener(type,wakeWalk,{capture:true,passive:true})
function frame(now){
 updateID=0
 if(!ready||cooldown()||document.hidden||menu.open)return
 beat.beat(now)
 if(!beat.due(now,time)||now-time<frameInterval(0))return queueWalk()
 // Manual collision checks use bounded steps. Belts keep wall-clock time even
 // on a slow phone. Break the interval into small steps without drawing each one.
 const elapsed=Math.max(.00001,Math.min(1.25,(now-time)*.001))
 const dt=assisted?elapsed:Math.min(.088,elapsed)
 time=now
 if(Math.abs(viewZoom-goalZoom)>.001){
  viewZoom+= (goalZoom-viewZoom)*(reduce?1:1-Math.exp(-dt*14.2))
  cam.zoom=viewZoom;cam.updateProjectionMatrix();dirty=true
 }
 const walk=move(dt,now)
 if(!ready)return
 if(lightStep(dt))dirty=true
 const going=walk||now-lastMoved<100||lifts.riding
 lamp.motion?.(dynamicScale(now,elapsed*1000,going,beat.goal))
 if(going&&now-lastRendered<140)beat.drew(now,elapsed*1000)
 const clock=doors.tick(x,y,z,dt)
 const cab=lifts.tick(x,y,z,dt,auto)
 const belt=movingStairs.tick(x,y,z,now,walk||dirty,assisted,elapsed,!!nearby&&nearby.dir*Math.sin(yaw)>.25)
 const moved=walk||dirty||cab||belt||clock
 // A door in motion opens new views: trust only the latest picture.
 if(cab||clock)visibility.stir()
 if(!walk&&!assisted&&!sitting&&!lifts.riding&&ready)escalators()
 if(moved){
  updateCamera()
  if(lifts.closed){
   // Only the sealed cabin is visible here. Leave the preloaded floor outside the draw pass.
   const hidden=[]
   for(const g of entries.values())if(g.visible){hidden.push(g);g.visible=false}
   try{lamp.paint(false)}finally{for(const g of hidden)g.visible=true}
  }else lamp.paint(false)
  if((walk||dirty||cab)&&now-mapLast>(mobileBudget?65:37))mapNow()
  rest=false;dirty=false
  lastRendered=now
 }else if(!rest&&now-lastRendered>175){
  if(!q.has('raw')&&!lifts.closed)visibility.update()
  lamp.paint(true);mapNow();rest=true;inspectRoom()
 }
 if(mobileBudget&&rest&&!dirty&&!cruise&&!held.size&&!drag&&!locked&&swipe===null&&!path.length&&!assisted&&!lifts.riding){
  idleTimer=setTimeout(()=>{idleTimer=0;queueWalk()},180)
 }else queueWalk()
}
let lastRendered=0
function head(dx,dy){
 if(dx||dy)entryLook=null
 if(assisted&&(dx||dy))assisted.looked=true
 turnGoal=null
 yaw+=dx;pitch=clamp(pitch-dy,-1.354,1.413)
 lastMoved=performance.now();dirty=true;hideHelp()
}
let goalName='',turnGoal=null
// The surveyed arrival and the Revit vestibule have independent coordinate systems.
let landingRequest
function prepareLobby(){
 if(landingRequest||mallReady||navigator.connection?.saveData)return landingRequest
 const ticket=job
 return landingRequest=Promise.all([getField('gallery0'),loadBatches(['T/interior','T/continuation'],getGroup,()=>ticket===job,mobileBudget?1:2),fetchLight(giKey('gallery0',twilight))])
  .then(async ([walkable])=>{
   if(ticket!==job||!entries.has('T/interior')||!entries.has('T/continuation'))return
   await arrangeSeats(walkable,'gallery0')
   await warm(ready)
   if(ticket!==job)return
   walkable.makePaper()
   // Switching sunlight while maps decode must not install the previous
   // lighting book over another floor or over the newly selected sky.
   if(ready&&mode==='square'){
    for(;;){
     const key=giKey('gallery0',twilight),book=await readyLight(key)
     if(ticket!==job)return
     if(key===giKey('gallery0',twilight)){useLight(book);break}
    }
   }
   mallField=walkable;mallReady=true
   if(mode!=='square'||!ready)return
   configure(readyExtras())
   if(seamOn&&!q.has('plain'))illumination('gallery0',mallField.z,()=>{dirty=true;wakeWalk()})
   radiance(true);wakeWalk()
   if(!mobileBudget)warmLobby()
  })
  .catch(()=>{fields.delete('gallery0')})
  .finally(()=>{landingRequest=null})
}
// Compile the lift bank while the visitor is still outside, so the first step
// through the door never waits for the graphics driver.
async function warmLobby(){
 const ticket=job
 try{
  lifts.zone('gallery0',0,mallField.z,null)
  const bank=new Set();scene.traverse(o=>{if(o.name==='Passenger lift bank')bank.add(o)})
  for(const g of bank)g.visible=false
  await warm(true)
 }catch(e){console.warn('Lobby warm-up',e)}
 if(ticket===job&&mode==='square')lifts.zone('square',0,platform,null)
}
let plazaRequest
function preparePlaza(){
 return plazaRequest??=getField('square').then(async f=>{
  f.makePaper()
  if(mobileBudget&&!entries.has('T/b1'))await getGroup('T/b1')
  plazaField=f
 }).catch(()=>{plazaRequest=null;fields.delete('square')})
}
// Step across the shared doorway: same pose, same speed, same light. Nothing reloads.
function crossSeam(inside,walk){
 const next=inside?mallField:plazaField
 if(!next||!mallReady||inside&&!seamOn)return false
 const k=inside?1:-1
 let X=x+k*shift.x,Y=y+k*shift.y
 if(!next.safe(X,Y)){const p=next.nearest(X,Y,1.3);if(!p)return false;[X,Y]=p}
 const serial=++job,id=inside?'foyer':'forecourt'
 history.pushState(null,'','#'+id)
 site=id;place=row(id)
 nearby=null;path=[];entryLook=null;$('takeSeat').hidden=true
 label()
 stepAcross(inside,X,Y)
 const over=vec(k*shift.x,k*shift.y,k*shift.z);lamp.shift?.(over);visibility.shift(over);updateCamera()
 dirty=true;rest=false;mapNow();wakeWalk()
 const extras=[...(lite?['T/mansour','T/avenue']:['T/district','T/rahman','T/crossings']),...(inside?[]:['T/b1'])]
 const current=()=>serial===job
 loadBatches(extras.filter(k=>!entries.has(k)),async extra=>{
  if(mobileBudget&&!await afterPaint(current))return
  try{
   await getGroup(extra)
   if(!current())return
   await warm(true)
   if(current()){configure([...new Set([...readyExtras(),...(extra==='T/b1'?[]:[extra])])]);gpu.shadowMap.needsUpdate=true;dirty=true;wakeWalk()}
  }catch(e){console.warn(e)}
 },current,mobileBudget?1:extras.length)
 if(walk)goTo(place[3],place[4],id)
 return true
}
function stepAcross(inside,X,Y){
 const key=inside?'gallery0':'square'
 mode=inside?'gallery':'square';lv=0;clinic=false
 field=inside?mallField:plazaField;x=X;y=Y;z=inside?field.z:ground(X,Y)
 const datum=inside?z:platform
 visibility.zone(key,inside?z:0);movingStairs.zone(mode,lv);doors.zone(key,datum);lifts.zone(key,lv,datum,null)
 doors.tick(x,y,z,0);lifts.tick(x,y,z,0,false)
 configure(readyExtras());radiance(true)
}
// Walk through the door once behind the loading page, looking every way. Whatever
// the graphics driver has to prepare for the crossing is then already done.
async function rehearse(serial){
 const kept={x,y,yaw,pitch},from=mode==='gallery',look0=entryLook
 entryLook=null;pitch=0
 try{
  for(const inside of [from,!from]){
   stepAcross(inside,...(inside?[206.974,204.6]:[181.389,196.6]))
   for(const turn of [0,.5,1,1.5]){
    yaw=turn*pi;updateCamera();lamp.paint(false)
    await breathe();if(serial!==job)return
   }
  }
 }finally{
  if(serial===job){
   stepAcross(from,kept.x,kept.y);yaw=kept.yaw;pitch=kept.pitch;entryLook=look0
   updateCamera();lamp.forget?.()
  }
 }
}
function crossEntry(inside,walk){
 if(crossSeam(inside,walk))return
 const id=inside?'foyer':'forecourt'
 history.pushState(null,'','#'+id)
 openPlace(id,false,null,{walk,instant:true,from:inside?[206.974,205.149]:[181.396,196.476]}).catch(fallback)
}
function arrived(){
 entryLook=null;auto=routeRun=false;routeSpeed=0;xv=yv=0;dirty=true
 if(pending){
  sitting={...pending,standing:false};pending=null;settle=0
  const court=sitting.kind==='lounge'&&atGarden()
  const focus=court?Math.atan2(-97.286-sitting.x,(sitting.y<120?120.16:133.95)-sitting.y):sitting.yaw
  turnGoal=[court?sitting.yaw+clamp(shortest(focus-sitting.yaw),-1.11,1.11):focus,sitting.kind==='bench'?-.057:sitting.kind==='lounge'?(court?-.162:mode==='high'?-.104:-.051):sitting.kind==='cafe'?-.207:sitting.x<0?-.341:-.351]
  return
 }
 const name=goalName;goalName=''
 if(name==='@enter'||name==='@exit'){crossEntry(name==='@enter',true);return}
 if(name==='@in'||name==='@out'){
  if(name==='@out'){
   if(lifts.glance!==null)turnGoal=[pi,-.034]
   else if(clinic)turnGoal=[lv<2?-1.455:Math.atan2(51.977-x,103.77-y),-.047]
   else if(mode==='high'&&lv===14)turnGoal=[2.827,-.082]
   tell(deck(),1024)
  }
  return
 }
 if(!name){tell(t('وصلت','Arrived'),1090);return}
 const goal=row(name)
 site=name;place=goal;label()
 history.replaceState(null,'','#'+name)
 tell(t('وصلت إلى ','Reached ')+goal[+en],1670)
 if(!drag&&performance.now()-lastMoved>580){
  turnGoal=[Math.atan2(goal[5]-x,goal[6]-y),goal[7]]
 }
}
let routeID=0,worker,retire,finish
function stopRouter(){clearTimeout(retire);worker?.terminate();worker=null;finish=null}
function smallGrid({grid,w,h,key,radius,res,z,origin}){return {grid,w,h,key,radius,res,z,origin}}
function goTo(a,b,goal='',run=cruise){
 cancel()
 pending=null;if(sitting)sitting.standing=true
 const route=++routeID
 const fo=field,ox=x,oy=y
 function take(p){
  if(route!==routeID||!ready||field!==fo||assisted||lifts.riding||Math.hypot(x-ox,y-oy)>.27)return
 if(!p){dirty=true;wakeWalk();tell(t('ماكو مسار مفتوح لهنا بهذا الطابق','No open path on this level'));return}
 routeRun=run;routeSpeed=0;goalName=goal;turnGoal=null;motion=0
 path=p;auto=true;dirty=true;mapNow()
  if(!path.length)arrived()
  else tell(t('اضغط توقّف لإنهاء المسار','Tap Stop to end the route'),1627)
 }
 if(field.inset&&Math.hypot(x-a,y-b)>24&&typeof Worker==='function'){
  path=[];auto=false;motion=0;xv=yv=0
  const sync=()=>{if(route===routeID)take(fo.route(ox,oy,a,b))}
  try{
   clearTimeout(retire)
   const grids=worker?null:[smallGrid(fo),smallGrid(fo.inset)]
   if(!worker){
    worker=new Worker(new URL('./waypoints.js?v=110',import.meta.url),{type:'module'})
    worker.onmessage=({data})=>{
     clearTimeout(retire);retire=setTimeout(stopRouter,19600)
     if(data.id===routeID)finish?.(data.path)
    }
    worker.onerror=()=>{const retry=finish;stopRouter();retry?.(undefined)}
   }
   finish=p=>p===undefined?sync():take(p)
   worker.postMessage({id:route,grids,points:[ox,oy,a,b]})
   tell(t('جاري تحديد المسار…','Finding a route…'),1744)
   return
  }catch{stopRouter()}
 }
 take(field.route(x,y,a,b))
}
addEventListener('pagehide',stopRouter)
function pointAt(clientX,clientY){
 if(!ready||assisted||lifts.riding)return
 if(aimAtStairs(clientX))return
 const v=new T.Vector3(clientX/innerWidth*2-1,1-clientY/innerHeight*2,.64).unproject(cam).sub(cam.position).normalize()
 if(v.z>=-.039){tell(t('اختار نقطة على الأرض','Choose a point on the floor'));return}
 const d=(z-cam.position.z)/v.z
 goTo(x+d*v.x,y+d*v.y)
}
const joy=$('joystick')
// Stick and camera own different pointer IDs. Never filter on isPrimary,
// otherwise the second thumb is lost. The window listeners also work on a
// webview that drops pointer capture as the finger leaves the original target.
function capture(el,e){
 if(e.cancelable)e.preventDefault()
 try{el.setPointerCapture?.(e.pointerId)}catch{}
}
function releaseStick(e){
 if(e&&swipe!==e.pointerId)return
 if(swipe!==null){
  if(e?.type==='pointerup'&&stick.top&&forwardSince!==null&&performance.now()-forwardSince>=2000&&!sitting)lockRun()
  if(!cruise||e?.type!=='pointerup'){resetRun();xv=yv=0}
 }
 stick.top=false
 stick.x=stick.y=0;swipe=null
 joy.classList.remove('held')
 joy.firstElementChild.style.transform=''
}
function clearManualInput(){
 held.clear();drag=null;lastClick=null;goalZoom=1
 resetRun()
 releaseStick()
}
if(touchScreen.addEventListener)touchScreen.addEventListener('change',syncTouch)
else touchScreen.addListener?.(syncTouch)
addEventListener('pointerdown',e=>{
 if(e.pointerType!=='touch'||usedTouch)return
 usedTouch=true
 if(!touchMode)syncTouch()
 if(locked)unlock()
},true)
for(const el of [host,joy])el.addEventListener('contextmenu',e=>e.preventDefault())
host.addEventListener('pointerdown',e=>{
 if(ready&&e.button===2){e.preventDefault();goalZoom=2.371;return}
 if(!ready||menu.open||locked||drag||e.button!==0||swipe===e.pointerId)return
 if(e.pointerType!=='touch')host.focus({preventScroll:true})
 capture(host,e)
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,len:0,solo:swipe===null};hideHelp()
})
addEventListener('pointermove',e=>{
 if(swipe===e.pointerId){setStick(e);return}
 if(!drag||drag.id!==e.pointerId||locked)return
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y
 drag.x=e.clientX;drag.y=e.clientY;drag.len+=Math.hypot(dx,dy)
 const sens=e.pointerType==='touch'?.00574:.00421
 head(dx*sens,dy*sens)
})
addEventListener('pointerup',e=>{if(e.button===2)goalZoom=1})
addEventListener('blur',()=>{goalZoom=1})
function endDrag(e){
 if(!drag||e.pointerId!==drag.id)return
 if(drag.solo&&swipe===null&&drag.len<6&&e.type==='pointerup'){
  const now=performance.now()
  if(lastClick&&now-lastClick.time<407&&Math.hypot(e.clientX-lastClick.x,e.clientY-lastClick.y)<38){
   pointAt(e.clientX,e.clientY);lastClick=null
  }else lastClick={time:now,x:e.clientX,y:e.clientY}
 }else lastClick=null
 drag=null
}
for(const type of ['pointercancel','pointerup'])addEventListener(type,e=>{
 releaseStick(e);endDrag(e)
},true)
host.addEventListener('lostpointercapture',endDrag)
joy.addEventListener('lostpointercapture',releaseStick)
host.addEventListener('dblclick',e=>{if(locked)pointAt(innerWidth/2,innerHeight/2)})
function mouseState(){
 locked=document.pointerLockElement===host
 document.body.classList.toggle('aim',locked)
 setText('lock',locked?t('تحرير · Esc','Release · Esc'):t('ثبّت الماوس','Mouse look'))
 $('lock').classList.toggle('on',locked);drag=null
}
function unlock(){if(locked)document.exitPointerLock?.()}
function mouseToggle(){
 if(locked){unlock();return}
 try{
  const p=host.requestPointerLock()
  p?.catch(()=>tell(t('اسحب بالماوس حتى تلتفت','Drag to look around')))
 }catch(e){tell(t('اسحب بالماوس حتى تلتفت','Drag to look around'))}
}
document.addEventListener('pointerlockchange',mouseState)
document.addEventListener('pointerlockerror',()=>tell(t('اسحب بالماوس حتى تلتفت','Drag to look around')))
document.addEventListener('mousemove',e=>{if(locked&&!menu.open)head(e.movementX*.00226,e.movementY*.00226)})
function setStick(e){
 if(swipe!==e.pointerId)return
 const r=joy.getBoundingClientRect()
 if(!r.width){releaseStick();return}
 let dx=e.clientX-r.left-r.width*.5,dy=e.clientY-r.top-r.height*.5
 // Reject small hand tremors and gently align a forward push down a narrow lane.
 if(Math.abs(dx)<.135*Math.abs(dy))dx=0
 if(Math.abs(dy)<.135*Math.abs(dx))dy=0
 const length=Math.hypot(dx,dy),radius=r.width*.302
 const effort=clamp((length/radius-.11)/.89,0,1)/Math.max(1,length)
 stick.x=dx*effort;stick.y=-dy*effort
 const top=-dy>=r.width*.334&&Math.abs(dx)<r.width*.187
 if(top&&!stick.top)forwardSince=performance.now()
 stick.top=top
 if(!top)resetRun()
 joy.firstElementChild.style.transform='translate('+stick.x*radius+'px,'+(-stick.y*radius)+'px)'
}
joy.addEventListener('pointerdown',e=>{
 if(!ready||menu.open||assisted||lifts.riding||swipe!==null||drag?.id===e.pointerId||e.button!==0)return
 capture(joy,e)
 if(cruise){cancel();dirty=true;return}
 if(auto||pending){cancel();dirty=true}
 if(drag)drag.solo=false
 lastClick=null;swipe=e.pointerId
 joy.classList.add('held');setStick(e);hideHelp()
})
addEventListener('orientationchange',clearManualInput)
addEventListener('pagehide',clearManualInput)
addEventListener('blur',cancel);document.addEventListener('visibilitychange',()=>{cancel();time=performance.now()})
addEventListener('keydown',e=>{
 if(menu.open||e.ctrlKey||e.altKey||e.metaKey||!ready||lifts.riding)return
 const c=e.code
 if(['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','ShiftLeft','ShiftRight','PageUp','PageDown','ArrowRight','ArrowLeft','ArrowUp','ArrowDown'].includes(c)){
  if(c==='KeyE'&&interaction){if(!e.repeat)engage()}
  else if(c==='KeyE'&&inLift){if(!e.repeat)levels()}
  else held.add(c)
  e.preventDefault();return
 }
 if(e.repeat)return
 if(c==='Escape'){cancel();unlock()}
 if(c==='KeyV'){e.preventDefault();nearPhoto()}
 if(c==='KeyM')fullMap()
 if(c==='KeyR')visit(clinic?'gate':'gatefront')
 if(c==='KeyF')mouseToggle()
 if(c==='KeyT')changeSun()
 if(c==='KeyL')levels()
 if(c==='KeyH')guide()
 if(c==='KeyN')muteAll()
 if(c==='KeyC'&&!e.repeat){e.preventDefault();takeSeat()}
})
addEventListener('keyup',e=>{
 if(held.delete(e.code)&&(e.code==='KeyW'||e.code==='ArrowUp')&&!held.has('KeyW')&&!held.has('ArrowUp'))resetRun()
})
$('lock').onclick=mouseToggle
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.().catch(()=>{})
$('reset').onclick=()=>visit(clinic?'gate':'gatefront')
function show(title,cls=''){
 if(!ready||lifts.riding||assisted)return false
 unlock()
 if(cls==='near-photo'){
  clearManualInput();xv=yv=0
 }else cancel()
 hideHelp();box.replaceChildren();box.className=cls
 menu.querySelector('strong').textContent=title;menu.showModal();menu.scrollTop=0
 return true
}
function el(k,s,node=box){const e=document.createElement(k);e.textContent=s;node.append(e);return e}
function option(key,h,d='',parent=box){
 const e=el('button',h,parent)
 if(d)el('span',d,e)
 if(site===key)e.classList.add('sel')
 e.onclick=()=>{
  const dest=sites[key]
  if(box.className==='places'&&dest&&dest[2]===place[2]&&
    (mode==='gallery'||mode==='clinic'&&lv<2&&!surrounds.includes(key))&&
    !/^(hospitalstep|hospitaldown|escalator|malldown|upperstep|upperdown)$/.test(key)){
   menu.close();goTo(dest[3],dest[4],key,true)
  }else visit(key)
 }
}
function places(){
 if(!show(t('الوجهات','Places'),'places'))return
 const top=clinic?['gate','welcome','garden0','lifts']:['gatefront','foyer','elevators','high14']
 const selected=new Set()
 function stop(key,parent=box){
  const a=row(key),k=a[2]
  const floor=surrounds.includes(key)||key==='gate'||k==='square'?'↗':key==='wardwest'?'L8':
   key==='staff'||key==='bedview'?'L9':k==='parking'?'B1':k.startsWith('high')?key==='high4'?'L3':'L13':k.endsWith('0')?'G':'L'+k.slice(-1)
  option(key,a[+en],floor,parent)
  selected.add(key)
 }
 for(const k of top)stop(k)
 function section(title,keys,stairs=false){
  const group=el('details','')
  el('summary',title,group)
  const body=el('div','',group)
  for(const key of keys){
   if(selected.has(key))continue
   if(stairs){
    const down=key.endsWith('down'),upper=key.startsWith('upper')
    option(key,down?t('نزول','Ride down'):t('صعود','Ride up'),upper?(down?'L2 → L1':'L1 → L2'):(down?'L1 → G':'G → L1'),body)
    selected.add(key)
   }else stop(key,body)
   if(site===key)group.open=true
  }
 }
 section(t('السلالم المتحركة','Escalators'),clinic?['hospitalstep','hospitaldown']:['escalator','malldown','upperstep','upperdown'],true)
 if(clinic){
  section(t('الحديقة والكافتيريا','Garden and café'),['portico','garden','cascade','cascade0','tea','teaup','westglass'])
  section(t('العيادات والطوارئ والرقود','Clinics, emergency and wards'),['scan','opd','therapy','wardwalk','room','wardwindow','bedview','staff','reeds','emergency','firstaid','ambulance'])
  section(t('المصاعد والأجنحة','Lifts and wings'),hospital)
  section(t('المجاورات وضفّة دجلة','Neighbourhood and river'),surrounds)
 }else{
  section(t('الأتريوم والمول','Atrium and mall'),['entrance','hall','glass','link','windows','waterway','bridge','sky','westcourt','westbridge','westsky'])
  section(t('المصاعد والإطلالة','Lifts and outlook'),['elevators1','elevators2','high4','bayseat'])
  section(t('الحديقة والسرداب','Garden and basement'),tower)
 }
 const links=el('nav','')
 links.setAttribute('aria-label',$('projects').getAttribute('aria-label'))
 links.className='other-projects'
 for(const a of $('projects').children){
  if(a.getAttribute('aria-current')==='page')continue
  const link=el('a',a.textContent,links)
  link.href=a.href
  el('span','↗',link).setAttribute('aria-hidden','true')
 }
}
function sunTip(){
 const s=twilight?t('ضوء النهار','Daylight'):t('ضوء المساء','Evening light')
 const u=$('sun')
 u.title=s;u.setAttribute('aria-label',s)
 u.setAttribute('aria-pressed',String(twilight))
 u.querySelector('use').setAttribute('href',twilight?'#iSun':'#iMoon')
}
function changeSun(){
 if(!ready)return
 twilight=!twilight;loadSky(twilight);sunTip();radiance()
 const baked=giKey(lightKey(),twilight),ticket=job
 if(baked)fetchLight(baked).then(book=>{if(ticket===job&&giKey(lightKey(),twilight)===baked){useLight(book);radiance();wakeWalk()}})
 tell(twilight?t('ضوء المساء','Evening light'):t('ضوء النهار','Daylight'),1368)
}
$('sun').onclick=changeSun
sunTip()
function levels(){
 if(lifts.inside){lifts.panel();return}
 if(!show(t('تغيير الطابق','Change floors'),'floors'))return
 const label=(a,b)=>t(a,b)
 if(lifts.available){
  const to=el('button',t('امشِ للمصعد','Walk to lift'))
  to.className='summon'
  to.onclick=()=>{menu.close();lifts.route(x,y)}
 }
 if(clinic){
  option('gate',label('المدخل','Entrance'),'↗')
  option('welcome',label('الأرضي','Ground'),'G')
  option('garden',label('شرفة الحديقة','Garden balcony'),'+5 m')
  for(let i=2;i<=9;i++)option(i===2?'room':'clinic'+i,'L'+i,'+'+i*5+' m')
 }else{
  option('gatefront',label('مدخل البرج','Tower entrance'),'↗')
  option('parking',label('السرداب','Garage'),'B1')
  const west=inLift||mode==='high'||(mode==='gallery'&&x<162)
  if(west){
   option('elevators',label('بهو المصعد','Lift lobby'),'G')
   option('elevators1',label('مصاعد البرج','Tower lifts'),'L1')
   option('elevators2',label('مصاعد البرج','Tower lifts'),'L2')
  }
  option('hall',label('الصالة','Gallery'),'G')
  option('bridge',label('الجسر','Bridge'),'L1')
  option('sky',label('الشرفة','Balcony'),'L2')
  option('square',label('الحديقة','Garden'),label('خارجي','Plaza'))
  option('high4',t('السطح السفلي','Transfer terrace'),'L3 · +15 m')
  for(let i=5;i<=39;i++)option('high'+i,i===39?label('السطح','Roof'):'L'+String(i-1).padStart(2,'0'),'+'+(i===5?30:((i+1)*5+.1)).toFixed(1)+' m')
 }
 menu.querySelector('.sel')?.scrollIntoView({block:'center'})
}
const phoneMap=()=>innerWidth<631
function fullMap(area=!!outdoor()){
 const plan=field.inset&&!area?field.inset:field
 const district=area&&field.rules
 const title=district?t('العطيفية والمجاورات','Atifiya neighbourhood'):t('موقعك · ','Your position · ')+deck()
 if(!show(title,'planview'))return
 const tips=el('div','');tips.className='tips'
 if(field.rules){
  const b=el('button',area?t('مخطط الأرضي','Ground floor'):t('خريطة المنطقة','Neighbourhood'),tips)
  b.onclick=()=>{menu.close();fullMap(!area)}
 }
 el('p',t('اختار رقم أو نقطة بالممر للركض إلها. اضغط توقّف لإنهاء المسار.','Tap a number or a path to run there. Tap Stop to end the route.'),tips)
 const wrap=el('div','');wrap.className='mapwrap'
 const keys=mode==='gallery'?[['westcourt','westbridge','westsky'][lv],'elevators'+(lv||''),['windows','bridge','sky'][lv],['hall','bridge','sky'][lv]]
  :field.rules?(area?['gate','karkhdoor','mudallal','buratha','jami','bustan','manawi','quay','firstaid','lanes','orchards']:['welcome','tea','garden0','scan','eastglazing','emergency']):mode==='clinic'?(lv===1?['garden','cascade','teaup','opd','clinicwindow','eastwindow','therapy','lifts1','hospitaldown']:['lifts2','wardwalk','reeds','room','wardwindow',...(lv===8?['wardwest']:[]),'staff'])
  :mode==='square'?['gatefront','parvis','square']:mode==='parking'?['parking','garagehall']:['high'+lv]
 const points=[],list=el('div','')
 list.className='targets'
 const place=(name,X,Y,key='')=>{
  const b=el('button','',list)
  el('em',String(points.length+1),b)
  b.append(document.createTextNode(name))
  const choose=()=>{menu.close();goTo(X,Y,key,true)}
  b.onclick=choose;points.push({x:X,y:Y,choose})
 }
 for(const key of new Set(keys)){
  const spot=row(key)
  if(!spot)continue
  const [, , ,X,Y]=spot
  place(mode==='high'&&!sites[key]?t('الإطلالة','Lookout'):key==='wardwindow'&&lv===9?sites.bedview[+en]:spot[+en],X,Y,mode==='clinic'&&lv>=2?'clinic'+lv+'_'+key:key)
 }
 const cabs=district?[]:lifts.places
 if(mode==='high'&&cabs.length)place(t('المصاعد','Lifts'),...cabs[0].front)
 const level=mode==='gallery'||clinic&&!district?lv:9
 const labels=district?[[285,194,'دجلة','Tigris',1,-.91],[-185,10,'شارع المحكمة','Al Mahkama',1,.019],[-380,163,'الكرخ','Karkh',1],[-587,-59,'براثا','Buratha',1],[18,191,'المستشفى','The Spine',1],[-571,317,'العطيفية','Atifiya',1]]
  :mode==='gallery'||mode==='high'&&lv===4?[[86,214,'البرج','Tower'],[292,106,'المول','Mall']]:mode==='square'?[[238,172,'المول','Mall'],[96,186,'البرج','Tower']]:[]
 if(district){
  const credits=el('a','© OpenStreetMap · Microsoft',box)
  credits.href='../hospital/sources.html';credits.className='mapcredits'
 }
 // The map takes the height that the title, the hint and the numbered places leave.
 const room={w:wrap.clientWidth,h:Math.round(Math.min(680,Math.max(240,innerHeight*.93-menu.scrollHeight)))}
 const c=el('canvas','',wrap);c.className='bigmap'
 let view
 const draw=inside=>{
  view=sheet(c,plan,{room,person:[x,y,yaw],path,points,labels,inside,english:!!en,north:clinic?-.733312:-.12835,
   lifts:cabs.map(a=>a.centre),stairs:runs(clinic).filter((r,j)=>lv===j||lv===j+1).filter(()=>level<9).map(r=>({x:r.x,y:r.y,s:r.s,length:r.lip*2-.6,width:r.lane*2+1.3}))})
 }
 wrap.style.height=Math.min(room.h,phoneMap()?300:room.h)+'px'
 // The card opens at once; the drawing follows in the next frame.
 requestAnimationFrame(()=>setTimeout(async()=>{
  // On the plaza the ground-floor rooms of the building show through its walls.
  const rooms=mode==='square'?await Promise.race([fields.get('gallery0'),pause(400)]).catch(()=>null):null
  if(!c.isConnected)return
  draw(rooms||null);wrap.style.height=''
  wrap.scrollLeft=view.at[0]-wrap.clientWidth/2
 }))
 c.onclick=e=>{
  if(!view)return
  const u=e.offsetX,v=e.offsetY
  let best=null,limit=21
  for(const p of points){
   const d=Math.min(Math.hypot(u-p.u,v-p.v),Math.hypot(u-p.a,v-p.b)+4)
   if(d<limit){limit=d;best=p}
  }
  if(best){best.choose();return}
  menu.close();goTo(...view.from(u,v),'',true)
 }
}
function nearPhoto(){
 if(!ready||menu.open||assisted)return
 let best=site,distance=Infinity
 if(mode==='gallery'||mode==='clinic'){
  const floor=clinic?'clinic'+Math.min(2,lv):'gallery'+lv
  for(const [name,pt]of Object.entries(sites)){
   if(pt[2]!==floor||name==='wardwest'&&lv!==8||(name==='staff'||name==='bedview')&&lv!==9||name==='wardwindow'&&lv===9)continue
   const d=Math.hypot(x-pt[3],y-pt[4])
   if(d<distance){best=name;distance=d}
  }
 }
 const byName={elevators:'liftentry',elevators1:'liftentry',elevators2:'liftentry',escalator:'entry',westcourt:'spine',westsky:'skywalk'}
 const key=sitting?.kind==='terrace'&&sitting.x>100&&sitting.y>290?'chai':mode==='high'? (lv===39?'skysite':'lounge'):clinic&&distance>119?'site':byName[best]||row(best)[8]
 if(show(t('صور قريبة','Views nearby'),'near-photo'))nearbyImage({key,menu,box,clinic,t,en})
}
$('inspect').onclick=nearPhoto
setText('inspect',t('شوف اللقطة','See view'))
$('inspect').title=t('شوف اللقطة وارجع لمكانك','See the view and return here')
$('inspect').setAttribute('aria-label',$('inspect').title)
function guide(){
 if(!show(t('شلون تمشي؟','How to walk')))return
 if(touchMode){
  for(const [title,text] of [
   [t('المشي والجري والتلفّت','Walk, run and look around'),t('حرّك الدائرة للمشي. ثبّت ↑ ثانيتين للجري التلقائي، واسحب للتلفّت. اضغط الدائرة للتوقّف.','Drag to walk. Hold ↑ for 2 seconds to keep running. Swipe to look around. Tap the stick to stop.')],
   [t('بين الطوابق','Between floors'),t('ادفع الدائرة للأمام باتجاه السهم الأخضر حتى يصعدك السلّم أو ينزّلك تلقائياً. عند المصعد اضغط زر الدخول، اختار الطابق واضغط زر الخروج بعد الوصول.','Push forward toward the green arrow to ride the escalator automatically. At a lift, tap Enter, choose a floor and tap Exit when you arrive.')],
   [t('الوصول إلى مكان','Find a place'),t('اضغط مرتين على الأرض حتى تمشي إلها، أو اختار مسار من الخريطة أسفل اليمين. اضغط «الوجهات» للانتقال مباشرةً.','Double-tap the floor to walk there or pick a route on the bottom-right map. Tap Places to jump directly to another stop.')],
   [t('الجلوس والصور','Seats and photos'),t('اقترب من المقعد واضغط زر الجلوس. تحرّك حتى تنهض. لمشاهدة صورة قريبة اضغط زر الكاميرا.','Approach a seat and tap the seat button. Move to stand up. Use the camera button for nearby images.')]
  ]){el('h3',title);el('p',text)}
  return
 }
 for(const [a,b,c,d]of [
  ['المشي والجري والتلفّت','Walk, run and look around','استخدم W A S D أو الأسهم. اضغط مطوّلًا على W أو ↑ للجري، أو اضغط Shift مع الحركة للجري فورًا. اسحب بالماوس حتى تلتفت، أو اضغط F لتثبيته و Esc حتى تحرّره.','Use WASD or arrows. Hold W or ↑ to start running, or hold Shift while moving to run immediately. Drag to turn, or use F for mouse look and Esc to release.'],
  ...(clinic?[['استراحة','Take a seat','اضغط C أو زر الكرسي بالاستقبال أو الكافتيريا أو مظلّات الحديقة أو بالبستان ومناوي. تحرّك حتى تنهض.','Press C or tap a seat at reception, in the café, at a garden shelter, at Al Bustan or at Manawi. Move to stand.']]:[]),
  ['صور قريبة','View a scene','اضغط V أو زر الكاميرا وقرّب التفاصيل بإصبعين أو بعجلة الماوس. كمّل المشي يرجعك لنفس موقعك.','Press V or tap the camera for nearby views. Pinch or scroll for detail. Resume returns you to the same spot.'],
  ['بالموبايل','On your phone','حرّك الدائرة للمشي. ثبّت ↑ ثانيتين للجري التلقائي، واسحب للتلفّت. اضغط الدائرة للتوقّف.','Drag to walk. Hold ↑ for 2 seconds to keep running. Swipe to look around. Tap the stick to stop.'],
  ['اختار مسارك','Find a route','انقر مرتين على الأرض أو اختار مكان من الخريطة M. استخدم زر الوجهات للانتقال لمكان ثاني.','Double-tap the floor or choose a point on the map with M. Use Places for another scene.'],
  ['الصوت','Sound','من زر النقاط الثلاث اضغط السماعة: شغّل أو أطفئ صوت المشي والركض والموسيقى وغيّر قوّة كل واحد. زر N يكتم الكل.','Open the three dots and tap the speaker to switch footsteps and music on or off and set their levels. N mutes everything.'],
  ['بين الطوابق','Between floors','بالبرج والمستشفى، قرّب من المصعد واضغط E. اختار طابقك من داخل الكابينة، وبعد الوصول اطلع بـ E. امشِ باتجاه السهم الأخضر ووقف على الدرجة. السلّم يوصلك تلقائياً. زر L يفتح قائمة الطوابق.','Press E at a lift to enter, select a floor, then press E to exit. Follow the green arrow onto the escalator. It carries you automatically. L opens the floor list.']
 ]){el('h3',t(a,b));el('p',t(c,d))}
}
$('where').onclick=$('name').onclick=places;$('radar').onclick=()=>fullMap();$('lift').onclick=levels;$('guide').onclick=guide
$('close').onclick=()=>menu.close();menu.addEventListener('click',e=>{if(e.target===menu){const r=menu.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)menu.close()}})
menu.onclose=()=>{host.focus({preventScroll:true});resumeWalk()}
ui()
$('projects').setAttribute('aria-label',t('بدّل المشروع','Change project'))
$('toN').textContent=t('نَفَس','Nafas')
$('toN').href='../nafas/model.html?lang='+(en?'en':'ar')+'&v=112#walk/shade'
$('toN').title=t('المشي في نَفَس','Walk in Nafas')
$('more').title=t('أدوات المشي','Walk controls')
$('more').setAttribute('aria-label',$('more').title)
// Sound settings: each sound has its own switch and level, and one switch rules them all.
function soundIcon(){
 const on=sound().on&&(sound().steps||sound().music),b=$('sound')
 b.querySelector('use').setAttribute('href',on?'#iSound':'#iMute')
 b.title=t('الصوت','Sound');b.setAttribute('aria-label',b.title)
}
soundIcon();onSound(soundIcon)
function muteAll(){
 setSound('on',!sound().on)
 tell(sound().on?t('اشتغل الصوت','Sound on'):t('انكتم الصوت','Sound off'),1500)
}
function soundPanel(){
 if(!show(t('الصوت','Sound'),'sound'))return
 const rows=[]
 const row=(key,name,note,level)=>{
  const d=el('div','');d.className='sound-row'
  const l=el('label','',d),words=el('span','',l)
  el('b',name,words);if(note)el('small',note,words)
  const s=el('input','',l);s.type='checkbox';s.setAttribute('role','switch')
  s.onchange=()=>{setSound(key,s.checked);if(key!=='music'&&s.checked&&sound().steps)sample(underfoot())}
  let r,out
  if(level){
   const line=el('div','',d);line.className='level'
   r=el('input','',line);r.type='range';r.min=0;r.max=100;r.step=5
   r.setAttribute('aria-label',t('قوة ','Level of ')+name)
   out=el('output','',line)
   r.oninput=()=>{setSound(level,+r.value);if(key!=='music')sample(underfoot())}
  }
  rows.push(()=>{
   const now=sound();s.checked=now[key]
   d.classList.toggle('off',!(now.on&&now[key]))
   if(r){r.value=now[level];r.style.setProperty('--at',now[level]+'%');out.textContent=now[level]+'%'}
  })
 }
 row('on',t('كل الأصوات','All sound'),document.documentElement.classList.contains('touch-ui')||document.body.classList.contains('touch-ui')?'':t('زر N يكتم ويرجّع الصوت وأنت تمشي','Press N to mute while you walk'),'level')
 row('steps',t('المشي والركض','Walking and running'),t('الصوت يتغيّر ويا الأرضية والسرعة','Follows the floor and your pace'),'stepsLevel')
 row('music',t('الموسيقى','Music'),'','musicLevel')
 drawSound=()=>{for(const r of rows)r()}
 drawSound()
}
let drawSound=()=>{}
onSound(()=>{if(menu.open&&box.className==='sound')drawSound()})
$('sound').onclick=soundPanel
function more(on){$('tools').hidden=!on;$('more').setAttribute('aria-expanded',String(on))}
$('more').onclick=()=>more($('tools').hidden)
document.addEventListener('click',e=>{if(!e.target.closest('#more'))more(false)})
document.addEventListener('keydown',e=>{if(e.code==='Escape')more(false)})
try{await beforeScene();setup();await openPlace(keyFromURL(true),true)}catch(e){fallback(e)}
