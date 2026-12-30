// Loopback-only courtesy for the desktop preview. Pause both animation and
// drawing while hot. No upload, background listener or NVML dependency online.
const local=/^(127\.0\.0\.1|localhost):831[45]$/.test(location.host)
let enabled=local,hot=false,warm=false,busy=false,notice,poll=0,errors=0,active=0
export function cooldown(){return hot}
export function pace(ms){return warm?Math.max(ms,41):ms}
function paintStatus(t){
 if(hot){
  if(!notice){
   notice=document.createElement('output')
   notice.setAttribute('role','status')
   Object.assign(notice.style,{position:'fixed',inset:'auto auto 19% 50%',transform:'translate(-50%,0)',font:'500 15px/1.6 system-ui',textAlign:'center',padding:'12px 22px',color:'#fff',background:'#183631f2',boxShadow:'0 6px 44px #11231d36',border:'1px solid #ffffff47',borderRadius:'18px',maxWidth:'80vw',width:'max-content',zIndex:2147483560})
   document.body.appendChild(notice)
  }
  const en=document.documentElement.lang==='en'
  notice.innerText=(en?'Cooling the graphics card':'استراحة حتى يبرد كرت الشاشة')+'  ·  '+t+'°C'
 }else{notice?.remove();notice=null}
}
async function read(){
 if(!enabled||busy||document.hidden){poll=0;return}
 busy=true;clearTimeout(poll)
 try{
  const response=await fetch('/__preview/heat',{headers:{'X-Local-Preview':'cool'},method:'HEAD',cache:'no-store',signal:AbortSignal.timeout(2600)})
  const t=Number(response.headers.get('X-Local-Degrees'))
  if(response.status!==204||!t){if(!hot)enabled=false;return}
  const prior=hot
  hot=t>=80||hot&&t>65
  warm=t>=72||warm&&t>68
  errors=0
  paintStatus(t)
  if(prior!==hot)dispatchEvent(new Event(hot?'preview-rest':'preview-resume'))
 }catch{if(++errors>3&&!hot)enabled=false}
 finally{
  busy=false
  if(enabled&&(hot||performance.now()-active<2900))poll=setTimeout(read,hot?1460:740)
  else poll=0
 }
}

// On loopback, check the card before creating the first WebGL context.
// Photos and the video stay available even if a separate job owns the GPU.
export async function beforeScene({portfolio=false}={}){
 if(!enabled)return
 while(document.hidden)await new Promise(ok=>document.addEventListener('visibilitychange',ok,{once:true}))
 active=performance.now()
 await read()
 if(!hot)return
 if(portfolio){
  // Keep the home page and still images accessible while the GPU cools.
  await new Promise(ok=>addEventListener('preview-resume',ok,{once:true}))
  return
 }
 const query=new URLSearchParams(location.search),key=location.hash.slice(1).split('/')[0]
 const hospital=query.has('hospital')||location.pathname.includes('/hospital/')
 const en=query.has('en')||document.documentElement.lang==='en'
 const stop=hospital?({hospitalstep:'steps',hospitaldown:'steps',steps:'steps',cabin:'cabin',centralcab:'centralcab',centralcab1:'centralcab',eastcab:'cabin',eastcab1:'cabin',eastglazing:'eastglazing',eastwindow:'eastglazing',eastentry:'eastglazing',eastlounge:'eastlounge',garden0:'garden',garden:'garden',cascade:'garden',cascade0:'garden',southward:'fold',room:'room',staff:'room',gate:'gate',welcome:'welcome',tea:'tea'}[key]||'site'):({escalator:'entry',malldown:'entry',upperstep:'bridgewalk',upperdown:'skywalk',gatefront:'gates',foyer:'portico',entrance:'threshold',high14:'lounge',glass:'passage',hall:'spine',sky:'skywalk',parking:'b1',parvis:'parvis'}[key]||'northface')
 const dest=hospital?'../hospital/':'../tour/'
 const poster=document.createElement('section')
 poster.setAttribute('dir',en?'ltr':'rtl')
 Object.assign(poster.style,{position:'fixed',inset:0,backgroundColor:'#101a19',backgroundImage:'linear-gradient(0deg,rgba(9,23,21,.90),rgba(9,23,21,.10) 86%),url('+dest+(hospital||stop==='b1'?'renders/':'visions/')+stop+'.jpg)',backgroundPosition:'center',backgroundSize:'cover',zIndex:2147483540,display:'grid',placeItems:'center',color:'#fff',font:'500 16px/1.6 system-ui',padding:'20px'})
 const box=document.createElement('div')
 Object.assign(box.style,{textAlign:'center',padding:'24px',border:'1px solid #ffffff38',background:'#142523eb',borderRadius:'20px',maxWidth:'360px',boxShadow:'0 20px 60px #0004'})
 const h=document.createElement('strong'),n=document.createElement('p'),a=document.createElement('a')
 h.style.fontSize='21px';h.textContent=en?'The 3D view is paused':'المجسّم متوقّف مؤقتاً'
 n.style.cssText='margin:10px 0 20px;color:#dbe5df;font-size:15px;line-height:1.85'
 n.textContent=en?'The model will open automatically when the graphics card cools to 65°C. You can view photos now.':'من يبرد كرت الشاشة إلى ٦٥° يفتح المجسّم تلقائياً. تگدر تتصفّح الصور هسّه.'
 a.href=dest+'?v=65'+(en?'&en=1':'')+'#'+stop+(hospital?'/view':'')
 a.textContent=en?'Open photo tour':'افتح جولة الصور'
 a.style.cssText='display:inline-block;padding:10px 21px;background:#f1cca8;font-weight:600;color:#1a2f29;border-radius:28px;text-decoration:none'
 box.append(h,n,a);poster.appendChild(box);document.body.appendChild(poster)
 if(notice)notice.style.inset='auto auto 5% 50%'
 await new Promise(ok=>addEventListener('preview-resume',ok,{once:true}))
 poster.remove()
}

export function resting(){
 if(enabled){active=performance.now();if(!poll&&!busy)read()}
 return hot
}
if(local)document.addEventListener('visibilitychange',()=>{
 if(!document.hidden&&enabled&&(hot||performance.now()-active<5000))read()
})

