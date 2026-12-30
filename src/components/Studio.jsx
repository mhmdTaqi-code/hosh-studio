import { useEffect, useRef, useState } from "react";
import { useI18n, pick } from "../lib/i18n.jsx";
import { asset } from "../lib/api.js";
import { features, model, walk, photos, icons } from "../tours.js";

export function Icon({ name }) {
  return <svg aria-hidden="true" className={"icon icon-" + name} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round"><path d={icons[name]} /></svg>;
}

function Download({ href }) {
  const { isAr } = useI18n();
  return href && <a className="book-link" href={href} target="_blank" rel="noopener noreferrer">
    <Icon name="download" />{isAr ? "ملف الأعمال" : "Portfolio"} <bdi>PDF</bdi>
  </a>;
}

export function Navigation({ settings, other }) {
  const { isAr, setLang } = useI18n();
  const [menu, setMenu] = useState(false);
  const [current, setCurrent] = useState("");
  const nav = useRef(null), trigger = useRef(null);
  const links = [["work","المشاريع","Projects"], ...(other ? [["other","مشاريع أخرى","Other projects"]] : []), ["about","عنّي","About"]];
  useEffect(() => {
    const sections = ["work","other","about","contact"].map(id => document.getElementById(id)).filter(Boolean);
    let frame;
    const locate = () => {
      frame = null;
      const active = sections.filter(section => section.getBoundingClientRect().top <= window.innerHeight * .33).at(-1);
      setCurrent(window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 3 ? "contact" : active?.id || "");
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
        <svg width="40" height="44" viewBox="0 0 40 44" fill="none" aria-hidden="true">
          <path d="M2 40V20C2 10 9.8 2 20 2S38 10 38 20V40H30V20A10 10 0 0 0 10 20V40Z" fill="currentColor"/>
          <path d="M16 40V20a4 4 0 0 1 8 0v20Z" fill="var(--clay)" />
        </svg>
        <span>{isAr ? "محمد تقي" : settings.ownerName}<small>{isAr ? "معماري  ·  بغداد" : "Architect  ·  Baghdad"}</small></span>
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

export function Courtyard({ settings }) {
  const { isAr, lang } = useI18n();
  const [failed, setFailed] = useState(false);
  const headline = settings.hero?.[lang] || settings.hero?.en || settings.ownerName;
  // Split only this particular slogan. Custom editor text stays intact.
  const parts = headline.match(/^(العمل هو|The work is) (الحوش\.?|the courtyard\.?)$/);
  const photo = <span className="portrait">
    <span className="portrait-frame">
      {failed ? <span className="monogram">MT</span> :
      <picture>
        {!settings.portrait && <source type="image/webp" srcSet={asset("/img/portrait-640.webp")}/>}
        <img width="640" height="440" src={settings.portrait || asset("/img/portrait-960.jpg")} alt={isAr ? "محمد تقي" : settings.ownerName} fetchpriority="high" onError={() => setFailed(true)} />
      </picture>}
    </span>
  </span>;
  return <header className="courtyard" id="portfolio">
    <div aria-hidden="true" className="draft draft-tower"></div>
    <div aria-hidden="true" className="draft draft-hospital"></div>
    <div className={"headline" + (parts ? "" : " custom-heading")}>
      <h1 className="sr-only">{headline}</h1>
      {parts && <span className="title-start" aria-hidden="true">{parts[1]}</span>}
      {photo}
      <span className="title-end" aria-hidden="true">{parts ? parts[2] : headline}</span>
    </div>
    <p>{settings.heroLead?.[lang] || settings.heroLead?.en}</p>
  </header>;
}

export function TourPicker({ projects }) {
  const { lang, isAr: ar } = useI18n();
  const [paused, setPaused] = useState(false);
  const [images, setImages] = useState(() => new URLSearchParams(location.search).get("view") === "photos");
  const setPreview = photos => {
    const url = new URL(location.href);
    if (photos) url.searchParams.set("view","photos");
    else url.searchParams.delete("view");
    history.replaceState(history.state,"",url);
    setImages(photos);
  };
  const [supported, setSupported] = useState(() => typeof WebGL2RenderingContext !== "undefined" && typeof DecompressionStream !== "undefined" && !navigator.connection?.saveData);
  useEffect(() => {
    const fallback = () => setSupported(false);
    document.addEventListener("portfolio-model-error", fallback);
    return () => document.removeEventListener("portfolio-model-error", fallback);
  }, []);
  useEffect(() => { document.dispatchEvent(new Event("portfolio-motion")); }, [paused, images, supported]);
  const control = paused ? (ar ? "تشغيل الحركة" : "Play motion") : (ar ? "إيقاف الحركة" : "Pause motion");
  return <section id="work" className="folio-wrap" aria-labelledby="projects-title">
    <div id="model" data-images={images || !supported}>
      <div className="projects-heading">
        <h2 id="projects-title">{ar ? "مشاريع مختارة" : <><span>Selected </span>projects</>}</h2>
        <i className="rule"/>
        {supported && <div className="view-controls">
          <div className="switch-view" role="group" aria-label={ar ? "طريقة عرض المشروعين" : "Project preview style"}>
            <button type="button" aria-pressed={!images} onClick={() => setPreview(false)}><Icon name="cube"/><bdi dir="ltr">3D</bdi></button>
            <button type="button" aria-pressed={images} onClick={() => setPreview(true)}><Icon name="photo"/>{ar ? "صور" : "Photos"}</button>
          </div>
          <button type="button" aria-pressed={paused} disabled={images} title={control} aria-label={control} className="project-motion" onClick={() => setPaused(!paused)}><Icon name={paused ? "play" : "pause"}/></button>
        </div>}
      </div>
      <div className="project-pair">{features.map(f => {
        const p = projects.find(p => p.id === f.id);
        if (!p) return null;
        const name = pick(ar,p.title,p.titleAr);
        return <article key={f.key} className="project-card" aria-labelledby={f.key+"-name"}>
          <a className="project-open" href={model(f,ar)} aria-label={ar ? "افتح مجسّم "+name+" 3D" : "Open 3D model of "+name}>
            <div className="project-poster" data-orbit={f.key}>
              <img src={p.cover || p.renders[0].url} alt="" decoding="async"/>
            </div>
            <div className="project-caption">
              <div>
                <div className="project-location"><bdi dir="ltr">{p.index}</bdi>{f.district[ar ? 1 : 0]}</div>
                <h3 id={f.key+"-name"}>{name}</h3>
              </div>
              <span className="project-go"><Icon name="cube"/>{ar ? "افتح المجسّم" : "Open 3D"}</span>
            </div>
          </a>
          <div className="project-actions">
            <a href={walk(f,ar)} aria-label={ar ? "امشِ في "+name : "Walk through "+name}><Icon name="walk"/>{ar ? "امشِ بالداخل" : "Walk inside"}</a>
            <a href={"/plans/?lang="+lang+"#"+f.key+"/ground"} aria-label={ar ? "مخططات "+name : name+" plans"}><Icon name="plan"/>{ar ? "المخططات" : "Plans"}</a>
            <a href={photos(f,ar)} aria-label={ar ? "صور "+name : "Photos of "+name}><Icon name="photo"/>{ar ? "معرض الصور" : "Gallery"}</a>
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
      <Download href={settings.cvUrl}/>
    </div>
    {image && <a className="interior" href={"/review/?lang="+lang+"#tower/spine"}>
      <img src={image.thumb} alt={pick(isAr,image.label,image.labelAr)} loading="lazy" decoding="async" width="800" height="450"/>
      <span>{isAr ? "داخل برج الزمن" : "Inside the Tower of Time"}<Icon name="diagonal"/></span>
    </a>}
  </section>;
}
