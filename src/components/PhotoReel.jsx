import { useEffect, useMemo, useRef, useState } from "react";

// Pair the long river views with tighter courtyard shots on wide screens.
const lineups = {
  hospital: ["site","eastglazing","welcome","garden","fold","eastlounge","main","room","gate","emergency"],
  tower: ["northface","spine","lounge","gates","reception","skywalk","gardenroom","entry","dining"],
  nafas: ["site","pavilion","landscape","terrace","steps","walkway","waterfront","outlook","hall"],
  detail: ["court","brick","fountain","shade","arcade","screen","gallery","lawn","lane"],
};
const offsets = {hospital:0, tower:1150, nafas:450, detail:1600};
const COVER_MS = 30_000;
const PHOTO_MS = 5_500;

export function usePlayback() {
  const [paused,setPaused]=useState(()=>{
    try { if(sessionStorage.getItem("photoPause")==="yes") return true; } catch {}
    return matchMedia("(prefers-reduced-motion:reduce)").matches;
  });
  useEffect(()=>{
    const media=matchMedia("(prefers-reduced-motion:reduce)");
    const update=()=>setPaused(media.matches);
    const restore=event=>{
      if(!event.persisted)return;
      try { setPaused(media.matches||sessionStorage.getItem("photoPause")==="yes"); } catch {}
    };
    media.addEventListener("change",update);
    window.addEventListener("pageshow",restore);
    return ()=>{ media.removeEventListener("change",update);window.removeEventListener("pageshow",restore); };
  },[]);
  function toggle(){
    try{sessionStorage.setItem("photoPause",paused?"no":"yes");}catch{}
    setPaused(!paused);
  }
  return {paused,toggle};
}

export default function PhotoReel({project,group,paused}) {
  const container=useRef(null);
  const remaining=useRef(null);
  const [visible,setVisible]=useState(false);
  const [slide,setSlide]=useState({index:0,previous:null});
  const frames=useMemo(()=>{
    const entries=project.renders || [];
    const ordered=lineups[group].map(id=>entries.find(r=>r.id===id || r.thumb?.includes("/"+id+"-"))).filter(Boolean);
    return (ordered.length?ordered:entries).map((r,i)=>({
      src:r.small || r.thumb || r.url,
      // Use the large river cover only when the card itself is wide.
      wide:group==="nafas"&&i===0?r.url:null,
      mobile:i===0?project.mobileCover:null
    }));
  },[project,group]);

  useEffect(()=>{
    const node=container.current;
    let onscreen=!window.IntersectionObserver;
    const update=()=>setVisible(onscreen&&!document.hidden);
    const observer=window.IntersectionObserver && new IntersectionObserver(([entry])=>{
      onscreen=entry.intersectionRatio>=.2;
      update();
    },{threshold:[0,.2]});
    observer?.observe(node);
    document.addEventListener("visibilitychange",update);
    update();
    return ()=>{observer?.disconnect();document.removeEventListener("visibilitychange",update);};
  },[]);

  useEffect(()=>{
    if(!visible||paused||frames.length<2)return;
    let cancelled=false, advanced=false, timer;
    // Count only visible time, including when returning to the riverfront further down the page.
    const duration=slide.index===0 ? COVER_MS : PHOTO_MS;
    const delay=remaining.current ?? (duration+(slide.previous===null?offsets[group]:0));
    const deadline=performance.now()+delay;
    const preload=async()=>{
      for(let step=1;step<frames.length&&!cancelled;step++){
        const index=(slide.index+step)%frames.length;
        const img=new Image();
        img.decoding="async";
        img.fetchPriority="low";
        img.src=source(frames[index]);
        try{await img.decode();}catch{continue;}
        if(cancelled)return;
        timer=setTimeout(()=>{
          advanced=true;
          setSlide({index,previous:slide.index});
        },Math.max(0,deadline-performance.now()));
        return;
      }
    };
    timer=setTimeout(preload,navigator.connection?.saveData?delay:delay-1650);
    return ()=>{
      cancelled=true;
      clearTimeout(timer);
      remaining.current=advanced ? null : Math.max(0,deadline-performance.now());
    };
  },[visible,paused,frames,slide,group]);

  function source(frame){
    if(frame.mobile&&matchMedia("(max-width:480px), (max-width:959px) and (max-resolution:1.5dppx)").matches)return frame.mobile;
    if(frame.wide&&matchMedia("(min-width:781px)").matches&&!navigator.connection?.saveData)return frame.wide;
    return frame.src;
  }
  const current=frames[slide.index];
  return <span className="photo-reel" ref={container} aria-hidden="true">
    {current && <img key={slide.index} alt="" src={source(current)} decoding={slide.previous===null?"sync":"async"}
      fetchpriority={group==="hospital"||group==="tower"?"high":"auto"} loading={group==="detail"||group==="nafas"?"lazy":"eager"} />}
    {slide.previous!==null && <img className="reel-out" key={slide.previous}
      alt="" src={source(frames[slide.previous])} decoding="async" />}
  </span>;
}
