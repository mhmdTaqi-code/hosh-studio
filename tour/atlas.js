// All anchors and the plan use the same projected metric frame as the model.
const approach=[
 ['lounge',479,349,-83,-88,'الصالة','Sky lounge'],
 ['houses',325,394,-119,75,'البيوت','Houses'],
 ['baylon',178,166,11,-66,'بابلون مول','Babylon Mall'],
 ['gates',581.4,301.4,-15,-133,'المدخل','Entrance'],
 ['garden',545,373,-45,130,'النافورة','Fountain'],
 ['r1',747,398,112,92,'الرامب الشرقي','East ramp'],
 ['r2',743,269,47,-169,'الرامب الشمالي','North ramp'],
 ['spine',672,338,4,107,'الأتريوم','Atrium'],
 ['mosqueland',625,821,6,109,'جامع الرحمن','Al-Rahman'],
 ['construction',516,799,-151,-78,'الرافعات','Cranes']
]
const close=[
 ['lounge',479,349,-58,-118,'صالة البرج','Sky lounge'],
 ['gates',581.4,301.4,-33,-96,'المدخل','Entrance'],
 ['garden',545,373,-64,109,'النافورة','Fountain'],
 ['r1',747,398,15,53,'الرامب الشرقي','East ramp'],
 ['r2',743,269,20,-70,'الرامب الشمالي','North ramp'],
 ['skywalk',644.2,320.9,14,-81,'السكاي لايت','Skylight'],
 ['spine',676.3,337,1,112,'الأتريوم','Atrium'],
 ['bridgewalk',613.5,313.3,-17,151,'الجسر','Gallery bridge']
]
const alt={spine:'f',bridgewalk:'gallery',skywalk:'skyglass',mosqueland:'focal'}
let cams=null
const proj=(x,y,r,d)=>[x+r*Math.sin(d*Math.PI/180),y-r*Math.cos(d*Math.PI/180)]
export async function atlas(dialog,vis,focused,en,go,show){
 const info=vis[focused],i=en?1:0,pick=(ar,eng)=>en?eng:ar
 if(!cams)cams=await fetch('positions.json?v=4',{cache:'no-store'}).then(r=>r.json())
 if(!show())return
 const pose=cams[focused]
 let detail=['mall','plaza','basement'].includes(info.group)
 const target=/^(lounge|almamoun|broadcast|tvlow|tvside|tvdetail|switch|high|v[0-9]+)$/.test(focused)?focused:'almamoun'
 const url='bearing.html?v=57&from='+focused+(en?'&en=1':'')+'#'+target
 dialog.innerHTML='<div class="planHead"><div><h2>'+pick('المنصور، بغداد','Al-Mansour, Baghdad')+'</h2><p>'+info.name[i]+'</p></div><a class="sightBtn" href="'+url+'">'+pick('برج بغداد','Baghdad Tower')+' ↗</a><button class="tool" aria-label="'+pick('إغلاق','Close')+'" id="exitAtlas"><svg><use href="#i-close"/></svg></button></div>'+
 '<div class="sheet"></div><div class="planFoot"><div class="locLegend"></div><div dir="ltr"><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a>  ·  <a href="https://github.com/microsoft/GlobalMLBuildingFootprints" target="_blank" rel="noopener">Microsoft</a></div></div>'
 const sheet=dialog.querySelector('.sheet')
 function draw(){
  const [left,top,w,h]=detail?[351,121,488,440]:[0,0,1048,1048],ratio=w/1048
  sheet.style.aspectRatio=w+'/'+h
  let circle=''
  const view=pose&&pose[0]>left+5&&pose[0]<left+w-5&&pose[1]>top+5&&pose[1]<top+h-5
  if(view){
   const [x,y,a,f]=pose
   const end=proj(x,y,w*.83,a),r=w*.94
   const e1=proj(x,y,r,a-f),e2=proj(x,y,r,a+f)
   const active='M'+x+' '+y+'L'+e1.join(' ')+' A'+r+' '+r+' 0 0 1 '+e2.join(' ')+'Z'
   circle='<defs><radialGradient gradientUnits="userSpaceOnUse" id="sweep" cx="'+x+'" cy="'+y+'" r="'+w*.79+'"><stop stop-color="#24665f" stop-opacity=".44"/><stop offset=".73" stop-color="#427870" stop-opacity=".17"/><stop offset="1" stop-color="#709281" stop-opacity="0"/></radialGradient></defs>'+
    '<path fill="url(#sweep)" d="'+active+'"/><path d="M'+x+' '+y+'L'+end.join(' ')+'" stroke="#294f43" stroke-width="'+1.92*ratio+'" stroke-dasharray="'+11*ratio+' '+7*ratio+'" opacity=".7"/>'+
    '<g transform="translate('+x+' '+y+') rotate('+a+') scale('+ratio+')"><circle r="14" fill="#215349" stroke="#fffffa" stroke-width="4"/><path d="M0 -36 L-9 -15L0 -17L9 -15Z" fill="#173d35"/></g>'
  }
  const places=(detail?close:approach).map(([id,...v])=>[vis[id]?id:alt[id],...v]).filter(([id])=>vis[id])
  const segments=places.map(([id,x,y,dx,dy])=>'<path d="M'+x+' '+y+'l'+dx+' '+dy+'" stroke="#684522" stroke-width="'+2.35*ratio+'" fill="none"/><circle cx="'+x+'" cy="'+y+'" r="'+8*ratio+'" fill="#a76939" stroke="#fff7e9" stroke-width="'+3*ratio+'"/>').join('')
  const buttons=places.map(([id,x,y,dx,dy,a,b])=>'<button data-id="'+id+'" style="left:'+((x-left+dx)*100/w)+'%;top:'+((y-top+dy)*100/h)+'%" class="'+(focused===id?'here':'')+'">'+pick(a,b)+'</button>').join('')
  const intro=detail?pick('مخطط الموقع','Site plan'):pick('خريطة المنصور','District map')
  const m=detail?50:100
  const plan='<svg viewBox="'+[left,top,w,h].join(' ')+'" aria-hidden="true">'+
   '<image href="district.svg?v=4" width="1048" height="1048"/>'+circle+segments+
   '<g transform="translate('+(left+w*.92)+','+(top+h*(detail?.9:.1))+') scale('+ratio+') rotate(-7.35)"><circle r="60" fill="#fdfbf4" opacity=".89"/><path fill="#28433c" d="M0 -27L-19 31L0 20L19 31Z"/><text y="-31" fill="#28433c" stroke="none" text-anchor="middle" font-size="26">N</text></g>'+
   '<g transform="translate('+(left+w*.047)+' '+(top+h*.924)+')"><g transform="scale('+ratio+')"><rect x="-12" y="-22" width="151" height="78" rx="7" fill="#fffdf5" opacity=".91"/><text direction="ltr" x="6" y="42" fill="#323b36" stroke="none" font-size="27">'+m+' m</text></g><path d="M0 0v'+12*ratio+'h'+m+'V0" stroke="#323b36" stroke-width="'+3*ratio+'"/></g></svg>'
  sheet.innerHTML=plan+buttons+'<button class="changeScale" aria-label="'+pick('تبديل مقياس الخريطة','Switch map scale')+'">'+(detail?pick('كلّ المنصور','District'):pick('تكبير الموقع','Zoom to site'))+' <svg><use href="#i-'+(detail?'minus':'plus')+'"/></svg></button>'
  sheet.setAttribute('aria-label',intro)
  dialog.querySelector('.locLegend').innerHTML='<span class="needle"></span>'+(view?pick('الظل الأخضر يبيّن مجال النظر','The shaded area shows the field of view'):pick('اضغط على المكان لفتح المشهد','Choose a place to open its view'))
  sheet.querySelector('.changeScale').onclick=()=>{detail=!detail;draw();sheet.querySelector('.changeScale').focus({preventScroll:true})}
  sheet.querySelectorAll('[data-id]').forEach(b=>b.onclick=()=>{dialog.close();if(b.dataset.id!==focused)go(b.dataset.id)})
 }
 draw()
 dialog.querySelector('#exitAtlas').onclick=()=>dialog.close()
 dialog.onclick=e=>{if(e.target===dialog){let r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}}
 if(show()&&!dialog.open)dialog.showModal()
}
