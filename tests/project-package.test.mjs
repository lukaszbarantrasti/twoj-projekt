import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { parseIdeas, rankIdeas, selectProjectIdea } from "../tools/project-factory/idea-selector.mjs";
import { createProjectPackage, parseBrief } from "../tools/project-factory/project-package.mjs";
import { createUiServer } from "../tools/project-factory/ui-server.mjs";

function extractClaimSteps(deliveryModelMd) {
  const start = deliveryModelMd.indexOf("Perform the atomic claim:");
  assert.ok(start >= 0, "DELIVERY-MODEL.md should contain the claim protocol");
  const end = deliveryModelMd.indexOf("\n## ", start);
  const section = deliveryModelMd.slice(start, end === -1 ? undefined : end);
  return [...section.matchAll(/^\d+\. (.+)$/gm)].map((match) => match[1]);
}

function assertDeliveryModelConsistency(deliveryModelMd, deliveryModelJson) {
  const mdSteps = extractClaimSteps(deliveryModelMd);
  assert.deepEqual(
    mdSteps.map((step) => step.replace(/`/g, "")),
    deliveryModelJson.claim_protocol.steps,
    "MD claim steps should match delivery-model.json claim steps"
  );

  for (const gate of deliveryModelJson.gates.pre_push) {
    const row = new RegExp(
      `^\\| [^|]+ \\| \`${gate.command}\` \\(working directory: \`${gate.cwd}/\`\\) \\| [^|]+ \\|$`,
      "m"
    );
    assert.match(deliveryModelMd, row, `MD gates table should list ${gate.command} in ${gate.cwd}/`);
  }

  const runnableRows = deliveryModelMd.match(/^\| [^|]+ \| `[^`]+` \(working directory: `[^`]+`\) \|/gm) || [];
  assert.equal(
    runnableRows.length,
    deliveryModelJson.gates.pre_push.length,
    "MD gates table should list exactly the runnable gates from delivery-model.json"
  );
}

test("parseBrief extracts project name and stable requirements", () => {
  const project = parseBrief(`# Test Project

Problem: Messy project intake.
Cel: Create project packages.
Uzytkownicy: Builders.
Zakres MVP: Generate docs.

## Wymagania

- Generate requirements.
- Generate backlog.
`);

  assert.equal(project.name, "Test Project");
  assert.equal(project.slug, "test-project");
  assert.equal(project.requirements.length, 2);
  assert.equal(project.requirements[0].id, "REQ-001");
  assert.equal(project.requirements[1].id, "REQ-002");
});

