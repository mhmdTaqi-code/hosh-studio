// Material and furnishings key for all sheets. World units in metres.
export const paper=`<defs>
<pattern id="stone" width="2.4" height="1.2" patternUnits="userSpaceOnUse">
 <rect width="2.4" height="1.2" fill="#f9f5e9"/>
 <rect width="1.2" height=".6" fill="#fbf8ee"/>
 <path d="M0 0H2.4M0 .6H2.4M0 0V.6M1.2 0V.6M.6 .6V1.2M1.8 .6V1.2" fill="none" stroke="#e6dece" stroke-width=".024"/>
</pattern>
<pattern id="cool" width="1.2" height="1.2" patternUnits="userSpaceOnUse">
 <rect width="1.2" height="1.2" fill="#e7e6df"/>
 <path d="M0 0H1.2M0 0V1.2M.6 0V1.2M0 .6H1.2" fill="none" stroke="#d4d2c8" stroke-width=".033"/>
</pattern>
<pattern id="passage" width="1.6" height=".8" patternUnits="userSpaceOnUse" patternTransform="rotate(-8)">
 <rect width="1.6" height=".8" fill="#e9ddc5"/>
 <path d="M0 0H1.6M0 .4H1.6M0 0V.4 M.8 .4V.8" fill="none" stroke="#d9cbb3" stroke-width=".048"/>
</pattern>
<pattern id="wood" width=".35" height="1.2" patternUnits="userSpaceOnUse">
 <rect width=".35" height="1.2" fill="#d6b78f"/>
 <path d="M0 0V1.2M.17 0V1.2M0 .42H.17M.17 .95H.35" fill="none" stroke="#b28f66" stroke-width=".029"/>
</pattern>
<pattern id="lawn" width="1.4" height="1.5" patternUnits="userSpaceOnUse">
 <rect width="1.4" height="1.5" fill="#c5d3a0"/>
 <path d="M.3 .4l.11 .07.05-.14M1 1l.07.1.1-.18" stroke="#9cac7d" fill="none" stroke-width=".046"/>
 <circle cx=".17" cy="1.1" r=".036" fill="#a5b886"/>
</pattern>
<pattern id="marks" width="5" height="5" patternUnits="userSpaceOnUse">
 <rect width="5" height="5" fill="#efede5"/>
 <path d="M.04 .2V0H.21" fill="none" stroke="#d0caba" stroke-width=".064"/>
</pattern>
</defs><rect width="100%" height="100%" fill="url(#marks)"/>`
export function finish(i,p){
 const [kind,r,g,b]=p
 if(g>r*1.045&&g>b*1.21)return 'lawn'
 if(kind===1||kind===6||i===31)return ''
 if(i===199||i===136||i===137||r<146&&b>96)return 'cool'
 if(i===178||i===177||i===266||i===200||i===133||i===117)return 'passage'
 if(g<148&&b<101&&r>g*1.15)return 'wood'
 return 'stone'
}

export function landscape({S,x,y,z,h,inBox,poly,line,box,transform},roots,ponds){
 function circle(X,Y,r,col,stroke='none',sw=.054){
  S.push('<circle cx="'+(X-x).toFixed(3)+'" cy="'+(y+h-Y).toFixed(3)+'" r="'+r+'" fill="'+col+'" stroke="'+stroke+'" stroke-width="'+sw+'"/>')
 }
 for(const [X,Y,,d,alt] of roots){
  if(!inBox(X,Y)||Math.abs(z-alt)>.85&&!(z===.8&&X>353&&X<388&&Y< -10&&Y> -41&&alt< -2.75))continue
  const r=Math.min(2.7,d*.407)
  circle(X+.146,Y+.14,r,'#a492691f')
  circle(X,Y,r,'#a2b77caa','#889a6a')
  for(let j=0;j<7;j++){
   const a=j*2.4+X
   circle(X+.52*r*Math.sin(a),Y+.52*r*Math.cos(a),r*(.369+.09*Math.cos(j)),'#aabc82bb','#91a570',.033)
  }
  circle(X,Y,.16,'#697c53','#f8f4dd')
 }
 for(const [X,Y,w,d,a,alt,spray] of ponds){
  if(!inBox(X,Y,6)||Math.abs(z-alt)>.56)continue
  const local=transform({x:X,y:Y,c:Math.cos(a),s:Math.sin(a)})
  if(spray===2){
   circle(X,Y,w/2+.207,'#e9d8b7','#ac9875')
   circle(X,Y,w/2,'#a1c5c1','#659c99')
   circle(X,Y,w*.27,'none','#d7e8e2',.096)
   circle(X,Y,.36,'#faf6ee','#9c845d')
   for(let i=0;i<10;i++)circle(X+3.06*Math.cos(i*.62832),Y+3.06*Math.sin(i*.62832),.061,'#af8845')
  }else{
   box(local,0,0,w+.34,d+.34,'#dfcbaa','#a89877',.061)
   box(local,0,0,w,d,'#a1c5c1','#659c99',.066)
   if(spray)for(let i=-1;i<=1;i++)circle(...local(0,d*.31*i),.24,'none','#e0ede8',.072)
  }
 }
 if(z<1&&inBox(368,-17)){
  for(const [u,v,r] of [[368.876,-21.242,2.996],[370.41,-94.22,2.996]]){
   if(!inBox(u,v))continue
   circle(u,v,r,'#dfceb2','#ab936c')
   circle(u,v,r-.32,'#a0c8c4','#639a97')
   circle(u,v,r-.69,'none','#d7ebe4',.071)
   circle(u,v,.52,'#f5f0d9','#a09376')
  }
 }
}
