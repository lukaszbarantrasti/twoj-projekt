import test from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { createProjectPackage } from "../tools/project-factory/project-package.mjs";

const GUARD_RELATIVE_PATH = path.join("tools", "scope-guard.mjs");
const GUARD_COMMAND = "node tools/scope-guard.mjs --scope <claimed-issue.md>";

function run(command, args, cwd) {
  return new Promise((resolve) => {
    execFile(command, args, { cwd }, (error, stdout, stderr) => {
      const code = error ? (typeof error.code === "number" ? error.code : 1) : 0;
      resolve({ code, stdout, stderr });
    });
  });
}

async function runGit(cwd, ...args) {
  const result = await run("git", args, cwd);
  assert.equal(result.code, 0, `git ${args.join(" ")} failed: ${result.stderr}`);
  return result.stdout.trim();
}

async function generatePackage() {
  const outDir = await mkdtemp(path.join(tmpdir(), "scope-guard-pkg-"));
  return createProjectPackage({
    briefPath: path.resolve("examples/briefs/project-brief.sample.md"),
    outDir
  });
}

// Builds a throwaway git repo (no remote, no network) with one initial
// commit, plus a scope file kept outside the repo so the guard's
// working-tree check does not see it as an out-of-scope change.
async function setupGuardFixture() {
  const generated = await generatePackage();
  const guardPath = path.join(generated.packageDir, GUARD_RELATIVE_PATH);

  const repoDir = await mkdtemp(path.join(tmpdir(), "scope-guard-repo-"));
  await runGit(repoDir, "init", "-q");
  await runGit(repoDir, "config", "user.email", "scope-guard@test.local");
  await runGit(repoDir, "config", "user.name", "Scope Guard Test");
  await runGit(repoDir, "config", "commit.gpgsign", "false");

  await mkdir(path.join(repoDir, "src"), { recursive: true });
  await mkdir(path.join(repoDir, "docs"), { recursive: true });
  await writeFile(path.join(repoDir, "src", "app.mjs"), "export const version = 1;\n", "utf8");
  await writeFile(path.join(repoDir, "docs", "notes.md"), "# Notes\n", "utf8");
  await runGit(repoDir, "add", ".");
  await runGit(repoDir, "commit", "-q", "-m", "chore: initial commit");
  const baseRef = await runGit(repoDir, "rev-parse", "HEAD");

  const scopeDir = await mkdtemp(path.join(tmpdir(), "scope-guard-issue-"));
  const scopePath = path.join(scopeDir, "claimed-issue.md");
  await writeFile(scopePath, [
    "# Issue 42: adjust the app module",
    "",
    "## File scope",
    "",
    "- `src/**`",
    "",
    "## Acceptance criteria",
    "",
    "- The app module changes stay inside src/.",
    ""
  ].join("\n"), "utf8");

  return { guardPath, repoDir, baseRef, scopePath, scopeDir };
}

function runGuard({ guardPath, repoDir, baseRef, scopePath }) {
  return run(process.execPath, [guardPath, "--scope", scopePath, "--base", baseRef], repoDir);
}

test("generated package emits the scope guard and wires it into pre-push gates", async () => {
  const generated = await generatePackage();
  const guardAbsolutePath = path.join(generated.packageDir, GUARD_RELATIVE_PATH);

  assert.ok(generated.files.includes(guardAbsolutePath), "files map should list tools/scope-guard.mjs");
  const guardSource = await readFile(guardAbsolutePath, "utf8");
  assert.match(guardSource, /--scope <claimed-issue\.md>/);
  assert.match(guardSource, /git diff --name-only/);

  const deliveryModelJson = JSON.parse(
    await readFile(path.join(generated.packageDir, "delivery-model.json"), "utf8")
  );
  assert.ok(
    deliveryModelJson.gates.pre_push.some((gate) => gate.command === GUARD_COMMAND && gate.cwd === "."),
    "delivery-model.json pre_push should list the scope guard with an explicit working directory"
  );

  const deliveryModelMd = await readFile(path.join(generated.packageDir, "DELIVERY-MODEL.md"), "utf8");
  assert.match(deliveryModelMd, /\| File-scope guard \| `node tools\/scope-guard\.mjs --scope <claimed-issue\.md>` \(working directory: `\.\/`\)/);
  assert.match(deliveryModelMd, /verify the diff mechanically with the generated\nguard/i);
});

