// One compact project picker on the photos, model and film. A second copy
// inside each film layer remains reachable when the main header is inert.
const params=new URLSearchParams(location.search)
const host=document.querySelector('#atlas>header,#viewer>header,body>header')
if(host && self===top && !params.has('embed') && !params.has('embedded')) mount()

function mount(){
  const hospital=!!document.getElementById('atlas')?.matches('main')
  const model=!hospital&&!document.getElementById('viewer')
  const project=hospital?'hospital':'tower'
  const root=document.documentElement
  root.dataset.projectBar=hospital?'hospital':model?'model':'photos'
  const route=hospital?document.getElementById('route'):null
  const film=document.querySelector('#theatre,#timeline')
  const normal=bar()
  const cinema=film&&bar()
  host.insertBefore(normal,host.querySelector('#identity,.identity,#historyBar'))
  if(film)film.append(cinema)

  function bar(){
    const node=document.createElement('div')
    node.setAttribute('role','navigation')
    node.className='project-links'
    for(const id of ['hospital','tower','nafas']){
      const a=document.createElement('a')
      a.dataset.destination=id
      if(id===project) {
        a.setAttribute('aria-current','true')
        a.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10l9-7 9 7v10H15v-7H9v7H3Z"/></svg>'
      }
      a.append(document.createElement('span'))
      node.append(a)
    }
    return node
  }
  function update(){
    const en=root.lang==='en'
    const txt=(ar,english)=>en?english:ar
    const language=en?'en':'ar'
    const active=txt('معرض المشروع','Project gallery')
    const kinds={photo:txt('صور','Photos'),film:txt('فيلم','Film'),model:txt('مجسّم','Model'),floor:txt('مخطط','Plan')}
    const names={hospital:txt('المستشفى','Hospital'),tower:txt('البرج','Tower'),nafas:txt('نَفَس','Nafas')}
    const mode=model?(/^#[ls]\d+$/.test(location.hash)?'floor':'model'):route?.dataset.mode||'photo'
    const floor=Number(location.hash.match(/^#(?:level-|[ls])(\d+)/)?.[1]||0)
    // The tower's Revit index begins with the basement (l0); hospital level 0 is ground.
    const level=hospital?Math.min(10,floor+1):Math.max(0,Math.min(9,floor-1))
    const dashboard='../review/?lang='+language+'#'+project+'/site'
    const quality=params.has('full')?'&full':'&lite'
    const flags='?v=112'+(en?'&en=1':'')
    function opposite(kind){
      const spatial=kind==='model'||kind==='floor'
      const suffix=flags+(spatial?quality+(params.has('home')?'&home=1':''):kind==='film'?'&look=film':'')
      if(hospital){
        if(spatial)return '../tour/model.html'+suffix+(kind==='floor'?'#l'+level:params.has('home')?'#tower':'#city')
        return '../tour/'+suffix+'#northface'
      }
      return '../hospital/'+suffix+(kind==='floor'?'#level-'+level:spatial?'#site':'#site/view')
    }
    function label(group,kind){
      group.setAttribute('aria-label',txt('المشروع','Project'))
      for(const link of group.children){
        const id=link.dataset.destination
        if(id==='nafas'){
          const label=names[id]+' · '+txt('المجسّم','3D model')
          link.href='../nafas/model.html?lang='+language+'&v=112#overview'
          link.title=label
          link.setAttribute('aria-label',label)
          link.querySelector('span').textContent=names[id]
          continue
        }
        const home=id===project
        const spatial=home&&group===normal&&['floor','model'].includes(kind)
        const label=names[id]+' · '+(spatial?txt('المنظر الأساسي','Overview'):home?active:kinds[kind])
        link.href=spatial?(hospital?'../hospital/':'../tour/model.html')+flags+quality+(params.has('home')?'&home=1':'')+(hospital?'#site':'#tower'):home?dashboard:opposite(kind)
        link.onclick=spatial?e=>{
          if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
          const at=hospital?'#site':'#tower'
          e.preventDefault()
          if(location.hash===at)document.getElementById(hospital?'home':'reset')?.click()
          else location.hash=at
        }:null
        link.title=label
        link.setAttribute('aria-label',label)
        link.querySelector('span').textContent=names[id]
      }
    }
    label(normal,mode)
    if(cinema)label(cinema,'film')
    if(hospital)document.getElementById('exit-site').href='../?lang='+language+'#work'
  }
  update()
  // Photo/3D can change via pushState and the tower language can change inline.
  const observe=new MutationObserver(update)
  observe.observe(root,{attributes:true,attributeFilter:['lang']})
  if(route){
    observe.observe(route,{attributes:true,attributeFilter:['data-mode']})
    observe.observe(document.getElementById('lvlVal'),{childList:true})
  }
  if(model)observe.observe(document.getElementById('return'),{attributes:true,attributeFilter:['href']})
  addEventListener('hashchange',update)
  addEventListener('pageshow',update)
}
