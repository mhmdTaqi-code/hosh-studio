/**
 * Builds the Baghdad Tower project assets from the original source PNGs.
 *
 * These are the real exports from the project folder — far better than cropping
 * them back out of the presentation board. The board itself is also published,
 * at two resolutions, so it can be panned and zoomed on the site.
 *
 *   node scripts/build-tower-assets.mjs
 *
 * Writes public/img/projects/tower/. Source files are never modified.
 */
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

sharp.cache(false);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SRC = "C:/Users/dydy7/Downloads/Telegram Desktop/محمدتقي حسين عباس دزاين/محمدتقي حسين عباس دزاين/Tower";
const OUT = path.join(__dirname, "..", "public", "img", "projects", "tower");

/* Photoreal views. Two widths each: the detail view uses `full`, cards use `small`. */
const RENDERS = [
  ["render 2.png",  "hero",       "The tower beside the mosque"],
  ["render1.png",   "aerial",     "Aerial over the district"],
  ["interor 3.png", "atrium",     "Mall atrium"],
  ["interor5 .png", "restaurant", "Restaurant, city edge"],
  ["interor 2.png", "cafe",       "Café beneath the structure"],
  ["interor .png",  "cinema",     "Cinema"],
  ["render 3.png",  "massing",    "Massing model"]
];

/* Drawings. One generous width — line work needs the resolution. The site plan
   is satellite photography rather than line work, so it takes photo quality. */
const PLANS = [
  ["basement.png",  "plan-basement",  "Basement · parking"],
  ["GR.png",        "plan-ground",    "Ground floor"],
  ["FR.png",        "plan-first",     "First floor"],
  ["SF.png",        "plan-second",    "Second floor"],
  ["ELE.png",       "elevations",     "Elevations · side & front"],
  ["section_.png",  "section-aa",     "Section A–A"],
  ["ection 2_.png", "section-bb",     "Section B–B"],
  ["izo .png",      "structure-iso",  "Structural isometric"],
  ["site.png",      "site",           "Site", { quality: 72 }]
];

/* The idea, in the architect's own hand. */
const CONCEPT = [
  ["consept .png",       "concept-sketch", "Past + present = future"],
  ["consept digram .png", "concept-mass",  "Mass analysis"]
];

const BOARD = ["final panorama-Recovered.png", "board"];

const RENDER_W = { full: 1800, small: 900 };
const PLAN_W = 2000;
const CONCEPT_W = 1500;
const BOARD_W = { preview: 2200, full: 6000 };

fs.mkdirSync(OUT, { recursive: true });

const kb = (f) => `${Math.round(fs.statSync(path.join(OUT, f)).size / 1024)} kB`;
const open = (file) => sharp(path.join(SRC, file), { limitInputPixels: false });

const manifest = { renders: [], plans: [], concept: [], board: {} };

console.log("\nrenders");
for (const [file, name, label] of RENDERS) {
  for (const [suffix, width] of Object.entries(RENDER_W)) {
    await open(file).resize({ width, withoutEnlargement: true }).webp({ quality: 82, effort: 5 })
      .toFile(path.join(OUT, `${name}-${suffix}.webp`));
  }
  manifest.renders.push({ name, label, url: `/img/projects/tower/${name}-full.webp`, thumb: `/img/projects/tower/${name}-small.webp` });
  console.log(`  ${name.padEnd(14)} ${kb(`${name}-full.webp`)}`);
}

console.log("\nplans");
for (const [file, name, label, opts] of PLANS) {
  // Flatten onto white: several drawings are exported with transparency, which
  // would otherwise render as black boxes on the dark page.
  await open(file).flatten({ background: "#ffffff" }).resize({ width: PLAN_W, withoutEnlargement: true })
    .webp({ quality: opts?.quality ?? 86, effort: 5 }).toFile(path.join(OUT, `${name}.webp`));
  manifest.plans.push({ name, label, url: `/img/projects/tower/${name}.webp` });
  console.log(`  ${name.padEnd(14)} ${kb(`${name}.webp`)}`);
}

console.log("\nconcept");
for (const [file, name, label] of CONCEPT) {
  await open(file).flatten({ background: "#ffffff" }).resize({ width: CONCEPT_W, withoutEnlargement: true })
    .webp({ quality: 84, effort: 5 }).toFile(path.join(OUT, `${name}.webp`));
  manifest.concept.push({ name, label, url: `/img/projects/tower/${name}.webp` });
  console.log(`  ${name.padEnd(14)} ${kb(`${name}.webp`)}`);
}

console.log("\nboard (the full presentation panel)");
for (const [suffix, width] of Object.entries(BOARD_W)) {
  await open(BOARD[0]).resize({ width, withoutEnlargement: true })
    .webp({ quality: suffix === "full" ? 78 : 82, effort: 5 })
    .toFile(path.join(OUT, `board-${suffix}.webp`));
  console.log(`  board-${suffix.padEnd(8)} ${kb(`board-${suffix}.webp`)}`);
}
manifest.board = { preview: "/img/projects/tower/board-preview.webp", full: "/img/projects/tower/board-full.webp" };

fs.writeFileSync(path.join(OUT, "manifest.json"), JSON.stringify(manifest, null, 2));

const total = fs.readdirSync(OUT).reduce((n, f) => n + fs.statSync(path.join(OUT, f)).size, 0);
console.log(`\ntotal ${(total / 1048576).toFixed(1)} MB in ${OUT}\n`);
