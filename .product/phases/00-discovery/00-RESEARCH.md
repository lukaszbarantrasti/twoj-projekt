# Phase 00 Research

Date: 2026-06-19
Phase: `00-discovery`

## Local Research

The repository contains a documentation-first framework for multi-agent delivery in Claude Code. The strongest existing assets are:

- Command flow documentation in `.claude/commands/`.
- Role definitions in `.claude/agents/`.
- ADR-first architecture workflow.
- Multi-dimensional audit outputs and manifest status conventions.
- Trasti design-system documentation.
- Integration documentation for external orchestrators.

No app source files, test files, package manifests, or runtime stack configuration were found.

## External Pattern Research

GSD Core patterns adapted here:

- Durable planning artifacts on disk.
- Requirements with stable IDs.
- Roadmap phases mapped to requirements.
- Per-phase context, research, plan, summary, verification, and UAT artifacts.
- Specialist agents with fresh context and least-privilege permissions.

Superpowers patterns adapted here:

- Brainstorming/specification before coding.
- Human-readable plans before implementation.
- Short, verifiable tasks.
- TDD where practical after technical planning begins.
- Subagent-driven development and review gates.

## Product Adaptation

The requested system is broader than a coding framework. It needs market research, user research, legal/privacy/AI-risk triage, PRD, UX/design spec, backlog, implementation planning, execution, verification, audit, and release readiness.

Therefore this phase uses `.product/` rather than copying GSD `.planning/` directly.

## Unknowns

- Target implementation stack.
- Whether the MVP should be CLI-first, document-first, web app, or hybrid.
- Deployment model.
- Data persistence model.
- Human approval workflow owner model.
