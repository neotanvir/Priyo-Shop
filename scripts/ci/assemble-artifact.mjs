// Assembles the deployable artifact from a standalone Next.js build:
//   <out>/app/            server.js, .next (server + static), public, traced node_modules
//   <out>/RELEASE.json    commit, node version, platform, built-at (no secrets)
//   <out>/SHA256SUMS      checksum of every file under app/
// Usage: node scripts/ci/assemble-artifact.mjs --out artifact
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { execSync } from "node:child_process";

const args = process.argv.slice(2);
const outIndex = args.indexOf("--out");
const out = outIndex >= 0 ? args[outIndex + 1] : "artifact";
const appDir = join(out, "app");

const standalone = join(".next", "standalone");
if (!existsSync(join(standalone, "server.js"))) {
  console.error("FAIL: .next/standalone/server.js not found — build with PRIYO_STANDALONE=1 first.");
  process.exit(1);
}

rmSync(out, { recursive: true, force: true });
mkdirSync(appDir, { recursive: true });

// dereference: the artifact must contain real files, never symlinks into the build machine.
cpSync(standalone, appDir, { recursive: true, dereference: true });
cpSync(join(".next", "static"), join(appDir, ".next", "static"), { recursive: true, dereference: true });
if (existsSync("public")) cpSync("public", join(appDir, "public"), { recursive: true, dereference: true });

// Never ship environment files or key material, even if tracing copied one by accident.
const SECRET_NAMES = /^(\.env(\..*)?|.*\.pem|.*\.key|id_rsa|id_ed25519)$/i;
function* walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(path);
    else yield path;
  }
}
let removed = 0;
for (const file of walk(appDir)) {
  const name = file.split(sep).pop();
  if (SECRET_NAMES.test(name) && !file.includes(`${sep}node_modules${sep}`)) {
    rmSync(file, { force: true });
    removed++;
  }
}

function commit() {
  if (process.env.GITHUB_SHA) return process.env.GITHUB_SHA;
  try {
    return execSync("git rev-parse HEAD", { encoding: "utf8" }).trim();
  } catch {
    return "unknown";
  }
}

const files = [...walk(appDir)].sort();
const lines = [];
let bytes = 0;
for (const file of files) {
  const buffer = readFileSync(file);
  bytes += buffer.length;
  lines.push(`${createHash("sha256").update(buffer).digest("hex")}  ${relative(appDir, file).split(sep).join("/")}`);
}
writeFileSync(join(out, "SHA256SUMS"), lines.join("\n") + "\n");

const release = {
  commit: commit(),
  builtAt: new Date().toISOString(),
  node: process.version,
  platform: process.platform,
  arch: process.arch,
  fileCount: files.length,
  totalBytes: bytes,
  buildId: readFileSync(join(appDir, ".next", "BUILD_ID"), "utf8").trim(),
};
writeFileSync(join(out, "RELEASE.json"), JSON.stringify(release, null, 2) + "\n");

console.log(
  `artifact assembled: ${files.length} files, ${(bytes / 1048576).toFixed(1)} MB, secret-like files removed: ${removed}`,
);
console.log(`commit ${release.commit.slice(0, 7)}, build id ${release.buildId}`);
