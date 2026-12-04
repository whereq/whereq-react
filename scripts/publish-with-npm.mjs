#!/usr/bin/env node
// Publish through the npm CLI instead of pnpm.
//
// Changesets picks the package manager that runs the publish by reading the
// `packageManager` field of package.json, and this repo pins pnpm. pnpm 9
// has no OIDC support, so a pnpm-driven publish can never use npm's trusted
// publishing - and trusted publishing is now the only way this repo
// publishes: there is no npm token in GitHub and none on any machine.
//
// So point `packageManager` at npm for the length of the publish, let
// changesets run `npm publish`, and put the file back afterwards.
// Everything else stays changesets' job: which packages changed, the
// pre-release mode, the git tags, and the "already published, skip it"
// check.
//
// pnpm still installs and builds. Only the publish changes hands.

import { spawn, spawnSync } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const packageJsonPath = path.join(repoRoot, "package.json");
const require = createRequire(import.meta.url);

// npm's floor for trusted publishing, and the floor for OIDC dist-tag
// management on top of it.
const MIN_NPM = "11.5.1";
const MIN_NPM_DIST_TAG = "11.21.0";

// The npm CLI that ships with Node lives next to the node binary. Reach it
// through node directly rather than through the `npm` on PATH: this project
// pins its package manager to pnpm, and a corepack shim would route `npm`
// to pnpm instead.
function npmCliPath() {
  return path.join(
    path.dirname(process.execPath),
    "..",
    "lib",
    "node_modules",
    "npm",
    "bin",
    "npm-cli.js",
  );
}

function npmVersion() {
  const result = spawnSync(process.execPath, [npmCliPath(), "--version"], {
    encoding: "utf8",
  });
  if (result.status !== 0) {
    throw new Error(`could not run the npm CLI: ${result.stderr || result.stdout}`);
  }
  return result.stdout.trim();
}

function compareVersions(a, b) {
  const left = a.split(".").map(Number);
  const right = b.split(".").map(Number);
  for (let i = 0; i < 3; i += 1) {
    const l = left[i] || 0;
    const r = right[i] || 0;
    if (l !== r) return l < r ? -1 : 1;
  }
  return 0;
}

// Take the latest npm 11.x: it is the line npm documents for trusted
// publishing, and 11.21.0+ also covers OIDC dist-tag management.
function upgradeNpm() {
  const result = spawnSync(
    process.execPath,
    [npmCliPath(), "install", "-g", "npm@11"],
    { stdio: "inherit" },
  );
  return result.status === 0;
}

// Point `packageManager` at npm without reformatting package.json.
function withPackageManager(source, value) {
  const existing = /("packageManager"\s*:\s*)"[^"]*"/;
  if (existing.test(source)) {
    return source.replace(existing, `$1"${value}"`);
  }
  const name = /("name"\s*:\s*"[^"]*",)/;
  if (name.test(source)) {
    return source.replace(name, `$1\n  "packageManager": "${value}",`);
  }
  throw new Error("could not find a place to set packageManager in package.json");
}

const original = await readFile(packageJsonPath, "utf8");

try {
  let version = npmVersion();
  console.log(`npm CLI: ${version}`);

  // Take the latest npm 11.x - it is the line npm documents for trusted
  // publishing, and 11.21.0+ also covers OIDC dist-tag management. If the
  // upgrade does not work, the bundled npm is fine as long as it is new
  // enough to do the OIDC exchange.
  if (upgradeNpm()) {
    version = npmVersion();
    console.log(`npm CLI: ${version}`);
  } else if (compareVersions(version, MIN_NPM) < 0) {
    throw new Error(
      `npm ${version} is too old for trusted publishing (need >= ${MIN_NPM}) and the upgrade failed`,
    );
  }

  if (compareVersions(version, MIN_NPM) < 0) {
    throw new Error(`npm ${version} is too old for trusted publishing (need >= ${MIN_NPM})`);
  }
  if (compareVersions(version, MIN_NPM_DIST_TAG) < 0) {
    console.log(
      `::notice::npm ${version} is older than ${MIN_NPM_DIST_TAG} - OIDC dist-tag management is unavailable`,
    );
  }

  // setup-node writes an auth placeholder into the runner's .npmrc, of the
  // form "<registry>/:_authToken=${NODE_AUTH_TOKEN}". While that entry is
  // there npm believes it already has a token and never asks for the OIDC
  // identity, so the publish would fail with ENEEDAUTH. There is no token to
  // fall back on any more, so remove the placeholder.
  const authKey = "//" + "registry.npmjs.org" + "/:_authToken";
  for (const key of [authKey, "always-auth"]) {
    const dropped = spawnSync(
      process.execPath,
      [npmCliPath(), "config", "delete", key, "--location=user"],
      { stdio: "inherit" },
    );
    if (dropped.status !== 0) {
      console.log(
        `::notice::could not remove the npm config entry "${key}" - continuing, npm will report if it matters`,
      );
    }
  }

  await writeFile(
    packageJsonPath,
    withPackageManager(original, `npm@${version}`),
  );

  const cli = require.resolve("@changesets/cli/bin.js");
  const code = await new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [cli, "publish"], {
      cwd: repoRoot,
      stdio: "inherit",
      env: {
        ...process.env,
        // `packageManager` now says npm, and pnpm refuses to run in a project
        // pinned to another package manager. Nothing in the publish path needs
        // pnpm any more - the build script is plain npm - but relax the check
        // so a stray pnpm call cannot fail the publish.
        npm_config_package_manager_strict: "false",
      },
    });
    child.on("error", reject);
    child.on("close", resolve);
  });

  if (code !== 0) {
    process.exitCode = code;
  }
} finally {
  await writeFile(packageJsonPath, original);
}
