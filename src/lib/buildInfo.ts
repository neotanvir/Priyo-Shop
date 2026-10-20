import childProcess from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";

/**
 * Build-time only — never call from request-handling code. `next.config.ts`
 * is the sole caller; the resolved values are threaded to the rest of the
 * app via its `env` config so nothing else needs to shell out to git or
 * touch the filesystem at runtime.
 *
 * `next.config.ts` is evaluated again every time the server starts (custom
 * `server.js` / `next start`), but the commit is already baked into the build
 * output (`.next` manifests and the compiled bundles) by then, so the server
 * start passes `allowGit: false` and never spawns a process for it.
 */
export type BuildCommitOptions = {
  /** Allow `git rev-parse` as a last resort. False when the server is starting. */
  allowGit?: boolean;
  /** Environment to read the commit from (defaults to `process.env`). */
  env?: Record<string, string | undefined>;
  /** Replaceable git lookup, for tests. */
  runGit?: () => string;
};

function readGitCommit(): string {
  return childProcess.execFileSync("git", ["rev-parse", "--short", "HEAD"], {
    cwd: process.cwd(),
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
    timeout: 5000,
  });
}

export function getBuildCommit(options: BuildCommitOptions = {}): string {
  const { allowGit = true, env = process.env, runGit = readGitCommit } = options;

  if (env.PRIYO_BUILD_COMMIT) {
    return env.PRIYO_BUILD_COMMIT;
  }
  const envCommit =
    env.GITHUB_SHA ?? env.VERCEL_GIT_COMMIT_SHA ?? env.CF_PAGES_COMMIT_SHA;
  if (envCommit) {
    return envCommit.slice(0, 7);
  }
  if (!allowGit) {
    return "unknown";
  }

  try {
    return runGit().trim() || "unknown";
  } catch {
    return "unknown";
  }
}

export function getAppVersion(): string {
  try {
    const pkgPath = path.join(process.cwd(), "package.json");
    const pkg = JSON.parse(readFileSync(pkgPath, "utf8")) as { version?: string };
    return pkg.version ?? "unknown";
  } catch {
    return "unknown";
  }
}
