import { Link } from "react-router-dom";
import { DimensionLine } from "./ui.jsx";

export default function Footer({ showAdmin = true }) {
  return (
    <footer style={{ padding: "0 var(--gutter) 28px", background: "var(--ink-0)" }}>
      <DimensionLine style={{ marginBottom: 20 }} />
      <div className="mono" style={{ display: "flex", justifyContent: "space-between", gap: 16, fontSize: 11, color: "var(--faint)", flexWrap: "wrap" }}>
        <bdi>MOHAMMADTAQI</bdi>
        <bdi>BAGHDAD · IRAQ</bdi>
        {/* No server behind a static deploy, so the dashboard would only 404. */}
        {showAdmin && <Link to="/admin" style={{ color: "var(--faint)" }}>ADMIN</Link>}
      </div>
    </footer>
  );
}
