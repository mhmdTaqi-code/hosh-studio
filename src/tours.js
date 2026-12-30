// These views use the same React instance and project records as the portfolio.
const features = [
  {id:'seed-hospital',key:'hospital',district:['Al Atifiya','العطيفية'],step:'hospitalstep'},
  {id:'seed-tower',key:'tower',district:['Al Mansour','المنصور'],step:'escalator'}
]
const feature = record => features.find(row => row.id===record.id)
export const isFeatured = record => Boolean(feature(record))
const title = (project, ar) => ar && project.titleAr || project.title
const model = (f,ar) => (f.key==='hospital'?'/hospital/':'/tour/model.html')+
  '?v=75&home=1&lite'+(ar?'':'&en=1')+(f.key==='hospital'?'#site':'#tower')
const photos = (f,ar) => '/review/?lang='+(ar?'ar':'en')+'#'+f.key+'/site'
const walk = (f,ar) => '/tour/walk.html?v=72&lite'+(f.key==='hospital'?'&hospital':'')+
  (ar?'':'&en=1')+'#'+f.step
const icons = {
  arrow:'M4 12h16M13 5l7 7-7 7',
  walk:'M13.5 5.4a1.7 1.7 0 1 0 0-3.4 1.7 1.7 0 1 0 0 3.4M5 13l1.6-4.4 5-2.2 2.1 4.7 4.6 1.6M4.3 21l4.1-4.1 3.2-10.3-1.6 7.6 4.7 2.8 1.4 5.2',
  cube:'M12 2 21 7v10l-9 5-9-5V7l9-5Zm0 20V12L3 7m9 5 9-5',
  pause:'M8 6v12M16 6v12',
  play:'M8 5v14l11-7Z',
  plan:'M3 3h18v18H3zM3 13h4m3 0h5m0 0V3m0 10v3m0 3v2',
  menu:'M3 6h18M3 12h18M3 18h18',
  close:'M5 5l14 14M5 19 19 5',
  photo:'M3 7h4l1.6-2.6h6.8L17 7h4v12H3zM15.7 12.5a3.7 3.7 0 1 1-7.4 0 3.7 3.7 0 1 1 7.4 0Z'
}
function icon(h, key) {
  return h('svg',{className:'folio-icon folio-'+key,viewBox:'0 0 24 24',fill:'none',width:20,height:20,
    stroke:'currentColor',strokeWidth:1.7,strokeLinecap:'round',strokeLinejoin:'round','aria-hidden':true},
    h('path',{d:icons[key]}))
}

export function PortfolioNav({ar,react,setLang,name}) {
  const h=react.createElement
  const links=[['work','Projects','المشاريع'],['portfolio','Portfolio','الملف المعماري'],
    ['about','About','عنّي'],['systems','BIM · AI','BIM · AI'],['contact','Contact','تواصل']]
  const [menu,toggle]=react.useState(false)
  const [current,setCurrent]=react.useState('work')
  const nav=react.useRef(null), trigger=react.useRef(null)
  react.useEffect(()=>{
    const sections=links.map(([id])=>document.getElementById(id)).filter(Boolean)
    let observer
    const observe=()=>{
      observer?.disconnect()
      observer=new IntersectionObserver(changes=>{
        const active=changes.find(entry=>entry.isIntersecting)
        if(active)setCurrent(active.target.id)
      },{rootMargin:'-'+Math.floor(innerHeight*.16)+'px 0px -'+Math.floor(innerHeight*.62)+'px 0px'})
      for (const item of sections) observer.observe(item)
    }
    observe()
    window.addEventListener('resize',observe)
    // Restore existing shared section URLs even on a cold load of content.json.
    const target=document.getElementById(location.hash.slice(1))
    if(target && !['top','work','model'].includes(target.id) && scrollY===0)
      target.scrollIntoView({block:'start',behavior:'instant'})
    return ()=>{observer.disconnect();window.removeEventListener('resize',observe)}
  },[])
  react.useEffect(()=>{
    if(!menu)return
    const closeOutside=e=>{if(!nav.current?.contains(e.target))toggle(false)}
    const cancel=e=>{if(e.key==='Escape'){toggle(false);trigger.current?.focus()}}
    document.addEventListener('keydown',cancel)
    document.addEventListener('pointerdown',closeOutside)
    return ()=>{
      document.removeEventListener('keydown',cancel)
      document.removeEventListener('pointerdown',closeOutside)
    }
  },[menu])
  const change=()=>{
    const next=ar?'en':'ar'
    const url=new URL(location.href)
    url.searchParams.set('lang',next)
    history.replaceState(history.state,'',url)
    toggle(false)
    setLang(next)
  }
  return h('nav',{className:'folio-nav',ref:nav,'aria-label':ar?'التنقل الرئيسي':'Main navigation'},
    h('div',{className:'folio-wrap folio-top'},
      h('a',{href:'#top',className:'folio-brand',onClick:()=>toggle(false)},
        h('img',{src:'/logo.svg',alt:'',width:40,height:40}),
        h('span',null,ar?'محمد تقي':name,h('small',null,ar?'معماري':'Architect'))),
      h('div',{className:'folio-navlinks',id:'folio-menu','data-active':menu},
        ...links.map(([id,en,arabic])=>h('a',{key:id,href:'#'+id,'aria-current':current===id?'location':undefined,
          onClick:()=>toggle(false)}, ar?arabic:en))),
      h('button',{className:'folio-lang',type:'button',onClick:change,lang:ar?'en':'ar'},ar?'English':'العربية'),
      h('button',{type:'button',ref:trigger,'aria-expanded':menu,'aria-controls':'folio-menu',
        'aria-label':ar?'القائمة':'Menu',onClick:()=>toggle(!menu),className:'folio-menu-toggle'},icon(h,menu?'close':'menu'))
    ))
}

