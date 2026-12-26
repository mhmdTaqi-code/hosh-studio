import { useEffect, useState } from "react";
import { Logo } from "./ui.jsx";
import { useI18n, SHEETS } from "../lib/i18n.jsx";

function LangToggle() {
  const { lang, setLang } = useI18n();
  const opt = (code, label) => {
    const active = lang === code;
    return (
      <button
        key={code}
        onClick={() => setLang(code)}
        aria-pressed={active}
        style={{
          fontFamily: code === "ar" ? "var(--font-arabic)" : "var(--font-mono)",
          fontSize: 12,
          fontWeight: active ? 600 : 400,
          letterSpacing: code === "ar" ? "0" : "var(--tracking-data)",
          padding: "5px 12px",
          border: "none",
          cursor: "pointer",
          background: active ? "var(--kashani-mid)" : "transparent",
          color: active ? "var(--kashani-ink)" : "var(--mute)"
        }}
      >
        {label}
      </button>
    );
  };
  return <span style={{ display: "inline-flex", border: "1px solid var(--line-d-strong)", flexShrink: 0 }}>{opt("en", "EN")}{opt("ar", "ع")}</span>;
}

export default function NavBar() {
  const { isAr } = useI18n();
  const [active, setActive] = useState("");
  const [hov, setHov] = useState(null);

  // Highlight the sheet currently filling the viewport.
  useEffect(() => {
    const sections = SHEETS.map((s) => document.getElementById(s.id)).filter(Boolean);
    if (!sections.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible) setActive(visible.target.id);
      },
      { rootMargin: "-45% 0px -45% 0px", threshold: [0, 0.25, 0.5] }
    );
    sections.forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, []);

  return (
    <nav
      style={{
        position: "sticky",
        top: 0,
        zIndex: 20,
        background: "rgba(27,24,22,.92)",
        backdropFilter: "blur(8px)",
        borderBottom: "1px solid var(--line-d)",
        display: "flex",
        alignItems: "center",
        gap: 24,
        padding: "0 var(--gutter)",
        height: 64
      }}
    >
      <a href="#top" style={{ display: "flex" }} aria-label="mohammedtaqi home">
        <Logo size={30} wordmark />
      </a>
      <div style={{ flex: 1, display: "flex", justifyContent: "flex-end", gap: 24, overflowX: "auto", scrollbarWidth: "none" }}>
        {SHEETS.map((s, i) => {
          const on = active === s.id;
          return (
            <a
              key={s.id}
              href={`#${s.id}`}
              onMouseEnter={() => setHov(i)}
              onMouseLeave={() => setHov(null)}
              className="mono"
              style={{
                color: on ? "var(--kashani)" : hov === i ? "var(--paper)" : "var(--mute)",
                transition: "color var(--dur-micro) var(--ease-draft)",
                display: "inline-flex",
                gap: 8,
                whiteSpace: "nowrap",
                alignItems: "center"
              }}
            >
              {isAr ? s.ar : s.en}
            </a>
          );
        })}
      </div>
      <LangToggle />
    </nav>
  );
}
