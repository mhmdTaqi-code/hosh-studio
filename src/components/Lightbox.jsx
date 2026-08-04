import { useCallback, useEffect, useRef, useState } from "react";
import { useI18n } from "../lib/i18n.jsx";

/**
 * Full-screen image viewer with pan and zoom.
 *
 * `src` is what opens; `hiRes` (optional) is swapped in once the user zooms past
 * 1× — that is how the 15000px presentation board is viewable without making
 * everyone download 2 MB up front.
 */
export default function Lightbox({ src, hiRes, label, onClose, onPrev, onNext }) {
  const { t } = useI18n();
  // Zoom and pan live in one state object so a zoom step is a single atomic,
  // side-effect-free update. (Calling setPan inside a setZoom updater would run
  // twice under StrictMode and send the scale racing to its clamp.)
  const [view, setView] = useState({ zoom: 1, x: 0, y: 0 });
  const [loaded, setLoaded] = useState(false);
  const drag = useRef(null);
  const { zoom } = view;

  const reset = useCallback(() => setView({ zoom: 1, x: 0, y: 0 }), []);

  useEffect(() => { reset(); setLoaded(false); }, [src, reset]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight" && onNext) onNext();
      else if (e.key === "ArrowLeft" && onPrev) onPrev();
      else if (e.key === "0") reset();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, onNext, onPrev, reset]);

  const zoomBy = (factor, origin) => {
    setView((v) => {
      const next = Math.min(6, Math.max(1, v.zoom * factor));
      if (next === 1) return { zoom: 1, x: 0, y: 0 };
      if (!origin) return { ...v, zoom: next };
      // Keep the point under the cursor fixed while scaling.
      const k = next / v.zoom;
      return { zoom: next, x: origin.x - (origin.x - v.x) * k, y: origin.y - (origin.y - v.y) * k };
    });
  };

  const onWheel = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    zoomBy(e.deltaY < 0 ? 1.18 : 1 / 1.18, {
      x: e.clientX - rect.left - rect.width / 2,
      y: e.clientY - rect.top - rect.height / 2
    });
  };

  const onPointerDown = (e) => {
    if (zoom === 1) return;
    drag.current = { x: e.clientX - view.x, y: e.clientY - view.y };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e) => {
    if (!drag.current) return;
    const { x, y } = drag.current;
    setView((v) => ({ ...v, x: e.clientX - x, y: e.clientY - y }));
  };
  const onPointerUp = () => { drag.current = null; };

  // Only fetch the heavy version once it would actually be resolved.
  const showHiRes = Boolean(hiRes) && zoom > 1.05;

  const btn = {
    fontFamily: "var(--font-mono)", fontSize: 11, letterSpacing: "var(--tracking-data-wide)",
    textTransform: "uppercase", padding: "8px 13px", cursor: "pointer",
    background: "transparent", color: "var(--paper)", border: "1px solid var(--line-d-strong)"
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={label}
      onClick={onClose}
      style={{ position: "fixed", inset: 0, zIndex: 100, background: "#0a0908", display: "flex", flexDirection: "column" }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ display: "flex", alignItems: "center", gap: 10, padding: "14px 20px", borderBottom: "1px solid var(--line-d)", flexWrap: "wrap" }}
      >
        <span className="mono" style={{ fontSize: 11, color: "var(--kashani)" }}><bdi>{label}</bdi></span>
        <span className="mono" style={{ fontSize: 10, color: "var(--faint)", marginInlineStart: "auto" }}>
          {Math.round(zoom * 100)}%
        </span>
        <button onClick={() => zoomBy(1 / 1.4)} style={btn} aria-label="Zoom out">−</button>
        <button onClick={() => zoomBy(1.4)} style={btn} aria-label="Zoom in">+</button>
        <button onClick={reset} style={btn}>{t("reset")}</button>
        <button onClick={onClose} style={{ ...btn, borderColor: "var(--kashani)", color: "var(--kashani)" }}>{t("close")} ✕</button>
      </div>

      <div
        onClick={(e) => e.stopPropagation()}
        onWheel={onWheel}
        onDoubleClick={() => (zoom > 1 ? reset() : zoomBy(2.2))}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        style={{ flex: 1, overflow: "hidden", display: "grid", placeItems: "center", cursor: zoom > 1 ? "grab" : "zoom-in", touchAction: "none", position: "relative" }}
      >
        {!loaded && (
          <span className="mono" style={{ position: "absolute", fontSize: 11, color: "var(--faint)" }}>{t("loading")}…</span>
        )}
        <img
          src={showHiRes ? hiRes : src}
          alt={label}
          draggable={false}
          onLoad={() => setLoaded(true)}
          style={{
            maxWidth: "100%", maxHeight: "100%", objectFit: "contain", userSelect: "none",
            transform: `translate(${view.x}px, ${view.y}px) scale(${zoom})`,
            transition: drag.current ? "none" : "transform .18s var(--ease-draft)",
            opacity: loaded ? 1 : 0
          }}
        />
      </div>

      {(onPrev || onNext) && (
        <div onClick={(e) => e.stopPropagation()} style={{ display: "flex", justifyContent: "center", gap: 12, padding: "12px 20px", borderTop: "1px solid var(--line-d)" }}>
          <button onClick={onPrev} style={btn} aria-label="Previous">←</button>
          <button onClick={onNext} style={btn} aria-label="Next">→</button>
        </div>
      )}
    </div>
  );
}
