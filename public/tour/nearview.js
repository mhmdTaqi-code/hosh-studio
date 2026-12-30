import {optics} from './detail.js?v=1'
// The photograph is a fixed viewpoint. It never replaces the user's walking coordinates.
const groups={
 inpatientband:['fold','wards','main','room','site'],
 fold:['inpatientband','wards','carewing','main','gate','site'],
 portico:['roofgarden','garden','south','main','site'],
 south:['portico','roofgarden','main','fold','site'],
 westglass:['roofgarden','garden','south','park','site'],
 spine:['entry','skywalk','passage','galleriacafe'],
 liftentry:['spine','bridgewalk','lounge'],
 lounge:['almamoun','focal','precinct','houses','towercafe','tvdetail'],
 precinct:['almamoun','broadcast','amanah','passby','beiruttube'],
 almamoun:['precinct','tvdetail','focal','lounge','broadcast'],
 garden:['eyepond','northface','skysite','r1'],b1:['aisle','toe','down','r1','rampair'],
 manawi:['chai','river','medicalcity','rail','site'],chai:['manawi','river','medicalcity','rail'],
 river:['manawi','medicalcity','rail','site'],
 welcome:['steps','garden','tea','scan'],steps:['welcome','garden','centralcab'],
 tea:['welcome','main','park','garden'],gate:['main','welcome','emergency','site'],
 carewing:['room','wards','garden','welcome'],room:['carewing','wards','garden','river'],wards:['carewing','room','river','medicalcity'],
 bratha:['overpass','pass','karkh','masjid'],pass:['bratha','overpass','karkh','masjid'],
 karkhdoor:['karkh','karkher','bratha','depot'],karkher:['karkhdoor','karkh','bratha','depot'],
 riverrow:['lanehomes','manawi','mudallal'],
 lanehomes:['riverrow','mudallal','site','manawi'],
 mudallal:['lanehomes','karkher','depot','karkh','site'],
 bustan:['shops','main','gate','site']
}
const books=new Map()
const read=async url=>{const res=await fetch(url,{cache:'no-cache'});if(!res.ok)throw Error(url);return res.json()}
async function library(clinic){
 if(books.has(clinic))return books.get(clinic)
 const base=clinic?'../hospital/':''
 const data=clinic? (await read(base+'guide.json')).shots:(await read('library.json')).views
 const stops=clinic?(await import('../hospital/visits.js?v=37')).default:null
 const book={}
 for(const [k,v]of Object.entries(data)){
  const tiles=clinic?v:v.tiles
  if(!v.src)continue
  book[k]={title:clinic?(stops[k]?.title||[k,k]):v.name,links:groups[k]|| (clinic?v.links?.map(a=>a.tag):v.spots?.map(a=>a[0]))||[],
   tiles:tiles?{...tiles,base:base+tiles.base}:null,
   url:base+v.src+(clinic?'?v='+v.bytes:''),orig:v.modelPlate||null,
   thumb:base+(v.thumb||v.src)+(clinic?'?v='+v.bytes:'')}
 }
 books.set(clinic,book);return book
}
const lim=(n,a,b)=>Math.min(Math.max(a,n),b)
export async function nearbyImage({clinic,key,t,en,menu,box}){
 const title=menu.querySelector('strong')
 const add=(tag,c,parent=box,text='')=>{const node=document.createElement(tag);node.className=c;node.textContent=text;parent.append(node);return node}
 const a=new AbortController()
 const on=(node,k,f,settings={})=>node.addEventListener(k,f,{signal:a.signal,...settings})
 const inner=add('div','photo-view')
 inner.dir='ltr'
 const plane=add('div','photo-frame',inner),img=add('img','photo-base',plane)
 img.draggable=false
 const update=optics(img)
 const notice=add('span','photo-load',inner,t('لحظة…','Loading…'))
 const nav=add('div','photo-actions'),out=add('output','photo-zoom',nav,'100%')
 out.dir='ltr'
 const button=(name,s,handler,parent=nav)=>{
  const item=add('button','',parent,s)
  item.type='button';item.setAttribute('aria-label',name);item.title=name;item.onclick=handler
  return item
 }
 const minus=button(t('تصغير','Zoom out'),'−',()=>zoomAt(scale/1.44))
 const plus=button(t('تكبير','Zoom in'),'+',()=>zoomAt(scale*1.44))
 const home=button(t('عرض كامل','Fit image'),'⤢',()=>reset())
 const compare=button(t('تبديل بين الموديل والتصوّر','Switch between model and study'),'',()=>select(current,!original))
 const caption=add('small','',nav)
 const list=add('nav','photo-choices')
 list.setAttribute('aria-label',t('زوايا قريبة','Views nearby'))
 const resume=button(t('كمّل المشي','Resume walk'),t('كمّل المشي','Resume walk'),()=>menu.close())
 resume.className='resume'
 let book,current,original=false,scale=1,x=0,y=0,width=0,height=0,id=0,playing=false
 const pointers=new Map()
 function draw(){
  const w=inner.clientWidth,h=inner.clientHeight
  if(!w||!h||!width||!height)return
  const s=Math.min(w/width,h/height)*scale,wid=s*width,hei=s*height
  const dx=Math.max((wid-w)*.5,0),dy=Math.max((hei-h)*.5,0)
  x=lim(x,-dx,dx);y=lim(y,-dy,dy)
  Object.assign(plane.style,{width:wid+'px',height:hei+'px',transform:'translate('+((w-wid)*.5+x)+'px,'+((h-hei)*.5+y)+'px)'})
  update(current+(original?'-base':''),original?null:book[current].tiles,{w,h,wid,hei,x,y,inspect:true})
  inner.classList.toggle('magnified',scale>1.001)
  out.value=Math.round(scale*100)+'%'
  minus.disabled=scale<=1.001;plus.disabled=scale>=6.999;home.disabled=scale<=1.001
 }
 function reset(){scale=1;x=0;y=0;draw()}
 function zoomAt(k,cx,cy){
  if(!playing)return
  k=lim(k,1,7)
  if(cx==null){cx=cy=0}else{
   const r=inner.getBoundingClientRect();cx-=r.left+r.width*.5;cy-=r.top+r.height*.5
  }
  const s=k/scale
  x=cx+(x-cx)*s;y=cy+(y-cy)*s;scale=k
  draw()
 }
 let imageRequest
 async function select(k,model=false){
  const shot=book[k]
  if(!shot)return
  const ticket=++id
  current=k;original=model&&!!shot.orig;playing=false
  title.textContent=shot.title[+en]
  caption.textContent=shot.tiles&&!original?t('تصوّر مولّد','AI study'):t('من الموديل','Model view')
  compare.hidden=!shot.orig
  compare.textContent=original?t('التصوّر','Study'):t('الموديل','Model')
  compare.setAttribute('aria-pressed',String(original))
  for(const item of list.children)item.setAttribute('aria-current',String(item.dataset.key===k))
  notice.textContent=t('لحظة…','Loading…');notice.hidden=false
  plane.classList.remove('seen')
  const load=imageRequest=new Image()
  load.src=original?shot.orig:shot.url
  try{await load.decode()}catch{
   if(a.signal.aborted||id!==ticket)return
   try{load.src=shot.thumb;await load.decode()}catch{if(id===ticket)notice.textContent=t('تعذّر فتح الصورة','Could not load image');return}
  }
  if(id!==ticket||a.signal.aborted)return
  img.src=load.src;img.alt=title.textContent
  width=load.naturalWidth;height=load.naturalHeight
  playing=true;reset();notice.hidden=true
  requestAnimationFrame(()=>{if(ticket===id)plane.classList.add('seen')})
 }
 const obs=new ResizeObserver(draw);obs.observe(inner)
 on(menu,'close',()=>{id++;a.abort();obs.disconnect();pointers.clear();if(imageRequest)imageRequest.src='';plane.remove();if(!menu.open&&box.classList.contains('near-photo')){box.className='';box.replaceChildren()}},{once:true})
 on(inner,'wheel',e=>{e.preventDefault();e.stopPropagation();zoomAt(scale*Math.exp(-e.deltaY*.0015),e.clientX,e.clientY)},{passive:false})
 on(inner,'dblclick',e=>zoomAt(scale>1.02?1:2.4,e.clientX,e.clientY))
 on(inner,'pointerdown',e=>{if(e.button!==0)return;inner.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e)})
 on(inner,'pointermove',e=>{
  const prior=pointers.get(e.pointerId)
  if(!prior)return
  pointers.set(e.pointerId,e)
  if(pointers.size===1){x+=e.clientX-prior.clientX;y+=e.clientY-prior.clientY;draw()}
  else if(pointers.size===2){
   const p=[...pointers.values()].find(q=>q.pointerId!==e.pointerId)
   const d=v=>Math.max(.01,Math.hypot(v.clientX-p.clientX,v.clientY-p.clientY))
   zoomAt(scale*d(e)/d(prior),p.clientX,p.clientY)
  }
 })
 for(const ev of ['pointerup','lostpointercapture','pointercancel'])on(inner,ev,e=>pointers.delete(e.pointerId))
 on(menu,'keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey)return
  if(e.code==='KeyV'&&!e.repeat)menu.close()
  if(e.key==='-'||e.key==='_')zoomAt(scale/1.38)
  if(e.key==='+'||e.key==='=')zoomAt(scale*1.38)
  if(e.key==='0')reset()
 })
 try{
  book=await library(clinic)
  if(a.signal.aborted)return
  if(!book[key])key=clinic?'site':'northface'
  for(const code of new Set([key,...book[key].links])){
   const row=book[code];if(!row||list.childElementCount>5)continue
   const target=button(row.title[+en],'',()=>select(code),list)
   target.dataset.key=code
   const tn=add('img','',target);tn.src=row.thumb;tn.alt='';tn.draggable=false
   add('span','',target,row.title[+en])
  }
  await select(key)
 }catch(err){notice.textContent=t('تعذّر فتح الصور','Unable to open views');console.warn(err)}
}
