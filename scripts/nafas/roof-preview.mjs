// Far view of the carved wood screens. In each streaming cell, project
// the *actual* rail triangles onto a padded coverage tile. Neighbours use
// one two-metre height field. The top of the garage is an independent deck.
// All values in this file are in metres. No source textures are required.
const size=2,rate=8,ss=4,scale=rate*ss,pad=3
const key=(x,y)=>x*65536+y
const down=v=>Math.floor(v/size)*size
const up=v=>Math.ceil(v/size)*size
export function woodScreens(P,cells){
 const list=[],nodes=new Map(),rects={}
 for(const {ox,oy,tag,src} of cells){
  if(tag!==2)continue
  let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity
  const points=new Set()
  for(const i of src){
   const x=P[i+1],y=P[i+2],z=P[i+3]
   const a=P[i+4],b=P[i+5],c=P[i+6],u=P[i+7],v=P[i+8],q=P[i+9]
   if(Math.min(z,c,q)<5.72)continue
   const area=Math.abs((a-x)*(v-y)-(b-y)*(u-x))*.5
   if(area<.000003)continue
   const X=(x+a+u)/3,Y=(y+b+v)/3,Z=(z+c+q)/3
   const l=down(Math.min(x,a,u)),r=up(Math.max(x,a,u)),B=down(Math.min(y,b,v)),T=up(Math.max(y,b,v))
   x0=Math.min(x0,l);x1=Math.max(x1,r);y0=Math.min(y0,B);y1=Math.max(y1,T)
   for(let j=B;j<T;j+=size)for(let k=l;k<r;k+=size)points.add(key(k,j))
   const L=down(X),D=down(Y)
   for(let j=D;j<=D+size;j+=size)for(let k=L;k<=L+size;k+=size){
    const id=key(k,j)
    let a=nodes.get(id)
    if(!a){a={z:0,w:0};nodes.set(id,a)}
    const w=area/(.08+(X-k)**2+(Y-j)**2)
    a.z+=Z*w;a.w+=w
   }
  }
  if(!points.size)continue
  const W=(x1-x0)*rate+pad*2,H=(y1-y0)*rate+pad*2
  list.push({ox,oy,x0,y0,W,H,points,src})
 }
 // Simple shelf packing. Extra empty texels at all cell edges prevent
 // the next sliver of ornament showing through a lower-resolution mip.
 const width=3072
 let x=0,y=0,row=0
 for(const item of list.sort((a,b)=>b.H-a.H||b.W-a.W)){
  if(x+item.W>width){x=0;y+=row;row=0}
  item.x=x;item.y=y
  rects[key(item.ox,item.oy)]=[x+pad-item.x0*rate,y+pad-item.y0*rate]
  row=Math.max(row,item.H);x+=item.W
 }
 const height=y+row,bytes=new Uint8Array(width*height)
 if(Math.max(width,height)>4096)throw Error('Oversize screen atlas')
 function elevation(k,j){
  const a=nodes.get(key(k,j))
  if(a)return a.z/a.w
  let z=0,n=0
  for(let x=k-size;x<=k+size;x+=size)for(let y=j-size;y<=j+size;y+=size){
   const v=nodes.get(key(x,y))
   if(v){z+=v.z/v.w;n++}
  }
  if(!n)throw Error('Unsupported screen '+k+','+j)
  return z/n
 }
 function project(t){
  const nx=t.W*ss,ny=t.H*ss,pixels=new Uint8Array(nx*ny)
  for(const i of t.src){
   if(Math.min(P[i+3],P[i+6],P[i+9])<5.72)continue
   const ax=(P[i+1]-t.x0)*scale+pad*ss-.5,ay=(P[i+2]-t.y0)*scale+pad*ss-.5
   const a=(P[i+4]-P[i+1])*scale,b=(P[i+5]-P[i+2])*scale
   const c=(P[i+7]-P[i+1])*scale,d=(P[i+8]-P[i+2])*scale,D=a*d-b*c
   if(Math.abs(D)<.004)continue
   const i0=Math.ceil(ax+Math.min(0,a,c)),i1=Math.floor(ax+Math.max(0,a,c))
   const j0=Math.ceil(ay+Math.min(0,b,d)),j1=Math.floor(ay+Math.max(0,b,d))
   for(let j=j0;j<=j1;j++)for(let x=i0;x<=i1;x++){
    const u=((x-ax)*d-(j-ay)*c)/D
    if(u<0||u>1)continue
    const v=(a*(j-ay)-b*(x-ax))/D
    if(v>=0&&u+v<=1)pixels[x+j*nx]=1
   }
  }
  for(let j=0;j<t.H;j++)for(let i=0;i<t.W;i++){
   let hits=0
   for(let v=0;v<ss;v++)for(let u=0;u<ss;u++)hits+=pixels[(ss*j+v)*nx+(ss*i+u)]
   // Compensate for the edge profiles omitted from the distant view.
   bytes[(t.y+j)*width+t.x+i]=Math.round(Math.min(1,1.16*hits/(ss*ss))*255)
  }
 }


 const cellsByKey=new Map(list.map(c=>[key(c.ox,c.oy),c]))
 for(const c of list)project(c)
 function sheet(ox,oy,step,pos){
  const t=cellsByKey.get(key(ox,oy)),material=pos[3],ix=[],points=new Map()
  pos.length=0
  if(!t)return new Uint32Array()
  function at(x,y){
   const id=key(x,y)
   if(points.has(id))return points.get(id)
   const j=pos.length/4,z=elevation(x,y)
   points.set(id,j)
   pos.push((x-ox)*step,(y-oy)*step,Math.round(500*z),material)
   return j
  }
  for(const id of t.points){
   const x=Math.round(id/65536),y=id-x*65536
   const a=at(x,y),b=at(x+size,y),c=at(x+size,y+size),d=at(x,y+size)
   ix.push(a,b,c,a,c,d)
  }
  return Uint32Array.from(ix)
 }
 return {sheet,bytes,meta:{width,height,rate,rects}}
}
