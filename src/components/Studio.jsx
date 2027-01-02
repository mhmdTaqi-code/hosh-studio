import { useEffect, useRef, useState } from "react";
import { useI18n, pick } from "../lib/i18n.jsx";
import { asset } from "../lib/api.js";
import PhotoReel from "./PhotoReel.jsx";
import { features, model, walk, photos, icons } from "../tours.js";

export function Icon({ name }) {
  return <svg aria-hidden="true" className={"icon icon-" + name} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round"><path d={icons[name]} /></svg>;
}

function Download({ href }) {
  const { isAr, lang } = useI18n();
  return href && <a className="book-link" href={href.endsWith('/Mohammad-Taqi-Portfolio.pdf') ? asset('/portfolio/?lang='+lang) : href} target="_blank" rel="noopener noreferrer">
    <Icon name="download" />{isAr ? "ملف الأعمال" : "Portfolio"} <bdi>PDF</bdi>
  </a>;
}

export function Navigation({ settings, other, nafas }) {
  const { isAr, setLang } = useI18n();
  const [menu, setMenu] = useState(false);
  const [current, setCurrent] = useState("");
  const nav = useRef(null), trigger = useRef(null);
  const links = [["work","العمارة","Architecture"], ...(nafas ? [["nafas","نَفَس","Nafas"]] : []), ...(other ? [["other","البرمجة","Software"]] : []), ["about","عنّي","About"]];
  useEffect(() => {
    const sections = ["work","nafas","studies","other","about","contact"].map(id => document.getElementById(id)).filter(Boolean);
    let frame;
    const locate = () => {
      frame = null;
      const line = window.innerHeight * .33;
      const active = sections.filter(section => section.getBoundingClientRect().top <= line && (section.id !== "nafas" || section.getBoundingClientRect().bottom > line)).at(-1);
      setCurrent(window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 3 ? "contact" : active?.id==="studies" ? "work" : active?.id || "");
    };
    const refresh = () => { if (!frame) frame = requestAnimationFrame(locate); };
    // The anchor may have arrived before the portfolio data.
    const target = document.getElementById(location.hash.slice(1));
    if (target && !window.scrollY) {
      if (target.tagName === "DETAILS") target.open = true;
      target.scrollIntoView({ block:"start", behavior:"instant" });
      // A different text height after the Arabic fonts arrive can cover the heading.
      const position = window.scrollY;
      document.fonts.ready.then(() => {
        if (target.isConnected && location.hash === "#" + target.id && Math.abs(window.scrollY - position) < 2)
          target.scrollIntoView({ block:"start", behavior:"instant" });
      });
    }
    locate();
    window.addEventListener("scroll",refresh,{ passive:true });
    window.addEventListener("resize",refresh);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll",refresh);
      window.removeEventListener("resize",refresh);
    };
  }, []);
  useEffect(() => {
    if (!menu) return;
    const outside = e => { if (!nav.current.contains(e.target)) setMenu(false); };
    const escape = e => { if (e.key === "Escape") { setMenu(false); trigger.current.focus(); } };
    const close = () => setMenu(false);
    document.addEventListener("pointerdown",outside);
    document.addEventListener("focusin",outside);
    document.addEventListener("keydown",escape);
    window.addEventListener("resize",close);
    return () => {
      document.removeEventListener("pointerdown",outside);
      document.removeEventListener("focusin",outside);
      document.removeEventListener("keydown",escape);
      window.removeEventListener("resize",close);
    };
  }, [menu]);
  function language() {
    const next = isAr ? "en" : "ar";
    const url = new URL(location.href);
    url.searchParams.set("lang",next);
    history.replaceState(history.state,"",url);
    setMenu(false);
    setLang(next);
  }
  return <nav className="folio-nav" ref={nav} aria-label={isAr ? "التنقّل الرئيسي" : "Main navigation"}>
    <div className="folio-wrap folio-top" onClick={e => { if (e.target.closest("a")) setMenu(false); }}>
      <a href="#top" className="folio-brand">
        <span dir="ltr">mhmdtaqi<span>.me</span></span>
      </a>
      <button className="folio-menu-toggle" ref={trigger} type="button" aria-expanded={menu} aria-controls="folio-menu" aria-label={isAr ? "القائمة" : "Menu"} onClick={() => setMenu(!menu)}><Icon name={menu ? "close" : "menu"}/></button>
      <div id="folio-menu" className="folio-navlinks" data-active={menu}>
        {links.map(([key,ar,en]) => <a key={key} href={"#" + key} aria-current={current === key ? "location" : undefined}>{isAr ? ar : en}</a>)}
        <Download href={settings.cvUrl}/>
        <a href="#contact" className="small-contact">{isAr ? "تواصل معي" : "Contact"}</a>
      </div>
      <div className="nav-actions">
        <button type="button" className="folio-lang" lang={isAr ? "en" : "ar"} onClick={language}><Icon name="globe"/>{isAr ? "English" : "العربية"}</button>
        <a className="contact-link" href="#contact">{isAr ? "تواصل معي" : "Contact"}<Icon name="diagonal"/></a>
      </div>
    </div>
  </nav>;
}