test("scope guard passes when committed and working-tree changes stay in scope", async () => {
  const fixture = await setupGuardFixture();

  await writeFile(path.join(fixture.repoDir, "src", "app.mjs"), "export const version = 2;\n", "utf8");
  await runGit(fixture.repoDir, "commit", "-q", "-am", "feat: bump version");
  // Untracked but in-scope file: must be picked up via git status and allowed.
  await writeFile(path.join(fixture.repoDir, "src", "extra.mjs"), "export const extra = true;\n", "utf8");

  const result = await runGuard(fixture);
  assert.equal(result.code, 0, result.stderr);

  const report = JSON.parse(result.stdout);
  assert.equal(report.status, "PASS");
  assert.deepEqual(report.allowed_globs, ["src/**"]);
  assert.deepEqual(report.violations, []);
  assert.ok(report.checked_paths.includes("src/app.mjs"), "committed change should be checked");
  assert.ok(report.checked_paths.includes("src/extra.mjs"), "working-tree change should be checked");
});

test("scope guard fails and lists violating paths for out-of-scope changes", async () => {
  const fixture = await setupGuardFixture();

  // Committed out-of-scope change plus an untracked out-of-scope file.
  await writeFile(path.join(fixture.repoDir, "docs", "notes.md"), "# Notes\n\nEdited.\n", "utf8");
  await runGit(fixture.repoDir, "commit", "-q", "-am", "docs: edit notes");
  await writeFile(path.join(fixture.repoDir, "README.md"), "# Readme\n", "utf8");
  // In-scope working-tree change must not appear among the violations.
  await writeFile(path.join(fixture.repoDir, "src", "app.mjs"), "export const version = 3;\n", "utf8");

  const result = await runGuard(fixture);
  assert.equal(result.code, 1, "out-of-scope changes should exit 1");

  const report = JSON.parse(result.stderr);
  assert.equal(report.status, "FAIL");
  assert.deepEqual(report.violations, ["README.md", "docs/notes.md"]);
  assert.ok(report.checked_paths.includes("src/app.mjs"));
});

test("scope guard errors clearly when the scope file has no File scope section", async () => {
  const fixture = await setupGuardFixture();
  const badScopePath = path.join(fixture.scopeDir, "no-scope.md");
  await writeFile(badScopePath, "# Issue without a scope section\n\nJust prose.\n", "utf8");

  const result = await runGuard({ ...fixture, scopePath: badScopePath });
  assert.equal(result.code, 1);

  const report = JSON.parse(result.stderr);
  assert.equal(report.status, "ERROR");
  assert.match(report.error, /## File scope/);
});

test("scope guard flags both sides of a rename that moves an out-of-scope file into scope", async () => {
  const fixture = await setupGuardFixture();

  // Staged rename first: porcelain reports "R old -> new" and both sides
  // must be checked (docs/notes.md is outside the src/** scope).
  await runGit(fixture.repoDir, "mv", path.join("docs", "notes.md"), path.join("src", "notes.md"));
  let result = await runGuard(fixture);
  assert.equal(result.code, 1, "staged rename out of scope should exit 1");
  let report = JSON.parse(result.stderr);
  assert.equal(report.status, "FAIL");
  assert.ok(report.violations.includes("docs/notes.md"), "pre-rename path should be a violation");

  // Committed rename: --no-renames keeps it visible as delete + add.
  await runGit(fixture.repoDir, "commit", "-q", "-m", "refactor: move notes into src");
  result = await runGuard(fixture);
  assert.equal(result.code, 1, "committed rename out of scope should exit 1");
  report = JSON.parse(result.stderr);
  assert.equal(report.status, "FAIL");
  assert.ok(report.violations.includes("docs/notes.md"), "deleted pre-rename path should stay a violation");
});

test("scope guard checks files inside new untracked directories individually", async () => {
  const fixture = await setupGuardFixture();

  await mkdir(path.join(fixture.repoDir, "src", "feature"), { recursive: true });
  await writeFile(path.join(fixture.repoDir, "src", "feature", "impl.mjs"), "export const ok = true;\n", "utf8");

  const result = await runGuard(fixture);
  assert.equal(result.code, 0, result.stderr);

  const report = JSON.parse(result.stdout);
  assert.equal(report.status, "PASS");
  assert.ok(
    report.checked_paths.includes("src/feature/impl.mjs"),
    "untracked directories must be expanded to individual files"
  );
});
