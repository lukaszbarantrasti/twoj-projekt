# Monday Smoke Test

Target date: 2026-06-22

## Goal

Verify that this repository can select one project idea from several options, create a governed project package, generate a starter scaffold, and verify the scaffold smoke behavior.

## Optional UI

```powershell
npm run ui
```

Then open:

```text
http://localhost:3020
```

The UI lets you paste 2-6 ideas, rank them, and show the selected candidate without typing the ranking command manually.

## Command

```powershell
npm test
npm run smoke:monday -- --ideas examples/briefs/monday-ideas.sample.md --out generated-projects
```

The smoke runner first creates:

```text
generated-projects/monday-selection/
  idea-selection.md
  idea-selection.json
  selected-brief.md
```

Then it creates the selected project package:

```text
generated-projects/damage-photo-intake/
  PROJECT.md
  REQUIREMENTS.md
  ROADMAP.md
  PRD.md
  BACKLOG.md
  RISKS.md
  APPROVAL-GATES.md
  AI-REVIEW-PROMPT.md
  VERIFICATION.md
  AGENTS.md
  DELIVERY-MODEL.md
  CORE-AGENT-START-PROMPT.md
  HANDOFF_CURRENT.md
  approval-gates.json
  delivery-model.json
  project.json
  scaffold/
    README.md
    package.json
    src/index.mjs
    tests/smoke.test.mjs
```

## Manual Commands

```powershell
node tools/project-factory/select-project-idea.mjs --ideas examples/briefs/monday-ideas.sample.md --out generated-projects/monday-selection
node tools/project-factory/create-project-package.mjs --brief generated-projects/monday-selection/selected-brief.md --out generated-projects --with-scaffold
cd generated-projects/damage-photo-intake/scaffold
npm test
node src/index.mjs
```

## Expected Result

The command creates:

```text
generated-projects/damage-photo-intake/
  PROJECT.md
  REQUIREMENTS.md
  ROADMAP.md
  PRD.md
  BACKLOG.md
  RISKS.md
  APPROVAL-GATES.md
  AI-REVIEW-PROMPT.md
  VERIFICATION.md
  AGENTS.md
  DELIVERY-MODEL.md
  CORE-AGENT-START-PROMPT.md
  HANDOFF_CURRENT.md
  approval-gates.json
  delivery-model.json
  project.json
  scaffold/
    README.md
    package.json
    src/index.mjs
    tests/smoke.test.mjs
```

## Pass Criteria

- `npm test` passes.
- Idea selector picks one idea and writes `selected-brief.md`.
- Generated requirements include stable IDs.
- Generated package includes PRD and backlog skeletons.
- Generated package includes legal/privacy/security/AI approval gates.
- `VERIFICATION.md` blocks implementation until technical plan approval.
- Generated package includes a delivery model, core-agent start prompt, handoff file, and machine-readable `delivery-model.json`.
- Optional scaffold includes a minimal Node.js HTTP starter app with its own smoke test.
- Smoke runner verifies the generated scaffold module and returns JSON with `implementationApproved: false`.

## Current Limitations

- Scoring is deterministic and explainable; it is not model-based AI yet.
- AI review is represented by `AI-REVIEW-PROMPT.md`, not by a live model call.
- Legal, privacy, security, and AI-risk gates are generated and blocking, but they still require human approval.
- The scaffold is a minimal HTTP starter app, not production business software.
- It does not generate a full business application yet.
- On Windows/OneDrive, the one-command runner verifies the generated scaffold directly instead of nesting `npm test` inside another Node process.
