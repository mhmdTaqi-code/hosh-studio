// Shared mode switch. Keep scene-specific links in sync with the live camera.
const by=id=>document.getElementById(id)
const root=document.documentElement
const med=!!by('atlas'),head=document.querySelector(med?'#atlas>header':'body>header')
const icons={
 model:'M12 2 21 7v10l-9 5-9-5V7l9-5Zm0 20V12L3 7m9 5 9-5',
 walk:'M14 5a1.8 1.8 0 1 0 0-3.6A1.8 1.8 0 1 0 14 5ZM5 13l1.5-4 5.5-2L15 12l4 1M5 21l4-4 3-10-1.5 8 4.5 2v5',
 photos:'M3 7h4l1.6-2.6h6.8L17 7h4v12H3ZM16 12.5a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 plans:'M3 3h18v18H3zM3 13h4m3 0h5m0 0V3m0 10v3m0 3v2',
 floors:'M2 8 12 3 22 8 12 13ZM2 12l10 5 10-5M2 16l10 5 10-5',
 film:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM10 8l6 4-6 4Z'
}
const labels={model:['المجسّم','3D model'],walk:['المشي','Walk'],photos:['الصور','Photos'],plans:['المخططات','Plans'],floors:['الطوابق','Floors'],film:['الفيلم','Film']}
const language=()=>root.lang==='en'
const t=(ar,en)=>language()?en:ar
const tab=(id)=>{
 const el=document.createElement(['floors','model'].includes(id)||id==='film'&&med?'button':'a')
 if(el.tagName==='BUTTON')el.type='button'
 el.dataset.kind=id
 el.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[id]+'"/></svg><span></span>'
 return el
}
function attach(){
 const group=document.createElement('div')
 group.className='studio-modes';group.setAttribute('role','navigation')
 const tabs=Object.fromEntries(Object.keys(labels).map(id=>[id,tab(id)]))
 group.append(...Object.values(tabs))
 head.insertBefore(group,head.querySelector(med?'#utils':'.menu'))
 const target=by(med?'walk':'explore'),key=med?'hospital':'tower'
 const mode=()=>med?(by('route').dataset.mode||'model'):/^#[ls]\d+$/.test(location.hash)?'floor':'model'
 const active=()=>mode()==='floor'?'floors':mode()==='photo'?'photos':'model'
 function sync(){
  const lang=language()?'en':'ar'
  group.setAttribute('aria-label',t('استكشف المشروع','Explore project'))
  for(const [k,el] of Object.entries(tabs)){
   const text=t(...labels[k])
   el.querySelector('span').textContent=text
   el.title=text
   if(k===active())el.setAttribute('aria-current','page')
   else el.removeAttribute('aria-current')
  }
  tabs.walk.href=target.href
  tabs.walk.hidden=target.hidden
  const slug=location.hash.slice(1).split('/')[0]
  const num=Number(slug.match(/^(?:level-|[ls])(\d+)$/)?.[1])
  const sheet=mode()!=='floor'?'ground':med?(['ground','first'][num]||'typical'):(['basement','ground','first','second'][num]||'typical')
  tabs.plans.href='../plans/?lang='+lang+'#'+key+'/'+sheet
  tabs.photos.href='../review/?lang='+lang+'#'+key+'/site'
  if(!med)tabs.film.href='./?look=film'+(language()?'&en=1':'')+'#northface'
  if(med)tabs.film.hidden=by('movie').hidden
 }
 tabs.model.onclick=()=>{
  if(med)by(mode()==='model'?'home':'model').click()
  else if(mode()==='floor')by('modes').querySelector('[data-id=tower]')?.click()
  else by('reset').click()
 }
 tabs.floors.onclick=()=>{
  if(med)by('floor').click()
  else if(mode()==='floor')by('storey').focus()
  else by('modes').querySelector('[data-id=level]')?.click()
 }
 if(med)tabs.film.onclick=()=>by('movie').click()
 const observe=new MutationObserver(sync)
 const watch=(el,...names)=>observe.observe(el,{attributes:true,attributeFilter:names})
 watch(target,'href','hidden');watch(root,'lang')
 if(med){watch(by('route'),'data-mode');watch(by('movie'),'hidden')}
 else watch(by('return'),'href')
 addEventListener('hashchange',sync);addEventListener('pageshow',sync)
 root.dataset.studio=key
 // Display the already cached project cover only while opening the exterior.
 const progress=by(med?'hint':'loading')
 if(new URLSearchParams(location.search).has('home') &&
    location.hash===(med?'#site':'#tower')&&!progress.hidden){
  const stage=by('stage')
  stage.classList.add('first-view')
  const done=new MutationObserver(()=>{
   if(!progress.hidden)return
   done.disconnect()
   requestAnimationFrame(()=>requestAnimationFrame(()=>stage.classList.remove('first-view')))
  })
  done.observe(progress,{attributes:true,attributeFilter:['hidden']})
 }
 sync()
}
if(head&&self===top&&!new URLSearchParams(location.search).has('embed'))attach()
