import { useI18n } from "../lib/i18n.jsx";
import { Icon } from "./Studio.jsx";

function Study({ id, project }) {
  const { lang, isAr } = useI18n();
  const local = (entry, key) => isAr ? entry[key+"Ar"] : entry[key];
  const name = local(project,"title");
  const photo = scene => "/review/?lang="+lang+"#"+id+"/"+scene;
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
  return <article className={"study "+id} id={id} aria-labelledby={id+"-name"}>
    <a className="project-open study-image" href={photo(project.renders[0].id)}>
      <img loading="lazy" decoding="async" src={project.cover || project.renders[0].small} alt={name}/>
    </a>
    <div className="study-body">
      <span className="study-category">{local(project,"district")}</span>
      <h3 id={id+"-name"}><a href={photo("site")}>{name}</a></h3>
      <p>{local(project,"description")}</p>
      <div className="study-links">
        <a href={photo("site")}><Icon name="photo"/>{isAr?"الصور":"Gallery"}</a>
        <a href={plan}><Icon name="plan"/>{isAr?"المخططات":"Plans"}</a>
      </div>
    </div>
  </article>;
}

export default function Studies({projects}) {
  const { isAr } = useI18n();
  const others = Object.entries(projects).filter(([id])=>id!=="nafas");
  if (!others.length) return null;
  return <div className="folio-wrap work-collection">
    <section id="studies" aria-labelledby="studies-title">
      <div className="projects-heading"><h2 id="studies-title">{isAr ? "تحليل حضري" : "Urban analysis"}</h2></div>
      <div className="study-grid">{others.map(([id,project])=>
        <Study id={id} key={id} project={project}/>)}</div>
    </section>
  </div>;
}
