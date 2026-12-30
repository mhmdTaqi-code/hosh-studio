// Floor plans use the clearance raster. The district additionally has the surveyed
// street outlines, river bank and building footprints on the same metre grid.
export function paper(field,bitmap,stride){
 const data=field.atlas
 if(!data)return bitmap
 const c=document.createElement('canvas')
 c.width=bitmap.width;c.height=bitmap.height
 const ctx=c.getContext('2d'),k=field.res/stride
 ctx.fillStyle='#ede7d7';ctx.fillRect(0,0,c.width,c.height)
 ctx.lineJoin='round'
 function fill(key,paint,line,width=1){
  for(const rings of data[key]||[]){
   ctx.beginPath()
   for(const vertices of rings){
    for(let j=0;j<vertices.length;j+=2){
     const x=(vertices[j]-field.x)*k,y=c.height-(vertices[j+1]-field.y)*k
     if(j===0)ctx.moveTo(x,y);else ctx.lineTo(x,y)
    }
    ctx.closePath()
   }
   ctx.fillStyle=paint;ctx.fill('evenodd')
   if(line){ctx.strokeStyle=line;ctx.lineWidth=width;ctx.stroke()}
  }
 }
 fill('river','#84b8ba')
 fill('cemetery','#e0d3b8')
 fill('land','#c6d1ad','#8c9a70',2)
 fill('karkh','#dfceb1')
 fill('minor','#fffdf6')
 fill('major','#fffefa','#d3c4a6')
 fill('homes','#c4b9a4','#b1a891',.56)
 fill('buratha','#af9470')
 fill('deck','#948675','#746d60',2)
 // Resolve the traversable parts, including object and window reveals.
 const layer=bitmap.getContext('2d'),a=layer.getImageData(0,0,c.width,c.height)
 for(let j=0;j<c.height;j++){
  const Y=field.y+(c.height-j)/k
  for(let i=0;i<c.width;i++){
   const t=(j*c.width+i)*4,X=field.x+i/k
   const site=X>-195&&X<139&&Y>58&&Y<160
   const level=a.data[t]
   a.data[t+3]=level>=200?0:level>=120?(site?143:21):site?238:50
  }
 }
 layer.putImageData(a,0,0)
 ctx.drawImage(bitmap,0,0)
 return c
}
export function flags(canvas,field,points,person,english){
 const w=canvas.width,h=canvas.height,g=canvas.getContext('2d')
 const pixel=field.res*w/field.w
 const X=x=>(x-field.x)*pixel,Y=y=>h-(y-field.y)*pixel
 const district=field.key==='atifiya'
 const level=field.key.startsWith('gallery')
 const small=innerWidth<631,rad=small?26:19
 const used=[{u:X(person[0]),v:Y(person[1])}]
 function arrow(){
  const a=district||field.key.startsWith('clinic')?-.733312:-.12835
  g.save();g.translate(w-56,56)
  g.fillStyle='#fffff5db';g.beginPath();g.arc(0,0,37,0,Math.PI*2);g.fill()
  g.rotate(a)
  g.fillStyle='#1f3b33';g.beginPath();g.moveTo(0,-27);g.lineTo(12,16);g.lineTo(0,10);g.lineTo(-12,16);g.fill()
  g.restore()
 }
 function text(x,y,a,b,r=0,fill='#354638'){
  g.save();g.translate(X(x),Y(y));g.rotate(r)
  g.fillStyle=fill;g.font='500 '+(small?32:25)+'px Plex, sans-serif';g.textAlign='center';g.textBaseline='middle'
  g.shadowColor='#fffdfa';g.shadowBlur=4;g.lineWidth=4;g.lineJoin='round';g.strokeStyle='#fffdf4ca'
  g.strokeText(english?b:a,0,0);g.fillText(english?b:a,0,0)
  g.restore()
 }
 if(district){
  text(285,194,'دجلة','Tigris',-.91,'#23565c')
  text(-185,10,'شارع المحكمة','Al Mahkama',.019)
  text(-380,163,'الكرخ','Karkh')
  text(-587,-59,'براثا','Buratha')
  text(18,191,'المستشفى','The Spine')
  text(-571,317,'العطيفية','Atifiya')
 }
 if(level){
  text(125,212,'البرج','Tower')
  text(285,116,'الصالة','Gallery')
 }
 arrow()
 g.save()
 g.font='bold '+(small?28:21)+'px system-ui';g.textAlign='center';g.textBaseline='middle'
 for(const [index,point]of points.entries()){
  const x=X(point.x),y=Y(point.y)
  let u=x,v=y
  for(let j=0;j<18;j++){
   u=Math.max(rad+3,Math.min(w-rad-3,u));v=Math.max(rad+3,Math.min(h-rad-3,v))
   if(!used.some(p=>Math.hypot(u-p.u,v-p.v)<rad*2.19))break
   const t=(j+1)*2.397,r=rad*(2.36+Math.floor(j/6)*1.13)
   u=x+r*Math.sin(t);v=y+r*Math.cos(t)
  }
  if(Math.hypot(u-x,v-y)>8){
   g.lineWidth=3;g.strokeStyle='#84542b';g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()
   g.fillStyle='#934a1b';g.beginPath();g.arc(x,y,4,0,7);g.fill()
  }
  point.u=u;point.v=v
  used.push(point)
  g.lineWidth=3;g.fillStyle='#82441e';g.strokeStyle='#fff8eb'
  g.beginPath();g.arc(u,v,rad,0,Math.PI*2);g.fill();g.stroke()
  g.fillStyle='#fffdf6';g.fillText(String(index+1),u,v+1)
 }
 g.restore()
}

