import { lazy, Suspense, useEffect, useState } from "react";
import NavBar from "../components/NavBar.jsx";
import Footer from "../components/Footer.jsx";
import ProjectCard from "../components/ProjectCard.jsx";
import ProjectDetail from "../components/ProjectDetail.jsx";
import ContactForm from "../components/ContactForm.jsx";
import ErrorBoundary from "../components/ErrorBoundary.jsx";

/* three.js + drei are ~800 kB of the bundle. Split them out so a visitor who
   never reaches sheet A-201 never downloads them. */
const ModelViewer = lazy(() => import("../three/ModelViewer.jsx"));
import { Button, Callout, DataTable, DimensionLine, Reveal, Sheet, SheetHeading, Tag } from "../components/ui.jsx";
import { api, asset } from "../lib/api.js";
import { useI18n, pick } from "../lib/i18n.jsx";

/* Ships with the repo so the model sheet is never empty before anything is uploaded.
   Draco-compressed GLB: 593 kB, down from the 22 MB FBX it was converted from. */
const BUNDLED_MODEL = { url: asset("/models/3d.glb"), name: "Spire of Time Tower", scale: 1 };

const SYSTEM_ROWS = {
  en: [
    ["Authoring", "Revit · pyRevit", "Where the model lives"],
    ["Bridge", "MCP server", "Language ↔ model protocol"],
    ["Intelligence", "LLM + RAG", "Brief parsing, typology rules"],
    ["Delivery", "SVG · glTF + Draco", "Plans that draw, models that load lazily"]
  ],
  ar: [
    ["التأليف", "Revit · pyRevit", "حيث يعيش النموذج"],
    ["الجسر", "خادم MCP", "بروتوكول اللغة ↔ النموذج"],
    ["الذكاء", "LLM + RAG", "تحليل الوصف، قواعد الطراز"],
    ["التسليم", "SVG · glTF + Draco", "مخططات ترسم نفسها، ونماذج تُحمّل بكسل"]
  ]
};

/* The portrait is presented as a drawing sheet: hairline frame, kashani corner
   ticks, and a title block underneath in mono — the way a photo is mounted on a
   real presentation board.

   `src` comes from the admin dashboard when one has been uploaded. Otherwise the
   responsive set produced by scripts/optimize-image.mjs is used, and if that is
   absent too the frame stays empty with the path it wants. */
const PORTRAIT_WIDTHS = [640, 960];

function Portrait({ src, name, role }) {
  const { t } = useI18n();
  const [failed, setFailed] = useState(false);
  const tick = { position: "absolute", width: 16, height: 16, borderColor: "var(--kashani)", borderStyle: "solid", pointerEvents: "none" };
  const hasImage = Boolean(src) || !failed;

  return (
    <figure className="portrait" style={{ margin: 0 }}>
      <div style={{ position: "relative", border: "1px solid var(--line-d-strong)", background: "var(--ink-2)", aspectRatio: "4/5", overflow: "hidden" }}>
        {hasImage && (
          <picture>
            {!src && (
              <source
                type="image/webp"
                srcSet={PORTRAIT_WIDTHS.map((w) => `${asset(`/img/portrait-${w}.webp`)} ${w}w`).join(", ")}
                sizes="(max-width: 900px) 320px, 34vw"
              />
            )}
            <img
              src={src || asset("/img/portrait-960.jpg")}
              alt={`${name} — ${role}`}
              loading="lazy"
              decoding="async"
              onError={() => setFailed(true)}
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                objectPosition: "center 22%",
                /* Warm the photo very slightly toward the bitumen ground so it
                   belongs to the page instead of sitting on top of it. */
                filter: "grayscale(0.12) contrast(1.05) saturate(0.95)"
              }}
            />
          </picture>
        )}

        {!hasImage && (
          <div className="mono" style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", color: "var(--faint)", fontSize: 11, textAlign: "center", padding: 20, lineHeight: 1.9 }}>
            <bdi>
              {t("portraitMissing")}
              <br />
              public/img/portrait-960.jpg
            </bdi>
          </div>
        )}

        <span aria-hidden="true" style={{ ...tick, top: 12, insetInlineStart: 12, borderWidth: "1px 0 0 1px" }} />
        <span aria-hidden="true" style={{ ...tick, bottom: 12, insetInlineEnd: 12, borderWidth: "0 1px 1px 0" }} />
      </div>

      {/* Title block — the strip at the corner of every drawing sheet. */}
      <figcaption
        className="mono"
        style={{ display: "flex", justifyContent: "space-between", gap: 12, fontSize: 10, color: "var(--faint)", borderTop: "1px solid var(--line-d)", marginTop: -1, padding: "10px 2px 0" }}
      >
        <bdi>P-01 · {name.toUpperCase()}</bdi>
        <bdi style={{ color: "var(--kashani)" }}>1:1</bdi>
      </figcaption>
    </figure>
  );
}

