import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useI18n } from "../lib/i18n.jsx";
import { Icon } from "./Studio.jsx";
import ContactForm from "./ContactForm.jsx";

const profiles = { linkedin: "LinkedIn", instagram: "Instagram", behance: "Behance", github: "GitHub" };

export default function Footer({ settings, staticSite }) {
  const { t, isAr } = useI18n();
  const [note, setNote] = useState("");
  const expiry = useRef(null);
  useEffect(() => () => clearTimeout(expiry.current), []);
  const copy = async () => {
    clearTimeout(expiry.current);
    try {
      await navigator.clipboard.writeText(settings.email);
      setNote("ok");
    } catch { setNote("error"); }
    expiry.current = setTimeout(() => setNote(""), 3000);
  };
  const hint = isAr ? "نسخ البريد" : "Copy email";
  return <footer id="contact">
    <div className="folio-wrap">
      <div className="contact-row">
        <div>
          <h2>{isAr ? "تواصل معي" : "Get in touch"}</h2>
          <p>{t("contactLead")}</p>
        </div>
        <div className="mail">
          <a dir="ltr" href={"mailto:"+settings.email}>{settings.email}<Icon name="diagonal"/></a>
          <button type="button" title={hint} aria-label={hint} onClick={copy}><Icon name={note === "ok" ? "check" : "copy"}/></button>
          <small role="status">{note === "ok" ? (isAr ? "تم النسخ" : "Copied") : note ? (isAr ? "حدّد البريد للنسخ يدوياً" : "Select the address to copy it manually") : ""}</small>
        </div>
      </div>
      {!staticSite && <ContactForm email={settings.email}/>}
      <div className="footer-line">
        <span>© {isAr ? "محمد تقي" : settings.ownerName}</span>
        {Object.entries(settings.links || {}).filter(([,url]) => url).map(([key,url]) =>
          <a key={key} href={url} target="_blank" rel="noreferrer">{profiles[key] || key}<Icon name="diagonal"/></a>)}
        {!staticSite && <Link to="/admin">Admin</Link>}
        <a href="#top">{isAr ? "للأعلى" : "Back to top"}<Icon name="up"/></a>
      </div>
    </div>
  </footer>;
}
