const $=id=>document.getElementById(id)
const query=new URLSearchParams(location.search)
let en=query.has('en'),active='',tag=0
const t=(ar,eng)=>en?eng:ar
const data=await fetch('sides.json',{cache:'no-store'}).then(r=>r.json())
const {shots,lines,dome,tower,mosque}=data
const levels=Object.keys(shots).filter(s=>/^v\d+$/.test(s)).sort((a,b)=>shots[a].z-shots[b].z)
const stills=['lounge','almamoun','broadcast','tvdetail','high','tvside','tvlow','switch'].filter(s=>s in shots)
const text=(k,ar,eng)=>$(k).textContent=t(ar,eng)
const url=x=>'vista.html?v=60'+(en?'&en=1':'')+'#'+x
const clean=q=>q&&q.match(/^[a-z0-9-]+$/)?q:'lounge'
function ready(){
 document.documentElement.lang=en?'en':'ar'
 document.documentElement.dir=en?'ltr':'rtl'
 text('lang','EN','عربي')
 text('project','برج الزمن','The Tower of Time')
 text('caption','بغداد  /  دراسة خطّ النظر','BAGHDAD   /   SIGHTLINE STUDY')
 text('title','برج بغداد من المنصور','Baghdad Tower from Al-Mansour')
 document.title=$('title').textContent+' · '+$('project').textContent
 $('open').querySelector('span').textContent=t('فتح الرندر','Open render')
 $('open').setAttribute('aria-label',t('فتح الرندر بالحجم الكامل','Open full resolution'))
 $('back').querySelector('span').textContent=t('ارجع للجولة','Back to tour')
 $('back').href=url(clean(query.get('from')))
 $('inTour').querySelector('span').textContent=t('داخل الجولة','Open in tour')
 $('choose').setAttribute('aria-label',t('زاوية النظر','Viewpoint'))
 $('base').alt=t('خط النظر من برج الزمن مروراً بقبة جامع الرحمن إلى برج بغداد','Sightline from the new tower past a dome of Al-Rahman Mosque to Baghdad Tower')
 $('screen').setAttribute('aria-label',t('تكبير أو تصغير الصورة','Toggle large image'))
 text('camera','موقع الكاميرا','Camera')
 text('mosque','جامع الرحمن','Al-Rahman')
 text('tower','برج بغداد','Baghdad Tower')
 text('rise','ارتفاع الطابق','Floor level')
 text('pin','الموقع على خرائط گوگل','Site on Google Maps')
 text('osm','بصمة البرج','Tower footprint')
 text('fao','الارتفاع من شركة الفاو','Al-Fao height reference')
 text('photo','صورة جامعة بغداد','University of Baghdad photo')
 text('radio','تفاصيل البرج','Tower details')
 text('disclosure','موضع برج بغداد مأخوذ من مركز بصمته على الخريطة عند 33.30326° شمالاً و44.35426° شرقاً. يبلغ ارتفاعه مع السارية نحو 205 م. اتجاه النظر محسوب من موضع المشروع المقترح على القطعة المحددة. استندت إعادة بناء الواجهات والقباب والرافعات إلى الصور المتاحة، وقد تختلف عن حالتها اليوم.','Baghdad Tower is positioned at the mapped footprint centre, 33.30326° N, 44.35426° E. Its overall height with the mast is about 205 m. Bearings use the proposed position on the selected plot. Façades, domes and crane locations are interpreted from reference photographs and may differ from current conditions.')
 $('choose').replaceChildren(...stills.map(k=>{
  const b=document.createElement('button')
  b.textContent=shots[k].name[+en];b.dataset.key=k;b.onclick=()=>select(k,true)
  return b
 }))
 $('level').max=levels.length-1
 $('level').closest('.elevations').hidden=levels.length<2
}
function map(v){
 const [a,b]=v.xy,[x,y]=tower.xy,[cx,cy]=dome.xy
 const coord=(pt)=>pt.join(' ')
 const line=(q,c,w,dash='')=>'<path d="M'+a+' '+b+'L'+coord(q)+'" stroke="'+c+'" fill="none" stroke-width="'+w+'" stroke-dasharray="'+dash+'"/>'
 const dot=(x,y,c,r)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke="#fffdf8" stroke-width="6"/>'
 $('camera').style.left=Math.max(33,Math.min(57,a/10+7))+'%'
 $('camera').style.top=(b/17.4-1.8)+'%'
 $('path').innerHTML=line(mosque.xy,'#668374',4,'13 12')+line([cx,cy],'#1a5e4c',5)+line([x,y],'white',11)+line([x,y],'#ad622f',5.4)+
 '<circle cx="'+cx+'" cy="'+cy+'" r="37" stroke="#205045" stroke-width="4" fill="#fff7ed77"/>'+
 dot(a,b,'#154d42',19)+dot(x,y,'#914824',18)+dot(cx,cy,'#276055',11)
}
function select(k,update=false){
 if(!shots[k])k='lounge'
 const v=lines[k],item=shots[k],i=++tag
 active=k
 const form=new URL(location.href);form.hash=k
 if(en)form.searchParams.set('en','1');else form.searchParams.delete('en')
 if(update&&location.href!==form.href)history.replaceState({},'',form)
 for(const btn of $('choose').children)btn.setAttribute('aria-pressed',String(btn.dataset.key===k))
 const nearest=levels.reduce((a,b)=>Math.abs(shots[b].z-(item.z??v.eye))<Math.abs(shots[a].z-(item.z??v.eye))?b:a,levels[0])
 $('level').value=levels.indexOf(nearest)
 $('level').setAttribute('aria-valuetext',Number(item.z??v.eye).toFixed(1)+' m')
 $('height').textContent=item.z==null?'—':('+'+Number(item.z).toFixed(1)+' m')
 const proof=item.full?'':t('معاينة  ·  ','Proof  ·  ')
 const label=k==='tvside'?t('كاميرا جوية جانبية','Aerial study'):item.edge?t('من حافة المبنى','Building edge'):item.name[+en]
 $('status').textContent=proof+label
 $('open').href=item.src
 $('inTour').hidden=!item.link;$('inTour').href=url(k)
 const off=Math.abs(v.offset),miss=Math.abs(v.miss),side=k==='tvside'
 const left=v.miss<0
 const deg=off.toFixed(2)+'°'
 text('subtitle',side?'البرج يتحرّك بصرياً إلى جانب القبة':v.limit>124?'القبة تحجب معظم البرج':v.limit>65?'القبة تحجب أسفل البرج':'البرج خلف القبة اليسرى تقريباً',side?'The tower shifts to the side':v.limit>124?'The dome screens most of the tower':v.limit>65?'The dome hides the lower shaft':'The tower lines up with the left dome')
 const sideNote=side?t('هذه كاميرا افتراضية فوق الموقع لفحص فرق المنظور. ','This is an aerial comparison above the site. '):''
 const domeNote=k==='broadcast'||k==='tvdetail'?t('التقريب يغيّر حجم البرج في الصورة ويبقى مكان الكاميرا نفسه. ','The longer lens enlarges the tower from the same position. '):''
 const dist=miss.toFixed(1)
 $('note').textContent=sideNote+domeNote+t('من ارتفاع '+v.eye.toFixed(1)+' م، يمرّ خط النظر إلى برج بغداد على بُعد '+dist+' م '+(left?'يسار':'يمين')+' مركز القبة اليسرى. فرق الاتجاه بينهما '+deg+'، والمسافة إلى مركز الجامع نحو '+Math.round(v.mosque)+' م.','At an eye height of '+v.eye.toFixed(1)+' m, the sightline to Baghdad Tower passes '+dist+' m to the '+(left?'left':'right')+' of the left dome centre. The bearings differ by '+deg+'. The mosque centre is about '+Math.round(v.mosque)+' m away.')
 $('list').innerHTML=[[t('إلى برج بغداد','To Baghdad Tower'),(v.tower/1000).toFixed(2)+' km'],[t('إلى القبة','To the dome'),Math.round(v.dome)+' m'],[t('اتجاه البرج من الشمال','Bearing from north'),v.bearing.toFixed(1)+'°']].map(([a,b])=>'<div><span>'+a+'</span><b>'+b+'</b></div>').join('')
 map(v);section(v);stopMovie()
 let n=new Image()
 const wait=setTimeout(()=>{if(tag===i)$('busy').hidden=false},240)
 n.onload=async()=>{
  await n.decode().catch(()=>{})
  clearTimeout(wait)
  if(tag!==i)return
  $('busy').hidden=true
  $('frame').alt=label
  $('frame').src=item.src
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)$('frame').animate([{opacity:.66},{opacity:1}],{duration:240})
 }
 n.onerror=()=>{clearTimeout(wait);if(tag===i){$('busy').hidden=true;text('status','تعذّر تحميل اللقطة','Image unavailable')}}
 n.src=item.src
}
function zoom(){const large=$('screen').classList.toggle('full')
 $('screen').setAttribute('aria-pressed',String(large))
 document.body.style.overflow=large?'hidden':''
}
$('level').oninput=e=>select(levels[+e.target.value],true)
$('lang').onclick=()=>{en=!en;ready();select(active,true)}
$('screen').onclick=e=>{if(!e.target.closest('a, button'))zoom()}
$('screen').onkeydown=e=>{if(['Enter',' '].includes(e.key)&&!e.target.closest('a, button')){e.preventDefault();zoom()}}
addEventListener('keydown',e=>{if(e.key==='Escape'&&$('screen').classList.contains('full'))zoom()})
addEventListener('hashchange',()=>select(location.hash.slice(1)))
ready();select(location.hash.slice(1)||'lounge')

