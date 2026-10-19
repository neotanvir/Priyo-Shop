import type { NextConfig } from "next";
import { getAppVersion, getBuildCommit } from "./src/lib/buildInfo";

const appVersion = getAppVersion();
const buildCommit = getBuildCommit();

const nextConfig: NextConfig = {
  skipTrailingSlashRedirect: true,
  // Shared hosting (CloudLinux/LVE) caps threads and processes far below the
  // visible CPU count, so `next build` fails with "EAGAIN"/thread-pool errors.
  // Set NEXT_BUILD_CPUS=1 (or 2) when building there; unset = Next.js default.
  experimental: {
    cpus: Number.parseInt(process.env.NEXT_BUILD_CPUS ?? "", 10) || undefined,
  },
  // Compression is delegated to the web server in front of Node (LiteSpeed or
  // Apache on cPanel). VERIFY after deploy that HTML responses carry a
  // `content-encoding` header; if they do not, set `compress: true` here or
  // enable mod_deflate/Brotli for the domain. Rationale: Next's own
  // compress:true streams the SSR response with per-write Z_SYNC_FLUSH, which
  // inflates gzip ~2.5x (86 KB vs 33.7 KB measured on the real homepage) —
  // and the proxy then re-compresses that damaged gzip stream to an even
  // larger ~120 KB Brotli for real browsers. Serving identity lets LiteSpeed
  // buffer and compress once (verified: it already compresses static assets
  // this way, e.g. 4878 B -> 1984 B br).
  compress: false,
  env: {
    PRIYO_APP_VERSION: appVersion,
    PRIYO_BUILD_COMMIT: buildCommit,
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Priyo-Version", value: appVersion },
          { key: "X-Priyo-Commit", value: buildCommit },
        ],
      },
    ];
  },
};

export default nextConfig;
