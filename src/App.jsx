import { lazy, Suspense } from "react";
import { Routes, Route } from "react-router-dom";
import { I18nProvider } from "./lib/i18n.jsx";
import Home from "./pages/Home.jsx";

/* Visitors never load the dashboard; only the owner does. */
const AdminApp = lazy(() => import("./admin/AdminApp.jsx"));

export default function App() {
  return (
    <I18nProvider>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route
          path="/admin/*"
          element={
            <Suspense fallback={<div className="mono" style={{ padding: 40, color: "var(--faint)" }}>…</div>}>
              <AdminApp />
            </Suspense>
          }
        />
      </Routes>
    </I18nProvider>
  );
}
