import {restore,inflate} from './unpack.js?v=1'
const compact=new Set(['campus','context','shell-lite','inside','equipment-lite','passages','grounds-lite','skyline','mansour','spire-lite','approach','motorpool','avenue','interior-lite','continuation','district','district-lite','rahman-lite','crossings-lite'])
const pending=new Map()
let worker,timer,serial=0,off=false
function decode(buffer){
 if(typeof Worker==='undefined'||off)return inflate(buffer).then(restore)
 clearTimeout(timer)
 if(!worker){
  try{worker=new Worker(new URL('./unpack.js?v=1',import.meta.url),{type:'module'})}
  catch{off=true;return inflate(buffer).then(restore)}
  worker.onmessage=({data:{id,raw,error}})=>{
   const entry=pending.get(id)
   pending.delete(id)
   if(!pending.size)timer=setTimeout(()=>{worker?.terminate();worker=null},12000)
   if(error)entry.reject(Error(error))
   else entry.resolve(raw)
  }
  worker.onerror=()=>{
   worker?.terminate();worker=null;off=true
   for(const entry of pending.values())entry.reject(Error('Decoder unavailable'))
   pending.clear()
  }
 }
 return new Promise((resolve,reject)=>{
  const id=++serial
  pending.set(id,{resolve,reject})
  worker.postMessage({id,buffer},[buffer])
 })
}
async function download(url,id){
 const r=await fetch(url)
 if(!r.ok)throw Error('Could not open '+url)
 const stream=id&&globalThis.modelIntro?.stream(id,r)
 return stream?new Response(stream).arrayBuffer():r.arrayBuffer()
}
export async function readStream(id,key,source,light){
 if(light&&compact.has(key)){
  try{
   const version=key==='interior-lite'||key==='continuation'?108:1
   const url=new URL('stream/'+key+'.bin?v='+version,import.meta.url)
   return await decode(await download(url,id))
  }catch(e){console.warn('Using original geometry',id,e)}
 }
 return inflate(await download(source,id))
}
export async function lightField(key){
 if(/^(clinic[01]|gallery[012])$/.test(key)){
  try{return await decode(await download(new URL('stream/'+key+'.lux?v=1',import.meta.url)))}
  catch(e){console.warn('Using original lighting',key,e)}
 }
 return inflate(await download(new URL('passages/'+key+'.lux?v=8',import.meta.url)))
}
