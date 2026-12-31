// These views use the same React instance and project records as the portfolio.
export const features = [
  {id:'seed-hospital',key:'hospital',district:['Al Atifiya','العطيفية'],entrance:'gate'},
  {id:'seed-tower',key:'tower',district:['Al Mansour','المنصور'],entrance:'gatefront'}
]
const feature = record => features.find(row => row.id===record.id)
export const isFeatured = record => Boolean(feature(record))
const title = (project, ar) => ar && project.titleAr || project.title
export const model = (f,ar) => (f.key==='hospital'?'/hospital/':'/tour/model.html')+
  '?v=102&home=1&lite'+(ar?'':'&en=1')+(f.key==='hospital'?'#site':'#tower')
export const photos = (f,ar) => '/review/?lang='+(ar?'ar':'en')+'#'+f.key+'/site'
export const walk = (f,ar) => '/tour/walk.html?v=102&lite'+(f.key==='hospital'?'&hospital':'')+
  (ar?'':'&en=1')+'#'+f.entrance
export const icons = {
  instagram:'M8 3h8q5 0 5 5v8q0 5-5 5H8q-5 0-5-5V8q0-5 5-5ZM16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm1.5-5.25a.4.4 0 1 1-.8 0 .4.4 0 1 1 .8 0',
  linkedin:'M5 2.7h14q2.3 0 2.3 2.3v14q0 2.3-2.3 2.3H5q-2.3 0-2.3-2.3V5q0-2.3 2.3-2.3ZM7.3 10v7M7.3 7v.2m4 9.8v-7m0 3.2a3 3 0 0 1 6 0V17',
  github:'M8.7 20.9v-3.6c-3 .7-3.6-1.1-4.5-2m11.2 5.6v-3.7q0-1.5-.9-2.2c2-.2 4.8-1 4.8-5a4.1 4.1 0 0 0-1.2-3c.4-.9.4-2 .1-3.1-1.5 0-2.7.8-3.4 1.3a11 11 0 0 0-5.6 0C8 4.5 7 3.9 5.8 3.9A6 6 0 0 0 5.9 7a4.1 4.1 0 0 0-1.2 3c0 4 2.8 4.8 4.8 5q-.8.8-.8 2.3M8.7 21a9.55 9.55 0 1 1 6.7 0',
  pin:'M19.5 10c0 5-7.5 11.5-7.5 11.5S4.5 15 4.5 10a7.5 7.5 0 1 1 15 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
  diagonal:'M5 19 19 5M5 5h14v14',
  up:'M12 21V3M5 10l7-7 7 7',
  down:'M5 9l7 7 7-7',
  copy:'M9 8h11v13H9zM5 16H3V3h12v2',
  check:'m4 13 5 5 11-12',
  globe:'M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0M2 12h20M12 2q-8 10 0 20 8-10 0-20Z',
  download:'M12 2v13M6 9l6 6 6-6M3 15v6h18v-6',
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
