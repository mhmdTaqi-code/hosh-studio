// The full floor map. It is drawn from the clearance grid at the screen's own resolution,
// cropped to the floor itself, and turned on its side where that fills the sheet better.
const OPEN=[240,236,220],NEAR=[213,211,192],SHUT=[150,163,149],FIT=[160,172,155],WALL=[62,86,78],VOID=[29,48,44],INNER=[112,133,122],LINE=[74,98,89]
const ONE=new Int32Array([1,-1,0,0]),TWO=new Int32Array([0,0,1,-1])

// Everything that can be walked to from here. Rooms behind locked doors stay muted.
// 1 can be reached, 2 is floor that cannot be, 0 is too close to something to stand on.
function reach(f,x,y){
 const {grid,res}=f,k=Math.max(1,Math.round(res*.11)),w=Math.ceil(f.w/k),h=Math.ceil(f.h/k),seen=new Uint8Array(w*h),least=f.limit-1
 for(let j=0,e=0;j<h;j++)for(let i=0,q=j*k*f.w;i<w;i++,e++,q+=k){const v=grid[q];seen[e]=v>=least?2:v>1?3:0}
 const a=Math.round((x-f.x)*res/k),b=Math.round((y-f.y)*res/k),todo=new Int32Array(w*h);let first=-1,n=0
 for(let r=0;r<24&&first<0;r++)for(let i=-r;i<=r&&first<0;i++)for(let j=-r;j<=r;j++){
  const u=a+i,v=b+j
  if(u>=0&&v>=0&&u<w&&v<h&&seen[u+v*w]===2){first=u+v*w;break}
 }
 if(first<0)return null
 todo[n++]=first;seen[first]=1
 while(n){
  const c=todo[--n],i=c%w
  if(i>0&&seen[c-1]===2){seen[c-1]=1;todo[n++]=c-1}
  if(i<w-1&&seen[c+1]===2){seen[c+1]=1;todo[n++]=c+1}
  if(c>=w&&seen[c-w]===2){seen[c-w]=1;todo[n++]=c-w}
  if(c<w*(h-1)&&seen[c+w]===2){seen[c+w]=1;todo[n++]=c+w}
 }
 // The strip along a wall belongs to the room it is in: let both kinds grow into it, a cell at a time.
 for(let turn=0;turn<5;turn++){
  n=0
  for(let e=w+1;e<w*(h-1)-1;e++)if(seen[e]===3){
   const l=seen[e-1],r=seen[e+1],d=seen[e-w],u=seen[e+w]
   if(l===1||r===1||d===1||u===1)todo[n++]=e
   else if(l===2||r===2||d===2||u===2)todo[n++]=-e
  }
  if(!n)break
  while(n){const e=todo[--n];if(e>0)seen[e]=1;else seen[-e]=2}
 }
 return {k,w,h,seen}
}
// Solid cells fall into walls and loose pieces: a desk or a bed is a small island on the floor.
function pieces(f,x0,y0,x1,y1){
 const {w,res,grid}=f,out=new Uint8Array(f.w*f.h),most=Math.round(6.5*res*res),span=6*res,held=new Int32Array(most+1)
 const todo=[]
 for(let j=y0;j<y1;j++)for(let i=x0;i<x1;i++){
  const s=i+j*w
  if(grid[s]!==1||out[s])continue
  let n=0,a=i,b=i,c=j,d=j,edge=false
  todo.push(s);out[s]=1
  while(todo.length){
   const e=todo.pop(),u=e%w,v=(e-u)/w
   if(n<=most)held[n]=e
   n++
   if(u<a)a=u;if(u>b)b=u;if(v<c)c=v;if(v>d)d=v
   for(let q=0;q<4;q++){
    const g=u+ONE[q],h=v+TWO[q]
    if(g<x0||h<y0||g>=x1||h>=y1){edge=true;continue}
    const m=g+h*w,t=grid[m]
    if(t===0)edge=true
    else if(t===1&&!out[m]){out[m]=1;todo.push(m)}
   }
  }
  if(!edge&&n<=most&&b-a<span&&d-c<span)for(let q=0;q<n;q++)out[held[q]]=2
 }
 return out
}
function extent(f,list){
 let a=Infinity,b=-1,c=Infinity,d=-1
 for(let j=0;j<f.h;j+=3)for(let i=0;i<f.w;i+=3)if(f.grid[i+j*f.w]>9){if(i<a)a=i;if(i>b)b=i;if(j<c)c=j;if(j>d)d=j}
 const box=[f.x+a/f.res,f.y+c/f.res,f.x+b/f.res,f.y+d/f.res]
 for(const [x,y]of list){box[0]=Math.min(box[0],x);box[1]=Math.min(box[1],y);box[2]=Math.max(box[2],x);box[3]=Math.max(box[3],y)}
 return box
}

