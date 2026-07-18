import test from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { createProjectPackage } from "../tools/project-factory/project-package.mjs";
import { registerCoreIdentity } from "../tools/project-factory/register-core-identity.mjs";

const CHECKER_RELATIVE_PATH = path.join("tools", "claim-check.mjs");
const CHECKER_COMMAND = "node tools/claim-check.mjs --issue <issue.json> --login <CORE_LOGIN>";

function run(command, args, { stdin } = {}) {
  return new Promise((resolve) => {
    const child = execFile(command, args, (error, stdout, stderr) => {
      const code = error ? (typeof error.code === "number" ? error.code : 1) : 0;
      resolve({ code, stdout, stderr });
    });
    if (stdin !== undefined) {
      child.stdin.end(stdin);
    }
  });
}

async function generatePackage() {
  const outDir = await mkdtemp(path.join(tmpdir(), "claim-check-pkg-"));
  return createProjectPackage({
    briefPath: path.resolve("examples/briefs/project-brief.sample.md"),
    outDir
  });
}

async function buildFixture(packageDir) {
  const issueDir = await mkdtemp(path.join(tmpdir(), "claim-check-issue-"));
  return {
    packageDir,
    checkerPath: path.join(packageDir, CHECKER_RELATIVE_PATH),
    modelPath: path.join(packageDir, "delivery-model.json"),
    issueDir
  };
}

// Generates a package and registers core-1 -> alice and core-2 -> bob,
// so the checker sees two registered identities.
async function setupRegisteredFixture() {
  const generated = await generatePackage();
  await registerCoreIdentity({
    packageDir: generated.packageDir,
    identity: "core-1",
    login: "alice",
    machine: "test-os"
  });
  await registerCoreIdentity({
    packageDir: generated.packageDir,
    identity: "core-2",
    login: "bob",
    machine: "test-os"
  });
  return buildFixture(generated.packageDir);
}

// Fixture shape mirrors `gh issue view <n> --json comments,assignees`.
function comment(id, login, body, createdAt) {
  return { id, author: { login }, body, createdAt };
}

async function writeIssue(fixture, name, comments, assignees = []) {
  const issuePath = path.join(fixture.issueDir, name);
  await writeFile(issuePath, JSON.stringify({ assignees, comments }, null, 2), "utf8");
  return issuePath;
}

function runChecker(fixture, { issuePath, login, stdin }) {
  const args = [fixture.checkerPath, "--model", fixture.modelPath, "--login", login];
  if (issuePath) {
    args.push("--issue", issuePath);
  }
  return run(process.execPath, args, { stdin });
}

