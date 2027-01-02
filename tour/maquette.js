import {streetLight,references} from './nightpass.js?v=1'
import {registerTunnels} from './nisour.js?v=1'
import {includeRoads,frameRoad,fromRoad,studyActions} from './route-study.js?v=1'
import {walkURL} from './spawn.js?v=113'
import {meshLane,afterView,motionBudget} from './orbit-stream.js?v=112'
import * as T from 'three'
import {OrbitControls} from './OrbitControls.js'
import {load,bounds} from './maquette-load.js?v=108'
import {light} from './maquette-light.js?v=112'
import {sectors} from './sectors.js?v=105'
import {settled} from './early.js?v=105'
import {firstDraw} from './firstdraw.js?v=104'
import {prepare} from './roam.js?v=105'
import {beforeScene,cooldown,pace} from './preview-heat.js?v=2'
const $=q=>document.querySelector(q)
const all=q=>[...document.querySelectorAll(q)]
const stage=$('#stage'), canvas=$('#model'), pins=$('#pins')
const q=new URL(location.href).searchParams
let en=q.has('en')||q.get('lang')==='en'
const t=(a,b)=>en?b:a
const both=pair=>pair?.[+en]||''
const I=key=>'<svg aria-hidden="true"><use href="#'+key+'"/></svg>'
const as=num=>num.toFixed(2)+' m'
const leveltext=n=>(n>0?'+':'')+as(n)
const urlFor=key=>'vista.html'+(en?'?en':'')+'#'+key
const v=(...a)=>new T.Vector3(...a)
const motionPreference=matchMedia('(prefers-reduced-motion: reduce)')
const reduced=()=>motionPreference.matches
const compact=matchMedia('(max-width:760px), (max-height:570px)')
const narrowLandscape=matchMedia('(max-height:570px) and (min-width:480px)')
const constrained=compact.matches||matchMedia('(pointer:coarse)').matches||(navigator.deviceMemory||8)<5
const lite=q.has('lite')||(!q.has('full')&&constrained)
const onDemand=lite||!q.has('full')
const enqueue=meshLane(lite),travelBudget=motionBudget(lite&&constrained)
let loadingDistrict=0
const data=await Promise.all([fetch('./mesh/survey.json',{cache:'no-store'}).then(r=>r.json()),fetch('./library.json',{cache:'no-store'}).then(r=>r.json())]).catch(error=>{window.modelIntro?.failed();throw error})
const [survey,{views}]=data
const nav=[
 ['city','map','المنصور','District'],['tower','tower','البرج','Tower'],['arrival','gate','المداخل','Entrances'],
 ['court','garden','النافورة','Fountain'],['mosque','mosq','الجامع','Mosque'],['parking','garage','السرداب','Basement'],
 ['assembly','stack','المقطع','Section'],['level','plate','الطوابق','Floors']
]
const atriumStops=['inside','along','crossview','walk','skywalk','folded']
const inCourt=k=>atriumStops.includes(k)
const eyeView=(h,c,p,a,photo,pins,d)=>({
 n:'arrival',h,c:'03  /  '+c,interior:true,
 p:[273.196-p[0],171.026-p[1],.724+p[2]],
 a:[273.196-a[0],171.026-a[1],.724+a[2]],
 width:51,zoom:68,photo,pins,d,o:[...atriumStops,'lightwell']
})
const places={
 inside:eyeView(['عند الشلّال','Fountain court'],'01   ·   G',[-3.14,-8.169,1.648],[-.979,.928,3.964],'f',['along','walk'],['اسحب لتشوف شرفات المحلات، أو افتح الامتداد على يمين الشلّال.','Look around the shop galleries or turn to the right of the waterfall.']),
 along:eyeView(['امتداد الصالة','The long gallery'],'02   ·   G',[-3.14,-8.169,1.648],[38.112,-1.691,5.31],'spine',['crossview','skywalk'],['من نفس نقطة الشلّال، يمتد الممر إلى الصالة الثانية.','A turn from the same spot reveals the link to the second court.']),
 crossview:eyeView(['الصالة الثانية','The second court'],'03   ·   G',[44.968,-8.152,1.684],[65.277,-11.786,5.691],'passage',['walk','folded','inside'],['شوف الجسر يربط جانبي الممر والطابقين مفتوحين على الصالة.','Look up to the cross bridge between the open galleries.']),
 walk:eyeView(['فوق الجسر','On the bridge'],'04   ·   L1',[59.719,-15.683,6.628],[79.051,-7.434,5.316],'bridgewalk',['crossview','skywalk'],['من منسوب ٥ م، يبين الفراغ على جانبي الجسر.','Stand on the +5 m bridge between the two openings.']),
 skywalk:eyeView(['تحت الطيّة','Under the fold'],'05   ·   L2',[26.958,-9.723,11.684],[12.44,-1.674,17.024],'skywalk',['inside','folded'],['يصعد الزجاج المطوي فوق مسار الممر إلى سطح النافورة.','Follow the folded skylight back over the fountain.']),
 folded:eyeView(['نهاية السكاي لايت','The last bay'],'06   ·   L2',[37.789,-6.182,11.658],[68.998,-13.478,15.937],'skyfold',['walk','skywalk'],['يمتد الزجاج على طول فتحة السطح في مخطط الريفت.','The glazing follows the changing outline of the Revit roof opening.']),
 skylight:{n:'arrival',h:['السكاي لايت','The skylight'],c:'03  /  ROOFLIGHT',p:[204.43,214.67,41.54],a:[193.07,177.56,15.83],width:66,zoom:46,photo:'skylight',
 d:['يمتد الزجاج المطوي فوق المدخل إلى الأتريوم. الحواف الزجاجية ترجع إلى كتف السقف.','Folded glass spans the entrance and continues east to the atrium. Glazed returns connect the folds to the roof curb.'],o:['arrival','inside','skylight','lightwell','sill'],pins:['lightwell']},
 lightwell:{n:'arrival',h:['فوق الأتريوم','Looking into the atrium'],c:'03  /  LIGHTWELL',p:[259.427,151.822,45.521],a:[272.11,169.53,3.911],width:43,zoom:39,photo:'lightwell',
 d:['يبين حوض الماء بين شرفات الطابقين. اضغط على علامة العين للدخول.','The pool is visible between the two galleries. Tap the eye to step inside.'],o:['arrival','inside','skylight','lightwell','sill'],pins:['skyglass']},
 sill:{n:'arrival',h:['اتصال الزجاج بالسقف','Eaves detail'],c:'03  /  GLAZED RETURN',p:[188.77,209.41,18.94],a:[182.93,186.9,15.631],width:33,zoom:37,photo:'sill',
 d:['يستمر الزجاج الشفّاف إلى القاعدة مع إطار معدني رفيع.','A slim metal frame closes the glass against its raised sill.'],o:['arrival','inside','skylight','lightwell','sill'],pins:[]},
 nisour:{n:'city',h:['مجسّر النسور','Nisour flyover'],c:'01  /  NISOUR',p:[1531,-1096,264],a:[1079,-1092,78.21],width:396,zoom:41,photo:'nisour',
  d:['يمرّ المجسّر فوق ساحة النسور، ويتفرّع منه مخرج باتجاه يافا. الإحداثيات من خريطة الطرق والمناسيب تقريبية.','The eastbound slip road sweeps off the flyover toward Yafa. Road alignments follow the map. Heights are approximate.'],o:['nisour','fork','beirut','underpass','mamoun'],pins:['fork','beirut','mamoun']},
 fork:{n:'city',h:['مخرج يافا','Yafa exit'],c:'01  /  YAFA',p:[1091,-1249,93],a:[1091,-1063,6.4],width:181,zoom:41,photo:'flyover',
  d:['يتفرّع المخرج من المسار الصاعد قبل تقاطع شارع بيروت، وينزل تدريجياً باتجاه يافا.','The exit branches off before Beirut Street and descends towards Yafa.'],o:['nisour','fork','beirut','underpass','mamoun'],pins:['underpass','beirut']},
 beirut:{n:'city',h:['نفق بيروت','Beirut tunnel'],c:'01  /  BEIRUT',p:[841,-1082,22],a:[944,-1069,-8.32],width:103,zoom:36,photo:'beiruttube',
  d:['ينزل مسار بيروت باتجاه يافا تحت نفق آخر. تشكّل الجدران والمناسيب تصوّراً للمقطع.','The Beirut to Yafa tunnel runs below an older tunnel. The vertical profile is an interpretation.'],o:['nisour','fork','beirut','underpass','mamoun'],pins:['underpass']},
 underpass:{n:'city',h:['تحت المجسّر','Under the span'],c:'01  /  CROSSING',p:[1127.951,-1046.099,2.569],a:[1070.372,-1071.498,5.719],width:76,zoom:42,photo:'underthebridge',
  d:['الأعمدة والعتبات والجدران الساندة. مواقع الدعامات تقديرية.','A closer look at the girders and retaining walls. Pier positions are approximate.'],o:['nisour','fork','beirut','underpass','mamoun'],pins:[]},
 precinct:{n:'city',h:['محيط برج بغداد','Around Baghdad Tower'],c:'01  /  AL MA’MOUN',p:[884,-1301,169],a:[765,-1155,19.5],width:191,zoom:47,photo:'precinct',
  d:['كراج وزارة الاتصالات ومبنى المأمون وساحات العمل. الواجهات ومرحلة الإنشاء تقديرية.','Telecom garage, exchange and construction yards. Façades and construction stages are approximate.'],o:['mamoun','radio','precinct','parkinglot','boulevard','beirut','nisour'],pins:['parkinglot','boulevard']},
 parkinglot:{n:'city',h:['مباني الاتصالات','Telecom exchange'],c:'01  /  EXCHANGE',p:[625,-1257,64],a:[711,-1172,19],width:126,zoom:51,photo:'precinct',
  d:['الواجهة المنحنية ومبنى الاتصالات غرب البرج.','The curved façade and the exchange west of the tower.'],o:['mamoun','precinct','parkinglot','boulevard','beirut','nisour'],pins:['mamoun','precinct']},
 boulevard:{n:'city',h:['مداخل الأنفاق','Tunnel approaches'],c:'01  /  ROAD LEVEL',p:[716.4,-1353.6,171.7],a:[783,-1224,1.8],width:200,zoom:47,photo:'beiruttube',
  d:['تفرّع الشارع جنوب برج بغداد. اتجاهات الطرق من الخريطة وتخطيط المسارات تقريبي.','The split south of Baghdad Tower. Traffic follows mapped directions. Lane paint is estimated.'],o:['precinct','mamoun','boulevard','beirutfront','beirut','nisour'],pins:['precinct','beirut']},
 beirutfront:{n:'city',h:['شارع بيروت','Beirut Street'],c:'01  /  BEIRUT ST',p:[687,-970,129],a:[803,-1068,2.2],width:214,zoom:52,photo:'westbeirut',d:['مداخل الأنفاق شمال موقع البرج.','The north approaches to the Nisour underpasses.'],o:['precinct','mamoun','boulevard','beirutfront','beirut','nisour'],pins:['beirut','precinct']},
 mamoun:{n:'city',h:['برج بغداد','Baghdad Tower'],c:'01  /  AL MAMOUN',p:[928,-942,123],a:[753,-1176,98],width:208,zoom:46,photo:'almamoun',
 d:['برج المأمون بارتفاع يقارب ٢٠٥ م مع سارية البث. يبعد نحو ١٫٤٩ كم عن كاميرا الصالة.','About 205 m including its mast. The lounge viewpoint is 1.49 km away.'],o:['city','mosque','mamoun','precinct','boulevard','radio','nisour'],pins:['radio','tvimage','precinct']},
 radio:{n:'city',h:['منصّات البث والمطعم','Radio decks and restaurant'],c:'01  /  OBSERVATION',p:[712,-1092,117],a:[768.186,-1177.278,101.1],width:82,zoom:42,photo:'broadcast',o:['mamoun','radio','precinct','boulevard','nisour','city'],pins:['tvclose','precinct']},
 traffic:{n:'city',h:['سيارات المنصور','Al Mansour traffic'],c:'01  /  AL MANSOUR STREET',p:[151.78,268.54,4.36],a:[141.56,282.53,1.38],width:21,zoom:41,photo:'traffic',
  d:['اختَر سيارة وشوفها عن قرب. بالشارع تسعة أشكال، منها سايبا وكورولا وسوناتا وبرادو وسبورتاج وهايلوكس وكيا حمل وباص.','Explore nine model variants including Saipa taxis, sedans, SUVs, pickups, minibuses and light trucks.'],o:['city','traffic','saba','cabside','corolla','bongo','hilux'],pins:['cabside','bongo','corolla']},
 saba:{n:'city',h:['سايبا صبا','Saipa Saba'],c:'01  /  AL MANSOUR',p:[124.19,289.55,2.047],a:[121.893,294.198,.849],width:6,zoom:29,photo:'saipa',o:['traffic','saba','sabafront','cabside','corolla','bongo','hilux'],pins:[]},
 sabafront:{n:'city',h:['سايبا صبا','Saipa Saba'],c:'01  /  AL MANSOUR',p:[118.32,289.129,1.238],a:[121.89,294.194,.812],width:7,zoom:28,photo:'cabside',o:['traffic','saba','sabafront','cabside','corolla','bongo','hilux'],pins:[]},
 taxis:{n:'city',h:['السايبا بالشارع','On the street'],c:'01  /  WEST FRONT',p:[-56.758,142.141,1.529],a:[-52.505,139.257,.831],width:7,zoom:31,photo:'saipawest',o:['street','taxis','saba','sabafront','traffic'],pins:[]},
 cabside:{n:'city',h:['سايبا صبا','Saipa Saba'],c:'01  /  TAXI',p:[143.021,271.859,1.573],a:[144.293,278.879,.884],width:8,zoom:34,photo:'cabside',d:['سيارة أجرة صفراء عند الرصيف، بنسخة الصدام الأسود.','A yellow cab at the kerb in the older black bumper finish.'],o:['city','traffic','saba','cabside','corolla','bongo','hilux'],pins:[]},
 corolla:{n:'city',h:['تويوتا كورولا','Toyota Corolla'],c:'01  /  SALOON',p:[154.12,281.634,2.161],a:[149.291,284.053,.866],width:6.4,zoom:38,photo:'traffic',o:['city','traffic','saba','cabside','corolla','bongo','hilux'],pins:[]},
 bongo:{n:'city',h:['كيا حمل','Kia K2700'],c:'01  /  LIGHT TRUCK',p:[155.298,285.71,2.26],a:[149.02,287.51,.956],width:8,zoom:35,photo:'bongo',o:['city','traffic','saba','cabside','corolla','bongo','hilux'],pins:[]},
 hilux:{n:'city',h:['تويوتا هايلوكس','Toyota Hilux'],c:'01  /  PICKUP',p:[146.1,293.901,2.947],a:[142.05,290.61,.859],width:7.2,zoom:44,photo:'carrun',o:['city','traffic','saba','cabside','corolla','bongo','hilux'],pins:[]},
 city:{h:['المنصور، بغداد','Al Mansour, Baghdad'],c:'01  /  CONTEXT',p:[498,526,531],a:[166,55,35],width:521,zoom:43,photo:'skysite',
  d:['البرج على شارع المنصور، شمال جامع الرحمن.','The site fronts Al-Mansour Street, north of Al-Rahman Mosque.'],o:['city','street','traffic','taxis','babylon','mamoun','nisour'],pins:['tower','mosque','street','traffic','court','east']},
 street:{n:'city',h:['البيوت المقابلة','Across the avenue'],c:'01  /  FRONTAGE',p:[-21,150,35],a:[-84,124,7],width:115,zoom:42,photo:'rowhouses',
  d:['بيوت بفناء وحدائق على الواجهة الغربية. تفاصيل الواجهات تصوّر معماري.','Courtyard homes along the western edge. Individual façades are architectural interpretations.'],o:['city','street','traffic','taxis','babylon','mamoun','nisour'],pins:['rowhouses','houses','villarow']},
 babylon:{n:'city',h:['بابلون مول','Babylon Mall'],c:'01  /  AL MANSOUR',p:[-157,216,58],a:[-221,338,11],width:122,zoom:42,photo:'babylon',
  d:['عند التقاطع شمال غرب الموقع.','The commercial frontage northwest of the project.'],o:['city','street','traffic','taxis','babylon','mamoun','nisour'],pins:['baylon','babylonPhoto']},
 tower:{h:['برج الزمن','Tower of Time'],c:'02  /  SPIRE',p:[328,436,175],a:[89,146,97],width:242,zoom:39,photo:'lounge',
  d:['يتلوّى الغلاف الزجاجي حول الطوابق ثم ينقسم عند التاج.','The folded glass envelope separates into two leaves at the crown.'],o:['tower','crown','base','skylight'],pins:['crown','lounge','court','arrival']},
 crown:{n:'tower',h:['تاج البرج','At the crown'],c:'02  /  CROWN',p:[171,219,209],a:[81,150,177],width:79,zoom:41,photo:'blades',
  d:['تبدأ شُعبتا الواجهة بالانفصال عند منسوب يقارب ١٥٥ م.','The two leaves start to separate at approximately 155 m.'],o:['tower','crown','base','skylight'],pins:['level36','high']},
 base:{n:'tower',h:['القاعدة المطوية','The podium'],c:'02  /  PODIUM',p:[388,407,192],a:[177,151,13],width:258,zoom:43,photo:'aerostem',
  d:['السقف المطوي والفتحة الزجاجية يصلان جناحي المول.','The folded roof and glazed ridge link the two wings of the mall.'],o:['tower','crown','base','skylight'],pins:['arrival','court','east','north','tower']},
 arrival:{h:['مدخل المول','Mall arrival'],c:'03  /  ARRIVAL',p:[219,275,27],a:[183,196,6],width:85,zoom:43,photo:'gates',
  d:['من الساحة الشمالية إلى رواق المحلات وبهو الأتريوم.','The north forecourt opens to the colonnade and the atrium.'],o:['arrival','inside','skylight','lightwell','arcade','west'],pins:['gates','skylight','arcade']},
 arcade:{n:'arrival',h:['رواق المحلات','The colonnade'],c:'03  /  COLONNADE',p:[335,270,24],a:[259,201,6],width:91,zoom:39,photo:'arches',o:['arrival','inside','skylight','lightwell','arcade','west'],pins:['arches','arrival']},
 west:{n:'arrival',h:['ردهة البرج','Tower entrance'],c:'03  /  WEST LOBBY',p:[-55,160,29],a:[51,150,9],width:94,zoom:44,photo:'westslope',o:['arrival','inside','skylight','lightwell','arcade','west'],pins:['tower','street']},
 court:{h:['حديقة النافورة','Fountain garden'],c:'04  /  GARDEN',p:[168,90,24],a:[145,127,3.2],width:49,zoom:41,photo:'garden',
  d:['حوض دائري بقطر ١٧٫٤٥ م عند انكسار جناحَي المول.','A circular 17.45 m basin sits between the two wings of the mall.'],o:['court','eastgarden','jet','courtyard'],pins:['water','poolside']},
 jet:{n:'court',h:['تاج الماء','The water crown'],c:'04  /  SPRING',p:[133,108,6.1],a:[145,127,4],width:22,zoom:41,photo:'eyepond',o:['court','eastgarden','jet','courtyard'],pins:['water']},
 eastgarden:{n:'court',h:['إيوان الحديقة','Garden façade'],c:'04  /  GLAZING',p:[147.29,98.38,17.94],a:[175.3,137.06,5.31],width:62,zoom:45,photo:'eastgarden',d:['تتبع النوافذ الغائرة انكسارات الجدار المطل على النافورة.','Recessed windows follow the folded wall along the fountain court.'],o:['court','eastgarden','jet','courtyard'],pins:[]},
 courtyard:{n:'court',h:['الحديقة من الأعلى','The planted court'],c:'04  /  LANDSCAPE',p:[165,58,108],a:[146,125,3],width:161,zoom:44,photo:'gardensky',o:['court','eastgarden','jet','courtyard'],pins:['court','poolside','tower']},
 mosque:{h:['جامع الرحمن','Al-Rahman Mosque'],c:'05  /  AL RAHMAN',p:[61,-63,164],a:[224,-321,38],width:228,zoom:48,photo:'mosqueland',
  d:['الحلقة المركزية المفتوحة والقباب المحيطة بها. مواقع الرافعات تقديرية.','The open central structure is ringed by satellite domes. Crane positions are approximate.'],o:['mosque','domes','cranes','mamoun'],pins:['domes','cranes','mosquePhoto','lounge']},
 domes:{n:'mosque',h:['العقود والقباب','Vaults and domes'],c:'05  /  VAULTS',p:[138,-128,69],a:[191,-235,30],width:114,zoom:43,photo:'focal',o:['mosque','domes','cranes','mamoun'],pins:['mosquePhoto']},
 cranes:{n:'mosque',h:['رافعات الموقع','Tower cranes'],c:'05  /  CONSTRUCTION',p:[423,-120,143],a:[295,-289,62],width:174,zoom:42,photo:'cranes',o:['mosque','domes','cranes','mamoun'],pins:['cranePhoto']},
 parking:{h:['مواقف السرداب','Basement parking'],c:'06  /  B1    −3.00 m',p:[359,392,206],a:[231,170,-2],width:229,zoom:46,photo:'b1',
  d:['اختر أحد المنحدرين لتشوف ارتباطه بالموقف.','Select either vehicle ramp to inspect its connection to B1.'],o:['parking','east','north'],pins:['east','north','b1','plan0']},
 east:{n:'parking',h:['الرامب الشرقي','East ramp'],c:'06  /  RVT 670365',p:[383,128,25],a:[347,101,-1],width:59,zoom:40,photo:'down',
  d:['بعرض ٨٫٧٣ م من جهة شارع الأميرات.','8.73 m wide, from the Amirat Street side.'],o:['parking','east','north'],pins:['down','r1']},
 north:{n:'parking',h:['الرامب الشمالي','North ramp'],c:'06  /  RVT 1011153',p:[369,269,28],a:[343,228,-.93],width:65,zoom:42,photo:'runner',
  d:['بعرض ١٠ م من جهة شارع المنصور.','10 m wide, on the Al-Mansour Street side.'],o:['parking','east','north'],pins:['runner','r2']},
 assembly:{h:['داخل الغلاف','Inside the envelope'],c:'07  /  SECTION',p:[247,463,198],a:[80,150,108],width:209,zoom:40,photo:'high',
  d:['٣٥ منسوباً تتبع حدود الغلاف. يبدأ انقسام التاج عند ١٥٥٫١ م.','35 levels from 30 to 200.1 m, fitted to the envelope.'],o:['assembly','unfold','original'],pins:['level10','level24','level36']},
 unfold:{n:'assembly',h:['تفكيك الطوابق','Separated plates'],c:'07  /  ENVELOPE',p:[275,502,252],a:[80,150,145],width:222,zoom:41,photo:'high',
  d:['زِيد الفصل بين البلاطات لتوضيح تغيّر المساحة نحو الأعلى.','Extra space between slabs reveals the narrowing floor plates.'],o:['assembly','unfold','original'],pins:[]},
 original:{n:'assembly',h:['مبنى الريفت','Revit study'],c:'07  /  REVIT',p:[521,616,285],a:[165,159,85],width:339,zoom:41,photo:'l10',
  d:['٤٠ منسوباً مع الحفاظ على حدود البلاطات الأصلية. توزيع الأدوار المتكررة مأخوذ من مخطط ٥٥٫١ م.','40 levels with the original slab outlines. Repeated floor interiors use the +55.10 m layout.'],o:['assembly','unfold','original'],pins:['plan0','plan2','plan3','raw10','raw26']},
 level:{h:['المخطط','Floor plan'],c:'08  /  REVIT',a:[0,0,0],p:[0,0,0],width:168,zoom:35,photo:'l10',pins:[]}
}
const chips={precinct:['المجاورات','Grounds'],parkinglot:['الاتصالات','Exchange'],boulevard:['المسارات','Lanes'],beirutfront:['شارع بيروت','Beirut St'],inside:['الشلّال','Cascade'],along:['الامتداد','Beyond'],crossview:['الصالة الثانية','Second court'],walk:['الجسر','Bridge'],skywalk:['الطيّة','Fold'],folded:['السقف','Roof'],eastgarden:['الواجهة','Façade'],traffic:['السيارات','Traffic'],saba:['سايبا','Saipa'],sabafront:['الأمام','Front'],taxis:['سايبا الشارع','Street taxi'],cabside:['الرصيف','Kerb'],bongo:['كيا حمل','Kia'],corolla:['كورولا','Corolla'],hilux:['هايلوكس','Hilux'],skylight:['السكاي لايت','Skylight'],lightwell:['الأتريوم','Atrium'],sill:['الحافة','Eaves'],nisour:['النسور','Nisour'],fork:['يافا','Yafa'],beirut:['النفق','Tunnel'],underpass:['تحت الجسر','Below'],mamoun:['برج بغداد','Baghdad Tower'],radio:['المنصّات','Galleries'],city:['الموقع','Site'],street:['البيوت','Houses'],babylon:['بابلون','Babylon'],tower:['البرج','Tower'],crown:['التاج','Crown'],base:['القاعدة','Podium'],arrival:['المدخل','Entry'],arcade:['الرواق','Arcade'],west:['الغربي','West'],court:['النافورة','Fountain'],jet:['الماء','Jets'],courtyard:['الحديقة','Court'],mosque:['الجامع','Mosque'],domes:['القباب','Domes'],cranes:['الرافعات','Cranes'],parking:['الموقف','B1'],east:['الشرقي','East'],north:['الشمالي','North'],assembly:['مقطع','Section'],unfold:['تفكيك','Separate'],original:['الريفت','Revit']}
registerTunnels(places,chips)
const spots={
 inside:[271.487,171.218,2.918],along:[258.978,174.975,3.536],crossview:[228.228,179.178,2.532],walk:[215.725,182.66,6.981],skywalk:[250.469,173.842,12.688],folded:[224.61,182.105,16.608],
 traffic:[143,283,3],saba:[121.89,294.20,1.784],cabside:[144.28,278.82,1.891],corolla:[149.29,284.05,1.913],bongo:[149.02,287.51,2.376],hilux:[142.05,290.61,2.159],
 skylight:[189,178,18.72],lightwell:[212,172,21.4],
 precinct:[798,-1136,4.7],parkinglot:[719,-1104,13.54],boulevard:[797,-1246,1.04],beirutfront:[806,-1055,1.47],
 mamoun:[768,-1177,106],nisour:[1086,-1062,12.4],fork:[1119,-1056,10.3],beirut:[943,-1070,1.6],underpass:[1091,-1044,3.8],
 radio:[753,-1188,117],tvimage:[768,-1177,46,'almamoun'],tvclose:[785,-1165,111,'broadcast'],
 tower:[81,150,101],crown:[82,149,199],court:[145,127,8],street:[-69,111,11],mosque:[225,-321,56],arrival:[182,196,7],east:[346,101,.25],north:[343,229,.25],
 arcade:[237,207,9],domes:[208,-223,56],cranes:[311,-270,85],
 rowhouses:[-73,122,6,'rowhouses'],villarow:[-73,99,9,'villarow'],houses:[-72,144,13,'houses'],
 baylon:[-211,305,23,'baylon'],babylonPhoto:[-238,304,9,'babylon'],
 lounge:[80,136,78,'lounge'],high:[72,152,162,'high'],gates:[174,199,6,'gates'],interior:[187,195,3,'f'],arches:[259,205,6,'arches'],water:[145,127,6,'eyepond'],poolside:[153,122,1.2,'poolside'],
 mosquePhoto:[155,-256,29,'focal'],cranePhoto:[311,-260,91,'construction'],b1:[202,136,-1,'b1'],down:[340,101,-1.12,'down'],r1:[364,101,.7,'r1'],runner:[343,222,-1,'runner'],r2:[343,245,.5,'r2'],
 level10:[82,152,56,null,'s10'],level24:[82,152,126,null,'s24'],level36:[82,152,186,null,'s36'],
 plan0:[319,109,-2,null,'l0'],plan2:[265,189,6,null,'l2'],plan3:[111,194,11,null,'l3'],raw10:[133,160,56,null,'l10'],raw26:[133,160,136,null,'l26']
}


