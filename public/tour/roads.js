const $=id=>document.getElementById(id)
const en=document.documentElement.lang==='en',q=new URLSearchParams(location.search),hos=q.has('hospital')
const t=(a,b)=>en?b:a,tx=a=>a[+en],pad=i=>String(i).padStart(2,'0'),clamp=(n,min,max)=>Math.min(Math.max(n,min),max)
const attr=(id,a,b)=>{$(id).title=t(a,b);$(id).setAttribute('aria-label',t(a,b))}
const tour=hos?'../hospital/':'./',lang=en?'&en=1':''
document.querySelectorAll('[data-ar]').forEach(x=>x.textContent=x.dataset[en?'en':'ar'])
document.title=t('جسور بغداد وأنفاقها','Baghdad crossings')+' · Mohammed Taqi'
$('lang').textContent=t('EN','عربي')
$('back').href=q.has('src')?tour+'sources.html'+(en?'?en':''):tour+'?'+(en?'en':'')+'#'+(hos?'bratha/view':'passby')
$('method').href='sources.html'+(en?'?en':'')+'#data'
for(const p of [['atlas','خريطة الطرق','Road map'],['prev','الموقع السابق','Previous crossing'],['next','الموقع التالي','Next crossing'],['cross','اختَر التقاطع','Choose a crossing'],['seg','اختَر المسار','Choose a path'],['zoom','تكبير الخريطة','Zoom in'],['reduce','تصغير الخريطة','Zoom out']])attr(...p)
const d=await fetch('routes.json?v=1').then(r=>r.json()).catch(()=>{$('status').textContent=t('تعذّر فتح الخريطة. أعد تحميل الصفحة.','Map unavailable. Reload this page.')})
if(!d)throw Error('Missing map')
const table=d.roads,keys=Object.keys(table),map=$('atlas'),svg=$('streets'),idOf=k=>keys.indexOf(k)+1
let active,segment=0,all=true,scale=1,cx=0,cy=0,lo=0,w=0,h=0
const colors={deck:'#346b5c',tunnel:'#236da4',works:'#a06339'}
const label=s=>({deck:t('جسر أو مجسّر','Bridge'),tunnel:t('نفق','Tunnel'),works:t('قيد الإنشاء بالبيانات','Mapped construction')})[s]
const types=r=>[...new Set(r.routes.map(a=>a.type))].map(label).join('  ·  ')
const roadsPath=(d,ink,size,setting='')=>'<path fill="none" stroke="'+ink+'" stroke-width="'+size+'" d="'+d+'" '+setting+'/>'
const lineFor=route=>'M'+route.line.map(p=>p.slice(0,2).join(',')).join(' ')
const big=(D,size)=>roadsPath(D,'#fffdf6',size)+roadsPath(D,'#c9c0b1',.92)
const bg='<path fill="#abcac6" fill-rule="evenodd" d="'+d.river+'"/>'+roadsPath(d.lanes,'#f7f4ee',6.1)+big(d.side,11.8)+big(d.major,16)
$('base').innerHTML=bg
const position=(el,x,y,pad)=>{el.hidden=(x<-pad||x>w+pad||y<-pad||y>h+pad);if(!el.hidden){el.style.left=x+'px';el.style.top=y+'px'}}
const pins=new Map(),land=[]
const options=$('cross')
for(const k of keys){
 const r=table[k],name=tx(r.name),num=pad(idOf(k)),btn=document.createElement('button')
 options.add(new Option(num+'   ·   '+name,k))
 btn.className=r.routes[0].type;btn.innerHTML=num+'<span>'+name+'</span>';btn.setAttribute('aria-label',name)
 btn.onclick=()=>select(k,true)
 $('markers').append(btn);pins.set(k,btn)
}
;[[t('برج الزمن','Tower of Time'),'./?v=15'+lang+'#skysite'],[t('المستشفى','Hospital'),'../hospital/?v=23'+lang+'#site/view'],[t('برج بغداد','Baghdad Tower'),'./?v=15'+lang+'#almamoun'],[t('جامع الرحمن','Al-Rahman'),'./?v=15'+lang+'#focal']].forEach(([name,href],i)=>{
 const el=document.createElement('a');el.textContent=name;el.href=href
 $('sites').append(el);land.push(el)
})
const widthSteps=[10,20,50,100,200,250,500,1000,2000,3000,5000]
function draw(){
 const L=cx-w/scale/2,T=cy-h/scale/2
 svg.setAttribute('viewBox',[L,T,w/scale,h/scale].join(' '))
 for(const [k,btn]of pins){
   const [x,y]=table[k].centre
   btn.style.visibility=(!all&&k===active)?'hidden':''
   position(btn,(x-L)*scale,(y-T)*scale,11)
 }
 for(let i=0;i<land.length;i++){
   const [x,y]=d.marks[i]
   position(land[i],(x-L)*scale,(y-T)*scale,14)
   land[i].classList.toggle('hide',scale<.25&&i>=2||scale<.057)
 }
 let length=widthSteps.find(n=>n*scale>=48)||5000
 $('bar').style.width=(scale*length)+'px';$('length').textContent=length>=1000?length/1000+' km':length+' m'
 $('zoom').disabled=scale>=5;$('reduce').disabled=scale<=lo
 $('focus').textContent=all?t('قرّب للموقع','Zoom to crossing'):t('كل المواقع','All locations')
}
function fit(){
 w=map.clientWidth;h=map.clientHeight
 lo=Math.min(w/6940,h/10140)
 if(all){scale=lo;cx=603;cy=-940}
 else{
  const [a,b,c,d]=table[active].box
  cx=(a+c)/2;cy=(b+d)/2
  scale=Math.min(3.5,(w-76)/Math.max(40,c-a),(h-99)/Math.max(40,d-b))
 }
 draw()
}
function enlarge(ratio,x=w/2,y=h/2){
 const v=clamp(scale*ratio,lo,5)
 if(v<=lo){all=true;fit();return}
 cx+=(x-w/2)*(1/scale-1/v);cy+=(y-h/2)*(1/scale-1/v)
 scale=v;all=false;draw()
}
$('focus').onclick=()=>{all=!all;fit()}
$('zoom').onclick=()=>enlarge(1.56)
$('reduce').onclick=()=>enlarge(1/1.56)
const drag=new Map()
map.onpointerdown=e=>{
 if(e.target.closest('button,a,nav')||e.button!==0)return
 map.setPointerCapture(e.pointerId)
 drag.set(e.pointerId,[e.clientX,e.clientY]);map.classList.add('grabbing')
}
map.onpointermove=e=>{
 const p=drag.get(e.pointerId);if(!p)return
 const point=[e.clientX,e.clientY];drag.set(e.pointerId,point)
 if(drag.size===1){
  cx=clamp(cx+(p[0]-point[0])/scale,-3700,4700);cy=clamp(cy+(p[1]-point[1])/scale,-6140,4100)
  all=false;draw()
 }else if(drag.size===2){
  const [x,y]=[...drag.entries()].find(([id])=>id!==e.pointerId)[1],r=map.getBoundingClientRect()
  enlarge(Math.hypot(x-point[0],y-point[1])/Math.max(2,Math.hypot(x-p[0],y-p[1])),(point[0]+x)/2-r.x,(point[1]+y)/2-r.y)
 }
}
map.onlostpointercapture=map.onpointerup=map.onpointercancel=e=>{drag.delete(e.pointerId);if(!drag.size)map.classList.remove('grabbing')}
map.addEventListener('wheel',e=>{e.preventDefault();const rect=map.getBoundingClientRect();enlarge(Math.exp(-e.deltaY*.00166),e.clientX-rect.x,e.clientY-rect.y)},{passive:false})