const LINK_LABELS = { linkedin: "LinkedIn", behance: "Behance", github: "GitHub" };

function ProfileLinks({ links }) {
  const set = Object.entries(links || {}).filter(([, url]) => url);
  if (!set.length) return null;
  return (
    <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 32 }}>
      {set.map(([key, url]) => (
        <Button key={key} as="a" href={url} target="_blank" rel="noreferrer" variant="secondary" arrow>
          {LINK_LABELS[key] || key}
        </Button>
      ))}
    </div>
  );
}

export default function Home() {
  const { t, isAr, lang } = useI18n();
  const [content, setContent] = useState(null);
  const [error, setError] = useState("");
  const [openProject, setOpenProject] = useState(null);

  useEffect(() => {
    api.content().then(setContent).catch((e) => setError(e.message));
  }, []);

  if (error) {
    return (
      <div className="mono" style={{ padding: 40, color: "var(--mute)" }}>
        Could not reach the content API — is <code>npm run dev:api</code> running? ({error})
      </div>
    );
  }
  if (!content) {
    return <div className="mono" style={{ padding: 40, color: "var(--faint)" }}>{t("loading")}…</div>;
  }

  const { settings, projects, models, gallery } = content;
  const featured = models.find((m) => m.featured) || models[0] || BUNDLED_MODEL;

  return (
    <div id="top">
      <NavBar />

      {/* A-000 — hero */}
      <Sheet>
        <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1.55fr) minmax(0,1fr)", gap: "clamp(28px,5vw,64px)", alignItems: "center" }} className="hero-grid">
          <div>
            <div className="mono" style={{ fontSize: 13, color: "var(--mute)", marginBottom: 22 }}>
              <bdi dir="auto">{settings.ownerName.toUpperCase()} — {isAr ? "معماري · BIM و AI · بغداد" : "ARCHITECT · BIM & AI · BAGHDAD"}</bdi>
            </div>
            <h1
              style={{
                fontFamily: isAr ? "var(--font-arabic)" : "var(--font-display)",
                fontWeight: 650,
                fontSize: "clamp(42px,6.4vw,92px)",
                letterSpacing: isAr ? 0 : "var(--tracking-display)",
                lineHeight: 1.03,
                color: "var(--paper)",
                margin: "0 0 22px"
              }}
            >
              {settings.hero?.[lang] || settings.hero?.en}
            </h1>
            <p style={{ fontSize: "var(--text-lead)", color: "var(--mute)", maxWidth: "52ch", margin: "0 0 32px" }}>
              {settings.heroLead?.[lang] || settings.heroLead?.en}
            </p>
            <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
              <Button as="a" href="#work" arrow>{t("work")}</Button>
              {settings.cvUrl && (
                <Button as="a" href={settings.cvUrl} target="_blank" rel="noreferrer" variant="secondary">{t("cv")}</Button>
              )}
            </div>
          </div>
          <Portrait
            src={settings.portrait}
            name={settings.ownerName}
            role={isAr ? "معماري" : "architect"}
          />
        </div>
        <DimensionLine label={isAr ? "بغداد · العراق" : "BAGHDAD · IRAQ"} style={{ marginTop: "clamp(40px,6vw,72px)" }} />
      </Sheet>

      {/* Work */}
      <Sheet id="work">
        <Reveal>
          <SheetHeading title={t("work")} lead={t("workLead")} />
        </Reveal>
        <Reveal delay={100}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(310px,1fr))", gap: 24, marginTop: 48 }}>
            {projects.map((p) => (
              <ProjectCard key={p.id} project={p} onOpen={setOpenProject} />
            ))}
          </div>
        </Reveal>
      </Sheet>

      {/* The model */}
      <Sheet id="model">
        <Reveal>
          <SheetHeading title={t("model")} lead={t("modelLead")} />
        </Reveal>
        <Reveal delay={100}>
          <div style={{ marginTop: 44 }}>
            <ErrorBoundary
              label="model viewer"
              fallback={
                <div className="mono" style={{ height: 600, border: "1px solid var(--line-d)", background: "var(--ink-2)", display: "grid", placeItems: "center", color: "var(--faint)", fontSize: 11, textAlign: "center", padding: 20 }}>
                  <bdi>{t("modelUnavailable")}</bdi>
                </div>
              }
            >
              <Suspense
                fallback={
                  <div className="mono" style={{ height: 600, border: "1px solid var(--line-d)", background: "var(--ink-2)", display: "grid", placeItems: "center", color: "var(--faint)", fontSize: 11 }}>
                    <bdi>3D · {t("loading").toUpperCase()}</bdi>
                  </div>
                }
              >
                <ModelViewer url={featured.url} scale={featured.scale || 1} height={600} />
              </Suspense>
            </ErrorBoundary>
            <div style={{ display: "flex", gap: 10, marginTop: 16, flexWrap: "wrap", alignItems: "center" }}>
              <Tag active>{featured.name}</Tag>
              <span className="mono" style={{ fontSize: 10, color: "var(--faint)" }}>
                <bdi>{(featured.format || featured.url.split(".").pop()).toUpperCase()} · {models.length ? `${models.length} PUBLISHED` : "BUNDLED"}</bdi>
              </span>
            </div>
          </div>
        </Reveal>
      </Sheet>

      {/* Gallery — only when there is something in it. An empty grid of
          "awaiting render" boxes says less than no section at all. */}
      {gallery.length > 0 && (
        <Sheet id="gallery">
          <Reveal>
            <SheetHeading title={t("gallery")} lead={t("galleryLead")} />
          </Reveal>
          <Reveal delay={100}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(280px,1fr))", gap: 20, marginTop: 48 }}>
              {gallery.map((g) => (
                <figure key={g.id} style={{ margin: 0, background: "var(--ink-2)", border: "1px solid var(--line-d)", aspectRatio: "4/3", position: "relative", overflow: "hidden" }}>
                  <img src={g.url} alt={g.caption || g.label || ""} loading="lazy" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  {g.caption && (
                    <figcaption className="mono" style={{ position: "absolute", insetInline: 0, bottom: 0, padding: 12, fontSize: 10, color: "var(--paper)", background: "linear-gradient(transparent,rgba(19,17,16,.85))" }}>
                      <bdi>{g.caption}</bdi>
                    </figcaption>
                  )}
                </figure>
              ))}
            </div>
          </Reveal>
        </Sheet>
      )}

      {/* About */}
      <Sheet id="about" light>
        <Reveal>
          <SheetHeading title={t("about")} onLight />
          <p style={{ fontSize: "var(--text-lead)", color: "var(--ink-on-v)", maxWidth: "64ch", margin: "28px 0 0" }}>
            {settings.about?.[lang] || settings.about?.en}
          </p>
          {settings.cvUrl && (
            <div style={{ marginTop: 28 }}>
              <Button as="a" href={settings.cvUrl} target="_blank" rel="noreferrer" variant="secondary" onLight>
                {t("cv")}
              </Button>
            </div>
          )}
        </Reveal>
      </Sheet>

      {/* Systems */}
      <Sheet id="systems" light>
        <Reveal>
          <SheetHeading title={t("systems")} lead={t("systemsLead")} onLight />
        </Reveal>
        <Reveal delay={100}>
          <div style={{ marginTop: 48, background: "var(--vellum-1)", border: "1px solid var(--line-l)", padding: 28 }}>
            <DataTable
              onLight
              columns={isAr ? ["الطبقة", "الأدوات", "الدور"] : ["Layer", "Tools", "Role"]}
              rows={SYSTEM_ROWS[lang] || SYSTEM_ROWS.en}
            />
            <div style={{ marginTop: 24 }}>
              <Callout onLight title={t("knownLimitation")}>
                {isAr
                  ? "الجدران المنحنية تُقارَب بمقاطع مستقيمة. التفاصيل كاملة في التوثيق."
                  : "Curved walls are approximated by straight segments. Full notes in the documentation."}
              </Callout>
            </div>
          </div>
        </Reveal>
      </Sheet>

      {/* Contact */}
      <Sheet id="contact">
        <Reveal>
          <SheetHeading title={t("contact")} lead={t("contactLead")} />
        </Reveal>
        <Reveal delay={100}>
          <div style={{ marginTop: 40 }}>
            <ContactForm email={settings.email} staticSite={content.static} />
            <ProfileLinks links={settings.links} />
          </div>
        </Reveal>
      </Sheet>

      <Footer showAdmin={!content.static} />

      {openProject && <ProjectDetail project={openProject} onClose={() => setOpenProject(null)} />}

      <style>{`
        @media (max-width: 900px){
          .hero-grid{ grid-template-columns: 1fr !important; }
          /* Once stacked, a full-width 4:5 frame swallows the screen. */
          .hero-grid .portrait{ max-width: 320px; }
        }
      `}</style>
    </div>
  );
}
