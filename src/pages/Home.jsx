import { useEffect, useState } from "react";
import { isFeatured } from "../tours.js";
import { Navigation, Courtyard, TourPicker, Profile } from "../components/Studio.jsx";
import Footer from "../components/Footer.jsx";
import ProjectCard from "../components/ProjectCard.jsx";
import ProjectDetail from "../components/ProjectDetail.jsx";
import { api } from "../lib/api.js";
import { useI18n } from "../lib/i18n.jsx";

export default function Home() {
  const { t, isAr } = useI18n();
  const [content, setContent] = useState(null);
  const [error, setError] = useState("");
  const [openProject, setOpenProject] = useState(null);

  useEffect(() => {
    api.content().then(setContent).catch(e => setError(e.message));
  }, []);

  if (error) return <div className="folio-message" role="alert">
    {isAr ? "تعذّر تحميل المشاريع." : "Unable to load projects."}
    <button type="button" onClick={() => location.reload()}>{isAr ? "حاول مرة ثانية" : "Retry"}</button>
  </div>;
  if (!content) return <div className="folio-message" role="status">{t("loading")}…</div>;

  const { settings, projects, gallery } = content;
  const archive = projects.filter(p => !isFeatured(p));
  return (
    <div id="top">
      <a href="#work" className="skip">{isAr ? "انتقل إلى المشاريع" : "Skip to projects"}</a>
      <Navigation settings={settings} other={archive.length > 0} />
      <main>
        <Courtyard settings={settings} />
        <TourPicker projects={projects} />
        {archive.length > 0 && (
          <section id="other" className="folio-wrap secondary" aria-labelledby="more-title">
            <div className="projects-heading">
              <h2 id="more-title">{isAr ? "مشاريع أخرى" : "Other projects"}</h2>
              <i className="rule" />
            </div>
            {archive.map(project => (
              <ProjectCard key={project.id} project={project} onOpen={setOpenProject} />
            ))}
          </section>
        )}
        {gallery.length > 0 && (
          <section id="gallery" className="folio-wrap secondary">
            <h2>{t("gallery")}</h2>
            <div className="gallery-plates">
              {gallery.map(g => <figure key={g.id}>
                <img src={g.url} alt={g.caption || g.label || ""} loading="lazy" />
                {g.caption && <figcaption>{g.caption}</figcaption>}
              </figure>)}
            </div>
          </section>
        )}
        <Profile settings={settings} tower={projects.find(p => p.id === "seed-tower")}/>
      </main>
      <Footer settings={settings} staticSite={content.static}/>
      {openProject && <ProjectDetail key={openProject.id} project={openProject} onClose={() => setOpenProject(null)} />}
    </div>
  );
}
