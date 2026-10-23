import assert from "node:assert";
import childProcess from "node:child_process";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { PHASE_DEVELOPMENT_SERVER, PHASE_PRODUCTION_BUILD, PHASE_PRODUCTION_SERVER } from "next/constants";
import nextConfig from "../../next.config";
import { getBuildCommit } from "./buildInfo";

const SPAWNERS = ["execSync", "execFileSync", "spawnSync", "spawn", "exec", "execFile", "fork"] as const;
const COMMIT_ENV_KEYS = ["PRIYO_BUILD_COMMIT", "GITHUB_SHA", "VERCEL_GIT_COMMIT_SHA", "CF_PAGES_COMMIT_SHA"] as const;

/** Runs `fn` while every child_process spawner throws; returns how many were attempted. */
function countSpawnAttempts(fn: () => void): number {
  const target = childProcess as unknown as Record<string, unknown>;
  const originals = SPAWNERS.map((name) => [name, target[name]] as const);
  let attempts = 0;
  for (const name of SPAWNERS) {
    target[name] = () => {
      attempts += 1;
      throw new Error(`child_process.${name} must not be called`);
    };
  }
  try {
    fn();
  } finally {
    for (const [name, original] of originals) target[name] = original;
  }
  return attempts;
}

function withoutCommitEnv<T>(fn: () => T): T {
  const saved = COMMIT_ENV_KEYS.map((key) => [key, process.env[key]] as const);
  for (const key of COMMIT_ENV_KEYS) delete process.env[key];
  try {
    return fn();
  } finally {
    for (const [key, value] of saved) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) return sourceFiles(full);
    return /\.(ts|tsx)$/.test(name) ? [full] : [];
  });
}

/**
 * The build commit is baked into the build output; the server must not spawn
 * `git` (or anything else) at start just to learn it.
 */
export function runBuildInfoTests() {
  console.log("=== BUILD COMMIT LOOKUP (NO RUNTIME GIT) TESTS ===");

  // 1. Server start: no env, git forbidden -> "unknown", nothing spawned, git never invoked.
  {
    let gitCalls = 0;
    let result = "";
    const attempts = countSpawnAttempts(() => {
      result = getBuildCommit({
        allowGit: false,
        env: {},
        runGit: () => {
          gitCalls += 1;
          return "should-not-be-used";
        },
      });
    });
    assert.strictEqual(result, "unknown");
    assert.strictEqual(gitCalls, 0, "git lookup must not run when allowGit is false");
    assert.strictEqual(attempts, 0, "no child process may be spawned when allowGit is false");
    console.log("  ✅ PASS: 1. allowGit=false never runs git and falls back to 'unknown'");
  }

  // 2. Environment sources keep their priority and never need git.
  {
    const noGit = () => {
      throw new Error("git must not run");
    };
    assert.strictEqual(getBuildCommit({ env: { PRIYO_BUILD_COMMIT: "abc1234", GITHUB_SHA: "ffffffff00" }, runGit: noGit }), "abc1234");
    assert.strictEqual(getBuildCommit({ env: { GITHUB_SHA: "0123456789abcdef" }, runGit: noGit }), "0123456");
    assert.strictEqual(getBuildCommit({ env: { VERCEL_GIT_COMMIT_SHA: "89abcdef0123" }, runGit: noGit }), "89abcde");
    assert.strictEqual(getBuildCommit({ env: { CF_PAGES_COMMIT_SHA: "fedcba9876" }, runGit: noGit }), "fedcba9");
    console.log("  ✅ PASS: 2. PRIYO_BUILD_COMMIT > CI SHAs (7 chars), git untouched");
  }

  // 3. Development / build fallback is preserved: git is used only when no env commit exists.
  {
    assert.strictEqual(getBuildCommit({ env: {}, runGit: () => "  9f8e7d6\n" }), "9f8e7d6");
    assert.strictEqual(
      getBuildCommit({
        env: {},
        runGit: () => {
          throw new Error("not a git repository");
        },
      }),
      "unknown",
    );
    assert.strictEqual(getBuildCommit({ env: {}, runGit: () => "  \n" }), "unknown");
    let called = false;
    getBuildCommit({
      env: { PRIYO_BUILD_COMMIT: "abc1234" },
      runGit: () => {
        called = true;
        return "x";
      },
    });
    assert.strictEqual(called, false, "git must not run when an env commit exists");
    console.log("  ✅ PASS: 3. build/dev fallback: git result, failed git and empty git -> 'unknown'");
  }

  // 4. next.config.ts evaluated at server start (as `server.js` / `next start` do): no spawn.
  {
    withoutCommitEnv(() => {
      let config: ReturnType<typeof nextConfig> | undefined;
      const attempts = countSpawnAttempts(() => {
        config = nextConfig(PHASE_PRODUCTION_SERVER);
      });
      assert.strictEqual(attempts, 0, "evaluating next.config at server start must not spawn a process");
      assert.strictEqual(config?.env?.PRIYO_BUILD_COMMIT, "unknown");
    });
    withoutCommitEnv(() => {
      process.env.PRIYO_BUILD_COMMIT = "abc1234";
      const config = nextConfig(PHASE_PRODUCTION_SERVER);
      assert.strictEqual(config.env?.PRIYO_BUILD_COMMIT, "abc1234");
    });
    console.log("  ✅ PASS: 4. next.config at server start spawns nothing and still honours PRIYO_BUILD_COMMIT");
  }

  // 5. Build and dev phases are allowed to read git; the config shape is identical across phases.
  {
    withoutCommitEnv(() => {
      process.env.PRIYO_BUILD_COMMIT = "abc1234";
      const server = nextConfig(PHASE_PRODUCTION_SERVER);
      for (const phase of [PHASE_PRODUCTION_BUILD, PHASE_DEVELOPMENT_SERVER]) {
        const other = nextConfig(phase);
        assert.strictEqual(other.env?.PRIYO_BUILD_COMMIT, "abc1234");
        assert.deepStrictEqual(Object.keys(other).sort(), Object.keys(server).sort());
      }
    });
    console.log("  ✅ PASS: 5. build/dev phases keep the same config keys and commit");
  }

  // 6. Source guard: the only child_process users in application source are buildInfo.ts
  //    (git at build time, no shell) and the backup core (mariadb-dump, T-010 — its dump
  //    arguments are built by backupFiles.ts and proven secret-free in backup.test.ts).
  {
    const srcRoot = path.join(process.cwd(), "src");
    const offenders = sourceFiles(srcRoot)
      .filter((file) => !/buildInfo(\.test)?\.ts$/.test(file) && !/backup[\\/]core\.ts$/.test(file) && !/\.test\.tsx?$/.test(file))
      .filter((file) => /child_process/.test(readFileSync(file, "utf8")))
      .map((file) => path.relative(srcRoot, file));
    assert.deepStrictEqual(offenders, [], `unexpected child_process use in: ${offenders.join(", ")}`);
    const buildInfo = readFileSync(path.join(srcRoot, "lib", "buildInfo.ts"), "utf8");
    assert.ok(!/\bexecSync\b/.test(buildInfo.replace(/\/\*[\s\S]*?\*\//g, "")), "buildInfo must not use a shell (execSync)");
    console.log("  ✅ PASS: 6. no other child_process use in src; buildInfo uses no shell");
  }
}
