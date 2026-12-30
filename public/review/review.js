const $=id=>document.getElementById(id)
const params=new URLSearchParams(location.search),en=params.has('en')||params.get('lang')==='en',lang=en?'en':'ar',t=(a,b)=>en?b:a
const version=66,options='?v='+version+(en?'&en=1':'')
const towerViews={northface:'city',skysite:'city',gates:'arrival',spine:'along',skywalk:'skywalk',lounge:'tower',reception:'arrival',entry:'inside',parvis:'arrival',passage:'crossview',portico:'inside',precinct:'tower',saipa:'street',flyover:'city'}
// Each card has an explicit photo, corresponding walk location and model camera.
const list=[
 [
 ['site','welcome','مستشفى العمود الفقري','Spine Hospital','من الجو','Aerial view','واجهة المستشفى على شارع المحكمة، ودجلة خلف بيوت العطيفية. اختر صورة من الشريط أو ابدأ المشي من الاستقبال.','Al Mahkama Street in front, the Tigris beyond Atifiya. Pick a view below or walk in from reception.'],
 ['eastglazing','eastentry','زجاج المدخل الشرقي','East entrance','خدمات المرضى','Patient services','تحت الواجهة المنحنية، يمتد الزجاج على طابقين إلى يمين باب خدمات المرضى.','Two storeys of glass flank the patient services door below the curved bay.'],
 ['steps','hospitalstep','سلّم الاستقبال','Lobby escalators','الأرضي والأول','G and L1','تبدأ الجولة عند السلّم القريب من الاستقبال. امشِ باتجاه السهم الأخضر، والسلّم يوصلك تلقائياً.','Start beside reception. Walk onto the lane with the green arrow and let the steps carry you.'],
 ['welcome','welcome','صالة الاستقبال','Reception hall','الأرضي','Ground','من الاستقبال تگدر تروح للكافتيريا أو تصعد بالسلّم للحديقة.','Explore the café beside reception or head upstairs to the garden.'],
 ['garden','garden','حديقة الاستشفاء','Healing garden','الطابق الأول','Level 1','اعبر الممر الخشبي واتبع الماء إلى الشلّال، أو خذ استراحة في ظل المظلّة.','Follow the timber walk to the waterfall, or sit in the shade of the pergola.'],
 ['centralcab','centralcab','مصعد الردهة','Central lift','الأرضي','Ground','اقترب من الباب وادخل المصعد، ثم اختر الطابق الأول من لوحة الكابينة.','Enter the lift and choose the first floor on the cabin panel.'],
 ['cabin','cabin','داخل الكابينة','Inside the lift','المصعد B','Lift B','اختر الطابق الأول ثم انتظر حتى يفتح الباب باتجاه الردهة.','Select L01 and wait for the doors to open onto the landing.'],
 ['eastlounge','eastlounge','صالة الانتظار','Waiting lounge','الجناح الشرقي','East wing','تجوّل بين الجلسات، واقترب من أحد المقاعد لتجلس وتشاهد الإطلالة.','Walk around the lounge or sit by the windows to see the street at eye level.'],
 ['fold','southward','واجهة الرقود','Inpatient bay','الواجهة الجنوبية','South façade','تأمّل انحناء الواجهة حول الزجاج من ساحة المستشفى.','Look up at the curve of the façade from the hospital forecourt.'],
 ['room','room','غرفة رقود','Patient room','الطابق الثاني','Level 2','ادخل الغرفة ثم استكشف ممرات الرقود والمصاعد الرئيسية.','Explore the patient rooms, ward corridors and main lift lobby.'],
 ['tea','tea','الكافتيريا','Café','الأرضي','Ground','اختر طاولة قرب النافذة أو توجّه إلى شرفة الكافتيريا.','Choose a table by the window or head for the café balcony.'],
 ['emergency','emergency','الطوارئ','Emergency','المدخل الغربي','West entrance','شاهد وصول الإسعاف تحت مظلّة جناح الطوارئ.','Explore the ambulance approach beneath the emergency wing canopy.'],
 ['manawi','manawi','ضفة دجلة','Tigris waterfront','مناوي باشا','Manawi Pasha','من المقاهي القريبة من الماء إلى الممشى العام، استكشف محيط المستشفى باتجاه النهر.','Follow the riverside cafés and promenade near the hospital.'],
 ['karkhdoor','karkhdoor','مستشفى الكرخ','Al Karkh Hospital','الجوار','Neighbourhood','شاهد علاقة المشروع بمستشفى الكرخ والشارع المقابل. مباني الجوار تقريبية.','See the street opposite Al Karkh Hospital. Surrounding buildings are approximations.']
 ],
 [
 ['northface','gatefront','برج الزمن','Tower of Time','من الجو','Aerial view','من شارع المنصور إلى الساحة، يربط السقف الزجاجي صالات المول بقاعدة البرج. ابدأ المشي من المدخل.','The folded skylight links the galleries to the tower. Start at the plaza entrance on Al Mansour Street.'],
 ['entry','escalator','السلالم المتحرّكة','Escalators','الأتريوم','Atrium','امشِ للأمام على مسار السهم الأخضر، والدرج يوصلك تلقائياً. تگدر تكمل للشرفة بالسلّم الثاني.','Step onto the lane with the green arrow. Ride to level 1 and take the second flight to the balcony.'],
 ['spine','hall','الأتريوم','Atrium','الأرضي','Ground','شاهد اتصال الصالات تحت سقف الزجاج، واتّجه نحو النافورة.','Take the path past the fountain and look up at the galleries under the glass roof.'],
 ['lounge','high14','إطلالة بغداد','Baghdad skyline','البرج','Tower','شاهد أفق المنصور وجامع الرحمن من خلف الزجاج.','Look over Al Mansour and Al Rahman Mosque through the tower windows.'],
 ['skywalk','sky','السقف الزجاجي','Skylight','الممر العلوي','Upper gallery','تأمّل التقاء الهيكل المعدني بالزجاج، وانظر من الجسر إلى الطوابق السفلية.','Follow the glazing and steelwork above the bridge, then look down into the atrium.'],
 ['gates','gatefront','مدخل البرج','Tower entrance','الساحة الشمالية','North plaza','اتبع الدرج إلى الأبواب الزجاجية، ثم أكمل إلى البهو.','Follow the steps and sliding glass doors into the lobby.'],
 ['reception','elevators','استقبال البرج','Tower reception','البهو','Lobby','اقترب من المصعد واختر وجهتك، من السرداب إلى أدوار البرج.','Enter the lift and pick a destination from the basement to the upper floors.'],
 ['passage','glass','تحت الزجاج','Under the glass','الممر','Passage','انتقل على محور الأتريوم باتجاه البرج.','Follow the atrium towards the foot of the tower.'],
 ['parvis','parvis','ساحة البرج','Forecourt','المدخل الشمالي','North entrance','اتبع محور الساحة إلى المظلّة الرئيسية.','Cross the north plaza towards the entrance canopy.'],
 ['skysite','square','الموقع العام','Site plan','المنصور','Al Mansour','شاهد علاقة البرج بجامع الرحمن ومحيط المنصور. مباني الجوار تقريبية.','See the tower in relation to Al Rahman Mosque. Neighbouring buildings are approximations.'],
 ['saipa','square','شوارع المنصور','Al Mansour streets','الجوار','Neighbourhood','شاهد تفاصيل سيارات الأجرة قرب المشروع.','Explore the plaza and the taxis on the surrounding streets.']
 ]
]
const pad=i=>String(i).padStart(2,'0'),keyOf=(a,p)=>a[0]===(p?'northface':'site')?'site':p&&a[0]==='entry'?'steps':a[0]
let project=-1,index=-1,revision=0
document.documentElement.dir=en?'ltr':'rtl';document.documentElement.lang=lang
$('home').href=document.querySelector('.portfolio').href='../?lang='+lang+'#work'
const text=(id,str)=>{const e=$(id);const n=Array.from(e.childNodes).find(n=>n.nodeType===3&&n.textContent.trim());if(n)n.textContent=str}
if(en){
 $('home').querySelector('span').firstChild.textContent='Mohammed Taqi'
 $('home').querySelector('small').textContent='Architecture in Baghdad'
 document.querySelector('nav').setAttribute('aria-label','Project')
 document.querySelector('.portfolio').firstChild.textContent='All projects'
 $('h').textContent='Spine Hospital';$('t').textContent='Tower of Time'
 $('prev').setAttribute('aria-label','Previous');$('next').setAttribute('aria-label','Next')
 $('zoom').querySelector('#viewLarge').textContent='View photo'
 $('strip').setAttribute('aria-label','Project views')
 document.querySelector('.hero').setAttribute('aria-label','Selected view')
 document.querySelector('.credit').textContent='Design by Mohammed Taqi'
 document.querySelector('footer span').textContent='The gallery includes AI-generated architectural views. Walk mode opens the interactive model.'
 $('refs').textContent='References'
}
text('plans',t('المخططات','Plans'));text('model',t('المجسّم 3D','3D model'));text('view',t('كل الصور','All photos'));text('film',t('الفيلم','Film'))
function choose(p,i){
 const rows=list[p],base=p?'../tour/visions/':'../hospital/renders/'
 if(project!==p){
  project=p
  $('h').setAttribute('aria-pressed',String(!p));$('t').setAttribute('aria-pressed',String(!!p))
  $('kicker').textContent=p?t('صور البرج','Tower views'):t('صور المستشفى','Hospital views')
  $('strip').replaceChildren(...rows.map((a,j)=>{
   const item=document.createElement('button'),pic=document.createElement('img')
   pic.alt='';pic.src=base+'thumb/'+a[0]+'.jpg?v=66';pic.decoding='async'
   item.type='button';item.append(pic,document.createTextNode(a[2+Number(en)]))
   item.onclick=()=>choose(p,j)
   return item
  }))
  $('strip').scrollLeft=0
 }
 index=(i+rows.length)%rows.length
 const a=rows[index],[photo,entry]=a,key=keyOf(a,p),title=a[2+Number(en)]
 $('subject').textContent=title;$('caption').textContent=a[6+Number(en)]
 $('position').textContent=a[4+Number(en)];$('district').textContent=p?t('المنصور','Al Mansour'):t('العطيفية','Atifiya')
 $('count').textContent=pad(index+1)+' / '+pad(rows.length)
 document.title=title+' · '+t('محمد تقي','Mohammed Taqi')
 const seq=++revision,src=base+photo+'.jpg?v=66'
 const img=new Image()
 img.id='picture';img.alt=title
 img.onload=()=>{if(revision===seq){$('picture').replaceWith(img);$('zoom').classList.toggle('wide',photo==='site')}}
 img.onerror=()=>{img.onerror=null;img.src=base+'thumb/'+photo+'.jpg?v=66'}
 img.src=src
 const walkAt=id=>'../tour/walk.html'+options+(p?'':'&hospital')+'&lite&via='+photo+'&start='+id+'#'+id
 $('walk').href=walkAt(entry)
 $('walk').querySelector('span').textContent=key==='steps'?t('صعود من الأرضي','Ride up from ground'):key==='centralcab'?t('جرّب المصعد','Try the lift'):key==='cabin'?t('اختر الطابق','Choose a floor'):t('امشِ داخل المبنى','Walk inside')
 $('directions').replaceChildren()
 const extra=(id,label,link)=>{
  const el=document.createElement('a');el.href=link||walkAt(id);el.textContent=label;$('directions').append(el)
 }
 if(key==='steps'){
  extra(p?'malldown':'hospitaldown',t('نزول من الأول','Down from L1'))
  if(p){extra('upperstep',t('صعود من الأول','Up from L1'));extra('upperdown',t('نزول من الثاني','Down from L2'))}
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
 $('viewLarge').textContent=cover?t('افتح المجسّم 3D','Open 3D model'):t('عرض الصورة','View photo')
 $('zoom').querySelector('.enlarge use').setAttribute('href',cover?'#mesh':'#photo')
 $('film').href=prefix+'&look=film#'+(p?'northface':'site/view')
 const drawing=(p?{spine:'ground',skywalk:'second',lounge:'typical',skysite:'site',gates:'front'}:{room:'typical',garden:'first',emergency:'emergency',eastglazing:'front',manawi:'site'})[photo]||'ground'
 $('plans').href='../plans/?lang='+lang+'#'+(p?'tower':'hospital')+'/'+drawing
 $('refs').href=p?'../tour/sources.html':'../hospital/sources.html'
 history.replaceState(null,'','#'+(p?'tower':'hospital')+'/'+key)
 for(const [j,card] of Array.from($('strip').children).entries()){
  card.setAttribute('aria-pressed',String(j===index))
  if(j===index){
   const r=card.getBoundingClientRect(),f=$('strip').getBoundingClientRect()
   if(r.left<f.left||r.right>f.right)$('strip').scrollLeft+=(r.left+r.width*.5)-(f.left+f.width*.5)
  }
 }
}
$('prev').onclick=()=>choose(project,index-1)
$('next').onclick=()=>choose(project,index+1)
function switchTo(p){
 const match=keyOf(list[project][index],project)==='steps'
 choose(p,match?list[p].findIndex(a=>keyOf(a,p)==='steps'):0)
}
$('t').onclick=()=>switchTo(1);$('h').onclick=()=>switchTo(0)
addEventListener('keydown',e=>{
 if(e.altKey||e.metaKey||e.ctrlKey||!['ArrowRight','ArrowLeft'].includes(e.key))return
 e.preventDefault()
 const focus=$('strip').contains(document.activeElement)
 choose(project,index+((e.key==='ArrowLeft')!==en?1:-1))
 if(focus)$('strip').children[index].focus({preventScroll:true})
})
function start(){
 const [which,key]=location.hash.slice(1).split('/')
 const p=+(which==='tower')
 choose(p,Math.max(0,list[p].findIndex(a=>a[0]===key||keyOf(a,p)===key)))
}
addEventListener('hashchange',start)
start()