function Socials({links}) {
  return <div className="socials" dir="ltr">
    {["instagram", "linkedin", "github"].map(network => links?.[network] &&
      <a key={network} href={links[network]} target="_blank" rel="noopener noreferrer">
        <Icon name={network}/>{{instagram:"Instagram",linkedin:"LinkedIn",github:"GitHub"}[network]}
      </a>)}
  </div>;
}

export function Intro({ settings }) {
  const { lang } = useI18n();
  const [failed, setFailed] = useState(false);
  const name = settings.hero?.[lang] || settings.ownerName;
  return <header className="intro" id="portfolio">
    <a className="drawing drawing-tower" href={"/plans/?lang="+lang+"#tower/ground"}
      aria-label={lang==="ar" ? "مخططات برج الزمن" : "Tower of Time floor plans"}/>
    <a className="drawing drawing-spine" href={"/plans/?lang="+lang+"#hospital/ground"}
      aria-label={lang==="ar" ? "مخططات مستشفى العمود الفقري" : "Spine Hospital floor plans"}/>
    <div className="portrait">
      {failed ? <span>MT</span> :
      <img width="640" height="440" src={settings.portrait || asset("/img/portrait-640.webp")} alt="" fetchpriority="high" onError={() => setFailed(true)}/>}
    </div>
    <h1>{name}</h1>
    <p>{settings.heroLead?.[lang] || settings.heroLead?.en}</p>
    <Socials links={settings.links}/>
  </header>;
}

// Touch devices only opt into the one lightweight river preview.
function usePreviewMode() {
  const [mode, setMode] = useState("off");
  useEffect(() => {
    const wide = matchMedia("(min-width: 960px) and (pointer:fine) and (hover:hover)");
    const update = () => setMode(navigator.connection?.saveData ? "off" : wide.matches ? "all" : "river");
    update();
    wide.addEventListener("change",update);
    navigator.connection?.addEventListener?.("change",update);
    return () => {
      wide.removeEventListener("change",update);
      navigator.connection?.removeEventListener?.("change",update);
    };
  }, []);
  return mode;
}

