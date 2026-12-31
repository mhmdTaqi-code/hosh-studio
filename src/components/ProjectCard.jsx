import { useI18n, pick } from "../lib/i18n.jsx";
import { Icon } from "./Studio.jsx";

const steps = [
  ["وصف البيت", "The brief", "تكتب مثلاً «بيت بطابقين على أرض ١٠ × ٢٠ م، بثلاث غرف نوم وصالة ومطبخ ومرآب».", "For example, a two-storey home on a 10 × 20 m plot with three bedrooms, a living room, kitchen and garage."],
  ["توزيع الفراغات", "Floor plan", "يقترح الذكاء الاصطناعي توزيع الغرف على الطوابق، ويحدّد أبعادها ومواقع الأبواب والشبابيك.", "AI proposes a layout for each floor, including room dimensions and the positions of doors and windows."],
  ["بناء النموذج", "Revit model", "يقرأ Revit المخطّط ويُنشئ الجدران والأبواب والشبابيك كعناصر منفصلة تقدر تعدّلها.", "Revit creates individual walls, doors and windows from the plan. You can then edit each element."]
];

function Workflow() {
  const { isAr } = useI18n();
  return <div className="process" id="systems">
    <h4>{isAr ? "كيف يعمل تركيب؟" : "How does TarkeebAI work?"}</h4>
    <ol>{steps.map(([ar,en,desc,info],i) => <li key={en}>
      <div><span dir="ltr">0{i+1}</span><strong>{isAr ? ar : en}</strong></div>
      <p>{isAr ? desc : info}</p>
    </li>)}</ol>
    <details>
      <summary>{isAr ? "خلف الكواليس البرمجية" : "Under the hood"}<Icon name="down"/></summary>
      {isAr ? <>
        <p>سير العمل <bdi>(Pipeline)</bdi> هو تسلسل الخطوات اللي توصل الوصف بالنموذج. كل خطوة تستلم نتيجة الخطوة اللي قبلها، وثلاث خدمات تتبادل البيانات عبر بروتوكول <bdi>MCP</bdi>.</p>
        <p>تُحفظ حدود الغرف والفتحات في ملف <bdi>JSON</bdi>. بعد فحص بنية الملف، يبحث البرنامج في نسخة محلية من توثيق <bdi>Revit API</bdi> عن الأوامر المناسبة. تنفّذها إضافة <bdi>pyRevit</bdi> داخل المشروع المفتوح.</p>
        <p>النموذج الأوّلي يحتاج مراجعة المعماري. حالياً، يتكوّن الجدار المنحني من مقاطع مستقيمة قصيرة.</p>
      </> : <>
        <p>The pipeline is the sequence from description to model. Each step takes the previous step’s output. Three services exchange the data using MCP.</p>
        <p>Room boundaries and openings are stored in JSON. After checking the file structure, the system looks up the relevant commands in a local copy of the Revit API documentation. A pyRevit tool runs them in the open project.</p>
        <p>The initial model needs architectural review. Curved walls currently use short straight segments.</p>
      </>}
    </details>
  </div>;
}

const software = [
  ["Streamix","streamix","منصّة البث الفائزة في مسابقة DevSprint 2025","Live streaming platform that won DevSprint 2025"],
  ["Revit Team Hub","revit-team-hub","مزامنة عمل الفريق على مشروع Revit مشترك","Sync a team’s changes to a shared Revit project"],
  ["SketchUp Team Hub","sketchup-team-hub","مشاركة النموذج بين مستخدمي إصدارات SketchUp المختلفة","Share a model across different SketchUp versions"]
];

export default function ProjectCard({ project, onOpen }) {
  const { isAr, t } = useI18n();
  const title = pick(isAr, project.title, project.titleAr);
  const subtitle = pick(isAr, project.subtitle, project.subtitleAr);
  const tarkeeb = project.id === "seed-tarkeeb";
  const open = () => onOpen(project);
  const github = /^https:\/\/(www\.)?github\.com\//.test(project.href);
  return <>
    <article className="archive-project">
      <div className="archive-body">
        <div className="archive-copy">
          <h3><bdi>{title}</bdi></h3>
          <p>{subtitle}</p>
          <div className="archive-links">
            <button type="button" className="solid-action" onClick={open}>{isAr ? "تفاصيل المشروع" : "Project details"}<Icon name="arrow"/></button>
            {github && <a href={project.href} target="_blank" rel="noreferrer"><Icon name="github"/>GitHub<Icon name="diagonal"/></a>}
          </div>
        </div>
        {project.cover && <button type="button" className="archive-cover" onClick={open} aria-label={t("viewProject")+" · "+title}>
          <img src={project.cover} alt="" loading="lazy" decoding="async" width="900" height="600"/>
        </button>}
      </div>
      {tarkeeb && <Workflow/>}
    </article>
    {tarkeeb && <div className="software-links">{software.map(([name,repo,ar,en]) =>
      <a key={repo} href={"https://github.com/mhmdTaqi-code/"+repo} target="_blank" rel="noreferrer">
        <div><strong dir="ltr">{name}</strong><Icon name="diagonal"/></div><span>{isAr ? ar : en}</span>
      </a>)}</div>}
  </>;
}
