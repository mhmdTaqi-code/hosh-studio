import {walkURL} from '../tour/spawn.js?v=109'
const $=id=>document.getElementById(id)
const en=new URLSearchParams(location.search).get('lang')==='en',lang=en?'en':'ar',t=(a,b)=>en?b:a
document.documentElement.lang=lang
document.documentElement.dir=en?'ltr':'rtl'
const localized=(s,key)=>!en&&s[key+'Ar']||s[key]||''
const label=s=>localized(s,'label')
const labels={rotate:['تدوير ٩٠ درجة','Rotate 90 degrees'],prev:['الرسم السابق','Previous drawing'],next:['الرسم التالي','Next drawing'],in:['تكبير','Zoom in'],out:['تصغير','Zoom out'],fit:['إظهار الرسم كاملاً','Fit drawing'],expand:['عرض موسّع','Expand drawing'],all:['كل المشاريع','All projects'],home:['محمد تقي · المشاريع','Mohammed Taqi · Projects'],scale:['المقياس المطبوع على اللوحة الأصلية','Printed scale on the original sheet'],paper:['الرسم · انقر للتكبير واسحب للتحريك','Drawing · click to zoom and drag to pan'],groups:['نوع الرسم','Drawing category'],sheets:['الرسومات','Drawings'],projects:['المشروع','Project']}
function name(id,title){$(id).setAttribute('aria-label',title);$(id).title=title}
for(const [k,v] of Object.entries(labels))name(k,t(...v))
name('projectSelect',t(...labels.projects))
$('home').href=$('all').href='../?lang='+lang+'#work'
if(en){
 $('home').querySelector('span').firstChild.textContent='Mohammed Taqi'
 $('home').querySelector('small').textContent='Architecture in Baghdad'
 $('all').querySelector('span').textContent='All projects'
 $('hospital').textContent='Spine Hospital';$('tower').textContent='Tower of Time'
 document.querySelector('h1').textContent='Plans & details'
}
const cats={plan:['المخططات','Plans'],elevation:['الواجهات','Elevations'],section:['المقاطع','Sections'],idea:['الفكرة والإنشاء','Concept & structure'],board:['اللوحات','Boards']}
const cat=s=>({site:'plan',concept:'idea',structure:'idea'}[s.kind]||s.kind)
const projects=new Map()
const art=$('surface'),paper=$('paper'),hands=new Map()
let data,project,selected,sequence=[],tiles=[],serial=0,zoom=1,x=0,y=0,img=null,gesture=null,tapped=0,rotation=0
const pad=n=>String(n).padStart(2,'0')
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(v,hi))
function display(){
 if(!img?.naturalWidth)return
 const w=paper.clientWidth,h=paper.clientHeight,margin=w<660?7:19
 const sideways=rotation%180!==0
 const fit=Math.min((w-2*margin)/(sideways?img.naturalHeight:img.naturalWidth),(h-2*margin)/(sideways?img.naturalWidth:img.naturalHeight))
 if(fit<=0)return
 const iw=img.naturalWidth*fit*zoom,ih=img.naturalHeight*fit*zoom
 const u=Math.max(0,((sideways?ih:iw)-w)/2+margin),v=Math.max(0,((sideways?iw:ih)-h)/2+margin)
 x=clamp(x,-u,u);y=clamp(y,-v,v)
 img.style.width=iw+'px';img.style.height=ih+'px'
 img.style.transform='translate('+((w-iw)/2+x)+'px,'+((h-ih)/2+y)+'px) rotate('+rotation+'deg)'
 paper.classList.toggle('zoom',zoom>1.001)
 $('percent').textContent=Math.round(zoom*100)+'%'
 $('in').disabled=zoom>=10
 $('out').disabled=zoom<=1
}
function reset(){zoom=1;x=y=0;display()}
function magnify(value,atX=0,atY=0){
 const scale=clamp(value,1,10),ratio=scale/zoom
 x=atX+(x-atX)*ratio;y=atY+(y-atY)*ratio
 zoom=scale;display()
}
function offset(e){
 const b=paper.getBoundingClientRect()
 return [e.clientX-b.left-b.width/2,e.clientY-b.top-b.height/2]
}
function span(){
 const [a,b]=hands.values()
 if(!b)return [...a,1]
 return [(a[0]+b[0])/2,(a[1]+b[1])/2,Math.max(1,Math.hypot(b[0]-a[0],b[1]-a[1]))]
}
paper.addEventListener('pointerdown',e=>{
 if(e.button!==0||hands.size>=2)return
 paper.setPointerCapture(e.pointerId)
 hands.set(e.pointerId,offset(e))
 gesture={anchor:span(),start:span(),drag:hands.size>1}
 paper.classList.add('moving')
})
paper.addEventListener('pointermove',e=>{
 if(!hands.has(e.pointerId)||!gesture)return
 hands.set(e.pointerId,offset(e))
 const [cx,cy,d]=span(),[px,py,dist]=gesture.anchor
 if(!gesture.drag&&Math.hypot(cx-gesture.start[0],cy-gesture.start[1])<4)return
 gesture.drag=true
 x+=cx-px;y+=cy-py
 magnify(zoom*d/dist,cx,cy);gesture.anchor=[cx,cy,d]
})
function finish(e){
 if(!hands.has(e.pointerId))return
 if(e.type==='pointerup'&&!gesture.drag){
  const touch=e.pointerType==='touch'
  if(!touch||tapped&&performance.now()-tapped<360){
   magnify(zoom<1.05?2.5:1,...offset(e));tapped=0
  }else tapped=performance.now()
 }
 hands.delete(e.pointerId)
 gesture=hands.size?{anchor:span(),drag:true}:null
 if(!gesture)paper.classList.remove('moving')
}
for(const key of ['pointerup','pointercancel','lostpointercapture'])paper.addEventListener(key,finish)
paper.addEventListener('wheel',e=>{
 e.preventDefault()
 const delta=e.deltaY*(e.deltaMode?16:1)
 magnify(zoom*Math.exp(-clamp(delta,-140,140)*.0027),...offset(e))
},{passive:false})
new ResizeObserver(display).observe(paper)
$('rotate').onclick=()=>{rotation=(rotation+90)%360;reset()}
$('fit').onclick=reset;$('in').onclick=()=>magnify(zoom*1.45);$('out').onclick=()=>magnify(zoom/1.45)
function focusMode(active){
 document.body.classList.toggle('focus',active)
 $('expand').setAttribute('aria-pressed',active)
 $('expand').querySelector('use').setAttribute('href',active?'#exit':'#full')
 name('expand',active?t('رجوع للمخططات','Return to plans'):t(...labels.expand))
 for(const part of document.querySelectorAll('header,#toolbar,aside,.related'))part.inert=active
 display()
}
$('expand').onclick=()=>focusMode(!document.body.classList.contains('focus'))
const camera={
 hospital:{ground:'level-0',first:'level-1',typical:'level-2',emergency:'emergency',radiology:'scan',front:'main',site:'site'},
 tower:{basement:'l0',ground:'l1',first:'l2',second:'l3',typical:'l10',front:'arrival',exploded:'assembly'}}
