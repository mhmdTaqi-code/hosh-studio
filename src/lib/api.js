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

export const api = {
  content: () => fetch("/api/content", { credentials: "same-origin" }).then(json),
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
