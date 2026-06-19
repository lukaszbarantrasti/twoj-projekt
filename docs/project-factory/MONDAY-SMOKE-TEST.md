# Monday Smoke Test

Target date: 2026-06-22

## Goal

Verify that this repository can select one project idea from several options, create a governed project package, generate a starter scaffold, and verify the scaffold smoke behavior.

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
  VERIFICATION.md
  AGENTS.md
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
  VERIFICATION.md
  AGENTS.md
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
- `VERIFICATION.md` blocks implementation until technical plan approval.
- Optional scaffold includes a minimal Node.js starter with its own smoke test.
- Smoke runner verifies the generated scaffold module and returns JSON with `implementationApproved: false`.

## Current Limitations

- This is a project-package generator, not a full application scaffold generator.
- It does not call AI models.
- It does not implement legal, privacy, security, or AI-risk approval.
- It creates only a minimal starter scaffold, not production application code.
- On Windows/OneDrive, the one-command runner verifies the generated scaffold directly instead of nesting `npm test` inside another Node process.
