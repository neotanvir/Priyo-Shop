/**
 * Generates the tiny local placeholder artwork used by the demo catalogue and
 * the category cards. Output is plain SVG (a few hundred bytes each) — no
 * photography, and nothing copied from any other shop.
 *
 *   node scripts/generate-demo-images.mjs
 *
 * Writes to public/demo/ and public/storefront/.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "public");

const COLOURS = {
  maroon: { base: "#8c1d3b", stripe: "#b8465f", label: "Maroon" },
  navy: { base: "#1f3354", stripe: "#46608c", label: "Navy" },
  grey: { base: "#6b7280", stripe: "#9ca3af", label: "Grey" },
  beige: { base: "#c9b79c", stripe: "#e3d6bf", label: "Beige" },
  olive: { base: "#5b6b3a", stripe: "#869654", label: "Olive" },
};

/** A folded shawl silhouette with stripes and fringe, 400x400. */
function shawlSvg({ base, stripe, label }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" role="img" aria-label="Demo shawl placeholder, ${label}">
<title>Demo shawl placeholder — ${label}</title>
<rect width="400" height="400" fill="#f5f1ea"/>
<path d="M60 110 L340 110 L350 300 L50 300 Z" fill="${base}"/>
<path d="M60 150 H340 M58 190 H342 M56 230 H344 M54 270 H346" stroke="${stripe}" stroke-width="10" fill="none"/>
<path d="M50 300 V330 M70 300 V326 M90 300 V330 M110 300 V326 M130 300 V330 M150 300 V326 M170 300 V330 M190 300 V326 M210 300 V330 M230 300 V326 M250 300 V330 M270 300 V326 M290 300 V330 M310 300 V326 M330 300 V330 M350 300 V326" stroke="${base}" stroke-width="3"/>
<rect x="14" y="14" width="64" height="24" rx="12" fill="#fde68a"/>
<text x="46" y="31" font-family="Arial, sans-serif" font-size="13" font-weight="700" text-anchor="middle" fill="#78350f">DEMO</text>
</svg>
`;
}

/** A simple category tile, 96x96. */
function categorySvg({ bg, fg, kind }) {
  const pattern =
    kind === "kashmiri"
      ? `<path d="M48 30 c10 10 10 22 0 34 c-10 -12 -10 -24 0 -34 Z M30 52 c8 4 14 12 14 22 c-10 -2 -16 -10 -14 -22 Z M66 52 c-8 4 -14 12 -14 22 c10 -2 16 -10 14 -22 Z" fill="${fg}"/>`
      : `<path d="M20 38 H76 L80 70 H16 Z" fill="${fg}"/><path d="M22 48 H74 M21 58 H75" stroke="${bg}" stroke-width="3"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" aria-hidden="true">
<rect width="96" height="96" rx="14" fill="${bg}"/>
${pattern}
</svg>
`;
}

function write(relativePath, content) {
  const target = join(root, relativePath);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, content);
  console.log("wrote", relativePath);
}

for (const [slug, palette] of Object.entries(COLOURS)) {
  write(`demo/shawl-${slug}.svg`, shawlSvg(palette));
}
write("storefront/category-kashmiri.svg", categorySvg({ bg: "#fdf0f4", fg: "#8c1d3b", kind: "kashmiri" }));
write("storefront/category-winter.svg", categorySvg({ bg: "#eef2f7", fg: "#1f3354", kind: "winter" }));
