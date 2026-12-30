import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import "./styles/app.css";
import "./tours.css";

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    {/* Without the basename, a subpath deploy (GitHub Pages serves the repo at
        /hosh-studio/) matches no route and renders a blank page. */}
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);