test("generated package emits the claim checker and references it in the claim protocol", async () => {
  const generated = await generatePackage();
  const checkerAbsolutePath = path.join(generated.packageDir, CHECKER_RELATIVE_PATH);

  assert.ok(generated.files.includes(checkerAbsolutePath), "files map should list tools/claim-check.mjs");
  const checkerSource = await readFile(checkerAbsolutePath, "utf8");
  assert.match(checkerSource, /--json comments,assignees/);
  assert.match(checkerSource, /NO_VALID_CLAIM/);
  // Offline guarantee: the emitted checker must never shell out or reach the network.
  assert.doesNotMatch(checkerSource, /node:child_process|node:https|node:http\b|fetch\(/);

  const deliveryModelMd = await readFile(path.join(generated.packageDir, "DELIVERY-MODEL.md"), "utf8");
  assert.match(deliveryModelMd, /node tools\/claim-check\.mjs --issue <issue\.json> --login <CORE_LOGIN>/);

  const deliveryModelJson = JSON.parse(
    await readFile(path.join(generated.packageDir, "delivery-model.json"), "utf8")
  );
  assert.equal(deliveryModelJson.claim_protocol.checker, CHECKER_COMMAND);
  assert.ok(
    deliveryModelJson.gates.pre_push.every((gate) => !gate.command.includes("claim-check")),
    "claim checker is a claim-time tool and must not appear among pre-push gates"
  );
});

test("single registered claimant wins, case-insensitively, via file and stdin", async () => {
  const fixture = await setupRegisteredFixture();
  const comments = [
    comment("C1", "Alice", "  CLAIM alice 2026-07-18T10:00:00Z  ", "2026-07-18T10:00:00Z")
  ];
  const issuePath = await writeIssue(fixture, "single.json", comments, [{ login: "alice" }]);

  const result = await runChecker(fixture, { issuePath, login: "alice" });
  assert.equal(result.code, 0, result.stderr);
  const report = JSON.parse(result.stdout);
  assert.equal(report.status, "WIN");
  assert.equal(report.login, "alice");
  assert.equal(report.winner, "Alice");
  assert.equal(report.valid_claims.length, 1);
  assert.deepEqual(report.ignored_claims, []);

  const stdinResult = await runChecker(fixture, {
    login: "alice",
    stdin: JSON.stringify({ assignees: [], comments })
  });
  assert.equal(stdinResult.code, 0, stdinResult.stderr);
  assert.equal(JSON.parse(stdinResult.stdout).status, "WIN");
});

test("contended claim: earliest createdAt wins regardless of array order", async () => {
  const fixture = await setupRegisteredFixture();
  // bob's comment comes first in the array but was created later, so
  // the createdAt sort (array order only as tie-break) must pick alice.
  const comments = [
    comment("C2", "bob", "CLAIM bob 2026-07-18T10:00:05Z", "2026-07-18T10:00:05Z"),
    comment("C1", "alice", "CLAIM alice 2026-07-18T10:00:01Z", "2026-07-18T10:00:01Z")
  ];
  const issuePath = await writeIssue(fixture, "contended.json", comments);

  const asAlice = await runChecker(fixture, { issuePath, login: "alice" });
  assert.equal(asAlice.code, 0, asAlice.stderr);
  const aliceReport = JSON.parse(asAlice.stdout);
  assert.equal(aliceReport.status, "WIN");
  assert.equal(aliceReport.winner, "alice");
  assert.equal(aliceReport.valid_claims.length, 2);

  const asBob = await runChecker(fixture, { issuePath, login: "bob" });
  assert.equal(asBob.code, 1, "losing claimant should exit 1");
  const bobReport = JSON.parse(asBob.stderr);
  assert.equal(bobReport.status, "LOSE");
  assert.equal(bobReport.winner, "alice");
  assert.equal(bobReport.action, "remove your assignment and post CLAIM-RETRACT bob");
});

test("stale CLAIM from an unregistered author is ignored and never blocks", async () => {
  const fixture = await setupRegisteredFixture();
  const comments = [
    comment("C1", "mallory", "CLAIM mallory 2026-07-18T09:00:00Z", "2026-07-18T09:00:00Z"),
    comment("C2", "alice", "CLAIM alice 2026-07-18T10:00:00Z", "2026-07-18T10:00:00Z")
  ];
  const issuePath = await writeIssue(fixture, "stale-unregistered.json", comments);

  const result = await runChecker(fixture, { issuePath, login: "alice" });
  assert.equal(result.code, 0, result.stderr);
  const report = JSON.parse(result.stdout);
  assert.equal(report.status, "WIN");
  assert.equal(report.winner, "alice");
  assert.equal(report.valid_claims.length, 1);
  assert.equal(report.ignored_claims.length, 1);
  assert.equal(report.ignored_claims[0].login, "mallory");
  assert.equal(report.ignored_claims[0].reason, "unregistered author");
});

test("retracted CLAIM is ignored and the second claimant wins", async () => {
  const fixture = await setupRegisteredFixture();
  const comments = [
    comment("C1", "alice", "CLAIM alice 2026-07-18T10:00:00Z", "2026-07-18T10:00:00Z"),
    comment("C2", "bob", "CLAIM bob 2026-07-18T10:00:03Z", "2026-07-18T10:00:03Z"),
    comment("C3", "alice", "CLAIM-RETRACT alice", "2026-07-18T10:00:40Z")
  ];
  const issuePath = await writeIssue(fixture, "retracted.json", comments);

  const asBob = await runChecker(fixture, { issuePath, login: "bob" });
  assert.equal(asBob.code, 0, asBob.stderr);
  const bobReport = JSON.parse(asBob.stdout);
  assert.equal(bobReport.status, "WIN");
  assert.equal(bobReport.winner, "bob");
  assert.equal(bobReport.ignored_claims.length, 1);
  assert.equal(bobReport.ignored_claims[0].login, "alice");
  assert.equal(bobReport.ignored_claims[0].reason, "retracted");

  const asAlice = await runChecker(fixture, { issuePath, login: "alice" });
  assert.equal(asAlice.code, 1, "retracted claimant should lose");
  assert.equal(JSON.parse(asAlice.stderr).status, "LOSE");
});

test("no registered identities produces a clear registration error", async () => {
  const generated = await generatePackage();
  const fixture = await buildFixture(generated.packageDir);
  const comments = [
    comment("C1", "alice", "CLAIM alice 2026-07-18T10:00:00Z", "2026-07-18T10:00:00Z")
  ];
  const issuePath = await writeIssue(fixture, "unregistered-package.json", comments);

  const result = await runChecker(fixture, { issuePath, login: "alice" });
  assert.equal(result.code, 1);
  const report = JSON.parse(result.stderr);
  assert.equal(report.status, "ERROR");
  assert.match(report.error, /No registered core identities/);
  assert.match(report.error, /identity registration/i);
});

test("no valid claims yields NO_VALID_CLAIM", async () => {
  const fixture = await setupRegisteredFixture();
  const comments = [
    comment("C1", "mallory", "CLAIM mallory 2026-07-18T09:00:00Z", "2026-07-18T09:00:00Z"),
    comment("C2", "alice", "Looks good, but I am not claiming this one.", "2026-07-18T09:05:00Z")
  ];
  const issuePath = await writeIssue(fixture, "no-valid-claims.json", comments);

  const result = await runChecker(fixture, { issuePath, login: "alice" });
  assert.equal(result.code, 1);
  const report = JSON.parse(result.stderr);
  assert.equal(report.status, "NO_VALID_CLAIM");
  assert.equal(report.winner, null);
  assert.deepEqual(report.valid_claims, []);
  assert.equal(report.ignored_claims.length, 1);
  assert.equal(report.ignored_claims[0].reason, "unregistered author");
});
