const $=id=>document.getElementById(id)
const lang=new URLSearchParams(location.search).get('lang')==='en'?'en':'ar'
const ar=lang==='ar', t=(a,b)=>ar?a:b
document.documentElement.lang=lang
document.documentElement.dir=ar?'rtl':'ltr'
const chapters=[
 [1,'الغلاف','Cover'],[2,'فهرس الأعمال','Contents'],[3,'نَفَس','Nafas','nafas'],[11,'مستشفى العمود الفقري','The Spine Hospital','hospital'],
 [16,'برج الزمن','Tower of Time','tower'],
 [21,'شارع الرشيد','Al Rasheed Street','syntax'],[22,'البرمجيات','Software'],[24,'التواصل','Contact']
]
const pad=n=>String(n).padStart(2,'0')
const chapter=n=>chapters.filter(row=>row[0]<=n).at(-1)
const label=n=>chapter(n)[ar?1:2]
const anchors=fetch('links.json?v=95').then(r=>r.json()).catch(()=>[])
const total=Number($('jump').max)
for(const [n] of chapters)$('chapters').add(new Option(pad(n)+' · '+label(n),n))
$('home').href='../?lang='+lang+'#work'
$('home').querySelector('span').textContent=t('المشاريع','Projects')
$('title').textContent=t('ملف الأعمال','Portfolio')
$('index').textContent=label(2)
for(const [id,aa,bb] of [['prev','السابق','Previous'],['next','التالي','Next'],['jump','الصفحة','Page'],['chapters','اختر الفصل','Choose chapter'],['pdf','تنزيل ملف الأعمال','Download portfolio']]){
 $(id).setAttribute('aria-label',t(aa,bb));$(id).title=t(aa,bb)
}
let page=0,serial=0
const zoomed=()=>$('viewport').classList.contains('large')
function zoom(on){
 $('viewport').classList.toggle('large',on)
 $('zoom').setAttribute('aria-pressed',String(on))
 $('zoom').title=t(on?'تصغير':'تكبير',on?'Zoom out':'Zoom in')
 $('zoom').setAttribute('aria-label',$('zoom').title)
 if(on)$('picture').srcset=page+'@2x.jpg?v=95 1x'
 $('viewport').scrollTo({top:0,left:0})
}
function go(n){
 if(n<1||n>total||n===page)return
 history.replaceState(null,'','#'+n)
 show()
}
async function show(){
 let n=Number(location.hash.slice(1))
 if(!Number.isInteger(n)||n<1||n>total)n=1
 const seq=++serial
 page=n
 zoom(false)
 $('chapters').value=chapter(n)[0]
 $('jump').value=n
 $('prev').disabled=n===1;$('next').disabled=n===total
 $('counter').textContent=pad(n)+' / '+total
 $('index').hidden=n===2
 const key=chapter(n)[3],board=key==='nafas'&&n===10
 $('extra').href=key?'../'+(board?'plans':'review')+'/?lang='+lang+'#'+key+(board?'/board':'/site'):'../?lang='+lang+(n>=22?'#other':'#work')
 if(key==='nafas'&&!board)$('extra').href='../nafas/?lang='+lang
 $('extra').textContent=key==='nafas'&&!board?t('الواجهة النهرية','Riverfront'):board?t('كبّر اللوحات الست','Explore all six panels'):key?t('معرض المشروع','Project gallery'):t('كل المشاريع','All projects')
 if(key==='syntax'){
  $('extra').href='../plans/?lang='+lang+'#syntax/site'
  $('extra').textContent=t('كبّر الخريطة','Enlarge map')
 }
 document.title=label(n)+' · '+t('ملف أعمال محمد تقي','Mohammed Taqi portfolio')
 $('hotspots').replaceChildren()
 const img=new Image(960,660)
 img.id='picture';img.alt=label(n)+' · '+n+' / '+total;img.fetchPriority='high'
 img.sizes=$('reader').clientWidth+'px'
 img.srcset=n+'.jpg?v=95 960w, '+n+'@2x.jpg?v=95 1920w'
 img.src=n+'.jpg?v=95'
 if(img.decode)await img.decode().catch(()=>{})
 if(seq!==serial)return
 $('picture').replaceWith(img)
 for(const [target,x,y,w,h] of (await anchors)[n-1]||[]){
  if(seq!==serial)return
  const a=document.createElement('a')
  const internal=/^\d+$/.test(target)
  a.href=internal?'#'+target:target
  a.setAttribute('aria-label',internal?label(Number(target)):target)
  if(!internal){a.target='_blank';a.rel='noopener'}
  Object.assign(a.style,{left:x+'%',top:y+'%',width:w+'%',height:h+'%'})
  $('hotspots').append(a)
 }
}
$('chapters').onchange=e=>go(Number(e.target.value))
$('zoom').onclick=()=>zoom(!zoomed())
$('jump').onchange=e=>go(Number(e.target.value))
$('jump').oninput=e=>$('counter').textContent=pad(e.target.value)+' / '+total
$('prev').onclick=()=>go(page-1)
$('next').onclick=()=>go(page+1)
let touch
$('viewport').addEventListener('touchstart',e=>{touch=!zoomed()&&e.touches.length===1?e.touches[0]:null},{passive:true})
$('viewport').addEventListener('touchend',e=>{
 if(!touch||zoomed()||window.visualViewport?.scale>1)return
 const dx=e.changedTouches[0].clientX-touch.clientX,dy=e.changedTouches[0].clientY-touch.clientY
 touch=null
 if(Math.abs(dx)>45&&Math.abs(dx)>1.6*Math.abs(dy)){
  if(e.cancelable)e.preventDefault()
  go(page+((dx>0)===ar?1:-1))
 }
},{passive:false})
addEventListener('keydown',e=>{
 if(e.target.matches('input,select')||e.altKey||e.metaKey||e.ctrlKey)return
 if(e.key==='Escape')return zoom(false)
 if(['ArrowLeft','ArrowRight'].includes(e.key))go(page+((e.key==='ArrowLeft')===ar?1:-1))
})
addEventListener('hashchange',show)
show()
