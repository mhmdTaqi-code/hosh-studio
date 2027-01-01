// Footsteps that follow the distance really walked, and quiet music.
// Both start by themselves as soon as the browser allows it, after the scene has loaded.
const file=name=>new URL('./sound/'+name,import.meta.url).href
// Each sheet holds single steps in equal slots: how many, and how long a slot is (s).
// Every floor has its walking steps and its fuller running ones, all in soft soles; their loudness is evened out in the files.
const sheets={hall:[16,.6],pave:[16,.42],deck:[16,.9],lawn:[16,.5],
 'run-hall':[16,.5],'run-pave':[16,.36],'run-deck':[16,.8],'run-lawn':[16,.42]}
const OVERLAP=6 // the music file fades in and out over this time, so two rounds can overlap
const DRIVE=3 // headroom before the soft ceiling on the steps
const KEY='tour-sound'
const wish={on:true,steps:true,music:true,level:100,stepsLevel:25,musicLevel:25}
try{
 const saved=JSON.parse(localStorage.getItem(KEY)||'{}')
 for(const k in wish)if(typeof saved[k]===typeof wish[k])wish[k]=typeof wish[k]==='number'?Math.min(100,Math.max(0,saved[k]))||0:saved[k]
}catch{}
const watchers=new Set()
let ctx,stepsOut,musicOut,touched=false,away=document.hidden
// The ear hears level as a ratio: square the slider so the middle sounds like half.
const gain=(on,level,top)=>wish.on&&on?top*(level*wish.level/1e4)**2:0
function levels(now){
 if(!ctx)return
 const at=ctx.currentTime,k=now?.005:.06
 stepsOut.gain.setTargetAtTime(gain(wish.steps,wish.stepsLevel,2.45/DRIVE),at,k)
 musicOut.gain.setTargetAtTime(gain(wish.music,wish.musicLevel,1),at,k)
}
const wanted=()=>wish.on&&(wish.steps||wish.music)
function open(){
 const Kind=window.AudioContext||window.webkitAudioContext
 if(!Kind)return
 try{ctx=new Kind({latencyHint:'interactive'})}catch{return}
 stepsOut=ctx.createGain();musicOut=ctx.createGain()
 stepsOut.gain.value=musicOut.gain.value=0
 // A soft ceiling, for running with both levels at their highest.
 const ceiling=ctx.createWaveShaper(),curve=new Float32Array(1025)
 for(let i=0;i<1025;i++)curve[i]=.8*Math.tanh((i/512-1)*DRIVE/.8)
 ceiling.curve=curve
 stepsOut.connect(ceiling);ceiling.connect(ctx.destination);musicOut.connect(ctx.destination)
 levels(true)
}
function wake(){
 if(!touched||away||!wanted())return
 if(!ctx)open()
 if(!ctx)return
 if(ctx.state!=='running')ctx.resume().catch(()=>{})
 play()
}
// ---- steps
const loaded={}
function sheet(name){
 const s=loaded[name]
 if(s!==undefined)return s
 loaded[name]=null
 fetch(file(name+'.mp3?v=3')).then(r=>{if(!r.ok)throw r.status;return r.arrayBuffer()})
  .then(b=>new Promise((ok,no)=>ctx.decodeAudioData(b,ok,no))).then(b=>{loaded[name]=b})
  .catch(()=>{setTimeout(()=>{if(!loaded[name])delete loaded[name]},9000)})
 return null
}
const recent=[] // the last few steps heard, so that none comes back too soon
let foot=1,sounding=0
function plant(name,force=1,rate=1){
 if(!ctx||ctx.state!=='running'||!wish.on||!wish.steps||!wish.stepsLevel)return false
 const b=sheet(name)
 if(!b)return false
 const [n,slot]=sheets[name]
 let i
 do i=Math.floor(Math.random()*n);while(recent.includes(i))
 if(recent.push(i)>5)recent.shift()
 foot=-foot
 const src=ctx.createBufferSource(),g=ctx.createGain()
 src.buffer=b;src.playbackRate.value=rate*(.94+Math.random()*.1)*(foot>0?1.012:.988)
 g.gain.value=force*(.8+Math.random()*.26)*(foot>0?1:.93)
 src.connect(g)
 if(ctx.createStereoPanner){const p=ctx.createStereoPanner();p.pan.value=foot*.09;g.connect(p);p.connect(stepsOut)}
 else g.connect(stepsOut)
 src.start(0,i*slot,slot-.01)
 sounding++;src.onended=()=>{g.disconnect();sounding--}
 return true
}
let gone=0,quiet=0,going=false,next=1,tired=0
export const steps={planted:0,run:false}
// Called on every walking frame with the metres covered, the seconds they took and the floor under the visitor.
export function walked(distance,dt,now,floor,volume=1){
 if(distance<dt*.12){
  if(!going){tired=Math.max(0,tired-dt*.5);return}
  if((quiet+=dt)<.09)return
  // Coming to rest brings the trailing foot down softly beside the other.
  if(gone>.3&&plant(floor(),.42*volume,.96))steps.planted++
  going=false;gone=0;return
 }
 if(!going||now-steps.at>420){going=true;gone=.5;if(now-steps.at>6e3)tired=0;if(ctx&&wish.on&&wish.steps){const f=floor();sheet(f);sheet('run-'+f)}}
 steps.at=now;quiet=0
 if(!touched||!wish.on||!wish.steps)return
 const speed=distance/dt,run=Math.min(1,Math.max(0,(speed-1.54)/2.32))
 gone+=distance
 // An easy 110 steps a minute at a walk and 160 at a run, never quite even.
 const length=Math.min(1.45,Math.max(.56,.84+run*.61))*next
 if(gone<length)return
 gone=Math.min(gone-length,length*.5)
 next=.97+Math.random()*.06
 // On a long walk the steps draw back a little, as the ear stops minding them.
 tired=Math.min(1,tired+.055)
 volume*=1-.3*tired
 const name=floor()
 steps.floor=name
 // The running sound takes over once the pace is nearer a run; until its file is here the walking one stands in.
 const fast=run>.45&&plant('run-'+name,volume,.97+run*.05)
 if(fast||plant(name,volume,1+run*.05))steps.planted++
 steps.run=fast
}
// ---- lawns of the hospital grounds, one dot a metre
let lawns
export function onLawn(x,y){
 if(lawns===undefined){
  lawns=null
  const img=new Image()
  img.onload=()=>{
   const c=document.createElement('canvas');c.width=img.width;c.height=img.height
   const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0)
   const d=g.getImageData(0,0,c.width,c.height).data,a=new Uint8Array(c.width*c.height)
   for(let i=0;i<a.length;i++)a[i]=d[i*4]>127?1:0
   lawns={w:c.width,h:c.height,a}
  }
  img.src=file('lawn.png?v=1')
 }
 if(!lawns)return false
 const i=Math.floor(x+260),j=lawns.h-1-Math.floor(y+110)
 return i>=0&&j>=0&&i<lawns.w&&j<lawns.h&&lawns.a[j*lawns.w+i]===1
}
// ---- music: two players take turns, each round overlapping the last
let players
function player(){
 const a=new Audio();a.preload='none';a.src=file('music.mp3?v=2')
 ctx.createMediaElementSource(a).connect(musicOut)
 a.ontimeupdate=()=>{
  if(a!==players?.[0]||!(a.duration-a.currentTime<OVERLAP))return
  const b=players[1];players.reverse();b.currentTime=0
  b.play().catch(()=>{})
 }
 // If the other player was refused, this one simply starts again.
 a.onended=()=>{if(players[0].paused&&musicOn()){players[0].currentTime=0;players[0].play().catch(()=>{})}}
 return a
}
const musicOn=()=>wish.on&&wish.music&&!away&&touched
let starting=false
function play(){
 if(!ctx||!musicOn()){rest();return}
 if(!players)players=[player(),player()]
 if(!players[0].paused||starting)return
 starting=true
 players[0].play().catch(()=>{}).then(()=>{starting=false;if(!musicOn())rest()})
}
function rest(){if(players)for(const a of players)if(!a.paused)a.pause()}
// ---- settings
export function sound(){return wish}
export function change(k,v){
 wish[k]=v
 // Asking for one sound while everything is muted means: let me hear it.
 if((k==='steps'||k==='music')&&v)wish.on=true
 try{localStorage.setItem(KEY,JSON.stringify(wish))}catch{}
 touched=true;wake();levels()
 // Let the level glide down before the players stop.
 if(!musicOn())setTimeout(()=>{if(!musicOn())rest()},300)
 if(ctx&&!wanted())setTimeout(()=>{if(!wanted()&&ctx.state==='running')ctx.suspend().catch(()=>{})},400)
 for(const f of watchers)f()
}
export function watch(f){watchers.add(f)}
let tried=0
export function sample(floor){
 const now=performance.now()
 if(now-tried<240)return
 tried=now
 if(!plant(floor)&&ctx)setTimeout(()=>plant(floor),330)
}
// ---- life of the page
// A visitor who came by a click on another page of the site is allowed sound at once.
// Everyone else hears it from the first touch or key.
export function arrive(){
 if(ctx||touched||away||!wanted())return
 const rule=navigator.getAutoplayPolicy?.('audiocontext')
 if(rule&&rule!=='allowed')return
 open()
 if(!ctx)return
 const go=()=>{if(ctx.state==='running'&&!touched){touched=true;wake()}}
 ctx.addEventListener('statechange',go);go()
}
const first=e=>{
 if(e.type==='keydown'&&(e.key==='Escape'||e.key==='Tab'))return
 touched=true
 if(!ctx||ctx.state!=='running'||musicOn()&&(!players||players[0].paused))wake()
}
// Browsers open sound on these events only. A finger counts when it lifts.
for(const type of ['pointerdown','pointerup','touchend','keydown','click'])addEventListener(type,first,{capture:true,passive:true})
document.addEventListener('visibilitychange',()=>{
 away=document.hidden
 if(away){rest();ctx?.suspend().catch(()=>{})}else wake()
})
addEventListener('pagehide',()=>{rest();ctx?.suspend().catch(()=>{})})
export const state=()=>({state:ctx?.state,now:ctx?.currentTime,playing:players?.map(a=>!a.paused),at:players?.map(a=>a.currentTime),sounding,steps:stepsOut?.gain.value,music:musicOut?.gain.value,loaded:Object.keys(loaded).filter(k=>loaded[k])})