// room: {w,h} the space for the map in CSS pixels. Returns the placing of the floor on the sheet.
export function sheet(c,f,{room,person,path=[],points=[],lifts=[],stairs=[],labels=[],north=0,inside=null,english=false}){
 const dense=Math.min(2,Math.max(1,devicePixelRatio||1)),atlas=!!f.atlas
 const [X0,Y0,X1,Y1]=atlas?[f.x,f.y,f.x+f.w/f.res,f.y+f.h/f.res]:extent(f,[])
 const phone=room.w<560,pad=atlas?0:phone?16:24
 const bw=X1-X0,bh=Y1-Y0,fit=(a,b)=>Math.min((room.w-2*pad)/a,(room.h-2*pad)/b)
 const turned=!atlas&&fit(bh,bw)>fit(bw,bh)*1.22
 const long=turned?bh:bw,wide=turned?bw:bh
 // On a phone a long building keeps a readable size and the sheet slides under the finger.
 const s=Math.min(atlas?9:24,Math.max(fit(long,wide),Math.min(phone?(atlas?.92:3.1):0,(room.h-2*pad)/wide)))
 const W=Math.round(Math.max(room.w,long*s+2*pad)),H=Math.round(Math.min(room.h,Math.max(phone?210:300,wide*s+2*pad+(phone?0:10))))
 c.width=Math.round(W*dense);c.height=Math.round(H*dense);c.style.width=W+'px';c.style.height=H+'px'
 const cx=(X0+X1)/2,cy=(Y0+Y1)/2
 const to=(x,y)=>turned?[W/2+(y-cy)*s,H/2+(x-cx)*s]:[W/2+(x-cx)*s,H/2-(y-cy)*s]
 const from=(u,v)=>turned?[cx+(v-H/2)/s,cy+(u-W/2)/s]:[cx+(u-W/2)/s,cy-(v-H/2)/s]
 const g=c.getContext('2d')
 if(atlas){
  const b=f.makePaper()
  g.fillStyle='#ede7d7';g.fillRect(0,0,c.width,c.height);g.imageSmoothingQuality='high'
  g.drawImage(b,(W-bw*s)/2*dense,(H-bh*s)/2*dense,bw*s*dense,bh*s*dense)
 }else base(g,f,c.width,c.height,(a,b)=>from(a/dense,b/dense),s*dense,person,inside)
 g.setTransform(dense,0,0,dense,0,0)
 const turn=turned?Math.PI/2:0,used=[]
 const font=(n,weight=500)=>weight+' '+n+'px Plex, system-ui, sans-serif'
 g.textAlign='center';g.textBaseline='middle';g.lineJoin='round'
 for(const [x,y,ar,en,dark]of labels){
  const [u,v]=to(x,y)
  g.font=font(phone?13:15,600)
  const word=english?en:ar
  g.lineWidth=3.4;g.strokeStyle=dark?'#fffdf4d8':'#1d302ccc';g.strokeText(word,u,v)
  g.fillStyle=dark?'#2f5148':'#dfe6d6';g.fillText(word,u,v)
 }
 // Moving stairs: treads across the run with an arrow at its upper end.
 for(const {x,y,s:way,length=8.5,width=3.4}of stairs){
  const [a,b]=to(x-way*length/2,y),[p,q]=to(x+way*length/2,y),L=Math.hypot(p-a,q-b),B=Math.max(5,width*s)
  g.save();g.translate((a+p)/2,(b+q)/2);g.rotate(Math.atan2(q-b,p-a))
  g.fillStyle='#8fa89a';g.beginPath();g.roundRect(-L/2,-B/2,L,B,2);g.fill()
  g.strokeStyle='#33514a';g.lineWidth=.8;g.beginPath()
  for(let t=-L/2+2;t<L/2-3;t+=Math.max(2.4,.62*s)){g.moveTo(t,-B/2+1);g.lineTo(t,B/2-1)}
  g.stroke();g.restore()
 }
 const mark=Math.max(8,Math.min(15,1.75*s))
 for(const [x,y]of lifts){
  const [u,v]=to(x,y),r=mark/2
  g.fillStyle='#2b5fd0';g.strokeStyle='#fffdf4';g.lineWidth=1.3
  g.beginPath();g.roundRect(u-r,v-r,mark,mark,2.4);g.fill();g.stroke()
  g.fillStyle='#fff';const t=mark*.15
  for(const k of [-1,1]){g.beginPath();g.moveTo(u-t*1.5,v+k*t*.55);g.lineTo(u+t*1.5,v+k*t*.55);g.lineTo(u,v+k*t*2.25);g.fill()}
  used.push({u,v,r:mark*.62})
 }
 const [pu,pv]=to(person[0],person[1])
 if(path.length){
  g.strokeStyle='#fff6e2';g.lineWidth=5.5;g.lineCap='round'
  const line=()=>{g.beginPath();g.moveTo(pu,pv);for(const [a,b]of path)g.lineTo(...to(a,b));g.stroke()}
  line();g.strokeStyle='#c0602a';g.lineWidth=3;line()
  const [a,b]=to(...path.at(-1));g.fillStyle='#c0602a';g.beginPath();g.arc(a,b,5,0,7);g.fill()
 }
 g.save();g.translate(pu,pv);g.rotate(person[2]+turn)
 const glow=g.createRadialGradient(0,0,4,0,0,50);glow.addColorStop(0,'#c4551dc8');glow.addColorStop(1,'#c4551d00')
 g.fillStyle=glow;g.beginPath();g.moveTo(0,0);g.arc(0,0,46,-Math.PI/2-.62,-Math.PI/2+.62);g.fill()
 g.fillStyle='#b64a15';g.strokeStyle='#fffaf0';g.lineWidth=2.4
 g.beginPath();g.moveTo(0,-12);g.lineTo(8.4,8.4);g.lineTo(0,4.6);g.lineTo(-8.4,8.4);g.closePath();g.stroke();g.fill();g.restore()
 used.push({u:pu,v:pv,r:14})
 // North and the scale keep to the corners; the numbered places give way to them.
 const corner=phone?24:30,nx=W-corner,ny=corner
 used.push({u:nx,v:ny,r:20})
 const bar=[5,10,20,50,100,200].find(n=>n*s>58)||200,bl=bar*s,bx=phone?14:20,by=H-(phone?13:17)
 used.push({u:bx+bl/2,v:by,r:bl/2+4})
 const R=phone?11.5:12.5
 for(const p of points){
  const [a,b]=to(p.x,p.y)
  let u=a,v=b
  for(let j=0;j<40;j++){
   u=Math.max(R+3,Math.min(W-R-3,u));v=Math.max(R+3,Math.min(H-R-3,v))
   if(!used.some(q=>Math.hypot(u-q.u,v-q.v)<R+q.r+1.5))break
   const t=(j+1)*2.399,r=R*(1.7+j*.17);u=a+r*Math.sin(t);v=b+r*Math.cos(t)
  }
  p.u=u;p.v=v;p.a=a;p.b=b;used.push({u,v,r:R})
 }
 for(const p of points)if(Math.hypot(p.u-p.a,p.v-p.b)>6){
  g.lineCap='round';g.strokeStyle='#fffaf0';g.lineWidth=4;g.beginPath();g.moveTo(p.a,p.b);g.lineTo(p.u,p.v);g.stroke()
  g.strokeStyle='#1b53cf';g.lineWidth=1.8;g.stroke()
  g.fillStyle='#1b53cf';g.strokeStyle='#fffaf0';g.lineWidth=1.4;g.beginPath();g.arc(p.a,p.b,3.4,0,7);g.fill();g.stroke()
 }
 g.font='600 '+(phone?12.5:13.5)+'px system-ui, sans-serif'
 points.forEach((p,i)=>{
  g.fillStyle='#1b53cf';g.strokeStyle='#fffaf0';g.lineWidth=2;g.beginPath();g.arc(p.u,p.v,R,0,7);g.fill();g.stroke()
  g.fillStyle='#fffdf6';g.fillText(String(i+1),p.u,p.v+.6)
 })
 g.save();g.translate(nx,ny);g.fillStyle='#fffdf4ee';g.beginPath();g.arc(0,0,17,0,7);g.fill()
 g.rotate(north+turn);g.fillStyle='#1f3b33';g.beginPath();g.moveTo(0,-12.5);g.lineTo(5.6,7.5);g.lineTo(0,4.4);g.lineTo(-5.6,7.5);g.fill();g.restore()
 // The scale sits on its own plate, readable over floor and walls alike.
 g.fillStyle='#fffdf4ee';g.beginPath();g.roundRect(bx-9,by-21,bl+18,28,8);g.fill()
 g.strokeStyle=g.fillStyle='#1f3b33';g.lineWidth=1.5;g.lineCap='butt'
 g.beginPath();g.moveTo(bx,by-4);g.lineTo(bx,by);g.lineTo(bx+bl,by);g.lineTo(bx+bl,by-4);g.stroke()
 g.font='500 11px system-ui, sans-serif';g.fillText(bar+(english?' m':' م'),bx+bl/2,by-7)
 return {to,from,W,H,at:[pu,pv]}
}

