import { useEffect, useRef, useState } from "react";

/* The only curve in the system is this door-swing arc. */
export function Logo({ size = 32, onLight = false, wordmark = false }) {
  const ink = onLight ? "var(--ink-on-v)" : "var(--paper)";
  const arc = onLight ? "var(--kashani-deep)" : "var(--kashani)";
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: size * 0.3 }}>
      <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-label="HOSH">
        <path d="M9 7v34" stroke={ink} strokeWidth="2.5" />
        <path d="M9 9a30.5 30.5 0 0 1 30.5 30.5" stroke={arc} strokeWidth="1.75" strokeDasharray="3 5" />
        <path d="M7 41h34" stroke={ink} strokeWidth="2.5" />
      </svg>
      {wordmark && (
        <span style={{ fontFamily: "var(--font-display)", fontWeight: 650, fontSize: size * 0.44, letterSpacing: "var(--tracking-display)", color: ink }}>
          mohammedtaqi.
        </span>
      )}
    </span>
  );
}

export function Button({ variant = "primary", arrow = false, onLight = false, as = "button", children, style, ...rest }) {
  const [h, setH] = useState(false);
  const El = as;
  const base = {
    whiteSpace: "nowrap",
    fontFamily: "var(--font-mono)",
    fontSize: "13px",
    letterSpacing: "var(--tracking-data)",
    textTransform: "uppercase",
    fontWeight: 500,
    padding: "12px 22px",
    borderRadius: 0,
    cursor: "pointer",
    background: "transparent",
    display: "inline-flex",
    alignItems: "center",
    gap: "10px",
    textDecoration: "none",
    transition: "color var(--dur-micro) var(--ease-draft), border-color var(--dur-micro) var(--ease-draft), background var(--dur-micro) var(--ease-draft)"
  };
  const variants = {
    primary: { background: "var(--kashani-mid)", color: "var(--kashani-ink)", border: "1px solid var(--kashani-mid)" },
    secondary: h
      ? { color: onLight ? "var(--kashani-deep)" : "var(--kashani)", border: `1px solid ${onLight ? "var(--kashani-deep)" : "var(--kashani)"}` }
      : { color: onLight ? "var(--ink-on-v)" : "var(--paper)", border: `1px solid ${onLight ? "var(--line-l)" : "var(--line-d-strong)"}` },
    tertiary: h
      ? { color: onLight ? "var(--ink-on-v)" : "var(--paper)", border: `1px solid ${onLight ? "var(--line-l)" : "var(--line-d-strong)"}` }
      : { color: onLight ? "var(--mute-on-v)" : "var(--mute)", border: `1px solid ${onLight ? "var(--line-l)" : "var(--line-d)"}` },
    danger: { color: "#E4756A", border: "1px solid #5A3330", background: "transparent" }
  };
  return (
    <El
      {...rest}
      onMouseEnter={() => setH(true)}
      onMouseLeave={() => setH(false)}
      style={{ ...base, ...variants[variant], ...style }}
    >
      {children}
      {arrow && (
        <span aria-hidden="true" style={{ display: "inline-block", transition: "transform var(--dur-micro) var(--ease-draft)", transform: h ? "translateX(3px)" : "none" }}>
          →
        </span>
      )}
    </El>
  );
}

export function Tag({ children, active = false, limitation = false, onLight = false }) {
  const accent = onLight ? "var(--kashani-deep)" : "var(--kashani)";
  return (
    <span
      style={{
        whiteSpace: "nowrap",
        fontFamily: "var(--font-mono)",
        fontSize: "11px",
        letterSpacing: "var(--tracking-data-wide)",
        textTransform: "uppercase",
        display: "inline-flex",
        alignItems: "center",
        gap: "7px",
        padding: "4px 10px",
        border: `1px solid ${limitation ? accent : active ? "transparent" : onLight ? "var(--line-l)" : "var(--line-d)"}`,
        background: active || limitation ? "var(--kashani-dim)" : "transparent",
        color: limitation || active ? accent : onLight ? "var(--mute-on-v)" : "var(--mute)"
      }}
    >
      <span aria-hidden="true" style={{ width: 6, height: 6, flexShrink: 0, background: limitation || active ? accent : onLight ? "var(--line-l)" : "var(--faint)" }} />
      {children}
    </span>
  );
}

