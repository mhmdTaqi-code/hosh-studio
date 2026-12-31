// A view determines where Back returns, never where the visitor starts.
// Only explicitly labelled shortcuts (a particular lift, escalator or map pin)
// should pass a destination.
export function walkURL(project,en,source='',destination=''){
 const hospital=project==='hospital'
 const start=destination||(hospital?'gate':'gatefront')
 const url=new URL('./walk.html',import.meta.url)
 url.search='?v=102&lite=1'
 if(hospital)url.searchParams.set('hospital','1')
 if(en)url.searchParams.set('en','1')
 if(source){
  url.searchParams.set('via',source)
  url.searchParams.set('start',start)
 }
 url.hash=start
 return url.href
}
