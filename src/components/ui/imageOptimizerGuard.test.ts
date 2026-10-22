import assert from "node:assert";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

/**
 * Every next/image element must be `unoptimized`. The site serves catalogue and order
 * images straight from Cloudinary (res.cloudinary.com is not configured in next.config
 * `images`), so an optimised <Image> would error for those URLs, and on the shared host the
 * optimizer (sharp/libvips) adds threads we do not want.
 */
function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) return sourceFiles(full);
    return /\.tsx$/.test(name) ? [full] : [];
  });
}

export function runImageOptimizerGuardTests() {
  console.log("=== NEXT/IMAGE UNOPTIMIZED GUARD TESTS ===");

  const srcRoot = path.join(process.cwd(), "src");
  const offenders: string[] = [];
  let checked = 0;

  for (const file of sourceFiles(srcRoot)) {
    const text = readFileSync(file, "utf8");
    if (!/from\s+["']next\/image["']/.test(text)) continue;
    for (const match of text.matchAll(/<Image\b[\s\S]*?\/>/g)) {
      checked += 1;
      if (!/\bunoptimized\b/.test(match[0])) {
        offenders.push(`${path.relative(srcRoot, file)}: ${match[0].replace(/\s+/g, " ").slice(0, 70)}`);
      }
    }
  }

  assert.ok(checked > 0, "expected to find next/image elements");
  assert.deepStrictEqual(offenders, [], `next/image without unoptimized:\n${offenders.join("\n")}`);
  console.log(`  ✅ PASS: 1. all ${checked} next/image elements are unoptimized`);
}
