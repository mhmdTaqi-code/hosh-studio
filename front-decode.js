// The main page can keep scrolling while a card assembles its exact
// positions, triangle normals and culling sphere. Reuse the viewer's math.
import {BufferGeometry,BufferAttribute} from './tour/three.core.min.js'

export async function decodeFront(blob){
 const sig=new Uint8Array(await blob.slice(0,2).arrayBuffer())
 const data=await (sig[0]===31?new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))):blob).arrayBuffer()
 const [n,ni]=new Uint32Array(data,0,2)
 const [hw,hh]=new Uint16Array(data,8,2)
 const xyz=new Int16Array(data,12,n*3),pos=new Float32Array(n*3)
 for(let j=0;j<n;j++){
  pos[j*3]=xyz[j]/125
  pos[j*3+1]=xyz[n+j]/125
  pos[j*3+2]=xyz[n*2+j]/125
 }
 const colors=new Uint8Array(data,12+6*n,4*n).slice()
 const ix=new Uint32Array(data.slice(12+10*n,12+10*n+4*ni))
 const shade=new Uint8Array(data,12+10*n+4*ni).slice()
 const mesh=new BufferGeometry()
 mesh.setAttribute('position',new BufferAttribute(pos,3))
 mesh.setIndex(new BufferAttribute(ix,1))
 mesh.computeVertexNormals()
 mesh.computeBoundingSphere()
 const normal=mesh.attributes.normal.array
 const sphere=[...mesh.boundingSphere.center.toArray(),mesh.boundingSphere.radius]
 return {pos,colors,ix,normal,shade,hw,hh,sphere}
}
if(typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope){
 self.onmessage=async({data:blob})=>{
  try{
   const out=await decodeFront(blob)
   self.postMessage(out,[out.pos,out.colors,out.ix,out.normal,out.shade].map(a=>a.buffer))
  }catch(error){self.postMessage({error:error.message})}
 }
}