// Each sample in v.slice intersects the plane of the camera and Baghdad Tower.
function section(v){
 const el=$('transect')
 el.hidden=!v.slice?.length
 if(el.hidden)return
 const blocked=v.limit||0
 const x=55,y=230,f=x+v.tower,eye=y-v.eye
 const s=blocked>0?Math.round(blocked):0,split=y-blocked
 const mass=v.slice,first=mass[0],last=mass.at(-1)
 const pts=mass.map(([i,j])=>(x+i).toFixed(1)+' '+(y-j).toFixed(1))
 const path='M'+(x+first[0])+' '+y+'L'+pts.join(' ')+'L'+(x+last[0])+' '+y+'Z'
 const tv='M-17 0 -11 14 -5 16 -4.4 100 -9.6 109 -9.6 119 -6 123 -1.6 135 -1 205 1 205 1.6 135 6 123 9.6 119 9.6 109 4.4 100 5 16 11 14 17 0Z'
 const grid=[0,50,100,150,200].map(z=>'<path d="M33 '+(y-z)+'H1560" stroke="#bbc4ba" stroke-width="1.4" stroke-dasharray="5 8"/>').join('')
 const storeys=Array.from({length:35},(_,j)=>'<path d="M21 '+(y-30-5*j)+'H48" stroke="#677e73" stroke-width="1.1"/>').join('')
 const gallery=[72,82.38,92.74].map(z=>'<rect x="-8.25" y="'+z+'" width="16.5" height="2.8" fill="#2a5549"/>').join('')
 const contact=v.contact?.[0]||v.dome
 const cl=blocked>0?'M'+x+' '+eye+'L'+(x+contact)+' '+(y-v.contact[1]):'M'+x+' '+eye+'L'+f+' '+y
 const tail=blocked>0?'<path d="M'+(x+contact)+' '+(y-v.contact[1])+'L'+f+' '+split+'" fill="none" stroke="#a15d34" stroke-dasharray="10 7" stroke-width="3"/>':''
 const ring=(cx,cy,r,fill)=>'<circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" stroke="#fffdf6" stroke-width="3" fill="'+fill+'"/>'
 $('ray').innerHTML=grid+'<path d="M'+x+' '+eye+'L'+f+' '+(y-205)+'V'+split+'Z" fill="#c0d1bc" opacity=".68"/>'+
 '<path d="M20 230V193L27 127L21 29L52 19L44 129L54 194L57 230Z" fill="#b2bfaf" stroke="#526d61" stroke-width="2"/>'+storeys+
 '<path d="'+path+'" fill="#496c61" stroke="#37564c" stroke-width="1.5" stroke-linejoin="round"/>'+
 '<g transform="translate('+f+' '+y+') scale(1 -1)"><path d="'+tv+'" fill="#224e44" stroke="#224e44" stroke-width="1.5"/>'+gallery+
 (s?'<path d="M0 0V'+blocked+'" stroke="#a15d34" stroke-width="13" stroke-dasharray="5 4"/>':'')+'</g>'+
 '<path d="M0 230H1600" stroke="#59796d" stroke-width="2.5"/>'+
 '<path d="M'+x+' '+eye+'L'+f+' '+(y-205)+' '+cl+'" fill="none" stroke="#245749" stroke-width="3" stroke-linecap="round"/>'+tail+
 ring(x,eye,10,'#144c3c')+ring(f,y-205,6,'#144c3c')+(s?ring(f,split,7,'#a15d34')+ring(x+contact,y-v.contact[1],6,'#a15d34'):'')
 text('sectionTitle','مقطع خطّ النظر','The view in section')
 text('sectionScale','المسافات والارتفاعات بنفس المقياس','Equal vertical and horizontal scale')
 text('axisLeft','الكاميرا','Camera')
 text('axisMid','الجامع','Mosque')
 text('axisRight','برج بغداد','Baghdad Tower')
 text('seen','مجال الرؤية','Clear of the mosque')
 text('unseen','أسفل البرج المحجوب','Lower shaft behind the mosque')
 $('unseen').hidden=!s
 const label=s?t('يحجب جسم الجامع أول '+s+' م تقريباً من محور البرج. ','The mosque screens roughly the lowest '+s+' m of the tower axis. '):t('يمرّ خط النظر إلى قاعدة البرج فوق جسم الجامع. ','The sightline to the base clears the mosque. ')
 $('finding').textContent=label+t('حُسب الحجب من مقطع مجسّم الجامع فقط. قد تحجب المباني والأشجار والرافعات أجزاء إضافية.','This section uses the modelled mosque alone. Buildings, trees and cranes can screen other parts of the tower.')
 $('ray').setAttribute('aria-label',$('finding').textContent)
}
function stopMovie(){
 const movie=$('lens')
 movie.pause();movie.hidden=true
 $('playZoom').setAttribute('aria-pressed','false')
 $('playZoom').querySelector('span').textContent=t('شاهد التقريب','Play lens move')
 $('playZoom').hidden=!data.film||!['lounge','almamoun','broadcast','tvdetail'].includes(active)
 $('status').hidden=false;$('inTour').hidden=!shots[active]?.link
}
function playMovie(){
 const movie=$('lens')
 if(!movie.hidden){stopMovie();return}
 if(!data.film)return
 if(!movie.getAttribute('src'))movie.src=data.film
 movie.currentTime=0;movie.hidden=false
 $('playZoom').setAttribute('aria-pressed','true')
 $('playZoom').querySelector('span').textContent=t('ارجع للّقطة','Back to still')
 $('inTour').hidden=true;$('status').hidden=true
 movie.onended=()=>select('broadcast',true)
 movie.play().catch(()=>stopMovie())
}
$('playZoom').onclick=playMovie

