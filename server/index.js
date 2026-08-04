import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import express from "express";
import cookieParser from "cookie-parser";
import multer from "multer";
import { getDb, mutate, newId, UPLOAD_DIR } from "./store.js";
import { COOKIE, checkPassword, issueToken, requireAuth, verifyToken, usingDefaults } from "./auth.js";
import { sendContactEmail, mailConfigured } from "./mail.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// API_PORT, not PORT: dev tooling injects PORT for the Vite server and the two
// would otherwise collide on the same number.
const PORT = Number(process.env.API_PORT) || 5176;
const DIST = path.join(__dirname, "..", "dist");

const KIND_BY_EXT = {
  ".jpg": "image", ".jpeg": "image", ".png": "image", ".webp": "image", ".svg": "image",
  ".glb": "model", ".gltf": "model", ".fbx": "model",
  ".pdf": "doc"
};

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const stem = path.basename(file.originalname, path.extname(file.originalname))
      .replace(/[^a-zA-Z0-9؀-ۿ_-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "file";
    cb(null, `${Date.now()}-${stem}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 250 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (KIND_BY_EXT[ext]) return cb(null, true);
    cb(new Error(`unsupported file type: ${ext || "(none)"}`));
  }
});

const PRODUCTION = process.env.NODE_ENV === "production";

const app = express();
// Behind Caddy/nginx, req.ip must come from X-Forwarded-For or the contact-form
// rate limit would see every visitor as the same proxy address.
if (PRODUCTION) app.set("trust proxy", 1);
app.use(express.json({ limit: "2mb" }));
app.use(cookieParser());
app.use("/uploads", express.static(UPLOAD_DIR, { maxAge: "1h" }));

/* ---------------------------------------------------------------- auth */

app.post("/api/auth/login", (req, res) => {
  if (!checkPassword(req.body?.password)) return res.status(401).json({ error: "wrong password" });
  res.cookie(COOKIE, issueToken(), {
    httpOnly: true,
    sameSite: "lax",
    // Over HTTPS the session cookie must never travel in the clear.
    secure: PRODUCTION,
    maxAge: 1000 * 60 * 60 * 12
  });
  res.json({ ok: true });
});

app.post("/api/auth/logout", (req, res) => {
  res.clearCookie(COOKIE);
  res.json({ ok: true });
});

app.get("/api/auth/me", (req, res) => {
  res.json({ authenticated: verifyToken(req.cookies?.[COOKIE]), usingDefaults });
});

/* ------------------------------------------------------------- content */

app.get("/api/content", (_req, res) => {
  const db = getDb();
  res.json({
    settings: db.settings,
    projects: [...db.projects].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    models: db.models,
    gallery: db.gallery
  });
});

app.put("/api/settings", requireAuth, (req, res) => {
  const patch = req.body ?? {};
  const db = mutate((d) => {
    d.settings = { ...d.settings, ...patch };
    return d;
  });
  res.json(db.settings);
});

/* ------------------------------------------------------------ projects */

const asArray = (v) => (Array.isArray(v) ? v : []);

app.post("/api/projects", requireAuth, (req, res) => {
  const body = req.body ?? {};
  const project = {
    id: newId(),
    index: body.index || "",
    title: body.title || "Untitled",
    titleAr: body.titleAr || "",
    year: body.year || "",
    location: body.location || "",
    locationAr: body.locationAr || "",
    description: body.description || "",
    descriptionAr: body.descriptionAr || "",
    tags: asArray(body.tags),
    limitation: body.limitation || "",
    href: body.href || "",
    cover: body.cover || "",
    renders: asArray(body.renders),
    plans: asArray(body.plans),
    concept: asArray(body.concept),
    board: body.board || null,
    modelId: body.modelId || "",
    order: Number(body.order ?? 999)
  };
  mutate((d) => { d.projects.push(project); return d; });
  res.status(201).json(project);
});

app.put("/api/projects/:id", requireAuth, (req, res) => {
  let updated = null;
  mutate((d) => {
    const i = d.projects.findIndex((p) => p.id === req.params.id);
    if (i === -1) return d;
    updated = { ...d.projects[i], ...req.body, id: d.projects[i].id };
    d.projects[i] = updated;
    return d;
  });
  if (!updated) return res.status(404).json({ error: "not found" });
  res.json(updated);
});

app.delete("/api/projects/:id", requireAuth, (req, res) => {
  mutate((d) => {
    const p = d.projects.find((x) => x.id === req.params.id);
    if (p) {
      // Drop any images this project owned so deleting it doesn't leak uploads.
      // removeUpload ignores anything outside /uploads/, so bundled art is safe.
      [p.cover, ...asArray(p.renders).flatMap((r) => [r.url, r.thumb]),
       ...asArray(p.plans).map((x) => x.url), ...asArray(p.concept).map((x) => x.url),
       p.board?.preview, p.board?.full].forEach(removeUpload);
    }
    d.projects = d.projects.filter((x) => x.id !== req.params.id);
    return d;
  });
  res.json({ ok: true });
});

/* ------------------------------------------------- models & gallery */

function removeUpload(url) {
  if (typeof url !== "string" || !url.startsWith("/uploads/")) return;
  const file = path.join(UPLOAD_DIR, path.basename(url));
  fs.rm(file, { force: true }, () => {});
}

app.post("/api/models", requireAuth, (req, res) => {
  const body = req.body ?? {};
  if (!body.url) return res.status(400).json({ error: "url is required" });
  const model = {
    id: newId(),
    name: body.name || "Model",
    url: body.url,
    format: (path.extname(body.url).toLowerCase().replace(".", "") || "glb"),
    scale: Number(body.scale) || 1,
    featured: Boolean(body.featured),
    createdAt: Date.now()
  };
  mutate((d) => { d.models.push(model); return d; });
  res.status(201).json(model);
});

app.put("/api/models/:id", requireAuth, (req, res) => {
  let updated = null;
  mutate((d) => {
    const i = d.models.findIndex((m) => m.id === req.params.id);
    if (i === -1) return d;
    // only one model can be the hero
    if (req.body?.featured) d.models.forEach((m) => { m.featured = false; });
    updated = { ...d.models[i], ...req.body, id: d.models[i].id };
    d.models[i] = updated;
    return d;
  });
  if (!updated) return res.status(404).json({ error: "not found" });
  res.json(updated);
});

app.delete("/api/models/:id", requireAuth, (req, res) => {
  mutate((d) => {
    const m = d.models.find((x) => x.id === req.params.id);
    if (m) removeUpload(m.url);
    d.models = d.models.filter((x) => x.id !== req.params.id);
    return d;
  });
  res.json({ ok: true });
});

app.post("/api/gallery", requireAuth, (req, res) => {
  const body = req.body ?? {};
  if (!body.url) return res.status(400).json({ error: "url is required" });
  const item = { id: newId(), label: body.label || "", url: body.url, caption: body.caption || "", createdAt: Date.now() };
  mutate((d) => { d.gallery.push(item); return d; });
  res.status(201).json(item);
});

app.delete("/api/gallery/:id", requireAuth, (req, res) => {
  mutate((d) => {
    const g = d.gallery.find((x) => x.id === req.params.id);
    if (g) removeUpload(g.url);
    d.gallery = d.gallery.filter((x) => x.id !== req.params.id);
    return d;
  });
  res.json({ ok: true });
});

/* ------------------------------------------------------------- contact */

const contactHits = new Map();

/** Crude per-IP throttle: 5 messages an hour is plenty for a portfolio. */
function throttled(ip) {
  const now = Date.now();
  const hits = (contactHits.get(ip) || []).filter((t) => now - t < 3600_000);
  hits.push(now);
  contactHits.set(ip, hits);
  if (contactHits.size > 500) contactHits.clear();
  return hits.length > 5;
}

app.post("/api/contact", async (req, res) => {
  const { name = "", email = "", message = "", website = "" } = req.body ?? {};

  // Honeypot: real people never fill a field that is hidden from them.
  if (website) return res.json({ ok: true });

  const clean = {
    name: String(name).trim().slice(0, 120),
    email: String(email).trim().slice(0, 200),
    message: String(message).trim().slice(0, 5000)
  };
  if (!clean.name || !clean.message) return res.status(400).json({ error: "name and message are required" });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean.email)) return res.status(400).json({ error: "a valid email is required" });
  if (throttled(req.ip)) return res.status(429).json({ error: "too many messages — try again later" });

  const entry = { id: newId(), ...clean, at: Date.now(), read: false, emailed: false };

  // Store first: delivery may fail, the message must not be lost either way.
  mutate((d) => { d.messages = [entry, ...(d.messages || [])].slice(0, 500); return d; });

  const to = getDb().settings.email;
  const { sent } = await sendContactEmail({ to, ...clean });
  if (sent) {
    mutate((d) => {
      const m = (d.messages || []).find((x) => x.id === entry.id);
      if (m) m.emailed = true;
      return d;
    });
  }

  res.status(201).json({ ok: true, emailed: sent });
});

app.get("/api/messages", requireAuth, (_req, res) => {
  res.json({ messages: getDb().messages || [], mailConfigured });
});

app.put("/api/messages/:id", requireAuth, (req, res) => {
  mutate((d) => {
    const m = (d.messages || []).find((x) => x.id === req.params.id);
    if (m) m.read = Boolean(req.body?.read);
    return d;
  });
  res.json({ ok: true });
});

app.delete("/api/messages/:id", requireAuth, (req, res) => {
  mutate((d) => { d.messages = (d.messages || []).filter((x) => x.id !== req.params.id); return d; });
  res.json({ ok: true });
});

/* -------------------------------------------------------------- upload */

app.post("/api/upload", requireAuth, (req, res) => {
  upload.single("file")(req, res, (err) => {
    if (err) return res.status(400).json({ error: err.message });
    if (!req.file) return res.status(400).json({ error: "no file" });
    const ext = path.extname(req.file.filename).toLowerCase();
    res.status(201).json({
      url: `/uploads/${req.file.filename}`,
      kind: KIND_BY_EXT[ext] ?? "file",
      size: req.file.size,
      name: req.file.originalname
    });
  });
});

/* ---------------------------------------------- production static host */

if (fs.existsSync(DIST)) {
  app.use(express.static(DIST));
  app.get("*", (_req, res) => res.sendFile(path.join(DIST, "index.html")));
}

app.listen(PORT, () => {
  console.log(`[hosh-api] http://localhost:${PORT}`);
  if (usingDefaults) {
    console.log("[hosh-api] WARNING: using the default admin password/secret. Copy .env.example to .env and change them before exposing this server.");
  }
});
