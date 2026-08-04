import { useEffect, useState } from "react";
import { Tag, DimensionLine, Button, Callout } from "./ui.jsx";
import Lightbox from "./Lightbox.jsx";
import { useI18n, pick } from "../lib/i18n.jsx";

/* A labelled plate: the image in a hairline frame with a mono caption strip,
   the way a drawing sits on a presentation board. */
function Plate({ item, label, onOpen, light = false, ratio }) {
  return (
    <figure style={{ margin: 0 }}>
      <button
        onClick={onOpen}
        style={{
          display: "block", width: "100%", padding: 0, cursor: "zoom-in",
          border: `1px solid ${light ? "var(--line-l)" : "var(--line-d)"}`,
          background: light ? "#fff" : "var(--ink-2)", overflow: "hidden"
        }}
      >
        <img
          src={item.thumb || item.url}
          alt={label}
          loading="lazy"
          decoding="async"
          style={{ width: "100%", height: "100%", display: "block", objectFit: light ? "contain" : "cover", aspectRatio: ratio }}
        />
      </button>
      <figcaption className="mono" style={{ fontSize: 10, color: "var(--faint)", paddingTop: 9 }}>
        <bdi>{label}</bdi>
      </figcaption>
    </figure>
  );
}

function Group({ title, count, children }) {
  return (
    <section style={{ marginTop: 56 }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 12, marginBottom: 20 }}>
        <h3 className="mono" style={{ fontSize: 11, color: "var(--kashani)", margin: 0, fontWeight: 400 }}>
          <bdi>{title}</bdi>
        </h3>
        <span className="mono" style={{ fontSize: 10, color: "var(--faint)" }}>{String(count).padStart(2, "0")}</span>
        <span style={{ flex: 1, height: 1, background: "var(--line-d)" }} />
      </div>
      {children}
    </section>
  );
}

