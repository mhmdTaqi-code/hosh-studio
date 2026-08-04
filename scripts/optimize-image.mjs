/**
 * Turns one source photo into the responsive WebP + JPEG set the site expects.
 *
 *   node scripts/optimize-image.mjs <source> [outputName]
 *   node scripts/optimize-image.mjs ~/Desktop/me.jpg portrait
 *
 * Writes public/img/<name>-{640,960,1400}.webp plus a <name>-960.jpg fallback.
 */
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.join(__dirname, "..", "public", "img");
const WIDTHS = [640, 960, 1400];

const [source, name = "portrait"] = process.argv.slice(2);

if (!source) {
  console.error("usage: node scripts/optimize-image.mjs <source-image> [output-name]");
  process.exit(1);
}
if (!fs.existsSync(source)) {
  console.error(`source not found: ${source}`);
  process.exit(1);
}

fs.mkdirSync(OUT_DIR, { recursive: true });

const original = fs.statSync(source).size;
const meta = await sharp(source).metadata();
console.log(`\nsource  ${path.basename(source)}  ${meta.width}×${meta.height}  ${(original / 1024).toFixed(0)} kB\n`);

let total = 0;

for (const width of WIDTHS) {
  if (meta.width && width > meta.width) {
    console.log(`  skip   ${width}px — wider than the source`);
    continue;
  }
  const file = path.join(OUT_DIR, `${name}-${width}.webp`);
  await sharp(source).resize({ width, withoutEnlargement: true }).webp({ quality: 82, effort: 6 }).toFile(file);
  const size = fs.statSync(file).size;
  total += size;
  console.log(`  write  ${name}-${width}.webp   ${(size / 1024).toFixed(0)} kB`);
}

// JPEG fallback for anything that cannot read WebP.
const fallback = path.join(OUT_DIR, `${name}-960.jpg`);
await sharp(source).resize({ width: 960, withoutEnlargement: true }).jpeg({ quality: 82, mozjpeg: true }).toFile(fallback);
console.log(`  write  ${name}-960.jpg    ${(fs.statSync(fallback).size / 1024).toFixed(0)} kB`);

console.log(`\ndone — largest WebP is ${(total / WIDTHS.length / 1024).toFixed(0)} kB on average, from ${(original / 1024).toFixed(0)} kB\n`);
