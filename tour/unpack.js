// Decode the original integers, float bits, colours and texture channels.
// A single scratch allocation is reused across all attributes in a model.
export function restore(buffer){
 const header=new DataView(buffer)
 if(header.getUint32(0)!==0x4d545031)throw Error('Invalid mobile stream')
 const n=header.getUint32(4,true)
 const ops=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,8,n)))
 const data=new Uint8Array(buffer,8+n)
 let scratch=new Uint8Array(0)
 for(const [offset,count,size,lanes,mode] of ops){
  const width=size*lanes,len=count*width
  if(offset+len>data.length||!count||![1,2,4].includes(size))throw Error('Invalid mesh span')
  if(len>scratch.length)scratch=new Uint8Array(len)
  for(let j=0;j<width;j++){
   const start=offset+j*count
   for(let i=0,k=j;i<count;i++,k+=width)scratch[k]=data[start+i]
  }
  if(mode!==1){
   const A=size===1?Uint8Array:size===2?Uint16Array:Uint32Array
   const values=new A(scratch.buffer,0,count*lanes)
   if(mode===2)for(let i=lanes;i<values.length;i++)values[i]+=values[i-lanes]
   else if(mode===3)for(let i=lanes;i<values.length;i++)values[i]^=values[i-lanes]
   else throw Error('Unsupported predictor')
  }
  data.set(scratch.subarray(0,len),offset)
 }
 if(typeof buffer.transfer==='function'){
  const len=data.length
  new Uint8Array(buffer).copyWithin(0,8+n)
  return buffer.transfer(len)
 }
 return buffer.slice(8+n)
}
export async function inflate(buffer){
 const bytes=new Uint8Array(buffer)
 if(bytes[0]!==31||bytes[1]!==139)return buffer
 const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
 return new Response(stream).arrayBuffer()
}
if(typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope){
 // Bound peak mobile memory when loading a full neighbourhood.
 let queue=Promise.resolve()
 self.onmessage=({data:{id,buffer}})=>{queue=queue.then(async()=>{
  try{
   const raw=restore(await inflate(buffer))
   self.postMessage({id,raw},[raw])
  }catch(e){self.postMessage({id,error:String(e)})}
 })}
}
