import { useState } from "react";
import { Button } from "./ui.jsx";
import { useI18n } from "../lib/i18n.jsx";

export default function ContactForm({ email, onLight = false, staticSite = false }) {
  const { t, isAr } = useI18n();
  const [form, setForm] = useState({ name: "", email: "", message: "", website: "" });
  const [state, setState] = useState({ status: "idle", error: "" });

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setState({ status: "sending", error: "" });
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form)
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || "could not send");
      setState({ status: "sent", error: "" });
      setForm({ name: "", email: "", message: "", website: "" });
    } catch (err) {
      setState({ status: "error", error: err.message });
    }
  };

  const line = onLight ? "var(--line-l)" : "var(--line-d-strong)";
  const field = {
    width: "100%",
    padding: "11px 13px",
    background: onLight ? "#fff" : "var(--ink-2)",
    border: `1px solid ${line}`,
    borderRadius: 0,
    color: onLight ? "var(--ink-on-v)" : "var(--paper)",
    fontFamily: "var(--font-body)",
    fontSize: 15
  };
  const labelStyle = {
    display: "block",
    fontFamily: "var(--font-mono)",
    fontSize: 11,
    letterSpacing: "var(--tracking-data-wide)",
    textTransform: "uppercase",
    color: onLight ? "var(--mute-on-v)" : "var(--mute)",
    marginBottom: 7
  };

  // Nothing behind this deploy can accept a POST, so don't show a form that
  // would only fail — hand the visitor a working mail link instead.
  if (staticSite) {
    return (
      <div style={{ maxWidth: 620 }}>
        <p style={{ fontSize: "var(--text-lead)", color: onLight ? "var(--ink-on-v)" : "var(--mute)", margin: "0 0 24px" }}>
          {t("contactDirect")}
        </p>
        <Button as="a" href={`mailto:${email}`} arrow>{t("email")}</Button>
        <p className="mono" style={{ fontSize: 11, color: "var(--faint)", marginTop: 16 }} dir="ltr">
          {email}
        </p>
      </div>
    );
  }

  if (state.status === "sent") {
    return (
      <div style={{ borderInlineStart: "2px solid var(--kashani)", background: "var(--kashani-dim)", padding: "20px 22px", maxWidth: 620 }}>
        <div className="mono" style={{ fontSize: 11, color: onLight ? "var(--kashani-deep)" : "var(--kashani)", marginBottom: 8 }}>
          <bdi>{t("sent")}</bdi>
        </div>
        <p style={{ margin: 0, color: onLight ? "var(--ink-on-v)" : "var(--paper)", fontSize: 15 }}>{t("sentBody")}</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} style={{ maxWidth: 620 }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 16 }}>
        <label>
          <span style={labelStyle}>{t("yourName")}</span>
          <input required value={form.name} onChange={set("name")} style={field} autoComplete="name" />
        </label>
        <label>
          <span style={labelStyle}>{t("yourEmail")}</span>
          <input required type="email" value={form.email} onChange={set("email")} style={field} autoComplete="email" dir="ltr" />
        </label>
      </div>

      <label style={{ display: "block", marginTop: 16 }}>
        <span style={labelStyle}>{t("yourMessage")}</span>
        <textarea required value={form.message} onChange={set("message")} rows={5} style={{ ...field, resize: "vertical", lineHeight: 1.6 }} />
      </label>

      {/* Honeypot — hidden from people, catches naive bots. */}
      <input
        type="text"
        name="website"
        value={form.website}
        onChange={set("website")}
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        style={{ position: "absolute", left: "-9999px", width: 1, height: 1, opacity: 0 }}
      />

      {state.status === "error" && (
        <p className="mono" style={{ fontSize: 11, color: "#E4756A", marginTop: 14 }}>
          <bdi>{state.error}</bdi>
        </p>
      )}

      <div style={{ display: "flex", gap: 14, alignItems: "center", marginTop: 22, flexWrap: "wrap" }}>
        <Button type="submit" arrow disabled={state.status === "sending"}>
          {state.status === "sending" ? t("sending") : t("send")}
        </Button>
        <a
          href={`mailto:${email}`}
          className="mono"
          style={{ fontSize: 11, letterSpacing: "var(--tracking-data)", textTransform: "uppercase", color: onLight ? "var(--mute-on-v)" : "var(--mute)" }}
          dir="ltr"
        >
          {isAr ? "أو " : "or "}{email}
        </a>
      </div>
    </form>
  );
}