// The last floor drawn is kept, so opening its map again costs nothing.
let kept=null
function base(g,f,W,H,from,s,person,inside){
 const here=n=>n&&n.seen[Math.round((person[0]-f.x)*f.res/n.k)+Math.round((person[1]-f.y)*f.res/n.k)*n.w]!==2
 if(kept&&kept.f===f&&kept.inside===inside&&kept.im.width===W&&kept.im.height===H&&here(kept.near)){g.putImageData(kept.im,0,0);return}
 const im=g.createImageData(W,H),px=new Uint32Array(im.data.buffer),{grid,res,w,h}=f
 const [ax,ay]=from(0,0),[bx,by]=from(1,0),[dx,dy]=from(0,1)
 // Grid steps for one pixel to the right and one down.
 const ux=(bx-ax)*res,uy=(by-ay)*res,vx=(dx-ax)*res,vy=(dy-ay)*res
 const go=(ax-f.x)*res,ho=(ay-f.y)*res
 const [ex,ey]=from(W,H),lowX=Math.max(0,Math.floor((Math.min(ax,ex)-f.x)*res)),lowY=Math.max(0,Math.floor((Math.min(ay,ey)-f.y)*res))
 const topX=Math.min(w,Math.ceil((Math.max(ax,ex)-f.x)*res)),topY=Math.min(h,Math.ceil((Math.max(ay,ey)-f.y)*res))
 const kind=pieces(f,lowX,lowY,topX,topY),near=reach(f,person[0],person[1]),seen=near?.seen,nw=near?.w,nh=near?.h,nk=near?1/near.k:0
 const n=res/s>2.6?3:2,total=n*n,offX=new Float64Array(total),offY=new Float64Array(total)
 for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++,k++){
  const a=(i+.5)/n-.5+(j-(n-1)/2)*.11,b=(j+.5)/n-.5+(i-(n-1)/2)*.11
  offX[k]=ux*a+vx*b;offY[k]=uy*a+vy*b
 }
 const edge=1/Math.max(2.1,f.limit*.9),tones=[VOID,WALL,FIT,SHUT,INNER,LINE],R=tones.map(t=>t[0]),G=tones.map(t=>t[1]),B=tones.map(t=>t[2])
 const [r0,g0,b0]=NEAR,r1=OPEN[0]-r0,g1=OPEN[1]-g0,b1=OPEN[2]-b0
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){
  const gx=go+ux*(i+.5)+vx*(j+.5),gy=ho+uy*(i+.5)+vy*(j+.5)
  let r=0,gg=0,b=0
  for(let k=0;k<total;k++){
   const X=gx+offX[k],Y=gy+offY[k],x0=Math.floor(X),y0=Math.floor(Y)
   let tone=0
   if(x0>=0&&y0>=0&&x0<w-1&&y0<h-1){
    const e=x0+y0*w,tx=X-x0,ty=Y-y0
    const v=(grid[e]*(1-tx)+grid[e+1]*tx)*(1-ty)+(grid[e+w]*(1-tx)+grid[e+w+1]*tx)*ty
    if(v>1.9){
     let shut=false
     if(seen){const a=Math.round(X*nk),c=Math.round(Y*nk);shut=seen[(a<nw?a:nw-1)+(c<nh?c:nh-1)*nw]===2}
     if(!shut){
      const t=Math.min(1,(v-1.9)*edge)
      r+=r0+r1*t;gg+=g0+g1*t;b+=b0+b1*t
      continue
     }
     tone=3
    }else{
     const q=(tx>.5?e+1:e)+(ty>.5?w:0)
     tone=grid[q]===0?0:kind[q]===2?2:1
    }
    // Beyond the plaza's walls, the rooms of the building show through quietly.
    if(inside&&(tone===1||tone===3)){
     const a=Math.round((f.x+X/res-inside.x)*inside.res),c=Math.round((f.y+Y/res-inside.y)*inside.res)
     if(a>=0&&c>=0&&a<inside.w&&c<inside.h){const t=inside.grid[a+c*inside.w];tone=t>1?4:t===1?5:1}
    }
   }
   r+=R[tone];gg+=G[tone];b+=B[tone]
  }
  px[i+j*W]=0xff000000|(b/total)<<16|(gg/total)<<8|(r/total)
 }
 kept={f,inside,im,near};g.putImageData(im,0,0)
}
