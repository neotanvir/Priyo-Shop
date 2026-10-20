// Generates the Prisma client for CI with the extra engine target the host reportedly
// needs (debian-openssl-1.1.x, from the owner-supplied stderr.log), WITHOUT editing
// prisma/schema.prisma. The schema is copied with `binaryTargets` added and
// `prisma generate --schema <copy>` is run; the client still lands in
// node_modules/.prisma/client. Prints the targets; never prints environment values.
//
// Why the copy lives inside the repository (node_modules/.cache, which is git-ignored):
// Prisma derives the project root from the schema's location. A schema in the OS temp
// directory has no package.json above it, so Prisma used "/" as the root and tried to
// run `npm i prisma@<version> -D` there (CI failure, exit code 1). Inside the repo it
// finds the installed prisma and @prisma/client. The installed CLI is also invoked
// directly with `node` (never through `npx`) from the repository root, so nothing is
// ever auto-installed.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const EXTRA_TARGET = process.env.PRIYO_PRISMA_EXTRA_TARGET || "debian-openssl-1.1.x";

const sourcePath = join(repoRoot, "prisma", "schema.prisma");
const source = readFileSync(sourcePath, "utf8");

const generatorBlock = /generator\s+client\s*\{[^}]*\}/m.exec(source);
if (!generatorBlock) throw new Error("generator client block not found in prisma/schema.prisma");
if (/binaryTargets\s*=/.test(generatorBlock[0])) {
  throw new Error("schema already sets binaryTargets; remove this CI patch or reconcile it");
}

const patchedBlock = generatorBlock[0].replace(
  /\}\s*$/,
  `  binaryTargets = ["native", "${EXTRA_TARGET}"]\n}`,
);
const patched = source.replace(generatorBlock[0], patchedBlock);

// The repository-installed Prisma CLI. Fail loudly instead of letting anything install it.
const prismaCli = join(repoRoot, "node_modules", "prisma", "build", "index.js");
if (!existsSync(prismaCli)) {
  throw new Error("node_modules/prisma is not installed; run `npm ci` first (this script never installs packages)");
}

const workDir = join(repoRoot, "node_modules", ".cache", "priyo-ci");
mkdirSync(workDir, { recursive: true });
const schemaPath = join(workDir, "schema.ci.prisma");
writeFileSync(schemaPath, patched);

console.log(`prisma generate with binaryTargets = ["native", "${EXTRA_TARGET}"]`);
try {
  execFileSync(process.execPath, [prismaCli, "generate", "--schema", schemaPath], {
    cwd: repoRoot,
    stdio: "inherit",
    env: { ...process.env, CHECKPOINT_DISABLE: "1", PRISMA_HIDE_UPDATE_MESSAGE: "1" },
  });
} finally {
  rmSync(schemaPath, { force: true });
}
