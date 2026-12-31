async function json(res) {
  if (res.ok) return res.status === 204 ? null : res.json();
  let message = res.statusText;
  try {
    const body = await res.json();
    message = body.error || message;
  } catch { /* keep statusText */ }
  const err = new Error(message);
  err.status = res.status;
  throw err;
}

const send = (method) => (url, body) =>
  fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    body: body === undefined ? undefined : JSON.stringify(body)
  }).then(json);

const post = send("POST");
const put = send("PUT");
const del = send("DELETE");

/** Vite serves the app under BASE_URL, which is "/" on the server and a
 *  subpath on GitHub Pages. Content URLs are stored absolute ("/img/…"), so
 *  they need the prefix applied before use. */
const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

export const asset = (path) => (typeof path === "string" && path.startsWith("/") ? BASE + path : path);

const withBase = (value) => {
  if (typeof value === "string") return value.startsWith("/") ? BASE + value : value;
  if (Array.isArray(value)) return value.map(withBase);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, withBase(v)]));
  }
  return value;
};

export const api = {
  studies: () => fetch(`${BASE}/studies.json?v=93`).then(json).then(withBase),
  /**
   * Live content from the API, or the build-time snapshot when there is no
   * server behind this deploy. `static: true` tells the UI to hide the parts
   * that need a backend.
   */
  async content() {
    // Pages builds set VITE_BASE. Avoid a guaranteed /api/content 404 on that host.
    if (!import.meta.env.VITE_BASE) {
      try {
        const live = await fetch("/api/content", { credentials: "same-origin" }).then(json);
        return { ...live, static: false };
      } catch { /* Static preview */ }
    }
    const snapshot = await fetch(`${BASE}/content.json`, { cache: "no-cache" }).then(json);
    return { ...(BASE ? withBase(snapshot) : snapshot), static: true };
  },
  me: () => fetch("/api/auth/me", { credentials: "same-origin" }).then(json),
  login: (password) => post("/api/auth/login", { password }),
  logout: () => post("/api/auth/logout"),

  saveSettings: (patch) => put("/api/settings", patch),

  createProject: (p) => post("/api/projects", p),
  updateProject: (id, p) => put(`/api/projects/${id}`, p),
  deleteProject: (id) => del(`/api/projects/${id}`),

  createModel: (m) => post("/api/models", m),
  updateModel: (id, m) => put(`/api/models/${id}`, m),
  deleteModel: (id) => del(`/api/models/${id}`),

  createGallery: (g) => post("/api/gallery", g),
  deleteGallery: (id) => del(`/api/gallery/${id}`),

  messages: () => fetch("/api/messages", { credentials: "same-origin" }).then(json),
  markMessage: (id, read) => put(`/api/messages/${id}`, { read }),
  deleteMessage: (id) => del(`/api/messages/${id}`),

  /** XHR rather than fetch so large model uploads can report progress. */
  upload(file, onProgress) {
    return new Promise((resolve, reject) => {
      const form = new FormData();
      form.append("file", file);
      const xhr = new XMLHttpRequest();
      xhr.open("POST", "/api/upload");
      xhr.withCredentials = true;
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable && onProgress) onProgress(Math.round((e.loaded / e.total) * 100));
      };
      xhr.onload = () => {
        try {
          const body = JSON.parse(xhr.responseText);
          xhr.status >= 200 && xhr.status < 300 ? resolve(body) : reject(new Error(body.error || `upload failed (${xhr.status})`));
        } catch {
          reject(new Error(`upload failed (${xhr.status})`));
        }
      };
      xhr.onerror = () => reject(new Error("network error during upload"));
      xhr.send(form);
    });
  }
};
