/**
 * Passenger / cPanel "Setup Node.js App" startup file for Priyo Shop.
 *
 * cPanel's Node.js selector runs the application through Phusion Passenger,
 * which needs a plain script that starts an HTTP server. This boots the
 * production Next.js build (`npm run build` must have been run first) and
 * listens on the port Passenger provides (PORT), falling back to 3000 for
 * manual runs.
 *
 *   Application startup file: server.js
 *
 * Environment variables (DATABASE_URL, BETTER_AUTH_SECRET, ...) are read from
 * the cPanel app settings, or from a `.env` file in the application root.
 */
// Shared hosting (CloudLinux/LVE) counts every thread against the account's process
// limit (120 on the current plan). Prisma's query engine opens one tokio worker thread
// per visible CPU core (48 on that host, i.e. 48 of ~60 threads per instance), far more
// than a small DB-bound site needs. Cap it before Prisma loads. A value already present
// in the process environment (cPanel app settings) wins; a `.env` value does not, because
// Next.js loads `.env` later and never overrides variables that are already set.
if (!process.env.TOKIO_WORKER_THREADS) {
  process.env.TOKIO_WORKER_THREADS = "2";
}

const { createServer } = require("node:http");
const next = require("next");

const port = Number.parseInt(process.env.PORT || "3000", 10);
const app = next({ dev: false, hostname: "0.0.0.0", port });
const handle = app.getRequestHandler();

app
  .prepare()
  .then(() => {
    createServer((req, res) => {
      handle(req, res).catch((error) => {
        console.error("[server] Unhandled request error:", error);
        res.statusCode = 500;
        res.end("Internal Server Error");
      });
    }).listen(port, () => {
      console.log(`[server] Priyo Shop listening on port ${port} (NODE_ENV=${process.env.NODE_ENV || "production"})`);
    });
  })
  .catch((error) => {
    console.error("[server] Failed to start Next.js. Did `npm run build` finish successfully?", error);
    process.exit(1);
  });
