// Only tiles visible in the camera rectangle are kept. The whole photograph stays
// beneath the tile layer, so a missing or delayed request never leaves blank squares.
export function optics(host) {
 const layer=document.createElement('div')
 layer.className='optic';layer.setAttribute('aria-hidden','true')
 host.after(layer)
 let current='',level=-1,items=new Map(),scheduled=0,next=null
 const clear=()=>{items.clear();layer.replaceChildren();level=-1}
 function draw(){
  scheduled=0
  const [key,m,{w,h,wid,hei,x,y,inspect}]=next
  if(current!==key){clear();current=key}
  if(!m||!inspect||!wid||!hei||wid*window.devicePixelRatio<1440){if(items.size)clear();return}
  const need=wid*Math.min(window.devicePixelRatio||1,2)
  let l=0
  while(l<m.max&&m.levels[l][0]<need*.95)l++
  if(l!==level){clear();level=l}
  const [W,H,c,r]=m.levels[l],s=m.side,b=m.bleed
  const left=(w-wid)*.5+x,top=(h-hei)*.5+y
  const i0=Math.max(0,Math.floor(-left*W/wid/s)),j0=Math.max(0,Math.floor(-top*H/hei/s))
  const i1=Math.min(c-1,Math.floor((w-left)*W/wid/s)),j1=Math.min(r-1,Math.floor((h-top)*H/hei/s))
  const use=new Set(),fresh=document.createDocumentFragment()
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
   const id=l+'-'+i+'-'+j
   use.add(id);if(items.has(id))continue
   const L=i*s,T=j*s,X=Math.max(L-b,0),Y=Math.max(T-b,0)
   const tile=new Image()
   tile.alt='';tile.decoding='async';tile.draggable=false
   Object.assign(tile.style,{left:X*100/W+'%',top:Y*100/H+'%',width:(Math.min(W,L+s+b)-X)*100/W+'%',height:(Math.min(H,T+s+b)-Y)*100/H+'%'})
   tile.onload=()=>tile.classList.add('loaded')
   tile.onerror=()=>tile.remove()
   tile.src=m.base+id+'.jpg?v='+m.bytes
   fresh.append(tile);items.set(id,tile)
  }
  for(const [id,el] of items)if(!use.has(id)){el.remove();items.delete(id)}
  layer.append(fresh)
 }
 return function update(...args){
  next=args
  if(!scheduled)scheduled=requestAnimationFrame(draw)
 }
}

