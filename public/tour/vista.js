const $=s=>document.querySelector(s), element=id=>document.getElementById(id)
const viewer=$('#viewer'), stage=$('#stage'), still=$('#still'), jump=$('#travel'), film=$('#feature'), drawer=$('#drawer'), sky=$('#sky'), sphere=$('#sphere'), thumbs=$('#thumbs'), pins=$('#spots')
const F=await fetch('library.json',{cache:'no-store'}).then(r=>r.json()), {views:V,chapters,travel}=F
const params=new URLSearchParams(location.search)
let en=params.has('en')||params.get('lang')==='en', focused='',chapter='windows',marker=true,mode='photo',serial=0,draft='windows',sphereNav=null,spinController=null,toastTimer,zoom=1,zx=0,zy=0,zDrag=null,nextKey='',waiting
const t=(a,b)=>en?b:a,txt=pair=>pair?.[en?1:0]||'',pt=id=>V[id],group=id=>chapters.find(c=>c.id===id),reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
const svg=n=>'<svg aria-hidden="true"><use href="#i-'+n+'"/></svg>'
const format=n=>String(n).padStart(2,'0')
const fmt=z=>z==null?'':(z>0?'+':'')+z.toFixed(2)+' m'
const elev=u=>fmt(u.z)||'M. TAQI  /  2026'
const ref=u=>u.type==='reference'||u.type==='level'
const indexed=u=>u.related||u.id
const frame=u=>u?group(u.group).items.indexOf(indexed(u)):-1
const icon=(id,title,show=false)=>{const el=element(id);el.setAttribute('aria-label',title);el.title=title;if(show&&el.querySelector('span'))el.querySelector('span').textContent=title}
function toast(s,ms=2400){clearTimeout(toastTimer);$('#status').textContent=s;toastTimer=setTimeout(()=>$('#status').textContent='',ms)}
function wait(on){clearTimeout(waiting);if(on)waiting=setTimeout(()=>$('#loader').hidden=false,320);else $('#loader').hidden=true}
function titles(){
 document.documentElement.lang=en?'en':'ar';document.documentElement.dir=en?'ltr':'rtl'
 $('#name').textContent=t('برج الزمن','Tower of Time')
 $('#brand small').textContent=t('تصميم محمد تقي','Designed by Mohammed Taqi')
 $('#lang').textContent=t('EN','عربي')
 icon('catalog',t('كل المشاهد','All scenes'),true);icon('clear',t('إخفاء الواجهة','Hide interface'));icon('restore',t('إظهار الواجهة','Show interface'));icon('full',t('ملء الشاشة','Fullscreen'))
 icon('atlas',t('خريطة الإطلالة','View on map'),true)
 icon('pins',t('علامات التنقّل','Markers'),true);icon('zoom',t('تكبير الرندر','Zoom image'),true)
 icon('spin',t('نظرة ٣٦٠°','360° panorama'));icon('next',t('التالي','Next'));icon('prev',t('السابق','Previous'))
 icon('stop',t('عودة للجولة','Back to tour'),true)
 icon('model',t('النموذج ثلاثي الأبعاد','3D model'),true);icon('about',t('عن المشروع والمصادر','About & credits'))
 $('.head span').textContent=t('اختَر المشهد','Choose a scene');$('.credit').textContent=t('عن النموذج والمصادر ↗','Model details & credits ↗')
 $('#orbits span').textContent=t('رجوع','Back');$('#orbits [data-do=in]').title=t('تقريب','Zoom in');$('#orbits [data-do=out]').title=t('إبعاد','Zoom out')
 $('#watch').textContent=F.film?t('شاهد الفيلم','Play film'):t('استكشف المشاهد','Browse scenes')
 $('#movie .circle').innerHTML=svg(F.film?'play':'all')
 $('#drawer [data-do=dismiss]').title=t('إغلاق','Close')
 if(focused)caption()
}
function catalogue(id){
 draft=id
 $('#chapters').innerHTML=chapters.map(c=>'<button data-browse="'+c.id+'" class="'+(id===c.id?'active':'')+'">'+txt(c.name)+'</button>').join('')
 $('#contents').innerHTML=group(id).items.map((k,j)=>{
  const u=V[k],photo=u.type==='level'?'<bdi class="plan" dir="ltr">'+fmt(u.z)+'</bdi>':'<img src="'+u.thumb+'" alt="" loading="lazy">'
  return '<button data-go="'+withBearing(k)+'" class="'+(indexed(V[focused])===k?'active':'')+'">'+photo+'<span>'+txt(u.name)+'<small>'+txt(u.label)+'</small></span><span class="listIndex" dir="ltr">'+format(j+1)+'</span></button>'
 }).join('')
 $('#contents').scrollTop=0
 if(id===chapter)$('#contents .active')?.scrollIntoView({block:'nearest'})
}
const directionText={l:['المخطط','Plan'],w:['غرب','West'],v:['جنوب','South'],n:['شمال','North'],e:['شرق','East']}
function compass(u){
 const nav=$('#aspects'), links=u.directions||[],home=indexed(u)
 nav.hidden=!links.length
 if(nav.hidden){nav.replaceChildren();return}
 nav.setAttribute('aria-label',t('جهة الإطلالة','View direction'))
 nav.innerHTML=[home,...links].map(k=>{
  const obj=V[k],name=txt(directionText[k[0]]),title=name+'  ·  '+txt(obj.name)
  return '<button data-go="'+k+'" title="'+title+'" aria-label="'+title+'" aria-pressed="'+(k===focused)+'">'+(k===home?svg('map'):'')+name+'</button>'
 }).join('')
}
function withBearing(k){
 const u=V[nextKey]||V[focused]
 if(!u||u.type!=='levelview'||!V[k]||V[k].type!=='level')return k
 const same=u.id[0]+k.slice(1)
 return V[same]?same:k
}
function caption(){
 const u=V[focused];chapter=u.group
 const items=group(chapter).items,idx=frame(u)
 document.title=txt(u.name)+'  ·  '+$('#name').textContent
 $('#tabs').innerHTML=chapters.filter(c=>c.id!=='design').map(c=>'<button class="'+(c.id===chapter?'active':'')+'" data-group="'+c.id+'">'+txt(c.name)+'</button>').join('')
 const query=new URL(location.href)
 if(en)query.searchParams.set('en','');else{query.searchParams.delete('en');query.searchParams.delete('lang')}
 query.hash=focused;history.replaceState(null,'',query)
 $('#caption h1').textContent=txt(u.name)
 $('#caption .overtitle em').textContent=elev(u)
 const planIndex=u.z==null?null:group('levels')?.items.find(k=>V[k].z===u.z)
 const link=$('#caption .overtitle em')
 link.replaceChildren()
 if(planIndex&&chapter!=='levels'){
  const b=document.createElement('button')
  b.dataset.go=planIndex;b.title=t('مخطط الطابق','Floor plan');b.innerHTML=svg('map')+elev(u);link.append(b)
 }else link.textContent=elev(u)
 compass(u)
 $('#caption .overtitle span').textContent=txt(u.label)
 const bearing=$('#bearing')
 bearing.hidden=!['lounge','rahman','focal','high','almamoun','tvdetail','tvside','tvlow','switch','broadcast','construction'].includes(focused)&&!/^v[0-9]+$/.test(focused)
 bearing.textContent=t('خطّ النظر ↗','Sightline ↗')
 const target=['lounge','rahman','focal','construction'].includes(focused)?'almamoun':focused
 bearing.href='bearing.html?v=61&from='+focused+(en?'&en=1':'')+'#'+target
 $('#description').textContent=txt(u.description)
 $('#ordinal').textContent=format(idx+1);$('#total').textContent=format(items.length)
 $('#spin').hidden=!u.pano
 $('#time').hidden=!u.when
 if(u.when)icon('time',txt(V[u.when].name),true)
 const modelAt=u.type==='level'?u.id:u.type==='levelview'?'l'+u.id.match(/\d+/)?.[0]:
  ['traffic','cabside','bongo'].includes(u.id)?u.id:
  ['saipa','carrun','carsandtown','manstreet'].includes(u.id)?'traffic':
  ['eastgarden','sill','lightwell','skylight'].includes(u.id)?u.id:
  ['lantern','throughroof','bridgebelow','canopy','skyglass','f','sheet'].includes(u.id)?'lightwell':
  ['flyover','linkspan','passby','overdeck'].includes(u.id)?'fork':
  ['westbeirut','beiruttube','easternportal'].includes(u.id)?'beirut':
  ['nisour','highspan'].includes(u.id)?'nisour':u.id==='underthebridge'?'underpass':
  ['almamoun','broadcast','tvlow','tvdetail','tvside','switch'].includes(u.id)?'mamoun':
  ['rahman','construction','mosque','focal','mosqueland','carving','minarets','cranes'].includes(u.id)?'mosque':
  ['low','lane','facades','houses','rowhouses','villarow','alcoves','vista','terrace','rooftop'].includes(u.id)?'street':
  ['baylon','babylon'].includes(u.id)?'babylon':
  ['garden','eyepond','poolside','gardensky','gardenhigh'].includes(u.id)?'court':
  ['r1','down','toe','rampair','rising'].includes(u.id)?'east':['r2','northair','runner','turn','spiral'].includes(u.id)?'north':
  chapter==='basement'?'parking':chapter==='theatre'?'l3':chapter==='coffee'?'l2':chapter==='mall'?'arrival':['salon','dine'].includes(chapter)?'tower':'city'
 $('#model').href='model.html?v=34&from='+u.id+(en?'&en=1':'')+'#'+modelAt
 thumbs.innerHTML=items.map((k,j)=>{
  const m=V[k],ln=txt(m.name)
  return '<button data-go="'+withBearing(k)+'" class="frame '+(m.type==='level'?'level ':'')+(idx===j?'active':'')+'" title="'+ln+'" aria-label="'+ln+'" '+(idx===j?'aria-current="true"':'')+'>'+(m.type==='level'?'<bdi dir="ltr">'+fmt(m.z)+'</bdi>':'<img alt="" src="'+m.thumb+'">')+'</button>'
 }).join('')
 requestAnimationFrame(()=>thumbs.querySelector('.active')?.scrollIntoView({block:'nearest',inline:'center',behavior:reduced()?'instant':'smooth'}))
 hotspots()
}
function hotspots(){
 if(!focused)return
 const u=V[focused]
 pins.hidden=!marker||!u.spots.length
 pins.innerHTML=u.spots.map(([id,x,y,quiet])=>{
  const v=V[id],motion=travel[focused+'_'+id]&&!reduced()
  const lead=id==='almamoun'||id==='broadcast'||(id==='tvdetail'&&focused==='broadcast')?-1:(id==='tvdetail'&&focused==='almamoun')||(id==='focal'&&focused==='tvlow')?1:0
  return '<button data-go="'+id+'" data-x="'+x+'" data-line="'+lead+'" class="spot '+(quiet?'quiet ':'')+(lead?'leader':'')+'" aria-label="'+txt(v.name)+'" style="left:'+x+'%;top:'+y+'%"><span class="tag">'+txt(v.name)+'</span><span class="dot">'+svg(motion?'play':'plus')+'</span></button>'
 }).join('')
 $('#pins').hidden=!u.spots.length
 $('#pins').classList.toggle('off',!marker);$('#pins').setAttribute('aria-pressed',String(marker))
 fit()
}
function fit(){
 const w=viewer.clientWidth,h=viewer.clientHeight
 if(mode==='orbit'){sphereNav?.resize();return}
 viewer.classList.toggle('tall',w<h)
 viewer.classList.toggle('planActive',!!focused&&V[focused].type==='level')
 const ratio=still.naturalWidth?still.naturalWidth/still.naturalHeight:16/9
 const full=focused&&ref(V[focused])
 let wid=w,hei=h,top=.5*h
 if(w<h){
  const allowed=Math.min(h*.561,h-271)
  top=h*.437
  if(full&&h>638){top=h*.45}
  if(full){
   hei=Math.min(w/ratio,Math.max(110,allowed))
  }else{
   const home=V[focused]?.spots.filter(p=>!p[3])||[]
   const spread=home.reduce((a,[,x])=>Math.max(a,.01*Math.abs(x-50)),.24)
   const safe=Math.min(1.65,.407/spread)
   const crop=Math.max(1.06,Math.min(safe,1.5))
   hei=Math.min(w/ratio*crop,Math.max(120,h*.51),Math.max(h-450,153))
   if(h<666)hei=Math.min(w/ratio*1.18,h*.404)
  }
  wid=hei*ratio
 }else{
  const base=Math.min(w,h*ratio),fill=Math.max(w,h*ratio)
  wid=full||fill/base>1.235?base:fill;hei=wid/ratio
  if(full){
   const margin=V[focused].type==='level'?(h>660?196:113):h*.062
   const fit=Math.max(.52,Math.min(.96,(h-margin)/hei))
   wid*=fit;hei*=fit
  }
 }
 if(mode==='magnify'){
  top=h*.5
  const fitWidth=Math.min(w,h*ratio)
  wid=fitWidth*zoom;hei=wid/ratio
  const ax=Math.max(0,(wid-w)*.5),ay=Math.max(0,(hei-h)*.5)
  zx=Math.min(ax,Math.max(-ax,zx));zy=Math.min(ay,Math.max(-ay,zy))
 }else{zx=zy=0}
 stage.style.top=(top+zy)+'px';stage.style.left=(w*.5+zx)+'px'
 stage.style.width=wid+'px';stage.style.height=hei+'px'
 const seen=[],dots=[]
 const avoid=['#caption','#switches','#arrows','.bottom','#toolbar','#tabs','#brand'].map(s=>$(s)?.getBoundingClientRect()).filter(b=>b&&b.width>0&&b.height>0)
 const covered=(x,y,r)=>avoid.some(b=>x>b.left-r&&x<b.right+r&&y>b.top-r&&y<b.bottom+r)
 for(const el of pins.children){
  const direction=Number(el.dataset.line)||0
  const anchor=wid*Number(el.dataset.x)/100
  const y=top-hei/2+hei*parseFloat(el.style.top)/100
  const shift=direction*Math.min(w<680?32:52,Math.max(0,Math.min(anchor,wid-anchor,w*.5+anchor-wid*.5,w*.5-anchor+wid*.5)-27))
  el.style.left=anchor+shift+'px'
  el.style.setProperty('--reach',Math.abs(shift)+'px')
  const x=w/2-wid/2+anchor+shift
  el.hidden=covered(x,y,19)||x<27||x>w-27||y<69||y>h-58||(w<680&&el.classList.contains('quiet'))||dots.some(([a,b])=>Math.abs(x-a)<35&&Math.abs(y-b)<35)
  if(!el.hidden)dots.push([x,y,el])
 }
 for(const [x,y,el]of dots){
  const tag=el.querySelector('.tag');tag.style.transform='';el.classList.remove('soft')
  if(!el.hidden){
   const box=tag.getBoundingClientRect()
   const nudge=(Number(el.dataset.line)||0)*Math.min(40,box.width*.337)
   const delta=nudge+Math.max(0,12-box.x-nudge)-Math.max(0,box.right+nudge-w+12)
   if(delta)tag.style.transform='translateX('+delta+'px)'
   if(!el.classList.contains('quiet')){
    const a=tag.getBoundingClientRect()
    if(covered(a.x+a.width*.5,a.y+a.height*.5,13)||a.top<Math.max(top-hei/2+2,10)||dots.some(([dx,dy,j])=>j!==el&&dx>a.left-20&&dx<a.right+20&&dy>a.top-20&&dy<a.bottom+20)||seen.some(b=>b.left<a.right+4&&b.right>a.left-4&&b.top<a.bottom+5&&b.bottom>a.top-5))el.classList.add('soft')
    else seen.push(a)
   }
  }
 }
}
new ResizeObserver(fit).observe(viewer)
function closeOverlay(){
 spinController?.abort();spinController=null;sphereNav?.dispose();sphereNav=null;sphere.hidden=true;sphere.innerHTML=''
 film.pause();film.hidden=true;$('#timeline').hidden=true;$('#orbits').hidden=true
 jump.pause();jump.getAnimations().forEach(a=>a.cancel());jump.hidden=true
 viewer.classList.remove('immersed','watching','magnified','travel')
 mode='photo';zDrag=null;zoom=1;fit();toast('');wait(false);nextKey=''
}
function loadPic(src){
 const i=new Image();i.src=src
 return i.decode().then(()=>i)
}
async function go(id,instant=false){
 if(!V[id])return
 if(drawer.open)drawer.close()
 if($('#district').open)$('#district').close()
 const before=focused,tag=++serial
 const path=!instant&&!reduced()&&mode==='photo'&&travel[before+'_'+id]
 closeOverlay();nextKey=id
 const u=V[id],pic=loadPic(u.src)
 wait(true)
 try{
  if(path){
   mode='travel';viewer.classList.add('travel');jump.src=path;jump.currentTime=0;jump.playbackRate=1
   const ended=new Promise(resolve=>{jump.onended=resolve;jump.onerror=resolve;jump.onpause=resolve})
   try{await jump.play();if(tag!==serial)return;wait(false);jump.hidden=false;await ended}catch{}
  }
  const image=await pic
  if(tag!==serial)return
  const was=still.getAttribute('src')
  let veil=$('#transition');const incoming=jump.currentSrc&&path&&!jump.hidden
  veil.getAnimations().forEach(a=>a.cancel())
  veil.hidden=true
  if(!instant&&!reduced()&&!incoming&&was){veil.src=was;veil.hidden=false}
  focused=id;nextKey='';still.src=image.src;still.alt=txt(u.name)+' — '+txt(u.label)
  sky.style.backgroundImage='url("'+image.src+'")'
  mode='photo';viewer.classList.remove('travel')
  if(incoming){
   const a=jump.animate([{opacity:1},{opacity:0}],{duration:330,easing:'ease-in-out'})
   a.onfinish=()=>{if(tag===serial)jump.hidden=true}
  }else jump.hidden=true
  caption();fit();wait(false)
  if(!veil.hidden){
   let anim=veil.animate([{opacity:1},{opacity:0}],{duration:480,easing:'ease-in-out',fill:'forwards'})
   anim.onfinish=()=>{veil.hidden=true;anim.cancel()}
  }
 }catch(err){
  if(tag!==serial)return
  wait(false);closeOverlay();toast(t('تعذّر فتح المشهد','Unable to open view'))
 }
}
function step(delta){
 const u=V[nextKey]||V[focused];if(!u)return
 if(u.type==='levelview'){
  const p=u.id[0],seq=group(u.group).items.map(k=>p+k.slice(1)).filter(k=>V[k])
  go(seq[(seq.indexOf(u.id)+delta+seq.length)%seq.length])
  return
 }
 const list=group(u.group).items
 go(list[(frame(u)+delta+list.length)%list.length])
}
function magnify(amount=1.62){
 if(!focused)return
 if(mode==='photo'){mode='magnify';viewer.classList.add('magnified');$('#orbits').hidden=false}
 if(mode!=='magnify')return
 zoom=Math.max(1,Math.min(5,amount))
 fit()
}
let soundOn=false,currentCut=-1
const reels=F.cuts||[]
function soundButton(){
 film.muted=!soundOn
 $('#volstate').setAttribute('href',soundOn?'#i-audio':'#i-mute')
 icon('audio',soundOn?t('كتم الصوت','Mute'):t('سماع أجواء المكان','Hear the surroundings'))
}
function chapterAt(){
 const i=reels.findLastIndex(c=>c.start<=film.currentTime+.012)
 if(i===currentCut)return
 currentCut=i
 const item=reels[i]
 $('#enter').hidden=!item||!V[item.id]
 if(item&&V[item.id]){
  $('#enter span').textContent=t('ادخل المشهد','Open scene')+'  ·  '+txt(V[item.id].name)
  $('#enter i').style.backgroundImage='url("'+V[item.id].thumb+'")'
 }
 Array.from($('#cuts').children).forEach((b,j)=>b.setAttribute('aria-current',i===j?'true':'false'))
 const n=$('#cuts').children[i]
 if(n&&mode==='movie')n.scrollIntoView({block:'nearest',inline:'nearest',behavior:reduced()?'instant':'smooth'})
}
function showfilm(){
 if(!F.film){drawer.showModal();catalogue(chapter);return}
 serial++;closeOverlay();viewer.classList.add('watching');$('#timeline').hidden=false;mode='movie'
 film.hidden=false;film.src=F.film;film.currentTime=0;currentCut=-1;soundButton()
 $('#cuts').innerHTML=reels.map((a,i)=>'<button data-seek="'+i+'"><small dir="ltr">'+clock(a.start)+'</small><span>'+txt(a.name)+'</span></button>').join('')
 icon('pause',t('إيقاف مؤقت','Pause'));$('#progress').setAttribute('aria-label',t('موضع الفيلم','Playback position'))
 $('#cuts').hidden=!reels.length;chapterAt()
 film.play().catch(()=>{if(mode==='movie')toast(t('اضغط تشغيل','Press play'))})
}
const clock=v=>format(Math.floor((v||0)/60))+':'+format(Math.floor((v||0)%60))
film.ontimeupdate=()=>{$('#position').textContent=clock(film.currentTime);$('#progress').value=film.currentTime;chapterAt()}
film.onloadedmetadata=()=>{$('#duration').textContent=clock(film.duration);$('#progress').max=film.duration}
film.onended=()=>{if(mode==='movie')closeOverlay()}
film.onerror=()=>{if(mode==='movie'){closeOverlay();toast(t('تعذّر تشغيل الفيلم','Film unavailable'))}}
film.onplay=()=>{$('#playstate').setAttribute('href','#i-pause');icon('pause',t('إيقاف مؤقت','Pause'))}
film.onpause=()=>{$('#playstate').setAttribute('href','#i-play');icon('pause',t('تشغيل','Play'))}
$('#progress').oninput=e=>film.currentTime=Number(e.target.value)
const panPins={
 'pan-south':[['focal',.494,.537],['almamoun',.4661,.4907],['construction',.5303,.4903,1],['windowtable',.359,.642],['duskseat',.701,.64],['architect',.078,.577],['towercafe',.29,.491,1]],
 'pan-west':[['facades',.5,.604],['street',.642,.541],['rowhouses',.469,.615,1],['mansour',.68,.603,1],['study',.073,.565],['wideview',.277,.576,1],['approach',.691,.662]],
 'pan-hall':[['cascade',.506,.53],['gallery',.42,.443],['cafehall',.493,.435,1],['skyglass',.556,.256],['baluster',.557,.443,1],['arcade',.885,.488],['baylook',.225,.531,1]]
}
async function spin(){
 if(!V[focused]?.pano)return
 const tag=++serial,id=focused
 closeOverlay();wait(true)
 try{
  spinController=new AbortController()
  const signal=spinController.signal
  const {panorama}=await import('./sphere.js?v=7.2')
  const key=V[id].pano.split('/').pop().split('.')[0]
  const points=marker?(panPins[key]||[]).filter(([k])=>V[k]&&k!==id).map(([k,x,y,h])=>[k,x,y,txt(V[k].name),h]):[]
  const nav=await panorama(sphere,V[id].pano,{points,onGo:k=>{closeOverlay();go(k)},signal})
  if(tag!==serial){nav.dispose();return}
  mode='orbit';sphereNav=nav;viewer.classList.add('immersed');sphere.hidden=false
  $('#orbits').hidden=false;wait(false);nav.resize()
  toast(points.length?t('اسحب لتلفّ نظرك  ·  اضغط إحدى العلامات للدخول','Drag to look around  ·  Tap a marker to visit'):t('اسحب لتلفّ نظرك  ·  كبّر بالعجلة أو بإصبعين','Drag to look around  ·  Scroll or pinch to zoom'),2950)
 }catch(e){if(tag!==serial)return;wait(false);toast(t('العرض البانورامي غير متاح بهذا المتصفح','Panorama unavailable in this browser'))}
}
async function mapView(){
 const tag=serial
 try{
  const {atlas}=await import('./atlas.js?v=3')
  await atlas($('#district'),V,focused,en,go,()=>serial===tag)
 }catch{toast(t('تعذّر فتح الخريطة','Map unavailable'))}
}
function toggleFilm(){if(film.paused)film.play().catch(()=>{});else film.pause()}
const actions={
 atlas:mapView,home:()=>go('lounge'),catalog:()=>{drawer.showModal();catalogue(chapter)},lang:()=>{en=!en;titles()},dismiss:()=>drawer.close(),
 clean:()=>{viewer.classList.toggle('clean');if(viewer.classList.contains('clean'))toast(t('اضغط Esc للرجوع','Press Esc to return'),1900)},
 fullscreen:()=>{if(document.fullscreenElement)document.exitFullscreen();else if(viewer.requestFullscreen)viewer.requestFullscreen().catch(()=>window.open(location.href,'_blank','noopener'));else window.open(location.href,'_blank','noopener')},
 pins:()=>{marker=!marker;hotspots()},prev:()=>step(-1),next:()=>step(1),time:()=>go(V[focused]?.when),
 movie:showfilm,audio:()=>{soundOn=!soundOn;soundButton()},enter:()=>{const k=reels[currentCut]?.id;if(V[k])go(k)},stop:closeOverlay,flat:()=>{serial++;closeOverlay()},pause:toggleFilm,spin,
 zoom:()=>magnify(),in:()=>mode==='orbit'?sphereNav.zoom(.84):magnify(zoom*1.312),out:()=>mode==='orbit'?sphereNav.zoom(1.19):magnify(zoom/1.312)
}
document.addEventListener('click',e=>{
 let b=e.target.closest('button');if(b?.disabled)return
 if(b?.hasAttribute('data-seek')){film.currentTime=reels[Number(b.dataset.seek)].start;chapterAt();return}
 if(b?.dataset.go){go(b.dataset.go);return}
 if(b?.dataset.group){
  let g=b.dataset.group
  if(g==='levels'||g==='design'){drawer.showModal();catalogue(g)}else go(group(g).items[0])
  return
 }
 if(b?.dataset.browse){catalogue(b.dataset.browse);return}
 if(b?.dataset.do){actions[b.dataset.do]?.();return}
 if(e.target===film){toggleFilm();return}
 if(e.target===jump&&nextKey){go(nextKey,true);return}
 if(e.target===drawer){let r=drawer.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right)drawer.close();return}
 if(e.target===still&&mode==='photo'){
  if(viewer.classList.contains('clean'))actions.clean()
  else magnify()
 }
})
still.onpointerdown=e=>{
 if(mode!=='magnify')return
 zDrag=[e.pointerId,e.clientX,e.clientY,zx,zy]
 still.setPointerCapture(e.pointerId);still.classList.add('dragging')
}
still.onpointermove=e=>{if(!zDrag||zDrag[0]!==e.pointerId)return;zx=zDrag[3]+e.clientX-zDrag[1];zy=zDrag[4]+e.clientY-zDrag[2];fit()}
still.onpointerup=still.onpointercancel=()=>{zDrag=null;still.classList.remove('dragging')}
still.onwheel=e=>{if(mode==='magnify'){e.preventDefault();magnify(zoom*Math.exp(-e.deltaY*.001))}}
still.onload=fit
window.addEventListener('keydown',e=>{
 if(drawer.open||$('#district').open||(e.target===$('#progress')&&e.key!=='Escape'))return
 if(e.key==='Escape'){
  if(mode!=='photo'||spinController){serial++;closeOverlay()}else viewer.classList.remove('clean')
  return
 }
 if(mode==='movie'){
  if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();toggleFilm()}
  if(e.key==='ArrowRight'||e.key==='ArrowLeft')film.currentTime=Math.max(0,Math.min(film.duration||0,film.currentTime+(e.key==='ArrowRight'?4:-4)))
  if(e.key.toLowerCase()==='m')actions.audio()
  return
 }
 if(mode==='orbit'&&e.key.startsWith('Arrow')){
  e.preventDefault()
  const [x,y]=({ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowUp:[0,1],ArrowDown:[0,-1]})[e.key]||[0,0]
  sphereNav?.pan(x,y);return
 }
 if(mode!=='photo')return
 if(e.key==='ArrowUp'&&chapter==='levels'){e.preventDefault();step(1);return}
 if(e.key==='ArrowDown'&&chapter==='levels'){e.preventDefault();step(-1);return}
 if(e.key==='ArrowRight')step(en?1:-1)
 if(e.key==='ArrowLeft')step(en?-1:1)
 if(e.key.toLowerCase()==='h')actions.clean()
})
window.addEventListener('hashchange',()=>{if(V[location.hash.slice(1)])go(location.hash.slice(1))})
titles()
await go(V[location.hash.slice(1)]?location.hash.slice(1):'lounge',true)