export default function ProjectDetail({ project, onClose }) {
  const { t, isAr } = useI18n();
  const [lightbox, setLightbox] = useState(null); // { list, index }

  const renders = project.renders || [];
  const plans = project.plans || [];
  const concept = project.concept || [];
  const board = project.board;

  const title = pick(isAr, project.title, project.titleAr);
  const subtitle = pick(isAr, project.subtitle, project.subtitleAr);
  const description = pick(isAr, project.description, project.descriptionAr);
  const location = pick(isAr, project.location, project.locationAr);
  const labelOf = (item, fallback) => pick(isAr, item.label || fallback, item.labelAr);

  // Lock the page behind the overlay, and restore the scrollbar on the way out.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => { if (e.key === "Escape" && !lightbox) onClose(); };
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener("keydown", onKey); };
  }, [onClose, lightbox]);

  const open = (list, index) => setLightbox({ list, index });
  const current = lightbox?.list[lightbox.index];
  const step = (n) => setLightbox((lb) => ({ ...lb, index: (lb.index + n + lb.list.length) % lb.list.length }));

  const hero = renders[0];

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 60, background: "var(--ink-0)", overflowY: "auto", overscrollBehavior: "contain" }}>
      {/* Sticky title block */}
      <header
        style={{
          position: "sticky", top: 0, zIndex: 5, background: "rgba(19,17,16,.94)", backdropFilter: "blur(10px)",
          borderBottom: "1px solid var(--line-d)", display: "flex", alignItems: "center", gap: 16,
          padding: "0 var(--gutter)", height: 64
        }}
      >
        <span className="mono" style={{ fontSize: 12, color: "var(--kashani)", flexShrink: 0 }}>
          <bdi>{project.index || "—"}</bdi>
        </span>
        <span style={{ fontFamily: "var(--font-display)", fontWeight: 600, fontSize: 16, letterSpacing: "var(--tracking-display)", color: "var(--paper)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {title}
        </span>
        <button
          onClick={onClose}
          className="mono"
          style={{ marginInlineStart: "auto", flexShrink: 0, fontSize: 11, letterSpacing: "var(--tracking-data-wide)", textTransform: "uppercase", padding: "8px 14px", cursor: "pointer", background: "transparent", color: "var(--mute)", border: "1px solid var(--line-d-strong)" }}
        >
          {t("close")} ✕
        </button>
      </header>

      <div className="container" style={{ paddingTop: 44, paddingBottom: 96 }}>
        {/* Hero */}
        {hero && (
          <button
            onClick={() => open(renders, 0)}
            style={{ display: "block", width: "100%", padding: 0, border: "1px solid var(--line-d)", background: "var(--ink-2)", cursor: "zoom-in", overflow: "hidden" }}
          >
            <img src={hero.url} alt={hero.label} style={{ width: "100%", display: "block" }} />
          </button>
        )}

        {/* Title + facts */}
        <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1.7fr) minmax(0,1fr)", gap: "clamp(24px,4vw,56px)", marginTop: 40 }} className="detail-head">
          <div>
            <h2 style={{ fontFamily: isAr ? "var(--font-arabic)" : "var(--font-display)", fontWeight: "var(--weight-display)", fontSize: "clamp(28px,4vw,46px)", letterSpacing: isAr ? 0 : "var(--tracking-display)", lineHeight: 1.1, margin: "0 0 10px", color: "var(--paper)" }}>
              {title}
            </h2>
            {subtitle && (
              <p style={{ fontSize: 17, color: "var(--kashani)", margin: "0 0 20px", maxWidth: "52ch" }}>{subtitle}</p>
            )}
            <p style={{ fontSize: "var(--text-lead)", lineHeight: 1.7, color: "var(--mute)", maxWidth: "60ch", margin: 0 }}>
              {description}
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 24 }}>
              {(project.tags || []).map((tag, i) => <Tag key={i}>{tag}</Tag>)}
            </div>

            {project.limitation && (
              <div style={{ marginTop: 24, maxWidth: "60ch" }}>
                <Callout title={t("knownLimitation")}>{project.limitation}</Callout>
              </div>
            )}

            {project.href && (
              <div style={{ marginTop: 28 }}>
                <Button as="a" href={project.href} target="_blank" rel="noreferrer noopener" arrow>
                  {/^https?:\/\/(www\.)?github\.com/.test(project.href) ? t("sourceOnGithub") : t("viewProject")}
                </Button>
              </div>
            )}
          </div>

          <dl className="mono" style={{ fontSize: 11, margin: 0, alignSelf: "start" }}>
            {[[t("year"), project.year], [t("location"), location]].filter(([, v]) => v).map(([k, v]) => (
              <div key={k} style={{ display: "flex", justifyContent: "space-between", gap: 16, padding: "10px 0", borderBottom: "1px solid var(--line-d)" }}>
                <dt style={{ color: "var(--faint)", letterSpacing: "var(--tracking-data-wide)", textTransform: "uppercase" }}><bdi>{k}</bdi></dt>
                <dd style={{ margin: 0, color: "var(--paper)", textAlign: "end" }}><bdi>{v}</bdi></dd>
              </div>
            ))}
            {[[t("views"), renders.length], [t("drawings"), plans.length]].filter(([, n]) => n).map(([k, n]) => (
              <div key={k} style={{ display: "flex", justifyContent: "space-between", gap: 16, padding: "10px 0", borderBottom: "1px solid var(--line-d)" }}>
                <dt style={{ color: "var(--faint)", letterSpacing: "var(--tracking-data-wide)", textTransform: "uppercase" }}><bdi>{k}</bdi></dt>
                <dd style={{ margin: 0, color: "var(--kashani)", fontVariantNumeric: "tabular-nums" }}>{String(n).padStart(2, "0")}</dd>
              </div>
            ))}
          </dl>
        </div>

        {/* Concept */}
        {concept.length > 0 && (
          <Group title={t("concept")} count={concept.length}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(280px,1fr))", gap: 20 }}>
              {concept.map((item, i) => (
                <Plate key={i} item={item} light ratio="1/1" label={labelOf(item, `C-${i + 1}`)} onOpen={() => open(concept, i)} />
              ))}
            </div>
          </Group>
        )}

        {/* Remaining views */}
        {renders.length > 1 && (
          <Group title={t("views")} count={renders.length}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(300px,1fr))", gap: 20 }}>
              {renders.slice(1).map((item, i) => (
                <Plate key={i} item={item} ratio="4/3" label={labelOf(item, `R-${i + 2}`)} onOpen={() => open(renders, i + 1)} />
              ))}
            </div>
          </Group>
        )}

        {/* Drawings — on white, as they are drawn */}
        {plans.length > 0 && (
          <Group title={t("drawings")} count={plans.length}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(320px,1fr))", gap: 20 }}>
              {plans.map((item, i) => (
                <Plate key={i} item={item} light ratio="4/3" label={labelOf(item, `P-${i + 1}`)} onOpen={() => open(plans, i)} />
              ))}
            </div>
          </Group>
        )}

        {/* The whole presentation panel */}
        {board?.preview && (
          <Group title={t("board")} count={1}>
            <p style={{ color: "var(--mute)", fontSize: 15, margin: "0 0 20px", maxWidth: "56ch" }}>{t("boardHint")}</p>
            <button
              onClick={() => open([{ url: board.preview, hiRes: board.full, label: t("board") }], 0)}
              style={{ display: "block", width: "100%", padding: 0, border: "1px solid var(--line-d)", background: "#fff", cursor: "zoom-in", overflow: "hidden" }}
            >
              <img src={board.preview} alt={t("board")} loading="lazy" style={{ width: "100%", display: "block" }} />
            </button>
            <div className="mono" style={{ fontSize: 10, color: "var(--faint)", paddingTop: 10, display: "flex", gap: 14, flexWrap: "wrap" }}>
              <bdi>{t("openBoard").toUpperCase()}</bdi>
              <bdi>· {t("zoomHint").toUpperCase()}</bdi>
            </div>
          </Group>
        )}

        <DimensionLine style={{ marginTop: 64 }} />
      </div>

      {current && (
        <Lightbox
          src={current.url}
          hiRes={current.hiRes}
          label={labelOf(current, "")}
          onClose={() => setLightbox(null)}
          onPrev={lightbox.list.length > 1 ? () => step(-1) : undefined}
          onNext={lightbox.list.length > 1 ? () => step(1) : undefined}
        />
      )}

      <style>{`@media (max-width: 860px){ .detail-head{ grid-template-columns: 1fr !important; } }`}</style>
    </div>
  );
}