function NafasCard({project, live, paused, preview}) {
  const { lang, isAr:ar } = useI18n();
  const story = "/nafas/model.html?lang="+lang+"&v=113";
  const repo = "https://github.com/mhmdTaqi-code/nafas-baghdad";
  const name = ar ? project.titleAr : project.title;
  return <article className="project-card river-project" id="nafas" aria-labelledby="nafas-name">
    <a className="project-open" href={story} aria-label={ar ? "افتح مجسّم نَفَس 3D" : "Open 3D model of Nafas"}>
      <div className="project-poster" data-orbit={live?"nafas":undefined}>
        <PhotoReel project={project} group="nafas" paused={live || paused}/>
        <span className="place"><Icon name="pin"/>{ar?"الرصافة، بغداد":"Al Rusafa, Baghdad"}</span>
      </div>
    </a>
    {preview && <button type="button" className="river-preview" onClick={() => preview(live)}>
      <Icon name={live?"photo":"cube"}/>
      {live ? (ar?"صور":"Photos") : <>{ar?"معاينة":"Preview"} <bdi dir="ltr">3D</bdi></>}
    </button>}
    <div className="river-info">
      <a className="project-open" href={story}>
        <div className="project-caption">
          <h3 id="nafas-name">{name}</h3>
          <span className="project-go"><Icon name="cube"/>{ar?"المجسّم":"View"} <bdi dir="ltr">3D</bdi></span>
        </div>
      </a>
      <div className="river-copy">
        <strong>{ar?"من شارع الرشيد إلى دجلة":"Al Rashid Street to the Tigris"}</strong>
        <p>{ar?project.descriptionAr:project.description}</p>
        <small>{ar?project.creditAr:project.credit}</small>
      </div>
      <div className="river-extras">
        <a href={story+"#inside/lobby"}>{ar?"داخل الأبنية":"Interiors"}</a>
        <a href={"/nafas/?lang="+lang}>{ar?"الواجهة النهرية":"Elevation"}</a>
        <a href={repo} target="_blank" rel="noreferrer" aria-label={ar?"تحميل مشروع نَفَس المفتوح المصدر من GitHub":"Get the open source project on GitHub"}><Icon name="github"/>GitHub</a>
      </div>
      <div className="project-actions">
        <a href={story+"#walk/shade"}><Icon name="walk"/>{ar?"جولة مشي":"Walk inside"}</a>
        <a href={"/plans/?lang="+lang+"#nafas/board"}><Icon name="plan"/>{ar?"المخططات":"Plans"}</a>
        <a href={"/review/?lang="+lang+"#nafas/site"}><Icon name="photo"/>{ar?"الصور":"Gallery"}</a>
      </div>
    </div>
  </article>;
}