function connections(){
 const study=projects.get(project).study
 $('three').hidden=$('walk').hidden=!!study
 $('photos').hidden=project==='syntax'
 $('photos').href='../review/?lang='+lang+'#'+project+'/site'
 $('photos').querySelector('span').textContent=study?t('صور المشروع','Project photos'):t('الصور والجولة','Photos & tour')
 if(study){
  $('three').removeAttribute('href')
  $('walk').removeAttribute('href')
  if(project==='nafas'){
   const model='../nafas/model.html?lang='+lang
   const room={ground:'lobby',library:'library',basement:'restaurant',media:'digital',garden:'garden',salon:'salon',panorama:'panorama',plate3:'hotel',plate4:'shops',plate5:'crafts',plate6:'lobby',bridge:'annex',section:'lobby'}[selected.id]
   $('three').hidden=$('walk').hidden=false
   $('three').href=model+'#overview'
   $('three').querySelector('span').textContent=t('المجسّم','3D model')
   $('walk').href=model+(room?'#inside/'+room:'#walk/shade')
   const action=room?t('دخول المبنى','Enter building'):t('ابدأ المشي','Start walk')
   name('walk',action)
   $('walk').querySelector('span').textContent=action
  }
 }else{
  const med=project==='hospital',link=camera[project][selected.id]
  const key=link||(med?'site':'city')
  const flags='?v=109&lite'+(en?'&en=1':'')
  $('three').href=(med?'../hospital/':'../tour/model.html')+flags+'#'+key
  $('walk').href=walkURL(project,en)
  const floor=selected.level||selected.id==='typical'
  $('three').querySelector('span').textContent=floor?t('الطابق 3D','3D floor'):t('المجسّم','3D model')
  name('walk',t('ابدأ المشي من المدخل الرئيسي','Walk from the main entrance'))
  $('walk').querySelector('span').textContent=t('ابدأ المشي','Start walk')
 }
 $('save').href=selected.hiRes||selected.url
 $('save').target=selected.hiRes?'_blank':'_self';$('save').rel='noopener'
 const title=selected.hiRes?t('تحميل اللوحة الأصلية','Full board')+' · '+Math.round(selected.hiResBytes/1e6)+' MB':t('تحميل الرسم','Download')
 name('save',title);$('save').querySelector('span').textContent=title
}
function button(text,fn){
 const node=document.createElement('button')
 node.type='button';node.textContent=text;node.onclick=fn
 return node
}
const titles={hospital:['العطيفية','Atifiya'],tower:['المنصور','Al Mansour']}
function switchProject(p){
 if(project===p)return
 // Studies have a curated opening sheet. Keep floor matching between the walkthroughs.
 if(projects.get(p).study||projects.get(project)?.study)return choose(p)
 const target=data[p].find(a=>a.id===selected?.id)||data[p].find(a=>selected&&cat(a)===cat(selected))
 choose(p,target?.id)
}
function register(p,btn,study){
 projects.set(p,{btn,study})
 btn.dataset.project=p
 btn.onclick=()=>switchProject(p)
 $('projectSelect').add(new Option(btn.textContent,p))
}
$('projectSelect').onchange=e=>switchProject(e.target.value)
function choose(p,id,focus=false){
 const {btn:active,study}=projects.get(p)
 const items=data[p],s=items.find(a=>a.id===id)||items[0]
 const changed=project!==p||!selected||cat(selected)!==cat(s)
 if(project!==p){
  for(const [key,{btn}] of projects)btn.setAttribute('aria-pressed',String(key===p))
  $('projectSelect').value=p
  active.scrollIntoView({block:'nearest',inline:'nearest'})
  for(const el of $('groups').children)el.hidden=!items.some(a=>cat(a)===el.dataset.group)
 }
 project=p;selected=s
 const group=cat(s)
 for(const el of $('groups').children)el.setAttribute('aria-pressed',String(el.dataset.group===group))
 if(changed){
  sequence=items.filter(a=>cat(a)===group)
  const district=study?localized(study,'district')||active.textContent:t(...titles[p])
  $('caption').textContent=district+'  ·  '+t(...cats[group])
  $('count').textContent=pad(sequence.length)
  $('description').textContent=study?[localized(study,'description'),localized(study,'credit')].filter(Boolean).join('\n'):group==='idea'?t(...(p==='hospital'?['يربط ممرّ رئيسي أقسام المستشفى. تفصل الحدائق والردهات الزجاجية بين الكتل وتدخل ضوء النهار إلى وسط المبنى.','A central passage connects the departments. Gardens and glazed halls bring daylight into the building.']:['تبدأ الرحلة من الأروقة والفناء، وتمرّ بالسقف الزجاجي المطوي، وتنتهي بكتلة البرج البلورية.','The colonnade and courtyard lead through a folded glass roof to the crystalline tower.'])):''
  tiles=sequence.map(a=>{
   const btn=button('',()=>choose(p,a.id)),pic=new Image(),text=document.createElement('span')
   pic.alt='';pic.src=a.thumb||a.url;pic.decoding='async';text.textContent=label(a)
   btn.append(pic,text)
   if(a.level){const b=document.createElement('bdi');b.dir='ltr';b.textContent=a.level;btn.append(b)}
   return btn
  })
  $('sheets').replaceChildren(...tiles)
 }
 const j=sequence.indexOf(s)
 tiles.forEach((el,i)=>el.setAttribute('aria-current',String(i===j)))
 tiles[j].scrollIntoView({block:'nearest',inline:'nearest'})
 $('groups').querySelector('[aria-pressed=true]').scrollIntoView({block:'nearest',inline:'nearest'})
 if(focus&&!document.body.classList.contains('focus'))tiles[j].focus({preventScroll:true})
 const title=label(s)
 $('name').textContent=title;$('scale').textContent=s.scale||''
 $('number').textContent=p.charAt(0).toUpperCase()+'–'+pad(items.indexOf(s)+1)
 $('page').textContent=pad(j+1)+' / '+pad(sequence.length)
 for(const b of ['prev','next'])$(b).disabled=sequence.length===1
 document.title=title+' · '+active.textContent+' · '+t('محمد تقي','Mohammed Taqi')
 connections()
 history.replaceState(null,'','#'+p+'/'+s.id)
 const turn=++serial,newImg=new Image()
 art.replaceChildren();rotation=0;img=null;hands.clear();gesture=null;tapped=0
 paper.classList.remove('moving','zoom')
 $('error').hidden=true
 newImg.alt=title;newImg.draggable=false;newImg.decoding='async'
 newImg.onload=async()=>{
  if(turn!==serial)return
  // Keep the loading indicator until the high-resolution board can be painted.
  try{await newImg.decode()}catch{}
  if(turn===serial){art.replaceChildren(newImg);img=newImg;reset()}
 }
 newImg.onerror=()=>{if(turn===serial){$('error').textContent=t('تعذّر فتح الرسم. جرّب إعادة تحميل الصفحة.','Drawing unavailable. Reload the page to retry.');$('error').hidden=false}}
 newImg.src=s.url
}
function move(d,focus=false){
 if(!sequence.length||sequence.length===1)return
 choose(project,sequence[(sequence.indexOf(selected)+d+sequence.length)%sequence.length].id,focus)
}
$('next').onclick=()=>move(1);$('prev').onclick=()=>move(-1)
window.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey||!selected||e.target===$('projectSelect'))return
 if(e.key==='Escape')return focusMode(false)
 if(['ArrowLeft','ArrowRight'].includes(e.key)){
  e.preventDefault()
  move((e.key==='ArrowRight')===en?1:-1,$('sheets').contains(document.activeElement))
 }
 if(e.key==='+'||e.key==='=')magnify(zoom*1.45)
 if(e.key==='-')magnify(zoom/1.45)
 if(e.key==='0')reset()
})
function start(){
 const [p,id]=location.hash.slice(1).split('/')
 choose(projects.has(p)?p:'hospital',id)
}
try{
 const load=path=>fetch(path).then(r=>r.json())
 const [drawings,content,studies]=await Promise.all([load('../plans.json?v=72'),load('../content.json?v=66'),load('../studies.json?v=95').catch(()=>({}))])
 data=drawings
 for(const p of ['hospital','tower']){
  const details=content.projects.find(r=>r.id==='seed-'+p)
  const ideas=(details?.concept||[]).map((s,i)=>({...s,id:'concept-'+i,kind:'concept'}))
  data[p].splice(data[p].findIndex(a=>a.kind==='structure'),0,...ideas)
  register(p,$(p))
 }
 for(const [p,study] of Object.entries(studies)){
  if(projects.has(p)||!Array.isArray(study?.plans))continue
  const sheets=study.plans.filter(s=>s?.url&&s.id&&Object.hasOwn(cats,cat(s)))
  if(!sheets.length)continue
  data[p]=sheets
  const btn=button(localized(study,'title')||p,null)
  btn.id=p
  $('projects').insertBefore(btn,$('projectSelect'))
  register(p,btn,study)
 }
 for(const [key,pair] of Object.entries(cats)){
  const b=button(t(...pair),()=>choose(project,data[project].find(a=>cat(a)===key)?.id))
  if(key==='idea'){
   b.setAttribute('aria-label',b.textContent)
   const suffix=document.createElement('span')
   const short=t('الفكرة','Concept')
   suffix.textContent=b.textContent.slice(short.length)
   b.replaceChildren(short,suffix)
  }
  b.dataset.group=key;$('groups').append(b)
 }
 start()
 addEventListener('hashchange',start)
}catch(error){
 console.error(error)
 $('error').textContent=t('تعذّر فتح فهرس المخططات. أعد تحميل الصفحة.','Unable to open the drawing index. Reload the page.')
 $('error').hidden=false
}