let current='',active=null,level=10,fitted=false,job=0,show=true,markerList=[],animate=0
let scene,cam,gpu,controls,studio,ok=false,moving=false,stillTimer,activeFrame,fault=false,flyLock=false
const groups=new Map(),cache=new Map()
let wanted=[],visibility=null,firstLook=null
const orbitButton=document.createElement('button'),title=document.createElement('div')
orbitButton.type='button';orbitButton.id='orbit';orbitButton.hidden=true
title.className='scene-title'
$('h1').before(title);title.append($('h1'),orbitButton)
const sweep=8*Math.PI/180,openingAxis=v()
let playing=false,orbitFrame=0,phase=0,previousTick=0,pausedView=null
const office=n=>n===0?t('السرداب','B1'):n===1?t('الأرضي','Ground'):n===39?t('السطح','Roof'):t('الطابق ','Level ')+String(n-1).padStart(2,'0')
const stack=n=>n===0?'B1':n===1?'GF':n===39?'RF':'L'+String(n-1).padStart(2,'0')
const modelHref=key=>(en?'?en':'?ar')+(q.has('lite')?'&lite':'')+'#'+key
if(q.has('roads')||location.hash.startsWith('#rd-'))await includeRoads(places,q)
const getKey=()=>{
 let key=location.hash.slice(1)
 if(!key||key==='home')return 'tower'
 if(key==='level')return 'l'+level
 return places[key]||/^[ls]([0-9]|[1-3][0-9])$/.test(key)?key:'city'
}
const btn=(title,fn,sel=false)=>{
 const o=document.createElement('button')
 o.textContent=title;o.onclick=fn;o.setAttribute('aria-pressed',sel)
 return o
}
function aria(o,title){
 o.setAttribute('aria-label',title);o.title=title
}
function translate(){
 document.documentElement.dir=en?'ltr':'rtl'
 document.documentElement.lang=en?'en':'ar'
 document.title=t('برج الزمن | المجسّم التفاعلي','Tower of Time | Interactive model')
 syncBack()
 $('.identity span').textContent=t('برج الزمن','Tower of Time')
 $('#loading span').textContent=t('تحميل المجسّم','Loading the model')
 $('.identity').title=q.has('home')?t('كل المشاريع','All projects'):t('العودة إلى الجولة','Return to the tour')
 $('#about').href='sources.html'+(en?'?en':'')
 $('#lang').textContent=t('EN','عربي')
 $('#guide span').textContent=t('اضغط على نقطة أو اسحب لتدوير المجسّم','Choose a point or drag to orbit')
 $('#plates label').textContent=t('اختر المنسوب','Select a level')
 $('#see small').textContent=t('افتح في الجولة','View in tour')
 $('#modes').setAttribute('aria-label',t('وجهات المجسّم','Model views'))
 $('#storey').setAttribute('aria-label',t('اختر الطابق','Pick a floor'))
 stage.setAttribute('aria-label',t('عارض المجسّم','Model viewer'))
 for(const [key,a,b] of [
 ['reset','استرجاع الزاوية','Restore angle'],['markers','نقاط الانتقال','Show destinations'],['in','تقريب','Zoom in'],['out','إبعاد','Zoom out'],['expandView','ملء الشاشة','Full screen'],['ascend','منسوب أعلى','Level up'],['descend','منسوب أدنى','Level down'],['about','تفاصيل النموذج والمصادر','About the model & credits']])aria($('#'+key),t(a,b))
 $('#modes').replaceChildren()
 for(const [key,icon,a,b] of nav){
  const link=document.createElement('button')
  link.dataset.id=key;link.innerHTML=I(icon)+'<span>'+t(a,b)+'</span>'
  link.onclick=()=>visit(key==='level'?(fitted?'s':'l')+level:key)
  $('#modes').append(link)
 }
 $('#storey').replaceChildren()
 for(let i=survey.length-1;i>=0;i--){
  let opt=new Option(stack(i)+'    /    '+leveltext(survey[i].z),i)
  $('#storey').append(opt)
 }
}
function describe(key){
 if(!/^[ls]\d+$/.test(key))return {...places[key]}
 const a=survey[level],model=fitted?t('مساحة البلاطة المعدّلة','Fitted slab area'):t('مساحة بلاطة الريفت','Revit slab area')
 let note=a.typical?t('التوزيع مكرّر من مخطط ٥٥٫١ م.','Interior repeated from +55.10 m.'):''
 if(fitted){
  const ex=Number(a.envelopeArea).toLocaleString(en?'en':'ar-IQ',{maximumFractionDigits:0})
  note=level>=38?t('دراسة وصول للصيانة قرب القمة.','Maintenance access study at the tip.'):
    level>=35?t('دراسة خدمات في الجناح الأعلى.','Service study in the taller wing.'):
    level>=30?t('دراسة للجناحين مع درج ثانوي مقترح.','Split crown study with proposed secondary stairs.'):
    level===29?t('بسطة تحويل مقترحة قبل انقسام التاج.','Proposed transfer landing beneath the split.'):
    t('المساحة قبل فتحات الدرج '+ex+' م².','Area before stair openings '+ex+' m².')
 }
 if(level===3)note=t('مواقع مقاعد السينما مستخرجة من مجموعات الريفت.','Cinema seating follows the Revit row instances.')
 if(level===2)note=t('أماكن طاولات الجلسات مستخرجة من الريفت.','Tables are placed from the Revit model.')
 const num=fitted?(a.displaySlab??a.envelopeArea):a.area
 const area=num?Math.round(num).toLocaleString(en?'en':'ar-IQ')+t(' م²',' m²'):''
 const link=['b1','f','coffeeroom','cinemahall','gallery'][level]||'v'+level
 return {...places.level,h:[office(level),office(level)],c:stack(level)+'   /   '+leveltext(a.z),photo:views[link]?link:'l'+level,
  d:[model+'   ·   '+area,model+'   ·   '+area],note,
  pins:level===0?['east','north','b1']:level===1?['atrium']:level===2?['coffee','gallery']:level===3?['theatre','skyglass']:[]}
}
spots.atrium=[273.196,171.026,2,'f']
spots.gallery=[273.196,171.026,6,'gallery']
spots.skyglass=[277.437,161.871,11,'skyglass']
spots.coffee=[261.31,192.06,6,'coffeeroom']
spots.theatre=[90.775,179.98,11,'cinemahall']
const skylightKeys=['skylight','sill','lightwell','arrival','base']
let roofStyle='clear'
function visibleShell(){return groups.get('skyline')?.visible?groups.get('skyline'):groups.get('spire')}
function tuneGlass(){
 const shell=inCourt(current)&&groups.get('interior')?.visible?groups.get('interior'):visibleShell()
 if(!shell)return
 const m=shell.userData.roofPane??=shell.children.find(o=>o.material.name==='skylight')?.material
 if(!m)return
 // One coating. Reduce reflection up close so the galleries are visible when looking inside.
 const f=T.MathUtils.smoothstep(distance(),57,183)
 m.opacity=inCourt(current)?.27:roofStyle==='light'?.14:roofStyle==='blue'?.9:.368+.51*f
 m.envMapIntensity=roofStyle==='light'?.77:1.17
}
function buttonState(key){
 const x=active,info=x.n||(/^[ls]\d+$/.test(key)?'level':key)
 orbitButton.hidden=key!=='tower'
 orbitLabel()
 for(const o of all('nav button')){
  if(o.dataset.id===info){
   o.setAttribute('aria-current','page')
   o.scrollIntoView({inline:'nearest',block:'nearest',behavior:reduced()?'instant':'smooth'})
  }else o.removeAttribute('aria-current')
 }
 $('#caption').textContent=x.c
 $('h1').textContent=both(x.h);$('#sub').textContent=both(x.d);$('#note').textContent=x.note||''
 $('#choices').replaceChildren()
 $('#see').hidden=!!x.road
 $('#explore').hidden=!!x.road
 if(x.road){
  studyActions(x.road,t,$('#choices'),btn,()=>showPlace(key,true),q)
  if(x.road.solo||x.road.items.length===1){
   const r=x.road.items[x.road.slot]
   $('#sub').textContent=(r.type==='works'?t('قيد الإنشاء في بيانات الخريطة','Mapped as works'):r.type==='tunnel'?t('مسار النفق','Tunnel'):t('مسار الجسر','Deck'))+'  ·  OSM '+r.id
  }
 }else if(x.under||['nisour','underpass','fork','beirut','beirutfront','precinct','boulevard','parkinglot','mamoun'].includes(key)){
   $('#choices').append(btn(t('خريطة الطرق','Road map'),()=>location.assign('roads.html?'+(en?'en':'')+'#nisour'+(x.under?'/'+(7-x.under):key==='beirut'?'/2':key==='fork'?'/1':''))))
 }
 for(const name of x.o||[])$('#choices').append(btn(both(chips[name]),()=>visit(name),name===key))
 if(onDemand&&['tower','crown'].includes(key))
  $('#choices').append(btn(t('المجاورات','District'),()=>visit('city')))
 if(skylightKeys.includes(key)){
  const cycle=btn('',()=>{
   roofStyle=roofStyle==='clear'?'light':roofStyle==='light'?'blue':'clear'
   tuneGlass();label();image(true)
  })
  const label=()=>{
    cycle.textContent=roofStyle==='clear'?t('زجاج أصفى','Clearer glass'):roofStyle==='light'?t('زجاج مظلّل','Tinted glass'):t('إعادة الشفافية','Reset tint')
    cycle.setAttribute('aria-pressed',roofStyle!=='clear')
  }
  label();$('#choices').append(cycle)
 }
 $('#guide span').textContent=x.road?t('اسحب لتدوير المسار وقرّب لمعاينة التفاصيل','Drag to rotate and zoom for detail'):x.interior?t('اسحب للنظر حولك أو اضغط على وجهة','Drag to look around or choose a stop'):t('اضغط على نقطة أو اسحب لتدوير المجسّم','Choose a point or drag to orbit')
 const link=views[x.photo]||(x.interior&&views.f)||(['traffic','saba','sabafront','taxis','cabside','corolla','bongo','hilux'].includes(key)&&views.houses)||(['nisour','beirut','fork','underpass'].includes(key)&&views.almamoun)||views[({eastgarden:'garden',sill:'f',lightwell:'f',skylight:'f',blades:'high',mosqueland:'focal',westslope:'gates'})[x.photo]]||views.lounge
 $('#see b').textContent=both(link.name)
 $('#see img').src=link.thumb
 $('#see').href=urlFor(link.id)
 $('#plates').hidden=info!=='level'
 $('#storey').value=level
 $('#ascend').disabled=level===39;$('#descend').disabled=level===0
 $('#compare').replaceChildren()
 if(level>=5){
  $('#compare').append(btn(t('الريفت','Revit'),()=>visit('l'+level),!fitted),btn(t('ضمن الغلاف','Envelope'),()=>visit('s'+level),fitted))
 }else{
  const dest=['parking','arrival','arrival','original','original'][level]
  $('#compare').append(btn(t('المبنى','Building'),()=>visit(dest)),btn(t('المخطط','Plan'),()=>location.href=urlFor('l'+level)))
 }
 $('#guide').hidden=info==='level'
 $('#markers').disabled=!x.pins?.length
 $('main').classList.toggle('context',!['assembly','level','parking'].includes(info))
 const selected=$('#choices [aria-pressed=true]')
 if(selected&&compact.matches)selected.scrollIntoView({inline:'nearest',block:'nearest'})
 setPins()
}
function setPins(){
 pinLayout=null
 markerList=[];pins.replaceChildren()
 for(const tag of active.pins||[]){
  const [x,y,z,photo,k]=spots[tag],to=k||tag,view=views[photo]
  const label=photo?both(view?.name):k?office(+k.slice(1)):both(places[to]?.h)
  if(!label)continue
  const el=document.createElement(photo?'a':'button')
  el.className='pin'+(photo?' copper':'')
  if(photo)el.href=urlFor(photo)
  else el.onclick=()=>visit(to)
  aria(el,label);el.innerHTML=I(photo?'eyes':'plus')
  const tip=document.createElement('em')
  tip.textContent=label;el.append(tip)
  el.hidden=true;pins.append(el);markerList.push([el,v(x,y,z)])
 }
}
const screen=v(),pinObstacles=['#story','#see','#controls','#plates','#guide'].map($)
let pinLayout=null
function measurePins(){
 const frame=stage.getBoundingClientRect()
 const avoid=pinObstacles.filter(el=>!el.hidden).map(el=>{
  const rect=el.getBoundingClientRect()
  return {x1:rect.left-frame.left-19,x2:rect.right-frame.left+19,
          y1:rect.top-frame.top-19,y2:rect.bottom-frame.top+19}
 })
 return {w:stage.clientWidth,h:stage.clientHeight,avoid}
}
function drawPins(){
 if(!show||!cam||!markerList.length)return
 const {w,h,avoid}=pinLayout??=measurePins()
 const occupied=[]
 for(const [o,p] of markerList){
  screen.copy(p).project(cam)
  let x=Math.round((screen.x+1)*w/2),y=Math.round((1-screen.y)*h/2)
  const blocked=screen.z<0||screen.z>1||x<23||x>w-23||y<33||y>h-25||occupied.some(([a,b])=>(a-x)**2+(b-y)**2<2304)||
   avoid.some(r=>x>r.x1&&x<r.x2&&y>r.y1&&y<r.y2)
  if(o.hidden!==blocked)o.hidden=blocked
  if(!blocked){
   occupied.push([x,y])
   const position='translate3d('+x+'px,'+y+'px,0)'
   if(o._pinPosition!==position){o.style.transform=position;o._pinPosition=position}
  }
 }
}
// From afar the light models are enough. Come close and that part alone arrives
// in full; move away and the light one takes its place again.
const overview=key=>onDemand&&['tower','city','crown'].includes(key)
const near=new Set(),seen=new T.Frustum(),through=new T.Matrix4()
const parts={
 spire:[new T.Box3(v(60,60,-3),v(318,214,205)),lite?125:210],
 rahman:[new T.Box3(v(110,-400,-1),v(330,-190,75)),lite?130:230],
 avenue:[new T.Box3(v(-190,214,-1),v(330,330,18)),lite?95:165]
}
let looking=0
async function refine(){
 if(!overview(current)||!ok||fault||flyLock||playing||moving||loadingDistrict===job||current!==getKey())return
 seen.setFromProjectionMatrix(through.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
 const want=Object.keys(parts).filter(id=>{
  const [box,far]=parts[id],d=box.distanceToPoint(cam.position)
  return near.has(id)?d<far*1.35:d<far&&seen.intersectsBox(box)
 })
 if(want.length===near.size&&want.every(k=>near.has(k)))return
 const ticket=++looking,token=job,before=[...near]
 const swap=list=>{near.clear();for(const id of list)near.add(id)}
 swap(want);const arts=layers(current);swap(before)
 wanted=[...new Set([...layers(current),...arts,...Object.keys(parts).filter(k=>groups.has(k))])]
 try{
  for(const id of arts){
   const valid=()=>ticket===looking&&token===job&&!moving
   const g=await enqueue(()=>have(id),valid);if(!valid()||!g)return
   // Hand the part to the graphics card in small pieces, unseen, while the light one still shows.
   if(!g.visible){
    await prepare(gpu,scene,cam,g)
    await firstLook(true,new Set(g.children))
   }
   if(!valid())return
  }
 }catch(e){console.warn('Close view',e);return}
 swap(want)
 shape(current,active,arts);update()
}
async function have(id){
 if(!cache.has(id)){
  const part=load(id,lite).then(g=>{
   // A slow request can finish after a different destination has been selected.
   if(onDemand&&!wanted.includes(id)){cache.delete(id);return}
   groups.set(id,settled(g));g.visible=false;scene.add(g);return g
  }).catch(e=>{cache.delete(id);throw e})
  cache.set(id,part)
 }
 return cache.get(id)
}
function releaseHidden(){
 // Keep only the two overview layers and the tunnel sign cache between destinations.
 // Tree geometries and material instances can be shared between layers.
 const keep=new Set(['skyline','mansour','carriages',...wanted]),shared=new Set()
 for(const [id,g] of groups)if(keep.has(id)||g.visible)
  for(const o of g.children)shared.add(o.geometry)
 for(const [id,g] of groups){
  if(keep.has(id)||g.visible)continue
  scene.remove(g);groups.delete(id);cache.delete(id)
  for(const o of g.children){
   if(!shared.has(o.geometry))o.geometry?.dispose()
   if(o.isInstancedMesh)o.dispose()
  }
 }
}
function layers(key){
 // The exterior pair contains the survey-aligned skyline, streets and mosque.
 // Interior fittings, detailed neighbourhoods and the flyovers have their own stops.
 if(overview(key))return [...(near.has('spire')?['spire','b1']:['skyline']),'mansour',...['rahman','avenue'].filter(k=>near.has(k))]
 if(places[key]?.under)return ['district','carriages']
 if(key.startsWith('rd-'))return ['crossings']
 if(['mamoun','precinct','radio','boulevard','parkinglot','beirutfront','nisour','beirut','fork','underpass'].includes(key))return ['district','crossings','rahman',onDemand?'skyline':'spire']
 if(inCourt(key))return ['interior','continuation']
 if(key==='assembly')return ['plan','spire']
 if(key==='unfold')return ['plan']
 if(key==='original')return ['original']
 if(/^[ls]\d+$/.test(key))return [fitted?'plan':'original']
 if(['parking','east','north'].includes(key))return ['b1']
 if(['court','eastgarden','jet','courtyard','arcade','arrival','base','west','skylight','sill','lightwell'].includes(key))return onDemand?['spire','b1','mansour']:['spire','b1']
 if(['tower','crown'].includes(key))return ['spire','plan','district','rahman','crossings']
 if(onDemand&&['mosque','domes','cranes'].includes(key))return ['skyline','mansour','rahman']
 if(onDemand&&['street','babylon','traffic','saba','sabafront','taxis','cabside','corolla','bongo','hilux'].includes(key))return ['skyline','mansour','avenue']
 return ['spire','b1','district','rahman','crossings']
}


function shape(key,active,arts){
 streetLight(null,groups)
 for(const [g,o] of groups)o.visible=arts.includes(g)
 if(onDemand)releaseHidden()
 visibility?.invalidate()
 for(const name of arts){
  const g=groups.get(name)
  if(!g)continue
  for(const o of g.children){
   const {role,level:l,bottom}=o.userData
   o.position.z=bottom
   const replaced=name==='mansour'&&(
    (arts.includes('rahman')&&role==='mosque')||
    (arts.includes('avenue')&&(role==='frontages'||role==='kerbCars')))
   o.visible=!replaced
   if(o.userData.fullMaterial)o.material=o.userData.fullMaterial
   if(inCourt(key)){
    if(name==='interior'&&/Loadbearing outline|34\.754m|Low-iron insulating/.test(o.name))o.visible=false
    continue
   }
   if(key==='assembly'&&name==='spire'){
    o.visible=role==='shell'
    if(o.visible){
     if(!o.userData.section){
      o.userData.fullMaterial=o.material
      const slab=o.material.clone()
      const n=v(-.673,-.739,.073).normalize()
      slab.clippingPlanes=[new T.Plane(n,-n.dot(v(84,154.5,71)))]
      slab.clipShadows=true
      o.userData.section=slab
     }
     o.material=o.userData.section
    }
   }else if(key==='unfold'){o.position.z+=1.67*(l-5);o.visible=role!=='soffit'}
   else if(/^[ls]\d+$/.test(key))o.visible=l===level&&role!=='soffit'&&role!=='external'
   else if(arts.includes('b1')&&(role==='services'||role==='cover')&&['parking','east','north'].includes(key))o.visible=false
  }
 }
 if(/^[ls]\d+$/.test(key)){
  const b=bounds(groups.get(arts[0]).children)
  const size=b.getSize(v()),centre=b.getCenter(v())
  const mobile=compact.matches
  const length=Math.max(size.x,size.y,size.z)
  // Register the Revit and fitted sections to the same viewing azimuth.
  const eye=v(.291,.477,.883).normalize(),up=v(0,0,1)
  if(level>=5&&!fitted)eye.applyAxisAngle(up,-Math.PI/6)
  if(level<5)eye.set(.132,.469,.947).normalize()
  const right=v().crossVectors(up,eye).normalize(),top=v().crossVectors(eye,right)
  const tan=Math.tan(active.zoom*Math.PI/360)
  const frame=mobile?usableFrame():null
  const X=tan*cam.aspect*(frame?frame.width/stage.clientWidth:.637),Y=tan*(frame?frame.height/stage.clientHeight:.813)
  active.frame=frame
  let D=1
  const point=v()
  for(const o of groups.get(arts[0]).children){
   if(!o.visible||o.isInstancedMesh)continue
   const geo=o.geometry.attributes.position
   for(let i=0;i<geo.count;i++){
    point.fromBufferAttribute(geo,i).applyMatrix4(o.matrixWorld).sub(centre)
    D=Math.max(D,point.dot(eye)+Math.max(Math.abs(point.dot(right))/X,Math.abs(point.dot(top))/Y))
   }
  }
  active.a=centre.toArray()
  active.p=centre.clone().addScaledVector(eye,D).toArray()
  active.width=length*.72
  active.ground=b.min.z-.17
 }
 if(active.road)frameRoad(groups.get('crossings'),active,cam.aspect)
 if(active.under)streetLight(active.under,groups)
 const neighbourhood=arts.includes('district')||arts.includes('mansour')||arts.includes('skyline')
 const city=inCourt(key)||neighbourhood||arts.includes('spire')&&key!=='assembly'
 tuneGlass()
 const inside=inCourt(key)||active.under||['plan','original','b1'].includes(arts[0])
 const centre=v(...active.a),floorZ=active.ground??(inside?(arts[0]==='b1'?-2.64:arts[0]==='plan'?28.83:-3.52):-.247)
 studio.exposure(centre,active.width,floorZ,city,inside)
 if(inCourt(key))scene.background=new T.Color('#95bddc')
 scene.fog=neighbourhood?new T.Fog('#f0ede5',key==='city'?689:393,key==='city'?1977:1530):null
}
function distance(){
 return cam.position.distanceTo(controls.target)
}
// Camera offsets are in stage pixels. Reserve the actual control footprints
// above and below the model, or on opposite sides of a landscape phone.
function usableFrame(){
 const w=stage.clientWidth,h=stage.clientHeight
 const story=$('#story'),plates=$('#plates'),see=$('#see'),controls=$('#controls')
 let left=10,right=w-10,top=10,bottom=h-10
 if(narrowLandscape.matches||!compact.matches){
  const landscape=narrowLandscape.matches
  if(!landscape&&!see.hidden)bottom=see.offsetTop-10
  for(const item of landscape?[story,plates,see,controls]:[story,controls]){
   if(item.hidden)continue
   if(item.offsetLeft<w/2)left=Math.max(left,item.offsetLeft+item.offsetWidth+8)
   else right=Math.min(right,item.offsetLeft-8)
  }
 }else{
  top=story.offsetTop+story.offsetHeight+6
  for(const item of [see,plates,controls])if(!item.hidden)bottom=Math.min(bottom,item.offsetTop-8)
 }
 return {width:Math.max(w*.32,right-left),height:Math.max(h*.36,bottom-top),
         dx:(w-right-left)/2,dy:(h-bottom-top)/2}
}
function fitTower(group,frame,focus,aim){
 // Look south from the avenue on tall screens. Al Rahman sits behind the
 // mall, on the opposite side of the frame from the tower, during the sweep.
 const aspect=frame.width/frame.height
 const spread=T.MathUtils.clamp((aspect-.55)/.92,0,1)
 const yaw=1.50-spread*.49
 aim.set(Math.cos(yaw),Math.sin(yaw),.43-spread*.18).normalize()
 const right=v(-aim.y,aim.x,0).normalize(),up=v().crossVectors(aim,right)
 const fov=34-spread*4,tan=Math.tan(fov*Math.PI/360)
 const X=tan*frame.width/stage.clientHeight,Y=tan*frame.height/stage.clientHeight
 // Solve the four frustum half-planes for both distance and optical centre.
 // Only the actual envelope and podium count, not roads or landscaping.
 const point=v(),corners=[]
 let l=-Infinity,r=-Infinity,t=-Infinity,b=-Infinity
 focus.set(170,152,90)
 for(const mesh of group.children){
  if(!['shell','podium'].includes(mesh.userData.role))continue
  const box=mesh.isInstancedMesh?mesh.boundingBox:mesh.geometry.boundingBox
  mesh.updateWorldMatrix(true,false)
  for(let i=0;i<8;i++){
   point.set((i&1?box.max:box.min).x,(i&2?box.max:box.min).y,(i&4?box.max:box.min).z)
   point.applyMatrix4(mesh.matrixWorld)
   corners.push(point.clone())
   point.sub(focus)
   const x=point.dot(right),y=point.dot(up),z=point.dot(aim)
   l=Math.max(l,z*X-x);r=Math.max(r,z*X+x)
   b=Math.max(b,z*Y-y);t=Math.max(t,z*Y+y)
  }
 }
 focus.addScaledVector(right,(r-l)/2).addScaledVector(up,(t-b)/2)
 // Leave clearance for both ends of the opening sweep without changing zoom.
 let distance=0
 const normal=v(),vertical=v(0,0,1)
 for(let step=-4;step<=4;step++){
  normal.copy(aim).applyAxisAngle(vertical,sweep*step/4)
  right.crossVectors(vertical,normal).normalize();up.crossVectors(normal,right)
  for(const c of corners){
   point.copy(c).sub(focus)
   distance=Math.max(distance,point.dot(normal)+Math.max(Math.abs(point.dot(right))/X,Math.abs(point.dot(up))/Y))
  }
 }
 aim.multiplyScalar(distance*1.015)
 return fov
}
function closeVehicle(){return ['saba','sabafront','cabside','taxis','hilux','corolla','bongo'].includes(current)}
let viewWidth=0,viewHeight=0,portraitUI=false,lastFov=0
function lens(orbit){
 // Protect centimetre-sized paint and material joints when the eye is a kilometre above grade.
 const near=active?.under?.238:active?.interior?.038:Math.max(.042,Math.min(191,orbit*.091,Math.max(.55,cam.position.z*.401)),Math.min(4.41,orbit*.007))
 const far=active?.under?1600:6200
 // Leave space for the floor picker in portrait and for Arabic captions.
 const w=viewWidth,h=viewHeight,vehicle=closeVehicle()
 // Keep horizontal vehicle clearance constant in portrait without moving the eye into a neighbouring lane.
 const zoom=vehicle?Math.min(.99,(w/h)/2.086):1
 let dx=0,dy=0
 if(active?.frame){dx=active.frame.dx;dy=active.frame.dy}
 else if(portraitUI&&h>w){dy=h*(vehicle?.025:-.043);if(current==='city')dx=w*-.085}
 else if(!portraitUI&&h>460)dx=(en?-1:1)*w*(/^[ls]\d+$/.test(current)?.066:.025)
 if(vehicle)dx=0
 // A horizontal orbit changes the view matrix but not the projection.
 const view=cam.view
 if(view?.enabled&&view.width===w&&view.height===h&&view.offsetX===dx&&view.offsetY===dy&&
    Math.abs(cam.near-near)<1e-7&&cam.far===far&&cam.zoom===zoom&&cam.fov===lastFov)return
 cam.near=near;cam.far=far;cam.zoom=zoom;lastFov=cam.fov
 cam.setViewOffset(w,h,dx,dy,w,h)
}
function orbitLabel(){
 const label=playing?t('إيقاف الحركة','Pause motion'):t('تشغيل الحركة','Play motion')
 const icon=playing?'M5 4h5v16H5zM14 4h5v16h-5z':'M6 3l15 9-15 9z'
 aria(orbitButton,label)
 orbitButton.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icon+'"/></svg>'+(
  playing?t('إيقاف','Pause'):t('تحريك','Play'))
}
function scheduleOrbit(){
 cancelAnimationFrame(orbitFrame);orbitFrame=0;previousTick=0
 if(playing&&current==='tower'&&!document.hidden&&!cooldown()&&!fault&&!flyLock)
  orbitFrame=requestAnimationFrame(orbitTick)
}
function orbitTick(time){
 orbitFrame=0
 if(!playing||fault||current!=='tower'||document.hidden||cooldown()||flyLock)return
 orbitFrame=requestAnimationFrame(orbitTick)
 if(!previousTick)previousTick=time
 const elapsed=time-previousTick
 if(elapsed<pace(32))return
 previousTick=time
 phase=(phase+Math.min(100,elapsed)*2*Math.PI/20000)%(2*Math.PI)
 cam.position.copy(openingAxis).applyAxisAngle(cam.up,sweep*Math.sin(phase)).add(controls.target)
 cam.lookAt(controls.target)
 image(false,true)
}
function pauseOrbit(event){
 if(!playing||event&&orbitButton.contains(event.target))return
 pausedView={position:cam.position.clone(),target:controls.target.clone()}
 playing=false;scheduleOrbit();orbitLabel();update()
}
orbitButton.onclick=()=>{
 if(playing){pauseOrbit();return}
 if(!ok||current!=='tower'||flyLock||current!==getKey())return
 playing=true;orbitLabel()
 if(pausedView?.position.equals(cam.position)&&pausedView.target.equals(controls.target))scheduleOrbit()
 else cameraPose(true)
}
for(const event of ['pointerdown','wheel','keydown'])
 document.addEventListener(event,pauseOrbit,{capture:true,passive:true})
motionPreference.addEventListener('change',()=>{if(reduced())pauseOrbit()})
function resumeView(){
 cancelPendingFrame()
 scheduleOrbit()
 if(!flyLock&&!orbitFrame)image(true)
}
document.addEventListener('visibilitychange',resumeView)
addEventListener('baghdad-surface',()=>{if(ok&&!playing)update()})
addEventListener('preview-rest',resumeView)
addEventListener('preview-resume',resumeView)
function image(final=false,cameraOnly=false){
 if(!ok||fault||!active||!viewWidth||document.hidden||cooldown())return
 const d=distance()
 lens(d)
 if(!cameraOnly||gpu.shadowMap.needsUpdate)tuneGlass()
 if(scene.fog){
  scene.fog.near=Math.max(298,d*(current==='tower'?.985:current==='city'?.953:.913))
  scene.fog.far=Math.max(1128,d+722)
 }
 // The renderer updates the camera's world matrix before projecting the pins.
 studio.paint(final,controls.target,cameraOnly||moving,travelBudget(!final&&(moving||playing||flyLock)))
 if(current==='tower'&&!flyLock&&!document.hidden&&!cooldown())window.modelIntro?.ready()
 if(!flyLock&&!(onDemand&&moving))drawPins()
}
let lastDrag=-Infinity
function cancelPendingFrame(){
 if(activeFrame)cancelAnimationFrame(activeFrame)
 activeFrame=0;clearTimeout(stillTimer)
}
function drawChange(time){
 activeFrame=0
 if(flyLock||orbitFrame||document.hidden||cooldown())return
 if(moving&&time-lastDrag<pace(lite&&constrained?32:15)){
  activeFrame=requestAnimationFrame(drawChange)
  return
 }
 lastDrag=time
 image(false)
 if(!moving&&!playing)
  stillTimer=setTimeout(()=>{if(!moving&&!flyLock&&!playing){image(true);refine()}},128)
}
function update(){
 // While orbiting or transitioning, the next animation tick picks up changes.
 if(!ok||fault||!active||activeFrame||orbitFrame||flyLock||document.hidden||cooldown())return
 clearTimeout(stillTimer)
 activeFrame=requestAnimationFrame(drawChange)
}
function resize(){
 if(!ok)return
 const w=stage.clientWidth,h=stage.clientHeight
 if(!w||!h)return
 viewWidth=w;viewHeight=h;portraitUI=innerWidth<741;pinLayout=null
 const ratio=Math.min(devicePixelRatio,lite?1.26:1.65,Math.sqrt((lite?1450000:3000000)/(w*h)))
 const travel=lite&&constrained?Math.min(ratio,Math.max(.88,Math.min(1,Math.sqrt(480000/(w*h))))):ratio
 cam.aspect=w/h
 studio.resize(w,h,ratio,travel)
 update()
}
function cameraPose(initial){
 cancelPendingFrame()
 const focus=v(...active.a),eye=v(...active.p)
 controls.enablePan=controls.enableZoom=!active.interior
 controls.maxPolarAngle=active.interior?Math.PI-.008:Math.PI/2-.013
 controls.rotateSpeed=active.interior?-.364:.68
 if(active.interior)focus.copy(eye).addScaledVector(v(...active.a).sub(eye).normalize(),.046)
 const aim=eye.clone().sub(focus)
 const autoFit=current==='tower'
 if(autoFit)active.frame=usableFrame()
 const fov=autoFit?fitTower(visibleShell(),active.frame,focus,aim):active.zoom
 const adjustment=autoFit||active.interior||active.road?1:closeVehicle()?1:/^[ls]\d+$/.test(current)?1:
  cam.aspect<.85&&current==='city'?Math.max(1.12,Math.min(2.05,.961/cam.aspect)):
  cam.aspect<.85&&['tower','crown','assembly','unfold','original'].includes(current)?Math.max(1.15,.724/cam.aspect):
  ['tower','crown','assembly','unfold','original'].includes(current)?Math.max(1,.63/cam.aspect):Math.max(1,Math.min(2.44,1.225/cam.aspect))
 eye.copy(focus).addScaledVector(aim,adjustment)
 const mark=performance.now(),max0=distance(),d=eye.distanceTo(focus)
 const th0=Math.atan2(cam.position.y-controls.target.y,cam.position.x-controls.target.x)
 const th1=Math.atan2(aim.y,aim.x)
 const theta=((th1-th0+3*Math.PI)%(2*Math.PI))-Math.PI
 const phi0=Math.asin(T.MathUtils.clamp((cam.position.z-controls.target.z)/Math.max(.001,max0),-.99,.99995))
 const phi1=Math.asin(aim.z/aim.length())
 const FOV=cam.fov,base=controls.target.clone()
 const t=++animate
 const ms=initial||reduced()||active.interior?0:onDemand?420:Math.min(2010,Math.max(690,580+326*Math.abs(theta)+focus.distanceTo(base)*1.3+Math.abs(Math.log(d/Math.max(1,max0)))*224))
 flyLock=true;pins.style.opacity=0;controls.enabled=false
 controls.minDistance=active.interior?.046:.88;controls.maxDistance=active.interior?.046:active.road?4270:3100
 let last=-Infinity
 const go=time=>{
  if(t!==animate||!ok)return
  if(onDemand&&time-mark<ms&&time-last<pace(32)){requestAnimationFrame(go);return}
  last=time
  const f=ms===0?1:T.MathUtils.clamp((time-mark)/ms,0,1),u=f*f*f*(f*(f*6-15)+10)
  const a=th0+theta*u,b=T.MathUtils.lerp(phi0,phi1,u)
  const ease=Math.min(.37,base.distanceTo(focus)/830)
  const r=T.MathUtils.lerp(max0,d,u)*(1+ease*Math.sin(u*Math.PI))
  cam.fov=T.MathUtils.lerp(FOV,fov,u)
  controls.target.lerpVectors(base,focus,u)
  cam.position.set(r*Math.cos(b)*Math.cos(a),r*Math.cos(b)*Math.sin(a),r*Math.sin(b)).add(controls.target)
  cam.lookAt(controls.target)
  if(f<1){
   image(false);requestAnimationFrame(go)
  }else{
   controls.enabled=true;controls.update();flyLock=false
   pins.style.opacity=show?1:0
   image(!playing)
   if(current===getKey())$('#loading').hidden=true
   if(playing){
    openingAxis.copy(cam.position).sub(controls.target)
    phase=0;scheduleOrbit()
   }
  }
 }
 go(mark)
}
async function showPlace(key,initial=false){
 if(key!=='tower')window.modelIntro?.cancel()
 const prior=current,token=++job
 if(!ok)return
 if(playing)pauseOrbit()
 ++animate
 if(/^[ls]\d+$/.test(key)){
  level=Number(key.slice(1));fitted=key[0]==='s'&&level>=5
 }
 near.clear()
 const arts=layers(key)
 wanted=arts;looking++
 if(arts.some(name=>!groups.has(name)))$('#loading').hidden=false
 try{
  // On phones let the skyline open on its own, then prepare the detailed
  // surrounding blocks off-screen. Keep desktop and full mode unchanged.
  const firstModel=!prior&&key==='tower'
  const later=firstModel&&lite&&arts[0]==='skyline'&&arts[1]==='mansour'
  const primary=later?arts.slice(0,1):firstModel&&!onDemand?arts.slice(0,2):arts
  const valid=()=>token===job&&!fault
  if(firstModel){
   window.modelIntro?.begin(primary)
   await Promise.all(primary.map(id=>enqueue(()=>have(id),valid)))
  }
  else for(const id of primary){
   await enqueue(()=>have(id),valid)
   if(token!==job)return
  }
  if(token!==job)return
  if(places[key]?.under){await references();if(token!==job)return}
  current=key;active=describe(key);syncBack()
  playing=firstModel&&!reduced()
  buttonState(key);shape(key,active,primary)
  if(prior&&(inCourt(prior)||inCourt(key)||places[prior]?.under||active.under)&&!reduced())canvas.animate([{opacity:.26},{opacity:1}],{duration:270,easing:'ease-out'})
  cameraPose(initial||!prior||places[prior]?.under||inCourt(prior)||(/^([ls])\d+$/.test(key)&&/^[ls]\d+$/.test(prior)&&Math.abs(+key.slice(1)- +prior.slice(1))>3))
  if(later){
   loadingDistrict=token
   try{
    if(!await afterView(valid,()=>moving||flyLock))return
    const g=await enqueue(()=>have('mansour'),valid)
    if(!valid()||!g)return
    await prepare(gpu,scene,cam,g)
    if(!valid())return
    await firstLook(true,new Set(g.children))
    if(!await afterView(valid,()=>moving||flyLock))return
    shape(key,active,arts);gpu.shadowMap.needsUpdate=true;update()
   }catch(err){console.warn('3D context',err)}
   finally{if(loadingDistrict===token)loadingDistrict=0}
   return
  }
  if(firstModel){
   const ready=primary.slice()
   for(const id of arts.slice(primary.length)){
    if(token!==job||fault)return
    try{await have(id)}catch(err){console.warn('3D context',id,err);continue}
    if(token!==job||fault)return
    ready.push(id)
    shape(key,active,ready);gpu.shadowMap.needsUpdate=true;update()
   }
  }
 }catch(e){if(token===job)failure(e)}
}
function syncBack(){
 const prev=history.state?.fromModel
 const viaRoad=q.has('roads')&&/^[a-z]+$/.test(q.get('roads'))
 const toTour=q.has('home')?'../?lang='+(en?'en':'ar')+'#work':viaRoad?fromRoad(q,en):urlFor(views[q.get('from')]?q.get('from'):'skysite')
 $('.identity').href=toTour
 const at=location.hash.slice(1)
 $('#explore').title=t('ابدأ المشي من المدخل الرئيسي','Walk from the main entrance')
 $('#explore').setAttribute('aria-label',$('#explore').title)
 $('#explore').href=walkURL('tower',en,/^[ls][0-9]{1,2}$/.test(at)?'l'+Number(at.slice(1)):views[places[at]?.photo]?places[at].photo:'')
 $('#return').href=prev?'#'+prev:toTour
 $('#backText').textContent=prev||q.has('from')||viaRoad?t('رجوع','Back'):q.has('home')?t('المشاريع','Projects'):t('الجولة','Tour')
 $('#return').setAttribute('aria-label',$('#backText').textContent)
 $('#return').title=$('#backText').textContent
 $('#return').onclick=e=>{
   if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
   if(!prev&&!q.has('from'))return
   if(!prev&&(!document.referrer||new URL(document.referrer).origin!==location.origin||!/(vista|index|preview8)\.html$/.test(new URL(document.referrer).pathname)))return
   e.preventDefault();history.back()
 }
}
function visit(k){
 if(k===current&&k===getKey()){showPlace(k);return}
 if(getKey()===k)return
 history.pushState({fromModel:current||getKey()},'','#'+k)
 syncBack();showPlace(k)
}
function zoomBy(n){
 if(flyLock||!ok)return
 if(active?.interior){cam.fov=T.MathUtils.clamp(cam.fov*n,29,92);cam.updateProjectionMatrix();update();return}
 const d=distance()
 cam.position.sub(controls.target).setLength(T.MathUtils.clamp(d*n,controls.minDistance,controls.maxDistance)).add(controls.target)
 controls.update();update()
}
function failure(error){
 window.modelIntro?.cancel()
 console.warn('3D preview',error)
 fault=true;$('#loading').hidden=true
 $('#fallback').hidden=false
 const id=views[active?.photo]?active.photo:views.skysite?'skysite':'lounge'
 $('#failposter').src=views[id].src
 $('#reason').textContent=t('تعذّر تشغيل المجسّم هنا. تگدر تفتح المناظر المرندرة وتكمّل الجولة.','This device could not load the model. Continue through the rendered views.')
 $('#continue').textContent=t('مشاهدة الجولة','Open tour')
 $('#continue').href=urlFor(id)
}
function selectIndex(n){
 const index=T.MathUtils.clamp(n,0,survey.length-1)
 visit((fitted&&index>=5?'s':'l')+index)
}
async function init(){
 await beforeScene()
 translate()
 try{
  scene=new T.Scene()
  cam=new T.PerspectiveCamera(42,stage.clientWidth/stage.clientHeight,.14,5900)
  cam.up.set(0,0,1);cam.position.set(535,563,549)
  gpu=new T.WebGLRenderer({canvas,antialias:false,powerPreference:lite?'low-power':'default',alpha:false,preserveDrawingBuffer:false})
  gpu.localClippingEnabled=true
  studio=light(gpu,scene,cam,lite)
  visibility=sectors(cam,gpu,groups,()=>{},false,null,true)
  // Leave out what lies beyond the frame, or is finer than the screen can show.
  studio.quick.cull=()=>{
   const plain=!/^([ls]\d+|unfold|assembly)$/.test(current)&&!active.road
   studio.quick.on=plain
   cam.updateMatrixWorld()
   if(!!visibility.update.open===plain)visibility.invalidate()
   visibility.update.open=!plain;visibility.update()
  }
  firstLook=firstDraw(gpu,scene,cam,(o,g)=>visibility.prime(o,g))
  controls=new OrbitControls(cam,stage);controls.target.set(169,80,19)
  controls.maxPolarAngle=Math.PI/2-.013;controls.minPolarAngle=.002
  controls.enableDamping=false;controls.rotateSpeed=.68;controls.zoomSpeed=.89
  controls.panSpeed=.53;controls.screenSpacePanning=true
  controls.update()
  controls.addEventListener('change',()=>{if(!flyLock)update()})
  controls.addEventListener('start',()=>{moving=true;if(onDemand)pins.style.visibility='hidden'})
  controls.addEventListener('end',()=>{moving=false;pins.style.visibility='';update()})
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();failure('GPU')})
  canvas.addEventListener('webglcontextrestored',()=>location.reload())
  ok=true
  resize()
  const overlayResize=new ResizeObserver(()=>{
   pinLayout=null
   if(active&&!fault&&!moving&&!playing&&!flyLock&&!document.hidden)drawPins()
  })
  for(const el of pinObstacles)overlayResize.observe(el)
  let rt,lastWidth=stage.clientWidth,lastHeight=stage.clientHeight
  new ResizeObserver(()=>{
   if(!ok||fault)return
   if(lastWidth===stage.clientWidth&&lastHeight===stage.clientHeight)return
   const toolbarOnly=lastWidth===stage.clientWidth&&Math.abs(lastHeight-stage.clientHeight)<128
   lastWidth=stage.clientWidth;lastHeight=stage.clientHeight
   resize()
   // A mobile browser expanding its address bar must not undo a pinch or pan.
   if(toolbarOnly&&!playing&&!rt)return
   clearTimeout(rt)
   rt=setTimeout(()=>{
    rt=0
    if(!active||moving||current!==getKey())return
    if(/^[ls]\d+$/.test(current))shape(current,active,layers(current))
    cameraPose(true)
   },220)
  }).observe(stage)
  showPlace(getKey(),true)
 }catch(e){failure(e)}
}
$('#lang').onclick=()=>{
 en=!en
 const u=new URL(location.href)
 u.searchParams.delete('lang');u.searchParams.delete('en')
 if(en)u.searchParams.set('en','1')
 history.replaceState(history.state,'',u)
 translate()
 if(current){
  active=describe(current);buttonState(current);shape(current,active,layers(current))
  if(current==='tower')active.frame=usableFrame()
  update()
 }
 if(fault)failure('WebGL')
}
$('#reset').onclick=()=>{if(current)cameraPose(false)}
$('#markers').onclick=()=>{
 show=!show;$('#markers').setAttribute('aria-pressed',show)
 pins.hidden=!show;pins.style.opacity=show?1:0
 if(show)drawPins()
}
$('#in').onclick=()=>zoomBy(.73)
$('#out').onclick=()=>zoomBy(1.37)
$('#expandView').onclick=async()=>{
 if(document.fullscreenElement)await document.exitFullscreen()
 else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen().catch(()=>{})
}
if(!document.fullscreenEnabled)$('#expandView').hidden=true
$('#storey').onchange=e=>selectIndex(+e.target.value)
$('#ascend').onclick=()=>selectIndex(level+1)
$('#descend').onclick=()=>selectIndex(level-1)
window.addEventListener('hashchange',()=>{syncBack();showPlace(getKey())})
window.addEventListener('pageshow',()=>{if(ok&&active)update()})
stage.addEventListener('wheel',e=>{
 if(!active?.interior||!ok||flyLock||!canvas.contains(e.target))return
 e.preventDefault();zoomBy(Math.exp(Math.min(160,Math.max(-160,e.deltaY))*.0011))
},{passive:false})
stage.addEventListener('keydown',e=>{
 if(!ok||flyLock)return
 const n=e.key
 if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','-','+','=','Home'].includes(n))return
 e.preventDefault()
 if(n==='Home')cameraPose(false)
 else if(n==='-'||n==='+'||n==='=')zoomBy(n==='-'?1.18:.84)
 else{
  const off=cam.position.clone().sub(controls.target)
  if(n==='ArrowLeft'||n==='ArrowRight')off.applyAxisAngle(v(0,0,1),n==='ArrowLeft'?.127:-.127)
  else off.applyAxisAngle(v(1,0,0).applyQuaternion(cam.quaternion),n==='ArrowUp'?-.093:.093)
  cam.position.copy(controls.target).add(off);controls.update()
 }
})
init()