export function TourPicker({ar,react,projects}) {
  const h=react.createElement
  const [paused,setPaused]=react.useState(false)
  const saveData=!!navigator.connection?.saveData
  react.useEffect(()=>{window.document.dispatchEvent(new Event('portfolio-motion'))},[paused])
  const control=paused?(ar?'تشغيل الحركة':'Play motion'):(ar?'إيقاف الحركة':'Pause motion')
  return h('section',{id:'work','aria-labelledby':'projects-title'},
    h('div',{id:'model',className:'folio-wrap'},
      h('div',{className:'projects-heading'},
        h('h1',{id:'projects-title'},ar?'مشاريع مختارة':'Selected projects'),
        h('span',{className:'folio-rule','aria-hidden':true}),
        h('span',{className:'folio-place'},ar?'بغداد، العراق':'Baghdad, Iraq'),
        !saveData&&h('button',{type:'button',className:'project-motion',title:control,'aria-label':control,
          'aria-pressed':paused,onClick:()=>setPaused(!paused)},icon(h,paused?'play':'pause'))),
      h('div',{className:'project-pair'},...features.map(f=>{
        const project=projects.find(p=>p.id===f.id)
        if(!project)return null
        const name=title(project,ar)
        return h('article',{key:f.key,className:'project-card','aria-labelledby':f.key+'-name'},
          h('a',{href:model(f,ar),className:'project-open',
            'aria-label':ar?'افتح مجسّم '+name+' 3D':'Open 3D model of '+name},
            h('div',{className:'project-poster','data-orbit':f.key},
              h('img',{src:project.cover||project.renders[0].url,alt:'',decoding:'async'})),
            h('div',{className:'project-caption'},
              h('div',null,
                h('div',{className:'project-location'},
                  h('bdi',{dir:'ltr'},project.index),h('span',null,f.district[ar?1:0])),
                h('h2',{id:f.key+'-name'},name)),
              h('span',{className:'project-go'},icon(h,'cube'),ar?'المجسّم ':'3D model',ar&&h('bdi',{dir:'ltr'},'3D')))),
          h('div',{className:'project-actions'},
            h('a',{href:walk(f,ar),'aria-label':ar?'امشِ في '+name:'Walk through '+name},
              icon(h,'walk'),ar?'امشِ داخل المبنى':'Walk inside'),
            h('a',{href:'/plans/?lang='+(ar?'ar':'en')+'#'+f.key+'/ground','aria-label':ar?'مخططات وتفاصيل '+name:name+' plans and details'},
              icon(h,'plan'),ar?'المخططات والتفاصيل':'Plans & details'),
            h('a',{href:photos(f,ar),'aria-label':ar?'صور '+name:'Photos of '+name},icon(h,'photo'),ar?'الصور':'Photos')))
      }))))
}

export function ProjectHeader({react,ar,projects,project,onOpen,onClose}) {
  const h=react.createElement,f=feature(project)
  const close=react.useRef(null)
  react.useLayoutEffect(()=>{
    const origin=document.activeElement
    const dialog=close.current.closest('.plans-dialog')
    const siblings=Array.from(dialog.parentElement.children).filter(el=>el!==dialog&&!el.inert)
    for (const el of siblings) el.inert=true
    close.current?.focus({preventScroll:true})
    return ()=>{
      for (const el of siblings) el.inert=false
      if(origin?.isConnected)origin.focus({preventScroll:true})
    }
  },[])
  return h('header',{className:'plans-head'},
    h('div',{className:'folio-wrap plans-top'},
      f?h('div',{className:'plans-switch',role:'group','aria-label':ar?'اختر المشروع':'Select project'},
        ...features.map(which=>{
          const p=projects.find(p=>p.id===which.id)
          return p&&h('button',{key:p.id,type:'button','aria-pressed':project===p,
            onClick:()=>onOpen(p)},title(p,ar))
        })):h('strong',null,title(project,ar)),
      f&&h('a',{className:'plans-visit',href:photos(f,ar),'aria-label':ar?'الصور والجولة':'Photos & tour'},
        icon(h,'photo'),h('span',null,ar?'الصور والجولة':'Photos & tour')),
      h('button',{ref:close,className:'plans-close',type:'button',onClick:onClose,'aria-label':ar?'إغلاق':'Close'},icon(h,'close'))))
}
