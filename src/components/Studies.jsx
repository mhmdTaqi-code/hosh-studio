import { useI18n } from "../lib/i18n.jsx";
import PhotoReel from "./PhotoReel.jsx";
import { Icon } from "./Studio.jsx";

function Study({ id, project, featured, playback }) {
  const { lang, isAr } = useI18n();
  const local = (entry, key) => isAr ? entry[key+"Ar"] : entry[key];
  const name = local(project,"title");
  const photo = scene => "/review/?lang="+lang+"#"+id+"/"+scene;
  const story = "/nafas/?lang="+lang;
  const plan = "/plans/?lang="+lang+"#"+id+"/"+project.plans[0].id;
  if(id==="syntax") return <article className="study syntax" id={id}>
    <a className="study-image" href={plan} aria-label={isAr?"تكبير خريطة شارع الرشيد":"Enlarge Al Rasheed Street map"}>
      <img loading="lazy" decoding="async" src={project.cover} alt={name}/>
    </a>
    <div className="study-body">
      <span className="study-category">{local(project,"district")}</span>
      <h3><a href={plan}>{name}</a></h3>
      <div className="study-links"><a href={plan}><Icon name="plan"/>{isAr?"تكبير الخريطة":"Enlarge map"}</a></div>
    </div>
  </article>;
  const image = entry => <a className="project-open study-image" href={featured && entry.id==="site" ? story : photo(entry.id)} key={entry.id}
      aria-label={featured ? name+" · "+(entry.id==="site" ? (isAr?"الواجهة النهرية":"Riverfront") : (isAr?"معرض الصور":"Gallery")) : name+" · "+local(entry,"label")}>
    {featured ? <PhotoReel project={project} group={entry.id==="site"?"nafas":"detail"} paused={playback.paused}/>
      : <img loading="lazy" decoding="async" src={project.cover || entry.small} alt={local(entry,"label")} />}
  </a>;
  return <article className={"study "+id} id={id} aria-labelledby={id+"-name"}>
    <div className="study-images">
      {image(project.renders[0])}
      {featured && image(project.renders.find(r=>r.id==="court"))}
    </div>
    <div className="study-body">
      <span className="study-category">{local(project,"district")}{featured && (isAr ? "، بغداد · تصميم حضري جماعي" : ", Baghdad · Urban design · Group project")}</span>
      <h3 id={id+"-name"}><a href={featured ? story : photo("site")}>{name}{featured && (isAr ? " · من شارع الرشيد إلى دجلة" : " · Al Rashid Street to the Tigris")}</a></h3>
      <p>{local(project,"description")}</p>
      <div className="study-links">
        {featured && <a className="river-link" href={story}>{isAr?"استكشف الواجهة النهرية":"Explore the riverfront"}<Icon name="arrow"/></a>}
        <a href={photo("site")} aria-label={name+" · "+(isAr?"معرض الصور":"Gallery")}><Icon name="photo"/>{isAr?"الصور":"Gallery"}</a>
        <a href={plan} aria-label={name+" · "+(isAr?"المخططات واللوحات":"Drawings and boards")}><Icon name="plan"/>
          {featured ? (isAr?"اللوحة النهائية والمخططات":"Final board & plans") : (isAr?"المخططات":"Plans")}
        </a>
      </div>
    </div>
  </article>;
}

export default function Studies({projects,playback}) {
  const { isAr } = useI18n();
  const { nafas, ...others } = projects;
  if (!nafas) return null;
  return <div className="folio-wrap work-collection">
    <Study id="nafas" project={nafas} featured playback={playback}/>
    <section id="studies" aria-labelledby="studies-title">
      <div className="projects-heading"><h2 id="studies-title">{isAr ? "تحليل حضري" : "Urban analysis"}</h2></div>
      <div className="study-grid">{Object.entries(others).map(([id,project])=>
        <Study id={id} key={id} project={project}/>)}</div>
    </section>
  </div>;
}