const sampleLabels=[
 ['مجسّر النسور','Nisour deck'],['تفرّع يافا','Yafa ramp'],['٠٥  ·  بيروت إلى يافا','05  ·  Beirut to Yafa'],['٠٤  ·  يافا إلى بيروت','04  ·  Yafa to Beirut'],['٠٣  ·  يافا إلى النسور','03  ·  Yafa to Nisour'],['٠٢  ·  الأردن إلى دمشق','02  ·  Jordan to Damascus'],['٠١  ·  الأردن إلى القادسية','01  ·  Jordan to Qadisiyah']]
const photos={
 nisour:['passby','flyover','beiruttube','westbeirut','easternportal','underthebridge','highspan'],
 bratha:['bratha','pass'],sarafiya:['rail','overpass','overpass']
}
function profile(){
 const k=active,r=table[k],s=r.routes[segment],colour=colors[s.type]
 const flat=s.line.map(p=>p[2]),hi=Math.max(1,...flat),low=Math.min(-1,...flat),len=s.len
 const y=v=>+(67-((v-low)/(hi-low))*49).toFixed(2)
 const path='M'+flat.map((v,i)=>[(i*287/(flat.length-1)+43).toFixed(1),y(v)].join(',')).join(' ')
 const extreme=Math.max(...flat)>Math.abs(Math.min(...flat))?Math.max(...flat):Math.min(...flat)
 const dist=v=>(v>0?'+':'')+v.toFixed(1)+' m'
 $('diagram').innerHTML='<path stroke="#ccc7bd" stroke-dasharray="3 4" d="M43 '+y(0)+'H330"/>'+
  '<path fill="'+colour+'" opacity=".13" d="'+path+'V'+y(0)+'H43Z"/>'+roadsPath(path,colour,2.6)+
  '<text x="1" y="'+(y(0)+4)+'">0</text><text x="1" y="'+(y(extreme)+2)+'">'+dist(extreme)+'</text>'+
  '<text x="43" y="91">0 m</text><text x="330" y="91" text-anchor="end">≈ '+len+' m</text>'
 $('diagram').setAttribute('aria-label',t('منسوب المسار التقديري','Estimated road height')+' '+dist(extreme)+', '+len+' m')
 $('refs').replaceChildren()
 for(const i of s.ways){
  const a=document.createElement('a')
  a.href='https://www.openstreetmap.org/way/'+i
  a.target='_blank';a.rel='noopener';a.dir='ltr'
  a.title=t('افتح مسار الخريطة','Open map way');a.textContent='OSM '+i+' ↗'
  $('refs').append(a)
 }
 $('explain').textContent=s.type==='works'?t('هذا المسار موسوم قيد الإنشاء في نسخة الخريطة، وقد تكون الأعمال تقدّمت.','Shown as under construction in the source extract. Progress may have changed.'):t('الطول والمنسوب من الموديل، ويشملان المقتربات المرسومة. الصفر يمثّل مستوى الشارع.','Model estimates include the approaches shown. Zero represents street level.')
 if(k==='nisour'&&[2,3].includes(segment))$('explain').textContent=t('طول النفق المنشور '+(segment===2?'٥٤٠':'٣٩٥')+' م. الرسم يوضّح المسار في الموديل مع المقتربات التقديرية.','Published tunnel length '+(segment===2?'540':'395')+' m. The chart follows the model, including estimated approaches.')
 if(!$('project').firstChild)$('project').innerHTML=Object.values(table).flatMap(obj=>obj.routes.map(a=>roadsPath(lineFor(a),colors[a.type],Math.max(a.w,8),'opacity=".78"'))).join('')
 $('chosen').innerHTML=roadsPath(lineFor(s),'#fffdf9',s.w+6)+roadsPath(lineFor(s),colour,s.w+1.5)+
 [s.line[0],s.line.at(-1)].map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="6" fill="#b46532" stroke="white" stroke-width="1.5"/>').join('')
 $('locate').href='https://www.openstreetmap.org/way/'+(k==='nisour'&&segment===0?1151183122:s.ways[0])
 const pic=photos[k]?.[segment]
 $('plate').hidden=!pic
 if(pic){
   const local=k==='nisour'
   $('image').src=local?(['passby','flyover','beiruttube'].includes(pic)?'visions/':'renders/')+pic+'.jpg':'../hospital/renders/'+pic+'.jpg'
   $('scene').href=local?'./?v=15'+lang+'#'+pic:'../hospital/?v=23'+lang+'#'+pic+'/view'
 }
 const target=k==='nisour'?['nisour','fork','tube5entry','tube4entry','tube3entry','tube2entry','tube1entry'][segment]:'rd-'+k
 $('model').href='model.html?v=34&lite&roads='+k+'&segment='+segment+lang+(hos?'&hospital':'')+'#'+target
}
function remember(){
 const hash='#'+active+(segment?'/'+segment:'')
 $('lang').href='?'+(en?'':'en=1')+(hos?'&hospital':'')+(q.has('src')?'&src':'')+hash
 if(location.hash!==hash)history.replaceState(null,'',hash)
}
function select(k,focus=false,i=0){
 active=k;segment=clamp(Math.floor(Number(i)||0),0,table[k].routes.length-1)
 const r=table[k]
 options.value=k
 for(const [id,btn] of pins)btn.setAttribute('aria-pressed',id===k?'true':'false')
 $('title').textContent=tx(r.name);$('count').textContent=pad(idOf(k))+' / '+keys.length
 $('type').textContent=types(r)
 $('segments').textContent=r.routes.length>1?t('المسارات '+r.routes.length,r.routes.length+' paths'):''
 const points=r.centre
 const distances=d.marks.slice(0,2).map(p=>Math.hypot(points[0]-p[0],points[1]-p[1]))
 const closest=distances[0]<distances[1]?0:1
 const who=closest?t('موقع المستشفى','hospital site'):t('موقع البرج','tower site')
 const km=(distances[closest]/1000).toFixed(1)
 $('routeinfo').textContent=t('يبعد قرابة '+km+' كم بخط مستقيم عن '+who+'.','About '+km+' km in a straight line from the '+who+'.')
 const sel=$('seg');sel.replaceChildren()
 r.routes.forEach((s,i)=>sel.add(new Option(k==='nisour'?tx(sampleLabels[i]):pad(i+1)+'   ·   '+label(s.type)+'   /   '+s.id,i)))
 sel.value=String(segment)
 profile();remember()
 $('inside').scrollTop=0
 if(focus)all=false
 fit()
}
$('seg').onchange=e=>{segment=Number(e.target.value);profile();remember();if(all){all=false;fit()}}
options.onchange=()=>select(options.value,true)
const step=n=>select(keys[(keys.indexOf(active)+keys.length+n)%keys.length],!all)
$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1)
function goToHash(){
 const [k,i]=location.hash.slice(1).split('/')
 const known=keys.includes(k)
 select(known?k:hos?'bratha':'nisour',known||matchMedia('(max-width:720px)').matches,i)
}
goToHash()
addEventListener('hashchange',goToHash)
new ResizeObserver(fit).observe(map)
$('status').hidden=true

