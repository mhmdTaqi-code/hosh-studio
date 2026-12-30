import { useI18n, pick } from "../lib/i18n.jsx";
import { Icon } from "./Studio.jsx";

const system = [
  ["الوصف", "Brief", "LLM · RAG", "تحليل وصف البيت ومتطلبات الغرف", "Read the brief and identify the rooms."],
  ["الربط", "Protocol", "MCP", "نقل المخطّط وأبعاد الغرف إلى أدوات النمذجة", "Pass the plan and room dimensions to the modelling tools."],
  ["النمذجة", "Model", "Revit · pyRevit", "بناء الجدران وفتحات الأبواب والشبابيك", "Build walls, doors and windows."],
  ["العرض", "Preview", "SVG · glTF", "عرض المخطّط والمجسّم في المتصفّح", "Show the plan and model in the browser."]
];

function Workflow() {
  const { isAr } = useI18n();
  return <details className="process" id="systems">
    <summary>{isAr ? "شلون يتحوّل الوصف إلى نموذج Revit؟" : "How does a brief become a Revit model?"}<Icon name="down"/></summary>
    <ol>{system.map(([ar,en,tool,desc,info]) => <li key={en}>
      <strong>{isAr ? ar : en}</strong>
      <bdi>{tool}</bdi>
      <p>{isAr ? desc : info}</p>
    </li>)}</ol>
    <p>{isAr ? "حالياً يمثّل البرنامج الجدران المنحنية بمقاطع مستقيمة قصيرة." : "The tool currently approximates curved walls with short straight segments."}</p>
  </details>;
}

export default function ProjectCard({ project, onOpen }) {
  const { isAr, t } = useI18n();
  const title = pick(isAr, project.title, project.titleAr);
  const subtitle = pick(isAr, project.subtitle, project.subtitleAr);
  const location = pick(isAr, project.location, project.locationAr);
  const tarkeeb = project.id === "seed-tarkeeb";
  const open = () => onOpen(project);
  const github = /^https:\/\/(www\.)?github\.com\//.test(project.href);
  return <article className="archive-project">
    <div className="archive-body">
      {project.cover && <button type="button" className="archive-cover" onClick={open} aria-label={t("viewProject")+" · "+title}>
        <img src={project.cover} alt="" loading="lazy" decoding="async"/>
      </button>}
      <div className="archive-copy">
        <div className="project-location"><bdi dir="ltr">{project.index}</bdi>{[location,project.year].filter(Boolean).join(" · ")}</div>
        <h3><bdi>{title}</bdi></h3>
        <p>{subtitle}</p>
        {tarkeeb && <p className="description">{isAr
          ? "اكتب مساحة الأرض وعدد الغرف والطوابق. يرتّب تركيب المساحات على مخطّط، ويبني الجدران والأبواب والشبابيك داخل Revit."
          : "Enter the plot size, rooms and number of floors. TarkeebAI lays out a plan and builds the walls, doors and windows in Revit."}</p>}
        <div className="archive-links">
          <button type="button" className="solid-action" onClick={open}>{isAr ? "تفاصيل المشروع" : "Project details"}<Icon name="arrow"/></button>
          {github && <a href={project.href} target="_blank" rel="noreferrer">{t("sourceOnGithub")} <Icon name="diagonal"/></a>}
        </div>
      </div>
    </div>
    {tarkeeb && <Workflow/>}
  </article>;
}
