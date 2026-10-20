// Validates an assembled artifact (artifact/app). Runs on the CI runner and inside
// Docker images (node:22-bullseye-slim = OpenSSL 1.1, the host's reported engine).
//
//   node validate-artifact.mjs --dir /app --expect-engine <file name> \
//        --expect-commit <short sha> [--forbid-string <value>] [--port 3100]
//
// Checks (any failure exits non-zero):
//  1. required files exist
//  2. no environment/key files; --forbid-string (a dummy build secret) appears nowhere
//  3. the expected Prisma query-engine file is in the artifact
//  4. `node server.js` starts and /api/version reports the expected commit
//  5. Prisma loads the engine (a connection error to a dead port proves the engine ran;
//     "could not be found" fails)
//  6. argon2 load status (informational: the app falls back to bcryptjs)
// Never prints environment values.
import { spawn } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve, sep } from "node:path";
import { createRequire } from "node:module";

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : fallback;
}
const dirArg = arg("dir");
const dir = dirArg ? resolve(dirArg) : undefined;
const expectEngine = arg("expect-engine");
const expectCommit = arg("expect-commit");
const forbid = arg("forbid-string");
const port = Number(arg("port", "3100"));
if (!dir || !expectEngine || !expectCommit) {
  console.error("usage: --dir <app> --expect-engine <file> --expect-commit <sha7> [--forbid-string v] [--port n]");
  process.exit(2);
}

const failures = [];
const notes = [];
const fail = (message) => failures.push(message);
const ok = (message) => console.log(`  PASS  ${message}`);

function* walk(root) {
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    const path = join(root, entry.name);
    if (entry.isDirectory()) yield* walk(path);
    else yield path;
  }
}

// 1. structure
for (const required of ["server.js", join(".next", "BUILD_ID"), join(".next", "static"), "public", "package.json"]) {
  if (existsSync(join(dir, required))) ok(`present: ${required}`);
  else fail(`missing: ${required}`);
}

// 2. secrets / forbidden files
const files = [...walk(dir)];
let totalBytes = 0;
const secretLike = [];
for (const file of files) {
  totalBytes += statSync(file).size;
  const name = file.split(sep).pop();
  if (/^(\.env(\..*)?|.*\.pem|id_rsa|id_ed25519)$/i.test(name) && !file.includes(`${sep}node_modules${sep}`)) secretLike.push(file);
}
if (secretLike.length) fail(`secret-like files in artifact: ${secretLike.map((f) => f.split(sep).pop()).join(", ")}`);
else ok("no environment or key files in the artifact");

if (forbid) {
  const hits = [];
  for (const file of files) {
    if (!/\.(js|json|html|txt|map|css|mjs|cjs)$/i.test(file) || statSync(file).size > 5_000_000) continue;
    if (readFileSync(file, "utf8").includes(forbid)) hits.push(file.slice(dir.length + 1));
  }
  if (hits.length) fail(`forbidden build secret found in ${hits.length} file(s), e.g. ${hits[0]}`);
  else ok("dummy build secret does not appear in any artifact file");
}
notes.push(`${files.length} files, ${(totalBytes / 1048576).toFixed(1)} MB`);

// 3. engine file
const engines = files.filter((f) => f.split(sep).pop() === expectEngine);
if (engines.length) ok(`Prisma engine present: ${expectEngine}`);
else {
  fail(`Prisma engine ${expectEngine} not found in artifact`);
  const present = [...new Set(files.map((f) => f.split(sep).pop()).filter((n) => /query_engine.*.node$/.test(n)))];
  notes.push(`engines found: ${present.join(", ") || "none"}`);
}

// 4 + 5 + 6 need a runnable tree
const env = {
  ...process.env,
  NODE_ENV: "production",
  PORT: String(port),
  HOSTNAME: "127.0.0.1",
  DATABASE_URL: "mysql://ci:ci@127.0.0.1:1/ci?connect_timeout=2",
  BETTER_AUTH_SECRET: forbid || "ci-only-placeholder-not-a-real-secret-000000",
  BETTER_AUTH_URL: "http://127.0.0.1:" + port,
  NEXT_PUBLIC_SITE_URL: "http://127.0.0.1:" + port,
};

async function waitForVersion(timeoutMs) {
  const end = Date.now() + timeoutMs;
  let last = "no response";
  while (Date.now() < end) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/api/version`);
      const body = await res.json();
      return { status: res.status, body, header: res.headers.get("x-priyo-commit") };
    } catch (error) {
      last = error instanceof Error ? error.message : String(error);
      await new Promise((r) => setTimeout(r, 500));
    }
  }
  throw new Error(`server did not answer /api/version in ${timeoutMs} ms (${last})`);
}

const server = spawn(process.execPath, ["server.js"], { cwd: dir, env, stdio: ["ignore", "pipe", "pipe"] });
let serverLog = "";
process.on("exit", () => server.kill());
server.stdout.on("data", (d) => (serverLog += d));
server.stderr.on("data", (d) => (serverLog += d));

try {
  const version = await waitForVersion(40_000);
  if (version.status === 200 && version.body.status === "online") ok("server started; /api/version is 200");
  else fail(`/api/version unexpected: ${version.status}`);
  if (String(version.body.commit).startsWith(expectCommit)) ok(`/api/version commit ${version.body.commit} matches ${expectCommit}`);
  else fail(`/api/version commit ${version.body.commit} does not match ${expectCommit}`);
  if (version.header && version.header.startsWith(expectCommit)) ok("X-Priyo-Commit header matches");
  else fail(`X-Priyo-Commit header is ${version.header}`);
} catch (error) {
  fail(String(error instanceof Error ? error.message : error));
  notes.push("server log tail: " + serverLog.split("\n").slice(-8).join(" | ").replace(/\s+/g, " ").slice(0, 500));
}

// 5. engine load through the artifact's own @prisma/client
// The in-process Prisma client needs the same (dummy) configuration the server got.
process.env.DATABASE_URL = env.DATABASE_URL;
const artifactRequire = createRequire(join(dir, "package.json"));
try {
  const { PrismaClient } = artifactRequire("@prisma/client");
  const prisma = new PrismaClient({ log: [] });
  try {
    await prisma.$connect();
    ok("Prisma connected (unexpected: a database answered on the dead port)");
  } catch (error) {
    const message = String(error && error.message ? error.message : error);
    if (/could not be found|not find|Unable to require|libssl|GLIBC|cannot open shared object/i.test(message)) {
      fail("Prisma engine failed to load: " + message.split("\n").find((l) => l.trim()).slice(0, 220));
    } else if (/P1001|reach database server|ECONNREFUSED|connect|timed out|Authentication|Can't reach/i.test(message) || error?.code === "P1001") {
      ok("Prisma engine loaded and reached the connection stage (database is intentionally unreachable)");
    } else {
      fail("Prisma returned an unclassified error: " + message.split("\n").find((l) => l.trim()).slice(0, 220));
    }
  } finally {
    await prisma.$disconnect().catch(() => {});
  }
} catch (error) {
  fail("could not load @prisma/client from the artifact: " + String(error.message).split("\n")[0]);
}

// 6. argon2 (informational)
try {
  artifactRequire("argon2");
  notes.push("argon2: loads");
} catch (error) {
  notes.push("argon2: does NOT load here (" + String(error.message).split("\n")[0].slice(0, 100) + "); app falls back to bcryptjs");
}

server.kill();
console.log("  INFO  " + notes.join(" ; "));
if (failures.length) {
  console.error("\nFAILED:\n - " + failures.join("\n - "));
  process.exit(1);
}
console.log("\nartifact validation passed");
