# Phase 00 Context

Date: 2026-06-19
Phase: `00-discovery`

## Goal

Scan the local project and create the durable product and agent working structure requested in the attached prompt.

## Inputs Read

- Attached prompt: `pasted-text.txt`
- `README.md`
- `CLAUDE.md`
- `docs/integration/interface.md`
- `docs/TROUBLESHOOTING.md`
- `docs/brand/GUIDELINES.md`
- `docs/architecture/ADR-TEMPLATE.md`
- `.claude/settings.json`
- `.claude/commands/*`
- `.claude/agents/*`
- External references:
  - https://docs.opengsd.net/core/concepts/workflow
  - https://docs.opengsd.net/core/concepts/planning-artifacts
  - https://docs.opengsd.net/core/concepts/agents
  - https://raw.githubusercontent.com/obra/superpowers/main/README.md

## Current Repo Findings

- The repository is a Claude Code multi-agent framework.
- It defines commands such as `/start`, `/full-cycle`, `/fix`, `/audit`, `/review`, `/deploy`, `/rollback`, `/onboard`, and `/changelog`.
- It defines agents such as architect, developer, developer-ui, tester, security/performance/compliance/quality/UX auditors, devops, integrator, and UX.
- It includes Trasti design-system docs and UI tokens.
- It includes integration docs and an ADR template.
- It does not currently include application source code, tests, or package/runtime configuration.

## Decisions For This Phase

- Create `.product/` for product memory and governance.
- Create `.agents/` for product-orchestrator agent instructions.
- Do not modify functional application code.
- Do not replace `.claude/`; preserve it as current runtime-specific framework.
- Mark unevidenced product/market/compliance claims as assumptions.
