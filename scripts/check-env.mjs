/**
 * Pre-deployment environment check. Run on the server before building/migrating:
 *
 *   node scripts/check-env.mjs
 *
 * Reads process.env (and a local .env file if present) and fails with a clear
 * message if anything required for production is missing or looks wrong. It
 * never prints secret values.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const envPath = join(process.cwd(), ".env");
if (existsSync(envPath)) {
  for (const line of readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!match || line.trim().startsWith("#")) continue;
    if (process.env[match[1]] === undefined) process.env[match[1]] = match[2].replace(/^"(.*)"$/, "$1");
  }
}

const problems = [];
const warnings = [];
const env = process.env;

const major = Number.parseInt(process.versions.node.split(".")[0], 10);
if (major < 20) problems.push(`Node.js ${process.versions.node} is too old (need 20 or newer; 22 recommended).`);

if (!env.DATABASE_URL) problems.push("DATABASE_URL is not set.");
else if (!/^mysql:\/\//.test(env.DATABASE_URL)) problems.push('DATABASE_URL must start with "mysql://".');
else if (/@(localhost|127\.0\.0\.1)[:/]/.test(env.DATABASE_URL) === false && /bitoron/i.test(env.DATABASE_URL))
  problems.push("DATABASE_URL looks like it points at a Bitoron database — use the Priyo Shop database only.");

if (!env.BETTER_AUTH_SECRET || env.BETTER_AUTH_SECRET.length < 32) problems.push("BETTER_AUTH_SECRET must be at least 32 characters.");
if (!env.BETTER_AUTH_URL || !/^https:\/\//.test(env.BETTER_AUTH_URL)) problems.push("BETTER_AUTH_URL must be the public https:// origin.");
if (!env.NEXT_PUBLIC_SITE_URL || !/^https:\/\//.test(env.NEXT_PUBLIC_SITE_URL)) problems.push("NEXT_PUBLIC_SITE_URL must be the public https:// origin.");

if (!env.SMTP_HOST) warnings.push("SMTP_HOST is not set — password-reset and order emails will not be sent.");
if (!env.CLOUDINARY_CLOUD_NAME) warnings.push("Cloudinary is not configured — admin image upload is unavailable (demo images still work).");

for (const w of warnings) console.warn(`WARN  ${w}`);
if (problems.length > 0) {
  for (const p of problems) console.error(`FAIL  ${p}`);
  process.exit(1);
}
console.log("OK    environment looks ready for production.");
