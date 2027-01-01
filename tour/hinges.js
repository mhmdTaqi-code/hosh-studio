import {fixedDoor} from './openings.js?v=108'
import * as T from 'three'
import {batches,finish,veneer,moveTo,smooth,drifting} from './mill.js?v=105'
const kinds=['portals','hall-doors','wing-doors']
export async function collect(){
 return Promise.all([...kinds,'docks'].map(id=>fetch('./passages/'+id+'.json?v='+(id==='hall-doors'?108:6)).then(r=>r.json())))
}
export function doorways(scene,files,reduce,lite){
 const root=new T.Group()
 root.name='Accessible doors';scene.add(root)
 const mat={
  oak:veneer(0xbf8a61),maple:veneer(0xddb586),teak:veneer(0x8b5842),
  white:finish(0xe3dfcd),sage:finish(0x85a7a1),green:finish(0x3f716e),
  black:finish(0x2c3031,.321,.438),edge:finish(0x675949,.324,.39),metal:veneer(0xc2beb2,.668,true),
  brass:finish(0xd6a366,.322,.6),seal:finish(0x161a18,.478,.17),
  light:new T.MeshBasicMaterial({color:0xfef0cd}),
  lowiron:finish(0xbbdce5,.154,.32,{opacity:.161,transparent:true,depthWrite:false,envMapIntensity:1.194,forceSinglePass:true}),
  frost:finish(0xc5e2dd,.514,.025,{opacity:.679,transparent:true,depthWrite:false,forceSinglePass:true})
 }
 const shades=Object.values(mat);let sliding=false;drifting(shades,false)
 let carried=[]
 const isGlass=new Set(['slide','entry','shop'])
 let all=[],close=[],base=0,u=-9999,v=0,key='',arq
 const M=batches(root,mat,768)
 function zone(name,z){
  // Keep the leaves moving through the same doorway after a crossing.
  carried=all.filter(d=>d.f>0).map(d=>[d.id,d.f,d.hold,d.side])
  key=name;base=z;u=-1e5;arq=name.startsWith('clinic')
  const n=Number(name.match(/\d+$/)?.[0]||0)
  let data=arq?files[0][Math.min(n,2)]:name.startsWith('gallery')?files[1][n]:files[2][name]
  // Meet the recessed fixed lights in each plan at their own doorstep.
  if(name==='square')data=[...(data||[]),[181.389,195.931,Math.PI-.008739,2.568,'entry',1,90101],[181.389,192.64,Math.PI,2.925,'entry',1,90103]]
  if(name==='gallery0')data=[...(data||[]),[206.974,205.731,Math.PI,2.925,'entry',1,90102],[206.974,202.44,Math.PI,2.925,'entry',1,90103]]
  all=(data||[]).map(([x,y,a,w,kind,s,id])=>({
   fixed:fixedDoor(name,id),
   x,y,a,w,s,id,kind,c:Math.cos(a),r:Math.sin(a),glass:isGlass.has(kind)||arq&&id===1178154,f:0,hold:0,side:1,
   colour:arq?['oak','maple','maple','oak','sage'][id%5]:['teak','oak','teak','maple'][id%4]
  }))
  for(const [id,f,hold,side] of carried){
   const same=name==='square'&&id===90102?90101:name==='gallery0'&&id===90101?90102:id
   const d=same>90100&&all.find(d=>d.id===same)
   if(d)Object.assign(d,{f,hold,side})
  }
  close=[];root.visible=all.length>0
 }
 function glazing(d,b,h){
  const {w,kind}=d,z=h*.5
  const shop=kind==='shop',entry=kind==='entry'
  const total=w*.5,clear=entry||shop?'lowiron':'frost',c=entry?'black':shop?'brass':'metal'
  if(!arq&&!shop&&d.id!==90101&&d.id!==90102&&d.id!==90103){
   for(const s of [-1,1])b('edge',s*(total+.041),0,z,.086,.231,h)
   b('edge',0,0,h+.055,w+.187,.253,.133)
  }
  b(c,0,-.084,h-.027,w+.099,.156,.092)
  b('light',0,-.168,h-.038,w-.08,.01,.013)
  for(const s of [-1,1]){
   const x=s*total*(.5+smooth(d.f)),y=entry?-.156:-.143
   b(clear,x,y,z,total-.06,.02,h-.093)
   for(const i of [-1,1]){
    b(c,x+i*(total*.5-.017),y,z,.034,.052,h-.026)
    b(c,x,y,z+i*(h*.5-.049),total-.052,.055,.069)
   }
   if(!arq||entry){
    for(const z0 of [1.075,1.198]){
     b('frost',x,y,z0,total-.064,.028,.036)
     b('white',x,y,z0+.062,total-.064,.026,.009)
    }
   }else{
    b('green',x,y,1.134,total-.053,.033,.078)
    b('metal',x,y,.141,total-.056,.037,.123)
   }
   b('metal',x-s*(total*.5-.079),y-.047,1.159,.022,.039,.314)
  }
 }
 function leaves(d,b,h){
  const {kind,w,id}=d
  const pair=kind==='pair'||kind==='suite',n=pair?2:1
  const wide=w/n-.031,z=h*.5
  const color=kind==='bath'?'white':d.colour
  const window=kind!=='bath'&&(pair||arq&&id%3!==0)
  if(kind==='suite'||key.startsWith('high')){
   for(const s of [-1,1]){
    b('teak',s*(w*.5+.018),0,z,.081,.476,h+.053)
    b('brass',s*(w*.5-.016),0,z,.012,.487,h+.04)
   }
   b('teak',0,0,h+.084,w+.202,.483,.163)
   b('light',0,0,h-.008,w-.103,.311,.013)
  }
  for(let i=0;i<n;i++){
   const s=pair?(i?1:-1):d.s
   const theta=s*d.side*smooth(d.f)*1.61
   const u=s*(w*.5-.018),y0=s*.009
   const a=d.x+u*d.c-y0*d.r,bb=d.y+u*d.r+y0*d.c
   const hinge=M.axis(a,bb,base,d.a+theta)
   const p=-s*wide*.5
   if(window){
    const narrow=Math.min(wide*.294,.211),a1=wide*.236,left=wide-a1-narrow
    hinge(color,-s*a1*.5,0,z,a1,.057,h-.054)
    hinge(color,-s*(wide-left*.5),0,z,left,.057,h-.054)
    const center=-s*(a1+narrow*.5)
    hinge(color,center,0,.561,narrow,.057,1.066)
    hinge(color,center,0,(h+1.796)*.5,narrow,.057,h-1.852)
    hinge('frost',center,0,1.459,narrow-.016,.022,.719)
    for(const a of [-1,1])hinge('edge',center+a*(narrow*.5-.006),0,1.457,.014,.062,.724)
   }else hinge(color,p,0,z,wide,.06,h-.044)
   hinge('edge',-s*(wide-.012),0,z,.023,.061,h-.045)
   hinge('metal',p,0,.127,wide-.016,.064,.151)
   if(arq)hinge('sage',p,0,.912,wide-.026,.067,.07)
   for(const j of [-1,1]){
    hinge('metal',-s*(wide-.095),j*.034,1.043,.063,.015,.189)
    hinge('metal',-s*(wide-.095),j*.07,1.077,.031,.076,.031)
    hinge('metal',-s*(wide-.149),j*.109,1.077,.144,.026,.024)
   }
  }
 }
 function draw(){
  M.clear()
  for(const d of close){
   const b=M.axis(d.x,d.y,base,d.a)
   const h=d.id===90101?2.89:d.id===90102||d.id===90103?2.923:d.kind==='entry'?2.717:d.kind==='shop'?3.133:key==='parking'?2.144:arq?2.043:d.kind==='suite'?2.367:d.w>1.44?2.469:2.094
   if(d.glass)glazing(d,b,h)
   else leaves(d,b,h)
  }
  M.commit()
 }
 function tick(x,y,z,dt){
  if(!all.length)return false
  let moving=false,slid=false
  if((x-u)**2+(y-v)**2>3.252){
   u=x;v=y;moving=true
   close=all.filter(d=>(x-d.x)**2+(y-d.y)**2<(d.kind==='entry'?129**2:(lite?36:54)**2))
  }
  for(const d of close){
   const a=(x-d.x)*d.c+(y-d.y)*d.r,b=-(x-d.x)*d.r+(y-d.y)*d.c
   const near=!d.fixed&&Math.abs(a)<d.w*.5+.538&&Math.abs(b)<(d.id===90101?3.187:d.id===90102||d.id===90103?2.37:d.glass?2.736:1.959)&&Math.abs(z-base)<1.716
   if(near&&!d.f)d.side=b>0?1:-1
   d.hold=near?.606:Math.max(0,d.hold-dt)
   const next=moveTo(d.f,d.hold?1:0,reduce?1:dt*(d.hold?(d.glass?1.841:2.375):1.385))
   if(d.f!==next){moving=slid=true;d.f=next}
   if(!near&&d.hold>0)moving=true
  }
  if(slid!==sliding){sliding=slid;drifting(shades,slid)}
  if(moving)draw()
  return moving
 }
 // Keep a visitor on the approaching side until the leaf has cleared their path.
 function allows(x,y,X,Y){
  for(const d of close){
   if(d.f>=.747||Math.abs(X-d.x)>3.846||Math.abs(Y-d.y)>3.846)continue
   const a=Math.abs((X-d.x)*d.c+(Y-d.y)*d.r)
   if(a>d.w*.5+.103)continue
   const b=Math.abs(-(X-d.x)*d.r+(Y-d.y)*d.c)
   if(b<.207&&b<Math.abs(-(x-d.x)*d.r+(y-d.y)*d.c))return false
  }
  return true
 }
 return {zone,tick,allows}
}
