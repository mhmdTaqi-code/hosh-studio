// Slice a vertical pedestrian column at every sample, independently of
// triangulation and the elevation of each terrace. Scan on the longest
// projected axis. This also catches zero-area wall projections, sloping
// ramps and the underside of lintels. Heights are in cm, bounds in m.
export function headroom(raw,meta,grid,{margin=.091,bottom=94,top=192}={}){
 const {w,h,r,x0,y0}=meta,missing=-32768,hit=new Uint8Array(w*h)
 const tally=new Map(),samples=[]
 const u=new Float64Array(3),v=new Float64Array(3),z=new Float64Array(3)
 for(let i=0;i<raw.length;i+=10){
  const x=raw[i+1],y=raw[i+2],a=raw[i+4],b=raw[i+5],c=raw[i+7],d=raw[i+8]
  const lo=Math.min(raw[i+3],raw[i+6],raw[i+9]),hi=Math.max(raw[i+3],raw[i+6],raw[i+9])
  if(hi< -4.2+bottom*.01||lo>1.45+top*.01)continue
  const wide=Math.max(x,a,c)-Math.min(x,a,c)>Math.max(y,b,d)-Math.min(y,b,d)
  const l=wide?w:h,t=wide?h:w
  for(let j=0;j<3;j++){
   u[j]=(raw[i+3*j+(wide?1:2)]-(wide?x0:y0))*r
   v[j]=(raw[i+3*j+(wide?2:1)]-(wide?y0:x0))*r
   z[j]=raw[i+3*j+3]*100
  }
  const start=Math.max(0,Math.ceil(Math.min(...u)-.0001)),end=Math.min(l-1,Math.floor(Math.max(...u)+.0001))
  for(let s=start;s<=end;s++){
   let vl=Infinity,vr=-Infinity,hl=0,hr=0
   // Intersect triangle with a vertical plane X=s (or Y=s).
   for(let j=0;j<3;j++){
    const k=(j+1)%3,du=u[k]-u[j]
    if(Math.abs(du)<1e-9)continue
    const f=(s-u[j])/du
    if(f<-.0001||f>1.0001)continue
    const m=v[j]+f*(v[k]-v[j]),n=z[j]+f*(z[k]-z[j])
    if(m<vl||m===vl&&n<hl){vl=m;hl=n}
    if(m>vr||m===vr&&n>hr){vr=m;hr=n}
   }
   if(vr<vl)continue
   const v0=Math.max(0,Math.ceil(vl-margin*r)),v1=Math.min(t-1,Math.floor(vr+margin*r))
   for(let k=v0;k<=v1;k++){
    const cell=wide?s+k*w:k+s*w
    if(grid[cell]===missing||hit[cell])continue
    const floor=grid[cell],dv=vr-vl
    if(floor+bottom>=Math.max(hl,hr)||floor+top<=Math.min(hl,hr))continue
    const min=dv<1e-7?0:Math.max(0,(k-margin*r-vl)/dv)
    const max=dv<1e-7?1:Math.min(1,(k+margin*r-vl)/dv)
    const H1=hl+min*(hr-hl),H2=hl+max*(hr-hl)
    if(Math.max(H1,H2)<floor+bottom||Math.min(H1,H2)>floor+top)continue
    hit[cell]=1
    const id=raw[i]
    tally.set(id,1+(tally.get(id)||0))
    if(samples.length<25000)samples.push([x0+cell%w/r,y0+Math.floor(cell/w)/r,floor,id,i/10])
   }
  }
 }
 return {hit,tally,samples}
}

export function protectWalk(raw,meta,grid,rgb,trees){
 const {w,h,r,x0,y0}=meta,no=-32768
 const {hit,samples}=headroom(raw,meta,grid)
 for(let k=0;k<hit.length;k++)if(hit[k]){
  // One shoulder cell on either side of thin returns and easements.
  // The broad site already has its own half-step safety margin.
  for(const j of [k,k-1,k+1,k-w,k+w]){
   if(grid[j]===no||j<0||j>=grid.length)continue
   grid[j]=no
   if(j===k)rgb.set([102,103,86],3*j)
  }
 }
 let blocked=0
 for(const [x,y,top,width,soil,palm] of trees){
  const ix=(x-x0)*r,iy=(y-y0)*r,rr=(palm?.443:Math.min(.46,.263+.028*width))*r
  for(let t=Math.ceil(iy-rr);t<=iy+rr;t++)for(let s=Math.ceil(ix-rr);s<=ix+rr;s++){
   const k=t*w+s
   if(s<0||t<0||s>=w||t>=h||(ix-s)**2+(iy-t)**2>rr*rr)continue
   if(grid[k]===no||grid[k]/100<soil-.51||grid[k]/100>top-.45)continue
   grid[k]=no
   rgb.set([135,151,103],k*3)
   blocked++
  }
 }
 console.log('Pedestrian clearance:',samples.length,'facade cells and',blocked,'trunk cells')
}
