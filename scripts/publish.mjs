// Puts the site online at https://naseef434.github.io/salvia/ with `npm run deploy`.
// Builds it for that address into ./live, then saves the result as the gh-pages branch, which GitHub Pages shows.
// Your own files and the main branch are not touched. Add --build to only build.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const base = "/salvia"; // use "" once the site has its own domain
const git = (args, env = {}) => execFileSync("git", args, { encoding: "utf8", env: { ...process.env, ...env }, stdio: ["ignore", "pipe", "inherit"] }).trim();
const only = process.argv.includes("--build");

if (!only && git(["status", "--porcelain"])) { console.error("Commit your changes first, so the live site matches the saved code."); process.exit(1); }

fs.rmSync("live", { recursive: true, force: true });
execFileSync(process.execPath, ["node_modules/next/dist/bin/next", "build"], { stdio: "inherit", env: { ...process.env, NEXT_PUBLIC_BASE: base } });
if (!fs.existsSync("live/index.html")) throw new Error("The build didn't produce live/index.html.");
fs.writeFileSync("live/.nojekyll", ""); // without it GitHub leaves out the _next folder
if (only) process.exit(0);

// A separate index, so nothing you have staged is disturbed.
const index = path.join(os.tmpdir(), `salvia-live-${process.pid}`), env = { GIT_INDEX_FILE: index };
try {
  git(["-c", "core.autocrlf=false", "-c", "core.safecrlf=false", "--work-tree=live", "add", "-A", "-f", "."], env);
  const tree = git(["write-tree"], env), before = git(["ls-remote", "origin", "refs/heads/gh-pages"]).split(/\s/)[0];
  if (before) git(["fetch", "-q", "origin", "gh-pages"]);
  const commit = git(["commit-tree", tree, ...(before ? ["-p", before] : []), "-m", `Publish ${git(["rev-parse", "--short", "HEAD"])}`]);
  git(["push", "origin", `${commit}:refs/heads/gh-pages`]);
  console.log(`Published. It can take a minute or two to show at https://naseef434.github.io${base}/`);
} finally { fs.rmSync(index, { force: true }); }
