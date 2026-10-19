/**
 * Generates the Priyo Shop app icons (PWA manifest icons, favicon and Apple
 * touch icon) from a small inline SVG emblem — a white "P" on the brand colour.
 *
 *   node scripts/generate-pwa-icons.mjs
 *
 * Uses `sharp`, which ships with Next.js. Re-run if the brand colour changes.
 */
import sharp from "sharp";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const BRAND = "#A61E4D";

/** Square emblem; `inset` shrinks the glyph for maskable icons (safe zone). */
function emblem({ size, rounded, inset }) {
  const radius = rounded ? Math.round(size * 0.22) : 0;
  const scale = (size * (1 - inset * 2)) / 512;
  const offset = (size - 512 * scale) / 2;
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
<rect width="${size}" height="${size}" rx="${radius}" fill="${BRAND}"/>
<g transform="translate(${offset} ${offset}) scale(${scale})" fill="#ffffff">
<rect x="150" y="104" width="76" height="304"/>
<path d="M226 104 h86 a88 88 0 0 1 0 176 h-86 v-62 h80 a26 26 0 0 0 0 -52 h-80 z"/>
</g>
</svg>`);
}

async function render(relativePath, options) {
  const target = join(root, relativePath);
  mkdirSync(dirname(target), { recursive: true });
  await sharp(emblem(options)).png().toFile(target);
  console.log("wrote", relativePath);
}

await render("public/icons/icon-192.png", { size: 192, rounded: true, inset: 0.0 });
await render("public/icons/icon-512.png", { size: 512, rounded: true, inset: 0.0 });
await render("public/icons/icon-192-maskable.png", { size: 192, rounded: false, inset: 0.18 });
await render("public/icons/icon-512-maskable.png", { size: 512, rounded: false, inset: 0.18 });
await render("src/app/icon.png", { size: 64, rounded: true, inset: 0.0 });
await render("src/app/apple-icon.png", { size: 180, rounded: false, inset: 0.08 });
