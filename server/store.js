import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Overridable so a container can point these at a mounted volume; the content
// and the uploads must outlive any single deploy.
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, "data");
const DB_PATH = path.join(DATA_DIR, "db.json");

export const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(__dirname, "uploads");

export const newId = () => crypto.randomBytes(8).toString("hex");

const SEED = {
  settings: {
    ownerName: "Mohammed Taqi",
    portrait: "",
    email: "mdtqi2p@gmail.com",
    cvUrl: "/Mohammad-Taqi-Portfolio.pdf",
    // Profile links shown under Contact and in the footer; empty ones are hidden.
    links: {
      linkedin: "",
      behance: "",
      github: "https://github.com/mhmdTaqi-code"
    },
    hero: {
      en: "The work is the courtyard.",
      ar: "العمل هو الحوش."
    },
    heroLead: {
      en: "Architect from Baghdad designing healthcare, mixed-use and civic buildings — and building the BIM and AI tools that draw them.",
      ar: "معماري من بغداد أصمم مباني صحية ومتعددة الاستخدامات ومدنية — وأبني أدوات BIM والذكاء الاصطناعي اللي ترسمها."
    },
    about: {
      en: "I studied architecture at Al-Nahrain University, College of Engineering, in Baghdad. Architecture taught me how buildings actually go together; code taught me how to make that knowledge executable. The intersection — architecture × software × AI — is not a coincidence, it's the whole point. TarkeebAI exists because drawing sets and data models are the same language.",
      ar: "درست العمارة في جامعة النهرين، كلية الهندسة، في بغداد. العمارة علمتني كيف تتركب المباني فعلاً؛ والبرمجة علمتني كيف أجعل هذه المعرفة قابلة للتنفيذ. التقاطع — عمارة × برمجة × ذكاء اصطناعي — مو صدفة، هو الفكرة كلها. TarkeebAI موجود لأن مجموعات المخططات ونماذج البيانات لغة واحدة."
    }
  },
  projects: [
    {
      id: "seed-hospital",
      index: "01",
      title: "The Spine Hospital",
      titleAr: "مستشفى العمود الفقري",
      subtitle: "A healing building organised like the human spine",
      subtitleAr: "مبنى علاجي منظَّم مثل العمود الفقري للإنسان",
      year: "2026",
      location: "Baghdad, Iraq",
      locationAr: "بغداد، العراق",
      description:
        "A general hospital read as a body. One continuous circulation spine carries every department the way the spinal column carries the body: solid rectilinear blocks — the vertebrae — hold the clinical programme and express stability, while sculpted organic links between them carry movement, daylight and flexibility. Glazed connectors bring light into the core; planted courtyards with water give patients somewhere calm to recover. One legible axis — easy to find your way along, easy to extend, gentle to be inside.",
      descriptionAr:
        "مستشفى عام يُقرأ كجسد. محور حركة واحد متصل يحمل كل الأقسام مثل ما يحمل العمود الفقري الجسم: كتل صلبة مستطيلة — الفقرات — تحتضن البرنامج الطبي وتعبّر عن الثبات، وبينها وصلات عضوية منحوتة تحمل الحركة والضوء والمرونة. الوصلات الزجاجية تدخل الضوء الطبيعي للقلب، والأفنية المزروعة بالماء تعطي المريض مكان هادئ للتعافي. محور واحد واضح — سهل التنقل، قابل للتوسع، ومريح من الداخل.",
      tags: ["REVIT", "3DS MAX", "HEALTHCARE", "CONCEPT DESIGN"],
      limitation: "",
      href: "",
      cover: "/img/projects/hospital/hero-small.webp",
      renders: [
        { url: "/img/projects/hospital/hero-full.webp", thumb: "/img/projects/hospital/hero-small.webp", label: "Main approach", labelAr: "المدخل الرئيسي" },
        { url: "/img/projects/hospital/massing-top-full.webp", thumb: "/img/projects/hospital/massing-top-small.webp", label: "The spine, end to end", labelAr: "العمود الفقري من طرف لطرف" },
        { url: "/img/projects/hospital/aerial-context-full.webp", thumb: "/img/projects/hospital/aerial-context-small.webp", label: "In its context", labelAr: "في محيطه" },
        { url: "/img/projects/hospital/courtyard-2-full.webp", thumb: "/img/projects/hospital/courtyard-2-small.webp", label: "Healing courtyard", labelAr: "فناء الاستشفاء" },
        { url: "/img/projects/hospital/courtyard-1-full.webp", thumb: "/img/projects/hospital/courtyard-1-small.webp", label: "Water and shade", labelAr: "الماء والظل" },
        { url: "/img/projects/hospital/reception-full.webp", thumb: "/img/projects/hospital/reception-small.webp", label: "Reception", labelAr: "الاستقبال" },
        { url: "/img/projects/hospital/mri-full.webp", thumb: "/img/projects/hospital/mri-small.webp", label: "MRI suite", labelAr: "غرفة الرنين المغناطيسي" },
        { url: "/img/projects/hospital/massing-persp-full.webp", thumb: "/img/projects/hospital/massing-persp-small.webp", label: "Vertebrae and links", labelAr: "الفقرات والوصلات" },
        { url: "/img/projects/hospital/elevation-render-full.webp", thumb: "/img/projects/hospital/elevation-render-small.webp", label: "Street elevation", labelAr: "الواجهة على الشارع" },
        { url: "/img/projects/hospital/massing-white-full.webp", thumb: "/img/projects/hospital/massing-white-small.webp", label: "Massing study", labelAr: "دراسة الكتل" },
        { url: "/img/projects/hospital/site-full.webp", thumb: "/img/projects/hospital/site-small.webp", label: "Site from above", labelAr: "الموقع من الأعلى" },
      ],
      plans: [
        { url: "/img/projects/hospital/plan-ground.webp", label: "Ground floor · 1:500", labelAr: "الطابق الأرضي · ١:٥٠٠" },
        { url: "/img/projects/hospital/plan-first-typical.webp", label: "First floor and typical", labelAr: "الطابق الأول والمتكرر" },
        { url: "/img/projects/hospital/plans-departments.webp", label: "Emergency · Radiology · Operating theatres", labelAr: "الطوارئ · الأشعة · العمليات" },
        { url: "/img/projects/hospital/axo-exploded.webp", label: "Exploded axonometric", labelAr: "أيزومتري مفكك" },
        { url: "/img/projects/hospital/section-1.webp", label: "Section through the ward tower", labelAr: "مقطع عبر برج الردهات" },
        { url: "/img/projects/hospital/section-2.webp", label: "Long section", labelAr: "المقطع الطولي" },
      ],
      concept: [
        { url: "/img/projects/hospital/concept-spine.webp", label: "The spine concept", labelAr: "فكرة العمود الفقري" },
        { url: "/img/projects/hospital/concept-ar.webp", label: "From spine to plan", labelAr: "من العمود الفقري إلى المخطط" },
        { url: "/img/projects/hospital/concept-evolution.webp", label: "Form evolution", labelAr: "تطور الكتلة" },
        { url: "/img/projects/hospital/sidebar-concept.webp", label: "Concept analysis", labelAr: "تحليل الفكرة" },
      ],
      board: { preview: "/img/projects/hospital/board-preview.webp", full: "/img/projects/hospital/board-full.webp" },
      modelId: "",
      order: 0
    },
    {
      id: "seed-tower",
      index: "02",
      title: "Spire of Time Tower",
      titleAr: "برج نبض الزمن",
      subtitle: "A journey from past to future — with City Center Mall",
      subtitleAr: "رحلة من الماضي إلى المستقبل — مع مول سيتي سنتر",
      year: "2026",
      location: "Baghdad, Iraq",
      locationAr: "بغداد، العراق",
      description:
        "Time read as an architectural journey. An arcaded, courtyarded mass holds the past; a faceted volume between them is the present; a crystalline tower is the future. Three masses, one continuous move — a mall, a public plaza and a landmark spire on one site beside the mosque.",
      descriptionAr:
        "الزمن كرحلة معمارية. كتلة بأروقة وفناء تمسك الماضي، وحجم مشطوف بينهما هو الحاضر، وبرج بلوري هو المستقبل. ثلاث كتل بحركة واحدة متصلة — مول وساحة عامة وبرج معلَم على موقع واحد بجانب الجامع.",
      tags: ["REVIT", "SKETCHUP", "MIXED USE", "HIGH RISE"],
      limitation: "",
      href: "",
      cover: "/img/projects/tower/hero-small.webp",
      renders: [
        { url: "/img/projects/tower/hero-full.webp", thumb: "/img/projects/tower/hero-small.webp", label: "The spire beside the mosque", labelAr: "البرج بجانب الجامع" },
        { url: "/img/projects/tower/watercolor-aerial.webp", label: "The spire in its district", labelAr: "البرج في محيطه" },
        { url: "/img/projects/tower/aerial-full.webp", thumb: "/img/projects/tower/aerial-small.webp", label: "Aerial over the district", labelAr: "منظر جوي" },
        { url: "/img/projects/tower/watercolor-site.webp", label: "Site, from above", labelAr: "الموقع من الأعلى" },
        { url: "/img/projects/tower/atrium-full.webp", thumb: "/img/projects/tower/atrium-small.webp", label: "Mall atrium", labelAr: "أتريوم المول" },
        { url: "/img/projects/tower/restaurant-full.webp", thumb: "/img/projects/tower/restaurant-small.webp", label: "Restaurant, city edge", labelAr: "المطعم على حافة المدينة" },
        { url: "/img/projects/tower/cafe-full.webp", thumb: "/img/projects/tower/cafe-small.webp", label: "Café beneath the structure", labelAr: "الكافيه تحت الإنشاء" },
        { url: "/img/projects/tower/cinema-full.webp", thumb: "/img/projects/tower/cinema-small.webp", label: "Cinema", labelAr: "السينما" },
        { url: "/img/projects/tower/massing-full.webp", thumb: "/img/projects/tower/massing-small.webp", label: "Massing model", labelAr: "ماكيت الكتل" }
      ],
      plans: [
        { url: "/img/projects/tower/plan-basement.webp", label: "Basement · parking", labelAr: "الطابق السفلي · المواقف" },
        { url: "/img/projects/tower/plan-ground.webp", label: "Ground floor", labelAr: "الطابق الأرضي" },
        { url: "/img/projects/tower/plan-first.webp", label: "First floor", labelAr: "الطابق الأول" },
        { url: "/img/projects/tower/plan-second.webp", label: "Second floor", labelAr: "الطابق الثاني" },
        { url: "/img/projects/tower/elevation-front.webp", label: "Front elevation", labelAr: "الواجهة الأمامية" },
        { url: "/img/projects/tower/elevation-side.webp", label: "Side elevation", labelAr: "الواجهة الجانبية" },
        { url: "/img/projects/tower/section-aa.webp", label: "Section A–A", labelAr: "المقطع أ–أ" },
        { url: "/img/projects/tower/section-bb.webp", label: "Section B–B", labelAr: "المقطع ب–ب" },
        { url: "/img/projects/tower/structure-iso.webp", label: "Structural isometric", labelAr: "الأيزومتري الإنشائي" },
        { url: "/img/projects/tower/site.webp", label: "Site plan", labelAr: "مخطط الموقع" }
      ],
      concept: [
        { url: "/img/projects/tower/concept-diagram.webp", label: "Past + present = future", labelAr: "ماضٍ + حاضر = مستقبل" },
        { url: "/img/projects/tower/concept-sketch.webp", label: "First sketch", labelAr: "الاسكتش الأول" },
        { url: "/img/projects/tower/concept-mass.webp", label: "Mass analysis", labelAr: "تحليل الكتل" }
      ],
      board: { preview: "/img/projects/tower/board-preview.webp", full: "/img/projects/tower/board-full.webp" },
      modelId: "",
      order: 1
    },
    {
      id: "seed-tarkeeb",
      index: "03",
      title: "TarkeebAI",
      titleAr: "تركيب AI",
      subtitle: "Describe a house in plain language, get it modelled in Revit",
      subtitleAr: "اوصف البيت بلغتك، ويتبني بالـ Revit",
      year: "2026",
      location: "Open source",
      locationAr: "مفتوح المصدر",
      description:
        "An open-source pipeline that turns a written brief into real Revit geometry. Three MCP servers work together: one invents the floor plan as JSON, one looks up exact Revit 2026 API semantics from a local vector database, and one drives Revit itself to build the walls, doors and windows. It carries Iraqi construction standards — multi-layer wall types, 25 cm plot perimeter, column joins — so what it draws is buildable, not just plausible.",
      descriptionAr:
        "بايبلاين مفتوح المصدر يحوّل وصفاً مكتوباً إلى هندسة حقيقية داخل Revit. ثلاثة خوادم MCP تشتغل سوية: واحد يخترع المخطط كـ JSON، وواحد يجيب دلالات واجهة Revit 2026 من قاعدة متجهات محلية، وواحد يشغّل Revit نفسه لبناء الجدران والأبواب والشبابيك. يحمل معايير البناء العراقية — جدران متعددة الطبقات، ٢٥ سم على حدود القطعة، ربط الأعمدة — حتى يطلع اللي يرسمه قابل للتنفيذ، مو بس معقول.",
      tags: ["PYTHON", "MCP", "REVIT API", "PYREVIT", "RAG", "LLM"],
      limitation: "Curved walls are approximated by straight segments.",
      href: "https://github.com/mhmdTaqi-code/PlanForgeRevit",
      cover: "/img/projects/tarkeeb/cover-small.webp",
      renders: [
        { url: "/img/projects/tarkeeb/cover-full.webp", thumb: "/img/projects/tarkeeb/cover-small.webp", label: "Brief → plan → Revit", labelAr: "وصف ← مخطط ← Revit" }
      ],
      plans: [],
      concept: [],
      board: null,
      modelId: "",
      order: 2
    }
  ],
  models: [],
  gallery: [],
  messages: []
};

function ensure() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  if (!fs.existsSync(DB_PATH)) {
    fs.writeFileSync(DB_PATH, JSON.stringify(SEED, null, 2), "utf8");
  }
}

export function getDb() {
  ensure();
  try {
    const raw = JSON.parse(fs.readFileSync(DB_PATH, "utf8"));
    // fill in any keys added after the file was first written
    return { ...structuredClone(SEED), ...raw, settings: { ...SEED.settings, ...(raw.settings || {}) } };
  } catch {
    return structuredClone(SEED);
  }
}

/** Read-modify-write with an atomic replace so a crash can't leave a half-written db. */
export function mutate(fn) {
  const db = getDb();
  const next = fn(db) ?? db;
  const tmp = `${DB_PATH}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(next, null, 2), "utf8");
  fs.renameSync(tmp, DB_PATH);
  return next;
}
