/**
 * Second pass over the Tower project art:
 *
 *  1. Pulls the concept diagram and the watercolour presentation drawings out of
 *     the 10630×10630 InDesign board — they exist nowhere else as separate files.
 *  2. Re-renders the mass-analysis sheet on white. It was drawn on a saturated
 *     orange ground that fights the site's single accent colour.
 *
 * Run after build-tower-assets.mjs. Sources are never modified.
 */
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

sharp.cache(false);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SRC = "C:/Users/dydy7/Downloads/Telegram Desktop/محمدتقي حسين عباس دزاين/محمدتقي حسين عباس دزاين/Tower";
const BOARD = path.join(SRC, "InDesign project.png");
const OUT = path.join(__dirname, "..", "public", "img", "projects", "tower");

/* Boxes are in the coordinate space of a 1500px-wide preview of the board. */
const PREVIEW_W = 1500;
const CROPS = [
  { name: "concept-diagram",  box: [700, 20, 300, 200],   width: 1600, label: "Past + present = future" },
  { name: "watercolor-aerial", box: [10, 225, 990, 745],  width: 2000, label: "The spire in its district" },
  { name: "watercolor-site",   box: [10, 985, 555, 460],  width: 1600, label: "Site, from above" },
  { name: "elevation-front",   box: [568, 1228, 455, 265], width: 1600, label: "Front elevation" },
  { name: "elevation-side",    box: [1030, 1228, 470, 265], width: 1600, label: "Side elevation" }
];

const kb = (f) => `${Math.round(fs.statSync(path.join(OUT, f)).size / 1024)} kB`;

fs.mkdirSync(OUT, { recursive: true });

const meta = await sharp(BOARD, { limitInputPixels: false }).metadata();
const scale = meta.width / PREVIEW_W;
console.log(`\nInDesign board ${meta.width}×${meta.height}  scale ×${scale.toFixed(2)}\n`);

for (const { name, box, width } of CROPS) {
  const [l, t, w, h] = box;
  const region = {
    left: Math.round(l * scale), top: Math.round(t * scale),
    width: Math.round(w * scale), height: Math.round(h * scale)
  };
  region.width = Math.min(region.width, meta.width - region.left);
  region.height = Math.min(region.height, meta.height - region.top);

  await sharp(BOARD, { limitInputPixels: false })
    .extract(region)
    .flatten({ background: "#ffffff" })
    .resize({ width, withoutEnlargement: true })
    .webp({ quality: 84, effort: 5 })
    .toFile(path.join(OUT, `${name}.webp`));

  console.log(`  ${name.padEnd(20)} ${region.width}×${region.height}px  →  ${kb(`${name}.webp`)}`);
}

/* ---- mass analysis: orange ground → white ------------------------------- */

/**
 * The sheet is flat orange behind pencil drawings. Rather than keying out one
 * exact colour (edges would fringe), every pixel is pushed by how orange it is:
 * strongly orange pixels go to white, neutral pencil greys are left alone.
 */
const massSrc = path.join(SRC, "consept digram .png");
const { data, info } = await sharp(massSrc)
  .flatten({ background: "#ffffff" })
  .resize({ width: 1500, withoutEnlargement: true })
  .raw()
  .toBuffer({ resolveWithObject: true });

const px = info.width * info.height;
for (let i = 0; i < px; i++) {
  const o = i * info.channels;
  const r = data[o], g = data[o + 1], b = data[o + 2];
  // Orange here is high red, mid green, low blue. Neutral ink has r≈g≈b.
  const orangeness = Math.max(0, Math.min(1, (r - b) / 110));
  if (orangeness > 0.05) {
    data[o] = r + (255 - r) * orangeness;
    data[o + 1] = g + (255 - g) * orangeness;
    data[o + 2] = b + (255 - b) * orangeness;
  }
}

await sharp(data, { raw: { width: info.width, height: info.height, channels: info.channels } })
  .webp({ quality: 86, effort: 5 })
  .toFile(path.join(OUT, "concept-mass.webp"));

console.log(`  ${"concept-mass".padEnd(20)} orange ground → white  →  ${kb("concept-mass.webp")}\n`);
