import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  deliveryModelToJson,
  renderCoreAgentStartPrompt,
  renderDeliveryModel,
  renderHandoff
} from "./delivery-model.mjs";
import { renderClaimCheck, renderScopeGuard } from "./package-tools.mjs";

// Ordered from most to least specific so the reported hint is the most
// precise keyword the brief contains. Matched case-insensitively on word
// boundaries ("sql" never matches inside "PostgreSQL" or "MySQL").
const DATABASE_KEYWORD_PATTERNS = [
  ["postgresql", /\bpostgresql\b/i],
  ["postgres", /\bpostgres\b/i],
  ["mysql", /\bmysql\b/i],
  ["mariadb", /\bmariadb\b/i],
  ["sqlite", /\bsqlite\b/i],
  ["mongodb", /\bmongodb\b/i],
  ["redis", /\bredis\b/i],
  ["prisma", /\bprisma\b/i],
  ["baza danych", /\bbaz\w*\s+danych\b/i],
  ["database", /\bdatabase\b/i],
  ["sql", /\bsql\b/i]
];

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
    "APPROVAL-GATES.md": renderApprovalGates(project),
    "AI-REVIEW-PROMPT.md": renderAiReviewPrompt(project),
    "VERIFICATION.md": renderVerification(project),
    "AGENTS.md": renderAgents(project),
    "DELIVERY-MODEL.md": renderDeliveryModel(project, { includeScaffold }),
    "CORE-AGENT-START-PROMPT.md": renderCoreAgentStartPrompt(project),
    "HANDOFF_CURRENT.md": renderHandoff(project),
    "approval-gates.json": JSON.stringify(approvalGatesToJson(project), null, 2) + "\n",
    "delivery-model.json": JSON.stringify(deliveryModelToJson(project, { includeScaffold }), null, 2) + "\n",
    "project.json": JSON.stringify(projectToJson(project), null, 2) + "\n",
    "tools/scope-guard.mjs": renderScopeGuard(),
    "tools/claim-check.mjs": renderClaimCheck()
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
  const { hasDatabase, database } = detectDatabase(normalized);
  const stackField = getField(normalized, "Stack") ?? getField(normalized, "Technologie");
  const stack = stackField ? cleanSentence(stackField) : null;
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
    hasDatabase,
    database,
    stack,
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
| Approval gates defined | PASS | APPROVAL-GATES.md and approval-gates.json exist. |
| Delivery model and core-agent start prompt generated | PASS | DELIVERY-MODEL.md, CORE-AGENT-START-PROMPT.md, HANDOFF_CURRENT.md, and delivery-model.json exist. |
| Core identities registered | FAIL | Core Identities table in DELIVERY-MODEL.md still contains TBD logins. |
| Legal/privacy/security/AI approvals completed | FAIL | Human approval gates are still NEEDS_HUMAN_REVIEW. |
| Implementation approved | FAIL | Technical plan is not approved yet. |
| Release approved | FAIL | No implementation, test, UAT, or release gate has passed. |
`;
}

function renderAgents(project) {
  return `# Agent Rules For ${project.name}

## Rule

This package is a project-creation output. Agents may refine documents, but implementation is blocked until PRD, backlog, risk review, and technical plan are approved.

## Execution Layer

Once implementation is approved, agents deliver changes according to
DELIVERY-MODEL.md (canonical). Core-agent sessions start from
CORE-AGENT-START-PROMPT.md and keep HANDOFF_CURRENT.md updated.

## Required First Reads

1. PROJECT.md
2. REQUIREMENTS.md
3. ROADMAP.md
4. PRD.md
5. BACKLOG.md
6. RISKS.md
7. VERIFICATION.md
8. DELIVERY-MODEL.md
9. HANDOFF_CURRENT.md
`;
}

function renderApprovalGates(project) {
  const rows = buildApprovalGates(project)
    .map((gate) => `| ${gate.id} | ${gate.area} | ${gate.status} | ${gate.owner} | ${gate.reason} |`)
    .join("\n");

  return `# Approval Gates

Status: human review required

These gates are not legal, privacy, security, or AI-risk approvals. They are the checklist that blocks implementation and release until a qualified human owner reviews the project.

| ID | Area | Status | Owner | Reason |
| --- | --- | --- | --- | --- |
${rows}

## Rule

