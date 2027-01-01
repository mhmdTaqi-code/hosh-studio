import {walkURL} from '../tour/spawn.js?v=109'
const $=id=>document.getElementById(id)
const params=new URLSearchParams(location.search),en=params.has('en')||params.get('lang')==='en',lang=en?'en':'ar',t=(a,b)=>en?b:a
const version=109,options='?v='+version+(en?'&en=1':'')
const towerViews={northface:'city',skysite:'city',gates:'arrival',spine:'along',skywalk:'skywalk',lounge:'tower',reception:'arrival',entry:'inside',parvis:'arrival',passage:'crossview',portico:'inside',precinct:'tower',saipa:'street',flyover:'city'}
// Photos and model cameras can change while the main Walk action remains at the entrance.
const list=[
 [
 ['site','مستشفى العمود الفقري','Spine Hospital','من الجو','Aerial view','واجهة المستشفى على شارع المحكمة، ودجلة خلف بيوت العطيفية. اختر صورة من الشريط أو ابدأ المشي من المدخل الرئيسي.','Al Mahkama Street in front, the Tigris beyond Atifiya. Pick a view below or walk in from the main entrance.'],
 ['eastglazing','زجاج المدخل الشرقي','East entrance','خدمات المرضى','Patient services','تحت الواجهة المنحنية، يمتد الزجاج على طابقين إلى يمين باب خدمات المرضى.','Two storeys of glass flank the patient services door below the curved bay.'],
 ['steps','سلّم الاستقبال','Lobby escalators','الأرضي والأول','G and L1','السلّم قريب من الاستقبال. امشِ باتجاه السهم الأخضر، والسلّم يوصلك تلقائياً.','The escalator is beside reception. Walk onto the lane with the green arrow and let the steps carry you.'],
 ['welcome','صالة الاستقبال','Reception hall','الأرضي','Ground','من الاستقبال تگدر تروح للكافتيريا أو تصعد بالسلّم للحديقة.','Explore the café beside reception or head upstairs to the garden.'],
 ['garden','حديقة الاستشفاء','Healing garden','الطابق الأول','Level 1','اعبر الممر الخشبي واتبع الماء إلى الشلّال، أو خذ استراحة في ظل المظلّة.','Follow the timber walk to the waterfall, or sit in the shade of the pergola.'],
 ['centralcab','مصعد الردهة','Central lift','الأرضي','Ground','اقترب من الباب وادخل المصعد، ثم اختر الطابق الأول من لوحة الكابينة.','Enter the lift and choose the first floor on the cabin panel.'],
 ['cabin','داخل الكابينة','Inside the lift','المصعد B','Lift B','اختر الطابق الأول ثم انتظر حتى يفتح الباب باتجاه الردهة.','Select L01 and wait for the doors to open onto the landing.'],
 ['eastlounge','صالة الانتظار','Waiting lounge','الجناح الشرقي','East wing','تجوّل بين الجلسات، واقترب من أحد المقاعد لتجلس وتشاهد الإطلالة.','Walk around the lounge or sit by the windows to see the street at eye level.'],
 ['fold','واجهة الرقود','Inpatient bay','الواجهة الجنوبية','South façade','تأمّل انحناء الواجهة حول الزجاج من ساحة المستشفى.','Look up at the curve of the façade from the hospital forecourt.'],
 ['room','غرفة رقود','Patient room','الطابق الثاني','Level 2','ادخل الغرفة ثم استكشف ممرات الرقود والمصاعد الرئيسية.','Explore the patient rooms, ward corridors and main lift lobby.'],
 ['tea','الكافتيريا','Café','الأرضي','Ground','اختر طاولة قرب النافذة أو توجّه إلى شرفة الكافتيريا.','Choose a table by the window or head for the café balcony.'],
 ['emergency','الطوارئ','Emergency','المدخل الغربي','West entrance','شاهد وصول الإسعاف تحت مظلّة جناح الطوارئ.','Explore the ambulance approach beneath the emergency wing canopy.'],
 ['manawi','ضفة دجلة','Tigris waterfront','مناوي باشا','Manawi Pasha','من المقاهي القريبة من الماء إلى الممشى العام، استكشف محيط المستشفى باتجاه النهر.','Follow the riverside cafés and promenade near the hospital.'],
 ['karkhdoor','مستشفى الكرخ','Al Karkh Hospital','الجوار','Neighbourhood','شاهد علاقة المشروع بمستشفى الكرخ والشارع المقابل. مباني الجوار تقريبية.','See the street opposite Al Karkh Hospital. Surrounding buildings are approximations.']
 ],
 [
 ['northface','برج الزمن','Tower of Time','من الجو','Aerial view','من شارع المنصور إلى الساحة، يربط السقف الزجاجي صالات المول بقاعدة البرج. ابدأ المشي من المدخل.','The folded skylight links the galleries to the tower. Start at the plaza entrance on Al Mansour Street.'],
 ['entry','السلالم المتحرّكة','Escalators','الأتريوم','Atrium','امشِ للأمام على مسار السهم الأخضر، والدرج يوصلك تلقائياً. تگدر تكمل للشرفة بالسلّم الثاني.','Step onto the lane with the green arrow. Ride to level 1 and take the second flight to the balcony.'],
 ['spine','الأتريوم','Atrium','الأرضي','Ground','شاهد اتصال الصالات تحت سقف الزجاج، واتّجه نحو النافورة.','Take the path past the fountain and look up at the galleries under the glass roof.'],
 ['lounge','إطلالة بغداد','Baghdad skyline','البرج','Tower','شاهد أفق المنصور وجامع الرحمن من خلف الزجاج.','Look over Al Mansour and Al Rahman Mosque through the tower windows.'],
 ['skywalk','السقف الزجاجي','Skylight','الممر العلوي','Upper gallery','تأمّل التقاء الهيكل المعدني بالزجاج، وانظر من الجسر إلى الطوابق السفلية.','Follow the glazing and steelwork above the bridge, then look down into the atrium.'],
 ['gates','مدخل البرج','Tower entrance','الساحة الشمالية','North plaza','اتبع الدرج إلى الأبواب الزجاجية، ثم أكمل إلى البهو.','Follow the steps and sliding glass doors into the lobby.'],
 ['reception','استقبال البرج','Tower reception','البهو','Lobby','اقترب من المصعد واختر وجهتك، من السرداب إلى أدوار البرج.','Enter the lift and pick a destination from the basement to the upper floors.'],
 ['passage','تحت الزجاج','Under the glass','الممر','Passage','انتقل على محور الأتريوم باتجاه البرج.','Follow the atrium towards the foot of the tower.'],
 ['parvis','ساحة البرج','Forecourt','المدخل الشمالي','North entrance','اتبع محور الساحة إلى المظلّة الرئيسية.','Cross the north plaza towards the entrance canopy.'],
 ['skysite','الموقع العام','Site plan','المنصور','Al Mansour','شاهد علاقة البرج بجامع الرحمن ومحيط المنصور. مباني الجوار تقريبية.','See the tower in relation to Al Rahman Mosque. Neighbouring buildings are approximations.'],
 ['saipa','شوارع المنصور','Al Mansour streets','الجوار','Neighbourhood','شاهد تفاصيل سيارات الأجرة قرب المشروع.','Explore the plaza and the taxis on the surrounding streets.']
 ]
]
const pad=i=>String(i).padStart(2,'0')
const localized=(item,key)=>(!en&&item[key+'Ar'])||item[key]||''
const projects=new Map(),nav=document.querySelector('nav'),more=document.querySelector('.more')
const studies=fetch('../studies.json?v=95').then(res=>res.ok?res.json():{}).catch(()=>({}))
let project,index=-1,revision=0
// Use the same locally hosted WebPs as the portfolio. Keep the original JPG
// fallback for scenes outside the project catalogue or an offline catalogue.
const catalogue=fetch('../content.json').then(res=>res.json()).then(data=>data.projects).catch(()=>[])
function variant(name,photo){
 return catalogue.then(projects=>{
  const prefix='/img/projects/'+name+'/gallery/'+photo+'-'
  const project=projects?.find(item=>item.id==='seed-'+name)
  const entry=project?.renders?.find(item=>item.thumb?.startsWith(prefix))
  const small=(navigator.connection?.saveData||innerWidth*devicePixelRatio<=790)&&project?.mobileCover && project.cover===entry?.thumb && matchMedia('(max-width:480px)').matches
  return entry && {preview:'..'+(small?project.mobileCover:entry.thumb),full:entry.url?.startsWith(prefix)?'..'+entry.url:null}
 })
}
const stripObserver='IntersectionObserver' in window ? new IntersectionObserver(entries=>{
 for(const entry of entries)if(entry.isIntersecting){
  const img=entry.target
  img.src=img.dataset.src
  stripObserver.unobserve(img)
 }
},{root:$('strip'),rootMargin:'0px 130px'}):null
const motion=$('motion'),dialog=$('full'),pane=dialog.querySelector('.viewport')
const reduce=matchMedia('(prefers-reduced-motion:reduce)')
const controls=[motion,$('fullMotion')]
let source,paused=reduce.matches,clock,preload,visible=true,pressed=false,ready=false
let request=0,fullRevision=0
try{paused=paused||sessionStorage.getItem('galleryPaused')==='yes'}catch{}
const interval=5500
const canCycle=()=>project&&project.id!=='syntax'&&project.views.length>1
const inspecting=()=>dialog.open&&pane.classList.contains('actual')
function running(){
 return canCycle()&&!paused&&!inspecting()&&!document.hidden&&!pressed&&(dialog.open||visible)
}
for(const control of controls){
 control.innerHTML='<svg class="dial" viewBox="0 0 44 44"><circle cx="22" cy="22" r="20"/><circle class="elapsed" cx="22" cy="22" r="20" pathLength="100"/></svg><svg class="glyph" viewBox="0 0 24 24"><path/></svg>'
 control.onclick=()=>{
  if(inspecting()){paused=false;actualSize(false)}
  else paused=!paused
  try{sessionStorage.setItem('galleryPaused',paused?'yes':'no')}catch{}
  sync()
 }
}
function resetClock(){
 request++
 clearTimeout(preload)
 clock?.cancel()
 clock=null
}
function sync(){
 const stopped=paused||inspecting()
 const name=stopped?t('تشغيل عرض الصور','Play slideshow'):t('إيقاف عرض الصور','Pause slideshow')
 for(const control of controls){
  control.hidden=!canCycle()
  control.title=name
  control.setAttribute('aria-label',name)
  control.querySelector('path').setAttribute('d',stopped?'M7 4l12 8-12 8Z':'M8 5v14M16 5v14')
 }
 $('legend').setAttribute('aria-live',running()?'off':'polite')
 if(!running()||!ready){
  resetClock()
  return
 }
 if(clock)return
 const token=++request,next=(index+1)%project.views.length,full=dialog.open
 const dial=(full?controls[1]:motion).querySelector('.elapsed')
 let upcoming
 const warm=()=>upcoming??=prepare(project,project.views[next],full,'low')
 // Only one upcoming photograph is decoded. Do not advance until it is ready.
 if(!navigator.connection?.saveData)preload=setTimeout(warm,1850)
 const advance=async()=>{
  if(token!==request||!running())return
  const slide=await warm()
  if(token!==request||!running()||dialog.open!==full)return
  if(!slide){paused=true;sync();return}
  choose(project,next,slide,1)
 }
 if(dial.animate){
  clock=dial.animate([{strokeDashoffset:'100'},{strokeDashoffset:'0'}],{duration:interval,fill:'forwards'})
  clock.onfinish=advance
 }else{
  const timer=setTimeout(advance,interval)
  clock={cancel:()=>clearTimeout(timer)}
 }
}
document.addEventListener('visibilitychange',sync)
addEventListener('pagehide',resetClock)
addEventListener('pageshow',sync)
reduce.addEventListener('change',e=>{paused=e.matches;sync()})
if('IntersectionObserver' in window)new IntersectionObserver(([entry])=>{
 visible=entry.intersectionRatio>=.25
 sync()
},{threshold:[0,.25]}).observe($('stage'))
addEventListener('pointerdown',()=>{pressed=true;resetClock()},true)
for(const event of ['pointerup','pointercancel','blur'])addEventListener(event,()=>{pressed=false;sync()},true)
dialog.addEventListener('close',()=>{
 fullRevision++
 resetClock()
 pane.classList.remove('actual')
 $('original').removeAttribute('src')
 sync()
})
function loaded(url,priority){
 return new Promise(resolve=>{
  const img=new Image()
  const timeout=setTimeout(()=>{img.onload=img.onerror=null;img.removeAttribute('src');resolve(null)},16000)
  img.fetchPriority=priority;img.decoding='async'
  img.onload=async()=>{
   clearTimeout(timeout)
   if(img.decode)await img.decode().catch(()=>{})
   resolve(img.naturalWidth?img:null)
  }
  img.onerror=()=>{clearTimeout(timeout);resolve(null)}
  img.src=url
 })
}
async function prepare(item,view,full,priority){
 const {id,url,thumb,title}=view
 const small=matchMedia('(max-width:860px)').matches||navigator.connection?.saveData
 const asset=small&&!item.study?await Promise.race([variant(item.id,id),new Promise(resolve=>setTimeout(resolve,1200))]):null
 const original=asset?.full||url
 const preview=small&&(view.small||asset?.preview)
 for(const path of new Set([full&&original,preview,url,thumb].filter(Boolean))){
  const img=await loaded(path,priority)
  if(img)return {img,full:original,title}
 }
 return null
}
function dissolve(old,incoming,direction,auto){
 if(reduce.matches||!incoming.animate||project.id==='syntax'){
  old.remove();return
 }
 // Rapid manual navigation can interrupt a fade. Retire its previous layer.
 for(const a of old.getAnimations())a.cancel()
 const shift=direction*(en?1:-1)*(auto?2.8:4)
 const timing={duration:auto?870:470,easing:'cubic-bezier(.28,.05,.2,1)',fill:'both'}
 // Two short moves with a long still hold, instead of rocking the current image.
 old.animate([{opacity:1,transform:'none'},{opacity:0,transform:'translateX('+(-shift)+'%)'}],timing)
 const entry=incoming.animate([{opacity:0,transform:'translateX('+shift+'%)'},{opacity:1,transform:'none'}],timing)
 entry.onfinish=()=>{old.remove();entry.cancel()}
}
function showOriginal(img,dir,auto){
 const old=$('original')
 const thumb=project.views[index].thumb
 pane.style.setProperty('--haze','url('+JSON.stringify(thumb)+')')
 pane.querySelector('.leaving')?.remove()
 old.removeAttribute('id')
 old.className='leaving'
 old.setAttribute('aria-hidden','true')
 img.id='original';img.alt=source.title
 $('fullTitle').textContent=source.title
 pane.append(img)
 if(old.hasAttribute('src')&&dir)dissolve(old,img,dir,auto)
 else old.remove()
}
async function showPhoto(view,slide,dir){
 const seq=++revision,full=dialog.open
 ready=false
 const frame=$('zoom')
 frame.setAttribute('aria-busy','true')
 source={full:view.url,title:view.title}
 const shot=slide||await prepare(project,view,full,'high')
 if(seq!==revision)return
 frame.removeAttribute('aria-busy')
 if(!shot){paused=true;sync();return}
 source=shot
 const img=shot.img,stage=$('stage'),old=stage.lastElementChild,previous=$('picture')
 const mat=document.createElement('span')
 mat.className='mat'
 mat.style.setProperty('--ratio',img.naturalWidth/img.naturalHeight)
 previous.removeAttribute('id')
 previous.setAttribute('aria-hidden','true')
 img.id='picture';img.alt=view.title
 stage.replaceChildren(old,mat)
 mat.append(img)
 if(previous.hasAttribute('src')&&!dialog.open)dissolve(old,mat,dir,!!slide)
 else old.remove()
 if(dialog.open){
  fullRevision++
  showOriginal(img.cloneNode(),dir,!!slide)
  actualSize(false)
 }
 ready=true
 sync()
}
document.documentElement.dir=en?'ltr':'rtl';document.documentElement.lang=lang
$('home').href=document.querySelector('.portfolio').href='../?lang='+lang+'#work'
const text=(id,str)=>{const e=$(id);const n=Array.from(e.childNodes).find(n=>n.nodeType===3&&n.textContent.trim());if(n)n.textContent=str}
if(en){
 $('home').querySelector('span').firstChild.textContent='Mohammed Taqi'
 $('home').querySelector('small').textContent='Architecture in Baghdad'
 document.querySelector('nav').setAttribute('aria-label','Project')
 document.querySelector('.portfolio').firstChild.textContent='All projects'
 $('h').textContent='Spine Hospital';$('t').textContent='Tower of Time'
 $('projectMenu').setAttribute('aria-label','Project')
 $('fullPrev').setAttribute('aria-label','Previous photo');$('fullNext').setAttribute('aria-label','Next photo')
 $('prev').setAttribute('aria-label','Previous');$('next').setAttribute('aria-label','Next')
 $('zoom').querySelector('#viewLarge').textContent='View photo'
 $('strip').setAttribute('aria-label','Project views')
 document.querySelector('.hero').setAttribute('aria-label','Selected view')
 document.querySelector('.credit').textContent='Design by Mohammed Taqi'
 document.querySelector('footer span').textContent='The gallery includes AI-generated architectural views. Walk mode opens the interactive model.'
 $('refs').textContent='References'
}
text('model',t('المجسّم 3D','3D model'));text('view',t('كل الصور','All photos'));text('film',t('الفيلم','Film'))
$('expand').querySelector('span').textContent=t('تكبير الصورة','Enlarge photo')
$('close').setAttribute('aria-label',t('إغلاق','Close'))
$('scale').setAttribute('aria-label',t('عرض بالحجم الأصلي','Actual size'))
function actualSize(active){
 resetClock()
 pane.classList.toggle('actual',active)
 $('scale').setAttribute('aria-pressed',String(active))
 pane.scrollTo(active?(pane.scrollWidth-pane.clientWidth)/2:0,active?(pane.scrollHeight-pane.clientHeight)/2:0)
 sync()
}
async function enlarge(){
 if(!source||!ready)return
 resetClock()
 const seq=++fullRevision
 if(!dialog.open)dialog.showModal()
 showOriginal($('picture').cloneNode(),0,false)
 actualSize(false)
 if($('picture').src===new URL(source.full,location.href).href)return
 const img=await loaded(source.full,'high')
 if(seq!==fullRevision||!dialog.open||!img)return
 showOriginal(img,0,false)
 if(inspecting())actualSize(true)
}
$('expand').onclick=enlarge
$('zoom').onclick=e=>{
 if(!project?.study||e.ctrlKey||e.metaKey||e.shiftKey)return
 e.preventDefault();enlarge()
}
$('scale').onclick=()=>actualSize($('scale').getAttribute('aria-pressed')!=='true')
$('close').onclick=()=>$('full').close()
function tourLinks({id:photo,key}){
 const p=project.id==='tower'
 const walkAt=id=>walkURL(project.id,en,photo,id)
 $('walk').href=walkAt()
 $('walk').querySelector('span').textContent=t('ابدأ المشي من المدخل','Walk from the entrance')
 const extra=(id,label,link)=>{
  const el=document.createElement('a');el.href=link||walkAt(id);el.textContent=label;$('directions').append(el)
 }
 if(key==='steps'){
  extra(p?'escalator':'hospitalstep',t('صعود من الأرضي','Ride up from ground'))
  extra(p?'malldown':'hospitaldown',t('نزول من الأول','Down from L1'))
  if(p){extra('upperstep',t('صعود من الأول','Up from L1'));extra('upperdown',t('نزول من الثاني','Down from L2'))}
 }else if(key==='centralcab'||key==='cabin'){
  extra(key,key==='cabin'?t('اختر الطابق','Choose a floor'):t('جرّب المصعد','Try the lift'))
 }else if(key==='site'){
  extra(p?'escalator':'hospitalstep',t('جرّب السلّم المتحرّك','Try the escalator'))
  extra(p?'elevators':'centralcab',t('المصعد','Lift'))
 }
 const prefix=(p?'../tour/':'../hospital/')+options
 $('view').href=prefix+'#'+photo+(p?'':'/view')
 $('model').href=p?'../tour/model.html'+options+'&lite&from='+photo+'#'+towerViews[photo]:prefix+'&lite#'+photo
 const cover=key==='site'
 if(cover&&p)$('model').href='../tour/model.html'+options+'&lite&from=northface#tower'
 $('zoom').href=cover?$('model').href:$('view').href
 $('viewLarge').textContent=cover?t('افتح المجسّم 3D','Open 3D model'):t('افتح جولة الصور','Open photo tour')
 $('zoom').querySelector('.enlarge use').setAttribute('href',cover?'#mesh':'#photo')
 $('film').href=prefix+'&look=film#'+(p?'northface':'site/view')
 const drawing=(p?{spine:'ground',skywalk:'second',lounge:'typical',skysite:'site',gates:'front'}:{room:'typical',garden:'first',emergency:'emergency',eastglazing:'front',manawi:'site'})[photo]||'ground'
 $('plans').href='../plans/?lang='+lang+'#'+(p?'tower':'hospital')+'/'+drawing
 $('refs').href=p?'../tour/sources.html':'../hospital/sources.html'
}
const notice=document.querySelector('footer span'),tourNote=notice.textContent
function showProject(item){
 project=item
 const {study,views,button}=item
 for(const other of projects.values())other.button.setAttribute('aria-pressed',String(other===item))
 $('projectMenu').value=item.id
 if(button.offsetWidth)button.scrollIntoView({block:'nearest',inline:'nearest'})
 document.body.classList.toggle('study',!!study)
 $('river').hidden=item.id!=='nafas'
 $('river').href='../nafas/?lang='+lang
 $('river').textContent=t('استكشف الواجهة النهرية كاملة','Explore the full riverfront')
 const maps=item.id==='syntax'
 document.body.classList.toggle('maps',maps)
 $('expand').querySelector('span').textContent=maps?t('تكبير الخريطة','Enlarge map'):t('تكبير الصورة','Enlarge photo')
 for(const id of ['walk','model','view','film','refs']){
  $(id).hidden=!!study
  if(study)$(id).removeAttribute('href')
 }
 const nafas=item.id==='nafas'
 if(nafas){
  $('model').hidden=$('walk').hidden=false
  const model='../nafas/model.html?lang='+lang
  $('model').href=model+'#overview'
  $('walk').href=model+'#walk/shade'
  $('walk').querySelector('span').textContent=t('امشِ تحت الشبكة','Walk under the canopy')
 }
 more.classList.toggle('more',!study||nafas)
 $('plans').classList.toggle('primary',!!study&&!nafas)
 $('plans').hidden=!!study&&!study.plans?.length
 $('plans').querySelector('span').textContent=maps?t('استكشف الخريطة','Explore map'):study?t('عرض المخططات','View plans'):t('المخططات','Plans')
 $('studyCredit').textContent=study?localized(study,'credit'):''
 notice.textContent=study?localized(study,'description'):tourNote
 $('district').textContent=item.district
 $('kicker').textContent=item.kicker
 $('strip').setAttribute('aria-label',item.kicker)
 stripObserver?.disconnect()
 $('strip').replaceChildren(...views.map((view,j)=>{
  const card=document.createElement('button'),pic=new Image()
  pic.alt='';pic.dataset.src=view.thumb;pic.decoding='async';pic.fetchPriority='low'
  if(stripObserver)stripObserver.observe(pic)
  else {pic.loading='lazy';pic.src=pic.dataset.src}
  card.type='button';card.title=view.title;card.append(pic,document.createTextNode(view.title))
  card.onclick=()=>choose(item,j)
  return card
 }))
 $('strip').scrollLeft=0
 for(const id of ['prev','next','fullPrev','fullNext'])$(id).hidden=views.length<2
}
function choose(item,i,slide=null,dir=i<index?-1:1){
 resetClock()
 fullRevision++
 const same=project===item
 if(project!==item)showProject(item)
 const {views,study}=project
 index=(i+views.length)%views.length
 const view=views[index]
 $('legend').setAttribute('aria-live',slide?'off':'polite')
 $('subject').textContent=view.title
 $('caption').textContent=view.caption
 notice.parentElement.hidden=!notice.textContent||notice.textContent===view.caption
 $('position').textContent=view.position
 $('count').textContent=pad(index+1)+' / '+pad(views.length)
 document.title=view.title+' · '+t('محمد تقي','Mohammed Taqi')
 $('directions').replaceChildren()
 if(study){
  const drawing=study.plans?.find(sheet=>sheet.id===view.id)||study.plans?.[0]
  if(drawing)$('plans').href='../plans/?lang='+lang+'#'+project.id+'/'+drawing.id
  $('zoom').href=view.url
  $('zoom').setAttribute('aria-haspopup','dialog')
  $('viewLarge').textContent=$('expand').querySelector('span').textContent
 }else{
  $('zoom').removeAttribute('aria-haspopup')
  tourLinks(view)
 }
 if(same&&!reduce.matches&&!dialog.open&&$('legend').animate){
  $('legend').animate([{opacity:.2,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:slide?580:330,easing:'ease-out'})
 }
 showPhoto(view,slide,dir)
 history.replaceState(null,'','#'+project.id+'/'+view.key)
 for(const [j,card] of Array.from($('strip').children).entries()){
  card.setAttribute('aria-pressed',String(j===index))
  if(j===index){
   const r=card.getBoundingClientRect(),f=$('strip').getBoundingClientRect()
   const offset=(r.left+r.width*.5)-(f.left+f.width*.5)
   $('strip').scrollBy({left:offset,behavior:same&&!reduce.matches&&Math.abs(offset)<f.width*2?'smooth':'instant'})
  }
 }
}
function switchTo(item){
 if(item===project)return
 const steps=project&&!project.study&&!item.study&&project.views[index].key==='steps'
 choose(item,steps?item.views.findIndex(view=>view.key==='steps'):0)
}
function register(item){
 const {id,button}=item
 projects.set(id,item)
 button.type='button'
 button.dataset.project=id
 button.onclick=()=>switchTo(item)
 $('projectMenu').add(new Option(button.textContent,id))
}
for(const [i,id] of ['hospital','tower'].entries()){
 const base=i?'../tour/visions/':'../hospital/renders/'
 const views=list[i].map(([photo,ar,english,positionAr,position,captionAr,caption])=>({
  id:photo,key:i?({northface:'site',entry:'steps'}[photo]||photo):photo,
  url:base+photo+'.jpg?v=66',thumb:base+'thumb/'+photo+'.jpg?v=66',
  title:t(ar,english),position:t(positionAr,position),caption:t(captionAr,caption)
 }))
 register({id,views,button:$(i?'t':'h'),district:i?t('المنصور','Al Mansour'):t('العطيفية','Atifiya'),
  kicker:i?t('صور البرج','Tower views'):t('صور المستشفى','Hospital views')})
}
$('projectMenu').onchange=e=>switchTo(projects.get(e.target.value))
$('prev').onclick=$('fullPrev').onclick=()=>choose(project,index-1)
$('next').onclick=$('fullNext').onclick=()=>choose(project,index+1)
addEventListener('keydown',e=>{
 if(inspecting()||!project||e.target===$('projectMenu')||e.altKey||e.metaKey||e.ctrlKey||!['ArrowRight','ArrowLeft'].includes(e.key))return
 e.preventDefault()
 const focus=$('strip').contains(document.activeElement)
 choose(project,index+((e.key==='ArrowLeft')!==en?1:-1))
 if(focus)$('strip').children[index].focus({preventScroll:true})
})
// A single horizontal swipe changes views. Keep vertical scrolling, pinch zoom
// and panning at actual size under the browser's control.
for(const pane of [$('zoom'),$('original').parentElement]){
 let start
 pane.addEventListener('touchstart',e=>{
  start=e.touches.length===1&&!pane.classList.contains('actual')?e.touches[0]:null
 },{passive:true})
 pane.addEventListener('touchcancel',()=>{start=null})
 pane.addEventListener('touchend',e=>{
  if(!start)return
  const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY
  start=null
  if(Math.abs(dx)<42||Math.abs(dx)<Math.abs(dy)*1.5)return
  if(e.cancelable)e.preventDefault()
  choose(project,index+((dx<0)===en?1:-1))
 },{passive:false})
}
function start(){
 if($('full').open)$('full').close()
 const [which,key]=location.hash.slice(1).split('/')
 const item=projects.get(which)||projects.get('hospital')
 choose(item,Math.max(0,item.views.findIndex(view=>view.id===key||view.key===key)))
 document.body.classList.remove('pending')
}
for(const [id,study] of Object.entries(await studies)){
 if(projects.has(id)||!Array.isArray(study?.renders)||!study.renders.length)continue
 const title=localized(study,'title'),button=document.createElement('button')
 button.id=id
 button.textContent=title
 nav.insertBefore(button,$('projectMenu'))
 const views=study.renders.map(view=>({
  ...view,key:view.id,thumb:view.thumb||view.small||view.url,position:title,
  title:localized(view,'label')||title,caption:localized(view,'caption')||localized(study,'description')
 }))
 const kicker=id==='syntax'?t('الخريطة','Map'):t('صور '+title,title+' views')
 register({id,study,views,button,district:localized(study,'district'),kicker})
}
addEventListener('hashchange',start)
start()
