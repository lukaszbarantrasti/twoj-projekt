import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const DEFAULT_PHASES = [
  ["00-discovery", "Understand the brief and define the project package."],
  ["01-product-intake", "Clarify product scope, users, MVP, risks, and blockers."],
  ["02-prd-backlog", "Create PRD, backlog, and acceptance criteria."],
  ["03-technical-plan", "Choose stack and prepare implementation plan."],
  ["04-implementation", "Implement only approved tasks."],
  ["05-verification-release", "Verify, audit, run UAT, and decide release readiness."]
];

export async function createProjectPackage({ briefPath, outDir, includeScaffold = false }) {
  if (!briefPath) {
    throw new Error("Missing required option: briefPath");
  }
  if (!outDir) {
    throw new Error("Missing required option: outDir");
  }

  const briefText = await readFile(briefPath, "utf8");
  const project = parseBrief(briefText);
  const packageDir = path.resolve(outDir, project.slug);

  await mkdir(packageDir, { recursive: true });

  const files = {
    "PROJECT.md": renderProject(project),
    "REQUIREMENTS.md": renderRequirements(project),
    "ROADMAP.md": renderRoadmap(project),
    "PRD.md": renderPrd(project),
    "BACKLOG.md": renderBacklog(project),
    "RISKS.md": renderRisks(project),
    "VERIFICATION.md": renderVerification(project),
    "AGENTS.md": renderAgents(project),
    "project.json": JSON.stringify(projectToJson(project), null, 2) + "\n"
  };

  if (includeScaffold) {
    Object.assign(files, renderScaffold(project));
  }

  for (const [fileName, content] of Object.entries(files)) {
    await mkdir(path.dirname(path.join(packageDir, fileName)), { recursive: true });
    await writeFile(path.join(packageDir, fileName), content, "utf8");
  }

  return {
    packageDir,
    files: Object.keys(files).map((fileName) => path.join(packageDir, fileName)),
    project
  };
}

