# Project State

Date: 2026-07-18

## Current Position

- Branch: `develop-product-orchestrator`
- Active phase: `00-discovery` with Monday smoke-test hardening
- Phase status: Complete, with a minimal project-package generator and an execution delivery-model layer added
- Current step: Run `01-product-intake`
- Product status: Discovery artifacts initialized; project-creation use case clarified; execution layer for generated projects defined (REQ-039, REQ-040, D-010)
- Implementation status: Minimal CLI smoke-test implementation exists for ranking multiple project ideas, generating project packages with delivery-model artifacts, and optional starter software scaffolds; full application implementation not started

## Repository Snapshot

- Documentation files found: `README.md`, `CLAUDE.md`, `docs/`
- Claude framework found: `.claude/commands/`, `.claude/agents/`, `.claude/settings.json`
- Brand/design-system docs found: `docs/brand/`
- Architecture template found: `docs/architecture/ADR-TEMPLATE.md`
- Source code directory found: `tools/project-factory/`
- Test directory found: `tests/`
- Package/config files found: `package.json`, `.env.example`, `.gitignore`, `.claude/settings.json`, `VERSION`

## Active Decisions

- `D-001`: Use `.product/` as durable product memory.
- `D-002`: Use `.agents/` as tool-agnostic role instructions.
- `D-003`: Preserve `.claude/` as the current Claude-specific framework layer.
- `D-004`: Do not implement functional app code before intake, research, PRD, design spec, backlog, and technical plan.
- `D-007`: Treat this product as a project-creation system.
- `D-008`: Add a minimal Node.js CLI smoke test for creating project packages before building a full app.
- `D-009`: Add a Monday board-demo idea selector for choosing one project from 3-4 candidate ideas.
- `D-010`: Adopt the core-agent delivery model as the execution-layer template for generated project packages.

## Blockers

- Full target runtime stack for a future application is still undecided; smoke-test stack is Node.js ESM CLI with generated Node.js starter scaffolds.
- No validated market/user research yet.
- No legal/privacy/security owner identified.
- No approved PRD, design spec, backlog, or technical plan yet.

## Assumptions

- ASSUMPTION: The desired product is a governance-oriented Product Development Orchestrator built from the existing multi-agent framework.
- CLARIFICATION: The primary product use case is creating new projects, not only managing this repository or a single product workflow.
- ASSUMPTION: The first deliverable should be durable documentation and orchestration artifacts, not app code.
- ASSUMPTION: Future implementation should reuse the existing Claude framework where useful rather than replacing it immediately.

## Next Step

Start phase `01-product-intake` and refine the product definition, requirements, roadmap, decisions, and risks from the current repo context.

For the Monday smoke test, run:

```bash
npm test
npm run smoke:monday -- --ideas examples/briefs/monday-ideas.sample.md --out generated-projects
```
