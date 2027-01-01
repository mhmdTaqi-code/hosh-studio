// Compass and floor plate at the actual viewpoint. XY in metres, +Y is up in the file.
let payload
const pins=[['f','longlook','passage','liftentry','arcade','portal','underwalk','galleriacafe'],['gallery','bridgewalk','cafehall'],['skyglass','skywalk','skyfold'],['skyglass','skywalk','skyfold']]
const fullPlan=['l1','l2','l3','l4']
const path=(d,kind)=>d?'<path d="'+d+'" class="cm-'+kind+'" fill-rule="evenodd"/>':''
const colors=['stone','void','glazing']
const targets=['inside','walk','skywalk','folded']
export async function openCourt(dialog,V,current,en,go,alive){
 payload??=await fetch('./mesh/courts.json?v=4',{cache:'no-cache'}).then(r=>{if(!r.ok)throw new Error('Court map');return r.json()})
 if(!alive())return
 const t=(a,b)=>en?b:a
 const cam=payload.spots[current]||payload.spots.f
 let layer=cam.deck,focus=current,base=false
 const title=[t('الأرضي','Ground'),t('الأول','First'),t('الثاني','Second'),t('السقف','Roof')]
 const fName=k=>V[k]?.name[en?1:0]||k
 const close=()=>dialog.close()
 const sel=q=>dialog.querySelector(q)
 const modelAt={f:'inside',spine:'along',longlook:'along',bridgewalk:'walk',passage:'crossview',skywalk:'skywalk',skyfold:'folded'}
 dialog.classList.add('courts')
 dialog.setAttribute('aria-label',t('مخطط الأتريوم','Atrium plan'))
 dialog.innerHTML='<div class="cm-top"><div><small>03 &nbsp; / &nbsp; CITY CENTER</small><h2>'+t('مخطط الأتريوم','Atrium plan')+'</h2></div><button class="cm-x" aria-label="'+t('إغلاق','Close')+'">×</button></div>'+
  '<div class="cm-menu"><nav>'+title.map((name,i)=>'<button data-deck="'+i+'">'+name+' <bdi dir="ltr">+'+i*5+'</bdi></button>').join('')+'</nav><button class="cm-compare"></button></div>'+
  '<div class="cm-art" dir="ltr"><svg viewBox="-214 -69 276 148" aria-hidden="true" preserveAspectRatio="xMidYMid meet"></svg><div class="cm-buttons"></div></div>'+
  '<div class="cm-key">'+[t('البلاطة','Slab'),t('الفتحات','Openings'),t('مسقط السكاي لايت','Skylight outline')].map((v,i)=>'<span><i class="cm-'+colors[i]+'"></i>'+v+'</span>').join('')+'<bdi dir="ltr" class="cm-scale">20 m</bdi></div>'+
  '<div class="cm-footer"><p></p><div><button class="cm-full"></button><a class="cm-visit">'+t('داخل المجسّم','Inside the model')+' ↗</a></div></div>'
 const art=sel('.cm-art svg')
 function display(){
  const d=payload.layers[layer], roof=layer===3
  const name=sel('.cm-compare')
  name.setAttribute('aria-pressed',base)
  name.textContent=base?t('توزيع العرض','Fitted plan'):t('الريفت الأصلي','Original Revit')
  name.hidden=roof
  for(const button of dialog.querySelectorAll('[data-deck]'))button.setAttribute('aria-pressed',+button.dataset.deck===layer)
  let svg='<defs><pattern id="weave" width="1.125" height="1.125" patternUnits="userSpaceOnUse"><path d="M0 1.125 L1.125 0" stroke="#8bacaf" stroke-width=".077"/></pattern></defs>'
  svg+='<g transform="rotate(180)">'
  svg+=path(base?d.native:d.deck,'stone')+path(base?d.open:d.void,'void')
  if(!base&&!roof)svg+=path(d.shop,'trade')+path(d.isl,'island')+(!layer?path(d.pool,'water')+path(d.poolWest,'water'):'')+path(d.escalator,'stair')
  if(base)svg+=path(d.kiosk,'base')
  for(const id of ['wall','pier','entry','window','stair','case','seating'])svg+=path(d[id],id)
  svg+=path(payload.roof,'glazing')
  if(roof)svg+=payload.sheets.map(k=>path(k,'pane')).join('')
  svg+='</g><path d="M29 62 h20 M29 60.9 v2.2 M49 60.9 v2.2 M39 61 v2" fill="none" stroke="#333c38" stroke-width=".32"/><text x="39" y="60" font-size="3.4" text-anchor="middle" fill="#3e4a44">20 m</text><g transform="rotate(180)">'
  const used=[]
  const positions=[...new Set([...(layer===cam.deck?[current]:[]),...pins[layer]])].filter(k=>V[k]&&payload.spots[k])
  const mark=sel('.cm-buttons');mark.replaceChildren()
  const walkPoints=[[130.498,22.044,['westcourt','westbridge','westsky','westsky'][layer],t('بهو البرج','Tower atrium')],[143.533,-3.138,'elevators'+(layer?Math.min(2,layer):''),t('مصاعد البرج','Tower lifts')]]
  for(const [px,py,name,title] of walkPoints){
   const a=document.createElement('a')
   a.href='walk.html?v=105&lite'+(en?'&en=1':'')+'#'+name
   a.style.left=(214-px)/276*100+'%';a.style.top=(69-py)/148*100+'%'
   a.className='cm-pin cm-move';a.title=t('امشِ من هنا','Walk here')+' · '+title
   a.setAttribute('aria-label',a.title);a.innerHTML='<span>↗</span><bdi>'+title+'</bdi>'
   mark.append(a);used.push({px,py})
  }
  const space=Math.max(12,37*276/Math.max(300,dialog.clientWidth-50))
  for(const k of positions){
   const pose=payload.spots[k]
   if(used.some(p=>Math.hypot(p.px-pose.px,p.py-pose.py)<space))continue
   used.push(pose)
   const angle=pose.angle*.5*Math.PI/180
   const d=k===focus?19:11,dx=d*Math.cos(angle),dy=d*Math.sin(angle)
   svg+='<g transform="translate('+pose.px+' '+pose.py+') rotate('+pose.aim+')"><path class="cm-cone '+(k===focus?'cm-now':'')+'" d="M.55 0L'+dx+' '+dy+' A '+d+' '+d+' 0 0 0 '+dx+' '+(-dy)+'Z"/></g>'
   const btn=document.createElement('button')
   btn.style.left=(214-pose.px)/276*100+'%';btn.style.top=(69-pose.py)/148*100+'%'
   btn.className='cm-pin'+(k===focus?' cm-you':'')
   btn.setAttribute('aria-label',fName(k));btn.title=fName(k)
   btn.innerHTML='<span></span><em dir="auto">'+fName(k)+'</em>'
   btn.onclick=()=>{close();if(k!==current)go(k)}
   mark.append(btn)
  }
  art.innerHTML=svg+'</g>'
  const full=sel('.cm-full')
  full.textContent=t('الطابق كامل','Full floor')
  full.hidden=!V[fullPlan[layer]]
  full.onclick=()=>{close();go(fullPlan[layer])}
  const end=sel('.cm-visit')
  end.href='model.html?v=34&from='+current+(en?'&en=1':'')+'#'+(layer===cam.deck&&modelAt[current]||targets[layer])
  sel('.cm-footer p').textContent=roof?t('فوق الصالتين تتصل فتحة السقف عبر طيّة مائلة.','The two light courts meet at the diagonal roof fold.'):base?t('حدود البلاطة والأعمدة والجدران ومواضع الأكشاك من ملف الريفت.','Revit slab, columns, walls and kiosk positions.'):t('اختَر نقطة للمنظر أو سهمًا للمشي داخل البرج.','Select a view, or use an arrow to start walking.')
 }
 for(const item of dialog.querySelectorAll('[data-deck]'))item.onclick=()=>{layer=+item.dataset.deck;focus=cam.deck===layer?current:null;display()}
 sel('.cm-x').onclick=close
 sel('.cm-compare').onclick=()=>{base=!base;display()}
 dialog.addEventListener('close',()=>{dialog.classList.remove('courts');dialog.removeAttribute('aria-label')},{once:true})
 display()
 dialog.showModal()
}

