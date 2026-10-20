// Generates the Prisma client for CI with the extra engine target the host reportedly
// needs (debian-openssl-1.1.x, from the owner-supplied stderr.log), WITHOUT editing
// prisma/schema.prisma. The schema is copied to a temp file with `binaryTargets`
// added and `prisma generate --schema <temp>` is run; the client still lands in
// node_modules/.prisma/client. Prints the targets; never prints environment values.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const EXTRA_TARGET = process.env.PRIYO_PRISMA_EXTRA_TARGET || "debian-openssl-1.1.x";
const source = readFileSync("prisma/schema.prisma", "utf8");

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

const dir = mkdtempSync(join(tmpdir(), "priyo-prisma-"));
const schemaPath = join(dir, "schema.ci.prisma");
writeFileSync(schemaPath, patched);

console.log(`prisma generate with binaryTargets = ["native", "${EXTRA_TARGET}"]`);
execFileSync(process.platform === "win32" ? "npx.cmd" : "npx", ["prisma", "generate", "--schema", schemaPath], {
  stdio: "inherit",
  shell: process.platform === "win32",
});
