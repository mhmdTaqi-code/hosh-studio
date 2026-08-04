import { useState } from "react";
import { Tag } from "./ui.jsx";
import { useI18n, pick } from "../lib/i18n.jsx";

/* The fallback plate: a plan that draws itself when the card is hovered or
   focused. Used only when a project has no cover image of its own. */
const PLAN_STROKES = [
  "M20 20h280v140H20z",
  "M20 90h110M130 20v70M200 20v58M200 108v52M130 90h190",
  "M130 78v-24",
  "M106 90a24 24 0 0 1 24-24",
  "M200 78a30 30 0 0 1 30 30"
];

export default function ProjectCard({ project, onOpen }) {
  const { isAr, t } = useI18n();
  const [h, setH] = useState(false);

  const title = pick(isAr, project.title, project.titleAr);
  const subtitle = pick(isAr, project.subtitle, project.subtitleAr);
  const description = pick(isAr, project.description, project.descriptionAr);
  const plans = project.plans?.length ?? 0;
  const views = project.renders?.length ?? 0;
  const hasMedia = views > 0 || plans > 0;

  // Every card opens its own page; the external link lives inside that page, so
  // a click never jumps the visitor off the site unexpectedly.
  const interactive = Boolean(onOpen);

  return (
    <button
      type="button"
      onClick={() => onOpen?.(project)}
      onMouseEnter={() => setH(true)}
      onMouseLeave={() => setH(false)}
      onFocus={() => setH(true)}
      onBlur={() => setH(false)}
      style={{
        display: "block", width: "100%", textAlign: "start", padding: 0,
        textDecoration: "none", font: "inherit", color: "inherit",
        background: "var(--ink-1)",
        border: `1px solid ${h && interactive ? "var(--line-d-strong)" : "var(--line-d)"}`,
        cursor: interactive ? "pointer" : "default",
        transition: "border-color var(--dur-micro) var(--ease-draft)"
      }}
    >
      <div style={{ background: "var(--ink-2)", borderBottom: "1px solid var(--line-d)", position: "relative", aspectRatio: "16/10", overflow: "hidden", display: "flex", alignItems: "center", padding: project.cover ? 0 : 18 }}>
        {project.cover ? (
          <img
            src={project.cover}
            alt=""
            loading="lazy"
            decoding="async"
            style={{
              width: "100%", height: "100%", objectFit: "cover",
              transform: h ? "scale(1.03)" : "none",
              transition: "transform var(--dur-reveal) var(--ease-draft)"
            }}
          />
        ) : (
          <svg viewBox="0 0 320 180" fill="none" stroke="var(--paper)" strokeWidth="1.5" aria-hidden="true"
            style={{ width: "100%", opacity: h ? 1 : 0.4, transition: "opacity var(--dur-reveal) var(--ease-draft)" }}>
            {PLAN_STROKES.map((d, i) => (
              <path key={i} d={d} pathLength={1} opacity={i === 1 ? 0.8 : 1}
                style={{ strokeDasharray: 1, strokeDashoffset: h ? 0 : 1, transition: `stroke-dashoffset var(--dur-plan) var(--ease-draft) ${i * 0.12}s` }} />
            ))}
          </svg>
        )}
      </div>

      <div style={{ padding: "20px 22px 22px" }}>
        <div className="mono" style={{ display: "flex", gap: 10, alignItems: "baseline", marginBottom: 10, flexWrap: "wrap" }}>
          {project.index && <bdi style={{ color: "var(--kashani)" }}>{project.index}</bdi>}
          {project.year && <bdi style={{ fontSize: 10, color: "var(--faint)" }}>{project.year}</bdi>}
          {hasMedia && (
            <bdi style={{ fontSize: 10, color: h ? "var(--kashani)" : "var(--faint)", marginInlineStart: "auto", transition: "color var(--dur-micro) var(--ease-draft)" }}>
              {views > 0 && `${String(views).padStart(2, "0")} ${t("views").toUpperCase()}`}
              {views > 0 && plans > 0 && " · "}
              {plans > 0 && `${String(plans).padStart(2, "0")} ${t("drawings").toUpperCase()}`}
            </bdi>
          )}
        </div>

        <h3 style={{ fontFamily: "var(--font-display)", fontWeight: "var(--weight-display)", fontSize: "var(--text-h3)", letterSpacing: "var(--tracking-display)", color: "var(--paper)", margin: "0 0 6px", lineHeight: 1.25 }}>
          {title}
        </h3>
        {subtitle && (
          <p style={{ fontSize: 14, lineHeight: 1.5, color: "var(--kashani)", margin: "0 0 10px" }}>{subtitle}</p>
        )}
        <p style={{ fontSize: 15, lineHeight: 1.6, color: "var(--mute)", margin: "0 0 16px", display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
          {description}
        </p>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {(project.tags || []).map((tag, i) => <Tag key={i}>{tag}</Tag>)}
          {project.limitation && <Tag limitation>{t("knownLimitation")}</Tag>}
        </div>

        {project.limitation && (
          <p style={{ fontSize: 13, lineHeight: 1.55, color: "var(--faint)", margin: "12px 0 0" }}>{project.limitation}</p>
        )}

        <div className="mono" style={{ fontSize: 11, letterSpacing: "var(--tracking-data)", textTransform: "uppercase", color: h ? "var(--kashani)" : "var(--mute)", marginTop: 18, display: "inline-flex", alignItems: "center", gap: 9, transition: "color var(--dur-micro) var(--ease-draft)" }}>
          <bdi>{t("viewProject")}</bdi>
          <span aria-hidden="true" style={{ display: "inline-block", transform: h ? "translateX(3px)" : "none", transition: "transform var(--dur-micro) var(--ease-draft)" }}>→</span>
        </div>
      </div>
    </button>
  );
}