Implementation may start only after product owner approval and a technical plan. Release may start only after legal, privacy, security, AI-risk, verification, and UAT gates are resolved.
`;
}

function renderAiReviewPrompt(project) {
  return `# AI Review Prompt

Status: optional external AI review prompt

Use this prompt with an approved AI model or internal reviewer. Do not treat the response as a final decision.

\`\`\`text
You are reviewing a generated project package.

Project: ${project.name}
Goal: ${project.goal}
Users: ${project.users}
MVP: ${project.mvp}
Constraints: ${project.constraints}

Review the package for:
1. missing requirements,
2. unclear MVP scope,
3. legal/privacy/security/AI-risk concerns,
4. implementation risks,
5. whether the project is safe for a Monday smoke demo.

Return:
- top 5 risks,
- recommended approval gate statuses,
- questions for human owner,
- whether implementation should remain blocked.
\`\`\`
`;
}

function renderScaffold(project) {
  return {
    "scaffold/README.md": `# ${project.name} Scaffold

This is a generated starter app scaffold. It is intentionally minimal and should not be treated as production-ready software.

## Commands

\`\`\`bash
npm test
npm start
\`\`\`

## Endpoints

- \`GET /\` - simple HTML project dashboard
- \`GET /health\` - health status
- \`GET /project\` - project metadata and approval status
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
import http from "node:http";

const project = {
  name: ${JSON.stringify(project.name)},
  slug: ${JSON.stringify(project.slug)},
  status: "scaffold-generated",
  implementationApproved: false,
  approvalGates: [
    { id: "GATE-LEGAL", status: "NEEDS_HUMAN_REVIEW" },
    { id: "GATE-PRIVACY", status: "NEEDS_HUMAN_REVIEW" },
    { id: "GATE-SECURITY", status: "NEEDS_HUMAN_REVIEW" },
    { id: "GATE-AI-RISK", status: "NEEDS_HUMAN_REVIEW" },
    { id: "GATE-TECHNICAL-PLAN", status: "BLOCKED" },
    { id: "GATE-RELEASE", status: "BLOCKED" }
  ]
};

export function describeProject() {
  return project;
}

export function createServer() {
  return http.createServer((req, res) => {
    const url = new URL(req.url, "http://localhost");

    if (url.pathname === "/health") {
      return sendJson(res, 200, { status: "ok", project: project.slug });
    }

    if (url.pathname === "/project") {
      return sendJson(res, 200, describeProject());
    }

    if (url.pathname === "/") {
      return sendHtml(res, renderHomePage());
    }

    return sendJson(res, 404, { error: "not_found" });
  });
}

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, { "content-type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(payload, null, 2));
}

function sendHtml(res, html) {
  res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
  res.end(html);
}

function renderHomePage() {
  const gates = project.approvalGates
    .map((gate) => \`<li><strong>\${gate.id}</strong>: \${gate.status}</li>\`)
    .join("");

  return \`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>\${project.name}</title>
  <style>
    body { font-family: Inter, system-ui, sans-serif; margin: 32px; color: #03173B; }
    main { max-width: 760px; }
    code, pre { background: #F2F4F8; padding: 2px 6px; border-radius: 4px; }
    .blocked { color: #C2000F; font-weight: 700; }
  </style>
</head>
<body>
  <main>
    <h1>\${project.name}</h1>
    <p>Status: <strong>\${project.status}</strong></p>
    <p>Implementation approved: <span class="blocked">\${project.implementationApproved}</span></p>
    <h2>Approval gates</h2>
    <ul>\${gates}</ul>
    <p>This scaffold is a starter app for validation, not production software.</p>
  </main>
</body>
</html>\`;
}

if (fileURLToPath(import.meta.url) === process.argv[1]) {
  const port = Number(process.env.PORT || 0);
  const server = createServer();
  server.listen(port, () => {
    const address = server.address();
    console.log(JSON.stringify({
      status: "listening",
      url: \`http://localhost:\${address.port}\`,
      project: describeProject()
    }, null, 2));
  });
}
`,
    "scaffold/tests/smoke.test.mjs": `import test from "node:test";
import assert from "node:assert/strict";
import { createServer, describeProject } from "../src/index.mjs";

test("generated scaffold describes the project and blocks implementation approval", () => {
  const project = describeProject();
  assert.equal(project.name, ${JSON.stringify(project.name)});
  assert.equal(project.slug, ${JSON.stringify(project.slug)});
  assert.equal(project.implementationApproved, false);
});

test("generated scaffold serves health and project endpoints", async () => {
  const server = createServer();
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();

  try {
    const health = await fetch(\`http://localhost:\${port}/health\`).then((response) => response.json());
    assert.equal(health.status, "ok");
    assert.equal(health.project, ${JSON.stringify(project.slug)});

    const project = await fetch(\`http://localhost:\${port}/project\`).then((response) => response.json());
    assert.equal(project.slug, ${JSON.stringify(project.slug)});
    assert.equal(project.implementationApproved, false);

    const home = await fetch(\`http://localhost:\${port}/\`).then((response) => response.text());
    assert.match(home, /Approval gates/);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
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
    approval_gates: buildApprovalGates(project),
    delivery_model: {
      canonical_document: "DELIVERY-MODEL.md",
      start_prompt: "CORE-AGENT-START-PROMPT.md",
      handoff: "HANDOFF_CURRENT.md",
      machine_readable: "delivery-model.json"
    },
    phases: project.phases
  };
}

function approvalGatesToJson(project) {
  return {
    schema_version: "0.1.0",
    project: project.slug,
    gates: buildApprovalGates(project)
  };
}

function buildApprovalGates(project) {
  return [
    {
      id: "GATE-LEGAL",
      area: "legal",
      status: "NEEDS_HUMAN_REVIEW",
      owner: "TBD",
      reason: "Generated project artifacts must not be treated as legal advice."
    },
    {
      id: "GATE-PRIVACY",
      area: "privacy",
      status: "NEEDS_HUMAN_REVIEW",
      owner: "TBD",
      reason: "Inputs, logs, generated artifacts, and future app data may contain personal or sensitive data."
    },
    {
      id: "GATE-SECURITY",
      area: "security",
      status: "NEEDS_HUMAN_REVIEW",
      owner: "TBD",
      reason: "Generated scaffold and future dependencies require security review before production use."
    },
    {
      id: "GATE-AI-RISK",
      area: "ai-risk",
      status: "NEEDS_HUMAN_REVIEW",
      owner: "TBD",
      reason: "AI-generated project decisions need human review and may require stricter controls."
    },
    {
      id: "GATE-TECHNICAL-PLAN",
      area: "technical-plan",
      status: "BLOCKED",
      owner: "TBD",
      reason: "Implementation remains blocked until a technical plan is approved."
    },
    {
      id: "GATE-RELEASE",
      area: "release",
      status: "BLOCKED",
      owner: "TBD",
      reason: `Release is blocked for ${project.slug} until implementation, tests, UAT, and review gates pass.`
    }
  ];
}

// Detects database intent from the brief. An explicit `Database:` /
// `Baza danych:` field always wins over keyword scanning, so a brief that
// declares "Database: none" is never re-classified by its own field label.
function detectDatabase(text) {
  const explicit = getField(text, "Database") ?? getField(text, "Baza danych");
  if (explicit) {
    const value = cleanSentence(explicit);
    if (/^(none|brak|no)\b/i.test(value)) {
      return { hasDatabase: false, database: null };
    }
    return { hasDatabase: true, database: value };
  }

  for (const [hint, pattern] of DATABASE_KEYWORD_PATTERNS) {
    if (hasUnnegatedMatch(text, pattern)) {
      return { hasDatabase: true, database: hint };
    }
  }

  return { hasDatabase: false, database: null };
}

const NEGATION_BEFORE_KEYWORD = /\b(no|not|without|never|bez|brak\w*|nie|zadn\w*|żadn\w*)\b[^.\n]{0,25}$/i;

// A keyword mention closely preceded by a negation ("no database",
// "must not use SQL", "bez bazy danych") does not signal adoption; a
// distant negation in the same sentence does not reach the keyword.
function hasUnnegatedMatch(text, pattern) {
  const flags = pattern.flags.includes("g") ? pattern.flags : pattern.flags + "g";
  const scanner = new RegExp(pattern.source, flags);
  let match;
  while ((match = scanner.exec(text)) !== null) {
    const context = text.slice(Math.max(0, match.index - 40), match.index);
    if (!NEGATION_BEFORE_KEYWORD.test(context)) {
      return true;
    }
    if (scanner.lastIndex === match.index) {
      scanner.lastIndex += 1;
    }
  }
  return false;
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
