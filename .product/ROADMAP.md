# Roadmap

Date: 2026-06-19
Status: Draft baseline

## Phase Map

| Phase | Status | Goal | Requirements | Required Outputs | Verification Gate |
| --- | --- | --- | --- | --- | --- |
| 00 Discovery | Complete | Scan current repo, create operating artifacts, and add a Monday project-creation smoke test. | REQ-001, REQ-002, REQ-005, REQ-006, REQ-019, REQ-031, REQ-032, REQ-034, REQ-035, REQ-036, REQ-037, REQ-038, REQ-039, REQ-040 | `.product/`, `.agents/`, `00-*` phase files, idea selector, CLI smoke test, UI, approval gates, runnable scaffold, execution delivery model | `00-VERIFICATION.md`, `npm test`, `npm run smoke:monday`, and UI API tests confirm baseline behavior. |
| 01 Product Intake | Planned | Turn existing docs and product concept into a structured project-creation product definition. | REQ-003, REQ-004, REQ-005, REQ-006, REQ-031, REQ-032 | Updated `PRODUCT.md`, `REQUIREMENTS.md`, `ROADMAP.md`, `STATE.md`, `DECISIONS.md`; phase files | Product scope, created-project outputs, and MVP requirements are explicit. |
| 02 Market & User Research | Planned | Produce sourced market and user research. | REQ-007, REQ-008 | `MARKET.md`, `USER-RESEARCH.md`; phase files | Hypotheses are labeled and sources are recorded. |
| 03 Legal / Privacy / AI Risk | Planned | Create triage checklists and blocker criteria. | REQ-009, REQ-010, REQ-011, REQ-012 | `LEGAL.md`, `PRIVACY-DPIA.md`, `AI-RISK-ASSESSMENT.md`, `SECURITY.md`; phase files | No unsupported legal/compliance certainty; human-review gates defined. |
| 04 PRD | Planned | Create a complete product requirements document. | REQ-013 plus mapped MVP requirements | `PRD.md`; updated decisions/state/roadmap | Every PRD feature maps to `REQ-XXX`. |
| 05 Design Spec / Prototype | Planned | Define MVP UX, screen states, components, copy, and accessibility basics. | REQ-014, REQ-021 | `DESIGN-SPEC.md`; optional prototype route only if approved | UI requirements and states are testable. |
| 06 Backlog | Planned | Turn PRD/design into implementation-ready backlog. | REQ-015 | `BACKLOG.md` | Stories have acceptance criteria and requirement mappings. |
| 07 Agent Orchestration | Planned | Finalize agent roles, permissions, flow, and report formats. | REQ-002, REQ-017, REQ-018, REQ-019 | Updated `.agents/*.md` | Read/write boundaries are explicit. |
| 08 Technical Plan MVP | Planned | Produce implementation plan with atomic tasks, files, tests, risks, non-goals, and project-scaffold boundaries. | REQ-016, REQ-032, REQ-033 | `.product/phases/08-technical-plan-mvp/08-PLAN.md` | Plan is complete before code changes. |
| 09 Implement MVP | Planned | Implement approved MVP plan task by task. | REQ-017 and all approved MVP build requirements | Source changes, tests, `09-SUMMARY.md` | Tests/reviews pass or blockers are documented. |
| 10 Verification & Audit Release | Planned | Verify MVP against PRD/backlog/security/privacy/AI-risk/audit requirements. | REQ-018, REQ-019, REQ-020 | `VERIFICATION.md`, `UAT.md`, `RELEASE-CHECKLIST.md` | Release is recommended only if gates pass. |

## MVP Roadmap Narrative

1. Establish durable project memory and agent rules.
2. Convert the existing Claude-oriented framework into a project-creation orchestrator definition.
3. Build evidence-based research, compliance, AI-risk, and security gates.
4. Produce PRD, design spec, backlog, and project package before implementation.
5. Approve a technical plan before source code changes.
6. Implement only the scoped MVP.
7. Verify, audit, and decide release readiness.

## Current Milestone

Milestone: Product Orchestration Backbone

Objective: Establish `.product/` and `.agents/` so future agents can continue without relying on chat history.

Exit criteria:
- Root product artifacts exist.
- Agent role files exist.
- Requirements have stable IDs.
- Roadmap maps phases to requirements.
- Discovery verification is recorded.