test("createProjectPackage writes the expected Monday smoke-test artifacts", async () => {
  const outDir = await mkdtemp(path.join(tmpdir(), "project-factory-"));
  const result = await createProjectPackage({
    briefPath: path.resolve("examples/briefs/project-brief.sample.md"),
    outDir,
    includeScaffold: true
  });

  const expectedFiles = [
    "PROJECT.md",
    "REQUIREMENTS.md",
    "ROADMAP.md",
    "PRD.md",
    "BACKLOG.md",
    "RISKS.md",
    "APPROVAL-GATES.md",
    "AI-REVIEW-PROMPT.md",
    "VERIFICATION.md",
    "AGENTS.md",
    "DELIVERY-MODEL.md",
    "CORE-AGENT-START-PROMPT.md",
    "HANDOFF_CURRENT.md",
    "approval-gates.json",
    "delivery-model.json",
    "project.json",
    "tools/scope-guard.mjs",
    "tools/claim-check.mjs",
    "scaffold/README.md",
    "scaffold/package.json",
    "scaffold/src/index.mjs",
    "scaffold/tests/smoke.test.mjs"
  ];

  assert.equal(result.project.slug, "damage-photo-intake");
  assert.equal(result.files.length, expectedFiles.length);

  for (const fileName of expectedFiles) {
    const content = await readFile(path.join(result.packageDir, fileName), "utf8");
    assert.ok(content.length > 0, `${fileName} should not be empty`);
  }

  const requirements = await readFile(path.join(result.packageDir, "REQUIREMENTS.md"), "utf8");
  assert.match(requirements, /REQ-001/);
  assert.match(requirements, /REQ-004/);

  const verification = await readFile(path.join(result.packageDir, "VERIFICATION.md"), "utf8");
  assert.match(verification, /Implementation approved \| FAIL/);
  assert.match(verification, /Legal\/privacy\/security\/AI approvals completed \| FAIL/);

  const gates = await readFile(path.join(result.packageDir, "approval-gates.json"), "utf8");
  assert.match(gates, /GATE-LEGAL/);
  assert.match(gates, /NEEDS_HUMAN_REVIEW/);

  const deliveryModel = await readFile(path.join(result.packageDir, "DELIVERY-MODEL.md"), "utf8");
  assert.match(deliveryModel, /# Delivery Model For Damage Photo Intake/);
  assert.match(deliveryModel, /Task Selection And Atomic Claim/);
  assert.match(deliveryModel, /Never approve your own PR/);
  assert.match(deliveryModel, /## File Scope/);
  // The sample brief has no Database field and no database keywords, so the
  // migration section takes the not-applicable branch.
  assert.match(deliveryModel, /Not applicable until a database is adopted/);
  assert.doesNotMatch(deliveryModel, /advisory migration lock/);

  const startPrompt = await readFile(path.join(result.packageDir, "CORE-AGENT-START-PROMPT.md"), "utf8");
  assert.match(startPrompt, /You are a CORE agent in the Damage Photo Intake repository\./);
  assert.match(startPrompt, /STEP 0 — CHOOSE THE IDENTITY/);
  assert.match(startPrompt, /GATE-TECHNICAL-PLAN/);

  const handoff = await readFile(path.join(result.packageDir, "HANDOFF_CURRENT.md"), "utf8");
  assert.match(handoff, /Project package generated for Damage Photo Intake/);
  assert.match(handoff, /GATE-TECHNICAL-PLAN/);

  const deliveryModelJson = JSON.parse(
    await readFile(path.join(result.packageDir, "delivery-model.json"), "utf8")
  );
  assert.equal(deliveryModelJson.project, "damage-photo-intake");
  assert.equal(deliveryModelJson.branch_name_template, "core/<login>/<issue>-<slug>");
  assert.equal(deliveryModelJson.rules.self_approval, "forbidden");
  assert.equal(deliveryModelJson.gates.implementation_blocker, "GATE-TECHNICAL-PLAN");
  assert.deepEqual(deliveryModelJson.database, { adopted: false, hint: null });
  assert.deepEqual(deliveryModelJson.gates.pre_push, [
    { command: "npm test", cwd: "scaffold" },
    { command: "node tools/scope-guard.mjs --scope <claimed-issue.md>", cwd: "." }
  ]);
  assert.match(deliveryModelJson.claim_protocol.winner_rule, /earliest valid CLAIM by creation time/);
  assert.ok(deliveryModelJson.claim_protocol.steps.some((step) => step.includes("CLAIM-RETRACT")));
  assert.ok(deliveryModelJson.stop_conditions.length >= 5);

  assertDeliveryModelConsistency(deliveryModel, deliveryModelJson);
  assert.match(deliveryModel, /\| core-1 \| TBD \| TBD \| unregistered \|/);
  assert.match(deliveryModel, /\| core-2 \| TBD \| TBD \| unregistered \|/);

  const scaffoldPackage = await readFile(path.join(result.packageDir, "scaffold", "package.json"), "utf8");
  assert.match(scaffoldPackage, /damage-photo-intake-scaffold/);

  const scaffoldModule = await import(pathToFileURL(path.join(result.packageDir, "scaffold", "src", "index.mjs")));
  const server = scaffoldModule.createServer();
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();

  try {
    const health = await fetch(`http://localhost:${port}/health`).then((response) => response.json());
    assert.equal(health.status, "ok");

    const home = await fetch(`http://localhost:${port}/`).then((response) => response.text());
    assert.match(home, /Approval gates/);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test("scaffold-less package marks its delivery gates as TBD instead of referencing scaffold tests", async () => {
  const outDir = await mkdtemp(path.join(tmpdir(), "project-factory-noscaffold-"));
  const result = await createProjectPackage({
    briefPath: path.resolve("examples/briefs/project-brief.sample.md"),
    outDir
  });

  const deliveryModel = await readFile(path.join(result.packageDir, "DELIVERY-MODEL.md"), "utf8");
  assert.doesNotMatch(deliveryModel, /Scaffold tests/);
  assert.match(deliveryModel, /No stack-specific gate exists yet/);

  const deliveryModelJson = JSON.parse(
    await readFile(path.join(result.packageDir, "delivery-model.json"), "utf8")
  );
  assert.deepEqual(deliveryModelJson.gates.pre_push, [
    { command: "node tools/scope-guard.mjs --scope <claimed-issue.md>", cwd: "." }
  ]);

  assertDeliveryModelConsistency(deliveryModel, deliveryModelJson);
});

test("rankIdeas selects a feasible board-demo idea from multiple options", async () => {
  const ideasText = await readFile(path.resolve("examples/briefs/monday-ideas.sample.md"), "utf8");
  const ranked = rankIdeas(parseIdeas(ideasText));

  assert.equal(ranked.length, 4);
  assert.equal(ranked[0].title, "Damage Photo Intake");
  assert.ok(ranked[0].score > ranked.at(-1).score);
});

test("selectProjectIdea writes a selected brief for the chosen idea", async () => {
  const outDir = await mkdtemp(path.join(tmpdir(), "idea-selector-"));
  const result = await selectProjectIdea({
    ideasPath: path.resolve("examples/briefs/monday-ideas.sample.md"),
    outDir
  });

  assert.equal(result.selected.title, "Damage Photo Intake");
  assert.equal(result.files.length, 3);

  const selectedBrief = await readFile(path.join(outDir, "selected-brief.md"), "utf8");
  assert.match(selectedBrief, /^# Damage Photo Intake/m);
  assert.match(selectedBrief, /Generate a minimal Node\.js scaffold/);
});

test("project factory UI ranks ideas through HTTP API", async () => {
  const server = createUiServer();
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();

  try {
    const ideasText = await readFile(path.resolve("examples/briefs/monday-ideas.sample.md"), "utf8");
    const response = await fetch(`http://localhost:${port}/api/rank`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ideasText })
    });
    const payload = await response.json();

    assert.equal(response.status, 200);
    assert.equal(payload.status, "PASS");
    assert.equal(payload.selected.title, "Damage Photo Intake");
    assert.match(payload.markdown, /Idea Selection/);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
