# Decisions

Date: 2026-06-19

## Decision Log

| ID | Date | Status | Decision | Rationale | Consequence |
| --- | --- | --- | --- | --- | --- |
| D-001 | 2026-06-19 | Accepted | Create `.product/` as the durable product memory layer. | The current repo stores command docs and framework docs, but not product-level state, requirements, risks, and roadmap. | Future agents must read `.product/STATE.md`, `PRODUCT.md`, `REQUIREMENTS.md`, and `ROADMAP.md` before acting. |
| D-002 | 2026-06-19 | Accepted | Create `.agents/` as a tool-agnostic agent role layer. | Existing `.claude/agents/` is Claude-specific; the requested orchestrator should be usable by multiple agent runtimes. | `.agents/*.md` defines role boundaries and least-privilege rules. |
| D-003 | 2026-06-19 | Accepted | Preserve `.claude/` and do not replace it during discovery. | It contains the current operating framework and useful command/agent patterns. | Future product work can wrap or adapt `.claude/`; replacement requires a later explicit decision. |
| D-004 | 2026-06-19 | Accepted | Do not implement functional application code during phase 00. | The requested first stage is reconnaissance and artifact creation. | No `src/`, app routes, services, or tests are created in this phase. |
| D-005 | 2026-06-19 | Proposed | Use GSD-style phase artifacts adapted to product development rather than copying `.planning/` names directly. | The product scope is broader than software coding, including market, legal, privacy, AI risk, UX, PRD, and release readiness. | `.product/phases/` stores phase context, research, plan, summary, and verification. |
| D-006 | 2026-06-19 | Proposed | Use Superpowers-style plan approval and TDD principles only after product artifacts are ready. | The current repository lacks an approved MVP plan and target stack. | Implementation phase must wait for PRD, design spec, backlog, and technical plan. |
| D-007 | 2026-06-19 | Accepted | Treat this product as a project-creation system. | User clarified that the project will be used to create projects. | MVP must prioritize turning briefs into complete project packages before focusing on implementation automation. |
| D-008 | 2026-06-19 | Accepted | Add a minimal Node.js CLI smoke test for project-package creation. | User wants to test on Monday, 2026-06-22, whether this system can support software project creation. | Project now has `package.json`, a no-dependency project-package generator, sample brief, and `node --test` coverage. |
| D-009 | 2026-06-19 | Accepted | Add a deterministic idea selector for the Monday board demo. | User clarified that the demo may involve choosing one idea from 3-4 unknown candidates. | `npm run smoke:monday` ranks ideas, writes a selected brief, generates the project package, creates scaffold, and verifies scaffold behavior. |
| D-010 | 2026-07-18 | Accepted | Adopt the trusted core-agent delivery model (adapted from the simple-core start prompt) as the execution-layer template for every generated project package. | User supplied a proven core-agent start prompt and asked to expand the project with it; generated packages had governance artifacts but no execution model. | Packages now include `DELIVERY-MODEL.md`, `CORE-AGENT-START-PROMPT.md`, `HANDOFF_CURRENT.md`, and `delivery-model.json`; repository-specific logins, boards, and gate commands are de-specialized to TBD placeholders registered by humans per project. |

## Decision Template

| ID | Date | Status | Decision | Rationale | Consequence |
| --- | --- | --- | --- | --- | --- |
| D-XXX | YYYY-MM-DD | Proposed/Accepted/Superseded |  |  |  |
