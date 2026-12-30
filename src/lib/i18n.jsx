import { createContext, useContext, useEffect, useMemo, useState } from "react";

const STRINGS = {
  en: {
    work: "Selected work",
    workLead: "Buildings, the drawings behind them, and the tools that draw them.",
    gallery: "Gallery",
    galleryLead: "Architectural renders and 3D work.",
    model: "The model",
    modelLead: "A real project model, streamed into the browser. Drag to orbit, scroll to zoom.",
    systems: "BIM · AI",
    systemsLead: "How TarkeebAI turns a written brief into a buildable Revit model.",
    about: "About",
    contact: "Contact",
    contactLead: "Open to architecture roles, design collaborations and BIM automation work.",
    email: "Email me",
    cv: "Download portfolio · PDF",
    shaded: "Shaded",
    wireframe: "Wireframe",
    loading: "Loading",
    noModel: "No model published yet",
    noModelHint: "Upload one from the admin dashboard.",
    awaitingRender: "Awaiting render",
    knownLimitation: "Known limitation",
    dragToOrbit: "Drag to orbit · scroll to zoom",
    portraitMissing: "Portrait not set",
    views: "Views",
    drawings: "Drawings",
    concept: "Concept",
    board: "Presentation board",
    boardHint: "The full panel — open it to pan and zoom at full resolution",
    openBoard: "Open the full board",
    close: "Close",
    reset: "Reset",
    zoomHint: "Scroll to zoom · drag to pan · double-click to fit",
    viewProject: "View project",
    year: "Year",
    location: "Location",
    yourName: "Your name",
    yourEmail: "Your email",
    yourMessage: "Message",
    send: "Send message",
    sending: "Sending…",
    sent: "Message sent",
    sentBody: "Thank you — I'll get back to you at the address you gave.",
    sourceOnGithub: "Source on GitHub",
    contactDirect: "Write to me directly — I read every message.",
    modelUnavailable: "The 3D model could not be loaded here"
  },
  ar: {
    work: "أعمال مختارة",
    workLead: "مباني، ومخططاتها، والأدوات اللي ترسمها.",
    gallery: "المعرض",
    galleryLead: "رندرات معمارية وأعمال ثلاثية الأبعاد.",
    model: "النموذج",
    modelLead: "نموذج مشروع حقيقي، يُحمّل داخل المتصفح. اسحب للدوران، مرّر للتقريب.",
    systems: "BIM · AI",
    systemsLead: "شلون TarkeebAI يحوّل وصف مكتوب إلى نموذج Revit قابل للتنفيذ.",
    about: "عن",
    contact: "تواصل",
    contactLead: "متاح لفرص العمل المعماري، التعاون بالتصميم، وأتمتة الـ BIM.",
    email: "راسلني",
    cv: "حمّل البورتفوليو · PDF",
    shaded: "مظلل",
    wireframe: "شبكي",
    loading: "جارِ التحميل",
    noModel: "لا يوجد نموذج منشور",
    noModelHint: "ارفع واحداً من لوحة التحكم.",
    awaitingRender: "بانتظار الرندر",
    knownLimitation: "حد معروف",
    dragToOrbit: "اسحب للدوران · مرّر للتقريب",
    portraitMissing: "لم تُضبط الصورة",
    views: "المناظر",
    drawings: "المخططات",
    concept: "الفكرة",
    board: "لوحة العرض",
    boardHint: "اللوحة كاملة — افتحها للتحريك والتقريب بالدقة الكاملة",
    openBoard: "افتح اللوحة كاملة",
    close: "إغلاق",
    reset: "إعادة",
    zoomHint: "مرّر للتقريب · اسحب للتحريك · نقرتان للاحتواء",
    viewProject: "شوف المشروع",
    year: "السنة",
    location: "الموقع",
    yourName: "اسمك",
    yourEmail: "إيميلك",
    yourMessage: "الرسالة",
    send: "أرسل الرسالة",
    sending: "جارِ الإرسال…",
    sent: "وصلت الرسالة",
    sentBody: "شكراً — راح أرد عليك على الإيميل اللي كتبته.",
    sourceOnGithub: "الكود على GitHub",
    contactDirect: "راسلني مباشرة — أقرأ كل رسالة.",
    modelUnavailable: "تعذّر تحميل النموذج ثلاثي الأبعاد هنا"
  }
};

export const SHEETS = [
  { id: "work", en: "WORK", ar: "الأعمال" },
  { id: "model", en: "MODEL", ar: "النموذج" },
  { id: "about", en: "ABOUT", ar: "عنّي" },
  { id: "systems", en: "BIM · AI", ar: "BIM · AI" },
  { id: "contact", en: "CONTACT", ar: "تواصل" }
];

const Ctx = createContext(null);

export function I18nProvider({ children }) {
  const [lang, setLang] = useState(() => {
    const requested = new URLSearchParams(window.location.search).get("lang");
    if (requested === "ar" || requested === "en") return requested;
    try { return localStorage.getItem("hosh-lang") === "ar" ? "ar" : "en"; }
    catch { return "en"; }
  });

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    try { localStorage.setItem("hosh-lang", lang); } catch { /* Private browsing */ }
  }, [lang]);

  const value = useMemo(
    () => ({ lang, setLang, isAr: lang === "ar", t: (k) => STRINGS[lang][k] ?? k }),
    [lang]
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useI18n() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useI18n must be used inside <I18nProvider>");
  return ctx;
}

/** Pick the Arabic field when present and the UI is Arabic, else fall back to English. */
export const pick = (isAr, en, ar) => (isAr && ar ? ar : en);
