/**
 * Writes the site's content to public/content.json.
 *
 * The app normally reads /api/content from the Node server. On a static host
 * (GitHub Pages, Netlify) there is no server, so the front end falls back to
 * this file — the same shape, generated from the same seed, at build time.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getDb } from "../server/store.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(__dirname, "..", "public", "content.json");

const db = getDb();
const content = {
  settings: db.settings,
  projects: [...db.projects].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
  models: db.models,
  gallery: db.gallery
};

// The prepared tour artwork lives alongside the static snapshot. Keep these
// replacements on Pages builds without discarding other editorial updates.
if (fs.existsSync(OUT)) {
  const previous = JSON.parse(fs.readFileSync(OUT, "utf8"));
  for (const project of content.projects) {
    if (!["seed-hospital", "seed-tower"].includes(project.id)) continue;
    const saved = previous.projects?.find((p) => p.id === project.id);
    if (!saved?.cover || !saved.renders?.length || !saved.href) continue;
    for (const field of ["title", "titleAr", "href", "cover", "renders"]) {
      if (saved[field] != null) project[field] = saved[field];
    }
  }
}

for (const p of content.projects) {
  if (!p.cover?.startsWith("/img/projects/") || !p.cover.includes("-1280-")) continue;
  const mobile = p.cover.replace("-1280-", "-840-");
  if (fs.existsSync(path.join(path.dirname(OUT),mobile))) p.mobileCover = mobile;
}

fs.writeFileSync(OUT, JSON.stringify(content, null, 2), "utf8");
console.log(
  `content.json  ${content.projects.length} projects · ` +
  `${content.projects.reduce((n, p) => n + (p.renders?.length ?? 0), 0)} views · ` +
  `${content.projects.reduce((n, p) => n + (p.plans?.length ?? 0), 0)} drawings`
);