export function SheetHeading({ number, title, lead, onLight = false }) {
  return (
    <header>
      <div className="mono" style={{ fontSize: 13, color: onLight ? "var(--mute-on-v)" : "var(--mute)", marginBottom: 14 }}>
        <bdi>{number}</bdi>
      </div>
      <h2
        style={{
          fontFamily: "var(--font-display)",
          fontWeight: "var(--weight-display)",
          fontSize: "var(--text-h1)",
          letterSpacing: "var(--tracking-display)",
          lineHeight: 1.12,
          margin: 0,
          color: onLight ? "var(--ink-on-v)" : "var(--paper)"
        }}
      >
        {title}
      </h2>
      {lead && (
        <p style={{ fontSize: "var(--text-lead)", color: onLight ? "var(--mute-on-v)" : "var(--mute)", maxWidth: "56ch", margin: "16px 0 0" }}>
          {lead}
        </p>
      )}
    </header>
  );
}

export function DimensionLine({ label, onLight = false, style }) {
  const c = onLight ? "var(--line-l)" : "var(--line-d)";
  const tick = { width: 1, height: 9, background: c, flexShrink: 0 };
  const line = { flex: 1, height: 1, background: c };
  return (
    <div aria-hidden="true" style={{ display: "flex", alignItems: "center", width: "100%", ...style }}>
      <span style={tick} />
      <span style={line} />
      {label && (
        <span className="mono" style={{ fontSize: 11, color: onLight ? "var(--mute-on-v)" : "var(--faint)", padding: "0 14px" }}>
          {label}
        </span>
      )}
      {label && <span style={line} />}
      <span style={tick} />
    </div>
  );
}

export function Callout({ title, children, onLight = false }) {
  return (
    <div style={{ borderInlineStart: "2px solid var(--kashani)", background: "var(--kashani-dim)", padding: "16px 20px" }}>
      {title && (
        <div className="mono" style={{ fontSize: 11, color: onLight ? "var(--kashani-deep)" : "var(--kashani)", marginBottom: 8 }}>
          {title}
        </div>
      )}
      <div style={{ fontSize: 15, lineHeight: 1.6, color: onLight ? "var(--ink-on-v)" : "var(--paper)" }}>{children}</div>
    </div>
  );
}

export function DataTable({ columns = [], rows = [], onLight = false }) {
  const line = onLight ? "var(--line-l)" : "var(--line-d)";
  return (
    <div style={{ overflowX: "auto" }}>
      <table style={{ borderCollapse: "collapse", width: "100%", minWidth: 480 }}>
        <thead>
          <tr>
            {columns.map((c, i) => (
              <th key={i} className="mono" style={{ fontSize: 11, fontWeight: 500, textAlign: "start", color: onLight ? "var(--mute-on-v)" : "var(--mute)", padding: "10px 14px", borderBottom: `1px solid ${line}` }}>
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((cell, j) => (
                <td key={j} style={{ fontSize: 15, lineHeight: 1.5, color: onLight ? "var(--ink-on-v)" : "var(--paper)", padding: "12px 14px", borderBottom: `1px solid ${line}`, verticalAlign: "top" }}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Content settles into place once, when it first scrolls into view. */
export function Reveal({ children, delay = 0, style }) {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setInView(true);
          io.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className="rvl" data-in={inView} style={{ transitionDelay: `${delay}ms`, ...style }}>
      {children}
    </div>
  );
}

export function Sheet({ id, light = false, children }) {
  return (
    <section id={id} className={`sheet${light ? " sheet--light" : ""}`}>
      <div className="container">{children}</div>
    </section>
  );
}
