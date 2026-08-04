/**
 * FBX → web-ready GLB, without destroying the model.
 *
 *   node scripts/build-model.mjs [source.fbx] [outputName]
 *
 * Why not `gltf-transform optimize`: that preset runs `weld`, `join`, `flatten`
 * and `palette`. On this tower it merged vertices within a tolerance and
 * collapsed the node hierarchy into a single mesh — 236,964 vertices became
 * 107,799 and the mall's arcade columns disappeared. Here we only run passes
 * that cannot change the shape:
 *
 *   dedup   — drop byte-identical accessors/textures        (lossless)
 *   prune   — drop nodes/materials nothing references       (lossless)
 *   webp    — re-encode textures                            (pixels only)
 *   draco   — compress geometry, 16-bit positions           (near-lossless)
 *
 * Position quantization is raised from Draco's default 14 bits to 16 so long
 * straight edges — every wall in an architectural model — stay straight.
 */
import path from "node:path";
import fs from "node:fs";
import os from "node:os";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.join(__dirname, "..", "public", "models");

const source = process.argv[2] || path.join(__dirname, "..", "source-assets", "3d.fbx");
const stem = process.argv[3] || "3d";

if (!fs.existsSync(source)) {
  console.error(`source not found: ${source}`);
  process.exit(1);
}

// shell:true is required on Windows — Node refuses to spawn .cmd shims directly.
const gltf = (...args) =>
  execFileSync("npx", ["--yes", "@gltf-transform/cli", ...args.map((a) => (/\s/.test(a) ? `"${a}"` : a))], {
    stdio: ["ignore", "pipe", "pipe"],
    shell: true
  });
const mb = (f) => `${(fs.statSync(f).size / 1048576).toFixed(2)} MB`;
const tmp = (n) => path.join(os.tmpdir(), `hosh-${stem}-${n}-${process.pid}.glb`);

fs.mkdirSync(OUT_DIR, { recursive: true });
const target = path.join(OUT_DIR, `${stem}.glb`);

console.log(`\nsource  ${path.basename(source)}  ${mb(source)}`);

// 1 — FBX to glTF. Everything downstream is glTF-native.
let current = source;
if (path.extname(source).toLowerCase() === ".fbx") {
  const converted = tmp("raw");
  console.log("  1  FBX → GLB …");
  await require("fbx2gltf")(source, converted, ["--binary", "--pbr-metallic-roughness"]);
  console.log(`     ${mb(converted)}`);
  current = converted;
}

// 2 — lossless cleanup.
const cleaned = tmp("clean");
console.log("  2  dedup + prune …");
gltf("dedup", current, cleaned);
gltf("prune", cleaned, cleaned);
console.log(`     ${mb(cleaned)}`);

// 3 — textures. Skipped silently if the model has none.
const textured = tmp("tex");
console.log("  3  textures → WebP …");
try {
  gltf("webp", cleaned, textured, "--quality", "82");
  console.log(`     ${mb(textured)}`);
} catch {
  fs.copyFileSync(cleaned, textured);
  console.log("     (no textures to convert)");
}

// 4 — geometry compression. Shape-preserving settings.
console.log("  4  Draco (16-bit positions) …");
gltf(
  "draco", textured, target,
  "--method", "edgebreaker",
  "--quantize-position", "16",
  "--quantize-normal", "12",
  "--quantize-texcoord", "14"
);

for (const f of [tmp("raw"), cleaned, textured]) fs.rmSync(f, { force: true });

const ratio = fs.statSync(source).size / fs.statSync(target).size;
console.log(`\ndone  ${path.basename(target)}  ${mb(target)}  (${ratio.toFixed(1)}× smaller than the source)\n`);

// Report the vertex count so geometry loss is visible, not silent.
const report = gltf("inspect", target).toString();
const scene = report.split("\n").find((l) => l.includes("Root Scene"));
if (scene) {
  const nums = scene.match(/[\d,]{4,}/g) || [];
  console.log(`vertices: render ${nums[0] ?? "?"} · upload ${nums[1] ?? "?"}\n`);
}
