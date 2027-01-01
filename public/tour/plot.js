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
