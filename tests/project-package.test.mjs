import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { parseIdeas, rankIdeas, selectProjectIdea } from "../tools/project-factory/idea-selector.mjs";
import { createProjectPackage, parseBrief } from "../tools/project-factory/project-package.mjs";
import { createUiServer } from "../tools/project-factory/ui-server.mjs";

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
    "approval-gates.json",
    "project.json",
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
