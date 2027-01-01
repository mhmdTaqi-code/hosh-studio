// Pack the browser entry points after Vite has copied the static tours.
// Keep street detail and indoor geometry on demand. Chunks stay beside the
// entry points since district.bin and the shared tour modules use relative URLs.
import {build} from 'esbuild'
import {readFileSync,writeFileSync,rmSync,existsSync} from 'node:fs'
import {basename} from 'node:path'
const dest='dist/nafas'
if(!existsSync(dest+'/model.html'))throw Error('Missing Nafas static tour')
const entries=['model','river']
const {metafile}=await build({
 entryPoints:entries.map(n=>'public/nafas/'+n+'.js'),outdir:dest,
 format:'esm',target:'es2022',bundle:true,minify:true,splitting:true,
 external:['three','../tour/*','../review/*'],metafile:true,
 entryNames:'[name]-[hash]',chunkNames:'part-[hash]',legalComments:'inline'
})
for(const name of entries){
 const src='public/nafas/'+name+'.js'
 const output=Object.keys(metafile.outputs).find(k=>metafile.outputs[k].entryPoint===src)
 const page=name==='model'?'model.html':'index.html'
 const html=readFileSync('public/nafas/'+page,'utf8')
 const changed=html.replace(/src="(?:model|river)\.js[^"]*"/,'src="'+basename(output)+'"')
 if(changed===html)throw Error('Missing '+name+' entry')
 writeFileSync(dest+'/'+page,changed)
}
// Superseded monoliths remain available to the local modelling tools only.
for(const name of ['quarter','weave'])rmSync(dest+'/data/'+name+'.bin',{force:true})
console.log('Nafas:',Object.keys(metafile.inputs).length,'source files,',Object.keys(metafile.outputs).length,'bundles')

