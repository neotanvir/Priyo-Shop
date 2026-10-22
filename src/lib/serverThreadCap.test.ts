import assert from "node:assert";
import { readFileSync } from "node:fs";
import path from "node:path";

/**
 * Guards the Prisma thread cap in `server.js`. On the shared host every thread counts
 * against the 120-process limit and Prisma otherwise opens one tokio worker per visible
 * CPU core (48 there). `server.js` starts a server when loaded, so it is checked as text.
 */
export function runServerThreadCapTests() {
  console.log("=== SERVER PRISMA THREAD CAP (server.js) TESTS ===");

  const source = readFileSync(path.join(process.cwd(), "server.js"), "utf8");

  // 1. A default is set, only when the variable is absent, to a small positive integer.
  {
    const match = /if\s*\(\s*!process\.env\.TOKIO_WORKER_THREADS\s*\)\s*\{\s*process\.env\.TOKIO_WORKER_THREADS\s*=\s*"(\d+)";\s*\}/.exec(source);
    assert.ok(match, "server.js must default TOKIO_WORKER_THREADS only when it is not already set");
    const value = Number(match[1]);
    assert.ok(Number.isInteger(value) && value >= 1 && value <= 4, `unexpected thread cap ${value}`);
    console.log(`  ✅ PASS: 1. TOKIO_WORKER_THREADS defaults to ${value} and respects an existing value`);
  }

  // 2. It is set before Next.js (and therefore Prisma) is loaded.
  {
    const capAt = source.indexOf("process.env.TOKIO_WORKER_THREADS = ");
    const nextAt = source.indexOf('require("next")');
    assert.ok(capAt >= 0 && nextAt >= 0 && capAt < nextAt, "the thread cap must be set before require(\"next\")");
    console.log("  ✅ PASS: 2. thread cap is set before Next.js is loaded");
  }

  // 3. The cap does not touch the connection pool or the exit behaviour.
  {
    assert.ok(!/connection_limit/.test(source), "server.js must not change the Prisma connection pool");
    assert.ok(/process\.exit\(1\)/.test(source), "start-failure behaviour must stay unchanged");
    console.log("  ✅ PASS: 3. no pool change, start-failure behaviour unchanged");
  }
}