export function parseBrief(text) {
  const normalized = String(text ?? "").replace(/\r\n/g, "\n").trim();
  if (!normalized) {
    throw new Error("Brief is empty");
  }

  const title =
    firstMatch(normalized, /^#\s+(.+)$/m) ??
    firstMatch(normalized, /^Nazwa:\s*(.+)$/im) ??
    "New Project";

  const problem = getField(normalized, "Problem") ?? "ASSUMPTION: Problem requires product-intake clarification.";
  const audience = getField(normalized, "Users") ?? getField(normalized, "Uzytkownicy") ?? getField(normalized, "Użytkownicy") ?? "ASSUMPTION: Target users require validation.";
  const goal = getField(normalized, "Goal") ?? getField(normalized, "Cel") ?? "ASSUMPTION: Goal requires clarification.";
  const mvp = getField(normalized, "MVP") ?? getField(normalized, "Zakres MVP") ?? "ASSUMPTION: MVP scope requires clarification.";
  const constraints = getField(normalized, "Constraints") ?? getField(normalized, "Ograniczenia") ?? "ASSUMPTION: Constraints require clarification.";
  const requirementTexts = extractListAfterHeading(normalized, "Requirements")
    .concat(extractListAfterHeading(normalized, "Wymagania"));

  const fallbackRequirements = [
    "Create a durable project package from the initial brief.",
    "Define MVP scope, users, risks, and verification gates.",
    "Prepare PRD, backlog, and technical-plan skeletons before implementation."
  ];

  const requirements = (requirementTexts.length > 0 ? requirementTexts : fallbackRequirements)
    .slice(0, 12)
    .map((description, index) => ({
      id: `REQ-${String(index + 1).padStart(3, "0")}`,
      description: cleanSentence(description),
      status: "planned"
    }));

  const risks = [
    {
      id: "RISK-001",
      severity: "MEDIUM",
      description: "Project assumptions are not validated yet.",
      mitigation: "Run product intake and mark assumptions explicitly."
    },
    {
      id: "RISK-002",
      severity: "MEDIUM",
      description: "Implementation may start before PRD, backlog, and technical plan are approved.",
      mitigation: "Keep implementation blocked until verification gate passes."
    }
  ];

  return {
    name: title.trim(),
    slug: slugify(title),
    createdAt: new Date().toISOString(),
    problem: cleanSentence(problem),
    users: cleanSentence(audience),
    goal: cleanSentence(goal),
    mvp: cleanSentence(mvp),
    constraints: cleanSentence(constraints),
    requirements,
    risks,
    phases: DEFAULT_PHASES.map(([id, description]) => ({ id, description }))
  };
}

function renderProject(project) {
  return `# ${project.name}

Status: project-package generated

## Problem

${project.problem}

## Goal

${project.goal}

## Users

${project.users}

## MVP Scope

${project.mvp}

## Constraints

${project.constraints}

## Next Step

Run product intake before implementation. Do not start coding until PRD, backlog, risks, and technical plan are approved.
`;
}

function renderRequirements(project) {
  const rows = project.requirements
    .map((req) => `| ${req.id} | ${req.description} | ${req.status} | Product intake and verification gate |`)
    .join("\n");

  return `# Requirements

| ID | Requirement | Status | Verification |
| --- | --- | --- | --- |
${rows}
`;
}

function renderRoadmap(project) {
  const rows = project.phases
    .map((phase, index) => {
      const status = index === 0 ? "ready" : "planned";
      return `| ${phase.id} | ${status} | ${phase.description} | ${project.requirements.map((req) => req.id).join(", ")} |`;
    })
    .join("\n");

  return `# Roadmap

| Phase | Status | Goal | Requirements |
| --- | --- | --- | --- |
${rows}
`;
}

function renderPrd(project) {
  return `# PRD

Status: skeleton generated from brief

## Problem

${project.problem}

## Business Goal

${project.goal}

## Users

${project.users}

## MVP

${project.mvp}

## Functional Requirements

${project.requirements.map((req) => `- ${req.id}: ${req.description}`).join("\n")}

## Acceptance Criteria

- Every MVP requirement maps to a backlog item.
- Legal, privacy, AI-risk, and security gates are reviewed before implementation.
- Technical plan is approved before code changes.
`;
}

function renderBacklog(project) {
  const stories = project.requirements
    .map((req, index) => {
      const storyId = `STORY-${String(index + 1).padStart(3, "0")}`;
      return `| ${storyId} | As a project owner, I want ${req.description.toLowerCase()} | ${req.id} | P1 | planned | Acceptance criteria to be refined in product intake. |`;
    })
    .join("\n");

  return `# Backlog

| Story ID | Story | Requirement | Priority | Status | Acceptance Criteria |
| --- | --- | --- | --- | --- | --- |
${stories}
`;
}

function renderRisks(project) {
  const rows = project.risks
    .map((risk) => `| ${risk.id} | ${risk.severity} | ${risk.description} | ${risk.mitigation} |`)
    .join("\n");

  return `# Risks

| ID | Severity | Risk | Mitigation |
| --- | --- | --- | --- |
${rows}
`;
}

function renderVerification(project) {
  return `# Verification

Status: generated package requires review

| Check | Status | Evidence |
| --- | --- | --- |
| Project package generated | PASS | Files exist for ${project.slug}. |
| Requirements have stable IDs | PASS | ${project.requirements.map((req) => req.id).join(", ")} |
| Implementation approved | FAIL | Technical plan is not approved yet. |
| Release approved | FAIL | No implementation, test, UAT, or release gate has passed. |
`;
}

function renderAgents(project) {
  return `# Agent Rules For ${project.name}

## Rule

This package is a project-creation output. Agents may refine documents, but implementation is blocked until PRD, backlog, risk review, and technical plan are approved.

## Required First Reads

1. PROJECT.md
2. REQUIREMENTS.md
3. ROADMAP.md
4. PRD.md
5. BACKLOG.md
6. RISKS.md
7. VERIFICATION.md
`;
}

function renderScaffold(project) {
  return {
    "scaffold/README.md": `# ${project.name} Scaffold

This is a generated starter scaffold. It is intentionally minimal and should not be treated as production-ready software.

## Commands

\`\`\`bash
npm test
node src/index.mjs
\`\`\`
`,
    "scaffold/package.json": JSON.stringify({
      name: `${project.slug}-scaffold`,
      version: "0.1.0",
      private: true,
      type: "module",
      scripts: {
        test: "node --test",
        start: "node src/index.mjs"
      },
      engines: {
        node: ">=20"
      }
    }, null, 2) + "\n",
    "scaffold/src/index.mjs": `import { fileURLToPath } from "node:url";

export function describeProject() {
  return {
    name: ${JSON.stringify(project.name)},
    slug: ${JSON.stringify(project.slug)},
    status: "scaffold-generated",
    implementationApproved: false
  };
}

if (fileURLToPath(import.meta.url) === process.argv[1]) {
  console.log(JSON.stringify(describeProject(), null, 2));
}
`,
    "scaffold/tests/smoke.test.mjs": `import test from "node:test";
import assert from "node:assert/strict";
import { describeProject } from "../src/index.mjs";

test("generated scaffold describes the project and blocks implementation approval", () => {
  const project = describeProject();
  assert.equal(project.name, ${JSON.stringify(project.name)});
  assert.equal(project.slug, ${JSON.stringify(project.slug)});
  assert.equal(project.implementationApproved, false);
});
`
  };
}

function projectToJson(project) {
  return {
    schema_version: "0.1.0",
    name: project.name,
    slug: project.slug,
    created_at: project.createdAt,
    goal: project.goal,
    requirements: project.requirements,
    risks: project.risks,
    phases: project.phases
  };
}

function getField(text, label) {
  const escaped = escapeRegExp(label);
  const pattern = new RegExp(`^${escaped}:\\s*(.+)$`, "im");
  return firstMatch(text, pattern);
}

function extractListAfterHeading(text, heading) {
  const lines = text.split("\n");
  const headingPattern = new RegExp(`^##\\s+${escapeRegExp(heading)}\\s*$`, "i");
  const startIndex = lines.findIndex((line) => headingPattern.test(line.trim()));

  if (startIndex === -1) {
    return [];
  }

  const sectionLines = [];
  for (let index = startIndex + 1; index < lines.length; index += 1) {
    const line = lines[index];
    if (/^##\s+/.test(line.trim())) {
      break;
    }
    sectionLines.push(line);
  }

  return sectionLines
    .map((line) => line.trim())
    .filter((line) => /^[-*]\s+/.test(line))
    .map((line) => line.replace(/^[-*]\s+/, "").trim())
    .filter(Boolean);
}

function firstMatch(text, pattern) {
  const match = text.match(pattern);
  return match?.[1]?.trim();
}

function slugify(input) {
  const slug = input
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");

  return slug || "new-project";
}

function cleanSentence(input) {
  return String(input ?? "")
    .replace(/\s+/g, " ")
    .trim();
}

function escapeRegExp(input) {
  return String(input).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