export function TourPicker({ projects, playback, nafas }) {
  const { lang, isAr: ar } = useI18n();
  const mode = usePreviewMode();
  const { paused, toggle:toggleMotion } = playback;
  const [images, setImages] = useState(() => new URLSearchParams(location.search).get("view") !== "3d");
  const [supported, setSupported] = useState(() => typeof WebGL2RenderingContext !== "undefined" && typeof DecompressionStream !== "undefined");
  const canPreview = mode==="all" && supported;
  const riverOnly = mode==="river" && supported && !!nafas;
  const live = (canPreview || riverOnly) && !images;
  const setPreview = photos => {
    const url = new URL(location.href);
    if (photos) url.searchParams.set("view","photos");
    else url.searchParams.set("view","3d");
    history.replaceState(history.state,"",url);
    setImages(photos);
  };
  useEffect(() => {
    if (!live) return;
    let active = true;
    const fallback = () => { if (active) setSupported(false); };
    document.addEventListener("portfolio-model-error",fallback);
    import(/* @vite-ignore */ asset("/spin.js?v=113")).catch(fallback);
    return () => {
      active = false;
      document.removeEventListener("portfolio-model-error",fallback);
    };
  }, [live]);
  useEffect(() => {
    document.dispatchEvent(new Event("portfolio-motion"));
  }, [paused,live]);
  const control = paused ? (ar ? "تشغيل الحركة" : "Play motion") : (ar ? "إيقاف الحركة" : "Pause motion");
  return <section id="work" className="folio-wrap" aria-labelledby="projects-title">
    <div id="model" data-images={!live}>
      <div className="projects-heading">
        <h2 id="projects-title">{ar ? "مشاريع معمارية" : "Architecture"}</h2>
        <div className="view-controls">
          <button type="button" aria-pressed={paused} title={control} aria-label={control} className="project-motion" onClick={toggleMotion}><Icon name={paused ? "play" : "pause"}/></button>
          {canPreview && <div className="switch-view" role="group" aria-label={ar ? "طريقة المعاينة" : "Preview style"}>
            <button type="button" aria-pressed={live} onClick={() => setPreview(false)}><Icon name="cube"/><bdi dir="ltr">3D</bdi></button>
            <button type="button" aria-pressed={images} onClick={() => setPreview(true)}><Icon name="photo"/>{ar ? "صور" : "Photos"}</button>
          </div>}
        </div>
      </div>
      {nafas && <NafasCard project={nafas} live={live} paused={paused} preview={riverOnly ? setPreview : null}/>}
      <div className="project-pair">{features.map(f => {
        const p = projects.find(p => p.id === f.id);
        if (!p) return null;
        const name = pick(ar,p.title,p.titleAr);
        return <article key={f.key} className={"project-card "+f.key} aria-labelledby={f.key+"-name"}>
          <a className="project-open" href={model(f,ar)} aria-label={ar ? "افتح مجسّم "+name+" 3D" : "Open 3D model of "+name}>
            <div className="project-poster" data-orbit={live && canPreview ? f.key : undefined}>
              <PhotoReel project={p} group={f.key} paused={(live && canPreview) || paused}/>
              <span className="place"><Icon name="pin"/>{f.district[ar ? 1 : 0]}{ar ? "، بغداد" : ", Baghdad"}</span>
            </div>
            <div className="project-caption">
              <h3 id={f.key+"-name"}>{name}</h3>
              <span className="project-go"><Icon name="cube"/>{ar ? "المجسّم" : "View"} <bdi dir="ltr">3D</bdi></span>
            </div>
          </a>
          <div className="project-actions">
            <a href={walk(f,ar)} aria-label={ar ? "ابدأ المشي من المدخل الرئيسي في "+name : "Walk from the main entrance of "+name}><Icon name="walk"/>{ar ? "جولة مشي" : "Walk inside"}</a>
            <a href={"/plans/?lang="+lang+"#"+f.key+"/ground"} aria-label={ar ? "مخططات "+name : name+" plans"}><Icon name="plan"/>{ar ? "المخططات" : "Plans"}</a>
            <a href={photos(f,ar)} aria-label={ar ? "صور "+name : "Photos of "+name}><Icon name="photo"/>{ar ? "الصور" : "Gallery"}</a>
          </div>
        </article>;
      })}</div>
    </div>
  </section>;
}

export function Profile({ settings, tower }) {
  const { isAr, lang } = useI18n();
  const image = tower?.renders?.find(r => r.thumb?.includes("/spine-"));
  return <section id="about" className="folio-wrap bio">
    <div className="bio-copy">
      <h2>{isAr ? "عنّي" : "About me"}</h2>
      <p>{settings.about?.[lang] || settings.about?.en}</p>
      <p>{isAr ? <>فزت مع فريقي بالمركز الأول في مسابقة <bdi>DevSprint 2025</bdi> برعاية وزارة الشباب والرياضة، عن مشروع <a href="https://github.com/mhmdTaqi-code/streamix" target="_blank" rel="noreferrer">Streamix</a>، منصّة تجمع البث المباشر والمحادثات واجتماعات الفيديو والألعاب الجماعية.</> :
        <>My team won first place at DevSprint 2025, sponsored by Iraq’s Ministry of Youth and Sports. We built <a href="https://github.com/mhmdTaqi-code/streamix" target="_blank" rel="noreferrer">Streamix</a> for live streaming, chat, video meetings and multiplayer games.</>}</p>
      <Download href={settings.cvUrl}/>
    </div>
    {image && <a className="interior" href={"/review/?lang="+lang+"#tower/spine"}>
      <img src={image.thumb} alt={pick(isAr,image.label,image.labelAr)} loading="lazy" decoding="async" width="800" height="450"/>
      <span>{isAr ? "داخل برج الزمن" : "Inside the Tower of Time"}<Icon name="diagonal"/></span>
    </a>}
  </section>;
}
