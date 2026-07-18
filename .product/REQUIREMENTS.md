# Requirements

Date: 2026-06-19
Status: Initial discovery baseline

Every requirement below has a stable ID. Do not renumber existing requirements; append new IDs instead.

## MVP

| ID | Requirement | Rationale | Evidence / Source | Verification |
| --- | --- | --- | --- | --- |
| REQ-001 | The system must maintain a durable product workspace in `.product/`. | Agents need memory outside chat context. | GSD-style planning artifacts; local docs already store outputs in `docs/`. | `.product/` exists and includes required root artifacts. |
| REQ-002 | The system must maintain durable agent instructions in `.agents/`. | Product workflow needs tool-agnostic roles beyond Claude-only `.claude/`. | Existing `.claude/agents/`; requested product-orchestrator model. | `.agents/AGENTS.md` and role files exist. |
| REQ-003 | The system must support product initiative intake from free text, file, or ticket-like input. | Product work starts from raw ideas or stakeholder requests. | ASSUMPTION: future users will bring mixed-format requirements. | Intake phase defines input format and output artifacts. |
| REQ-004 | The system must create and track a product initiative with scope, owner, status, risks, and next step. | Work needs a stable container before research or implementation. | Existing framework has state and run manifests. | `STATE.md` and future initiative records contain these fields. |
| REQ-005 | The system must keep requirements with stable IDs and scope buckets: MVP, later, out of scope. | Traceability depends on stable identifiers. | Requested explicitly; GSD requirement mapping pattern. | No duplicate IDs; roadmap maps phases to IDs. |
| REQ-006 | The system must map roadmap phases to requirement IDs. | Prevents phases from becoming untraceable activity. | GSD roadmap/requirements traceability pattern. | `ROADMAP.md` has requirement mappings for every phase. |
| REQ-007 | The system must produce market analysis with alternatives, target segments, risks, hypotheses, and sources. | Product decisions need market context. | Requested explicitly. | `MARKET.md` includes hypotheses and source fields. |
| REQ-008 | The system must produce user research with personas, JTBD, pains, outcomes, and use cases. | PRD and UX need user context. | Requested explicitly. | `USER-RESEARCH.md` contains user hypotheses and validation gaps. |
| REQ-009 | The system must produce legal triage for product workflow and generated artifacts. | Legal uncertainty can block product release. | Requested explicitly. | `LEGAL.md` uses PASS/WARNING/NEEDS_HUMAN_REVIEW/BLOCKED statuses. |
| REQ-010 | The system must produce privacy and GDPR/DPIA triage. | Product may process prompts, repo content, personal data, and logs. | Requested explicitly. | `PRIVACY-DPIA.md` documents data categories, roles, retention, and blockers. |
| REQ-011 | The system must classify AI-related risk and record human approval gates. | AI agents may influence planning, code, compliance triage, and release advice. | Requested explicitly. | `AI-RISK-ASSESSMENT.md` records AI risk classes and gates. |
| REQ-012 | The system must maintain a security model and security review checklist. | Agent access to repositories and prompts creates security risk. | Existing audit-security agent; requested explicitly. | `SECURITY.md` covers secrets, prompt injection, repo access, and release blockers. |
| REQ-013 | The system must generate a PRD with problem, scope, workflows, acceptance criteria, risks, and release gates. | PRD is the bridge between product discovery and delivery. | Requested explicitly. | `PRD.md` maps every MVP feature to `REQ-XXX`. |
| REQ-014 | The system must generate a design spec or prototype specification before UI implementation. | UI should be planned before code. | Existing UX agent and Trasti design-system docs. | `DESIGN-SPEC.md` defines screens, states, components, copy, and accessibility basics. |
| REQ-015 | The system must generate a backlog with epics, stories, acceptance criteria, priority, dependencies, risk, and requirement mapping. | Implementation planning needs story-level work. | Requested explicitly. | `BACKLOG.md` maps stories to `REQ-XXX`. |
| REQ-016 | The system must generate technical implementation plans before executor agents change code. | Prevents uncontrolled implementation. | Superpowers-style plan-first workflow; GSD plan artifacts. | Phase `08-technical-plan-mvp` exists before implementation. |
| REQ-017 | The system must allow executor agents to modify code only from approved plans. | Least privilege and scope control. | GSD agent permission model; requested explicitly. | `.agents/executor-agent.md` enforces approved-plan requirement. |
| REQ-018 | The system must support code review, security review, verification, and UAT before release. | Delivery needs independent gates. | Existing audit/review commands; requested explicitly. | `VERIFICATION.md`, `UAT.md`, and audit files contain PASS/FAIL/WARNING statuses. |
| REQ-019 | The system must keep an audit log of significant agent actions and decisions. | Traceability and accountability. | Existing manifest pattern; requested explicitly. | `.product/AUDIT-LOG.md` records action, actor, inputs, outputs, result. |
| REQ-020 | The system must maintain release readiness criteria and block release when critical gates fail. | Release should be evidence-based. | Existing `STATUS=BLOCKED_CRITICAL` convention; requested explicitly. | Release checklist is added in phase 10 and maps to verification results. |
| REQ-031 | The system must create a complete new-project package from an initial brief. | The primary use case is using this project to create other projects. | User clarification on 2026-06-19. | Given a brief, the system outputs product definition, requirements, roadmap, PRD skeleton, backlog skeleton, risk gates, and next-step plan. |
| REQ-032 | The system must distinguish project creation from project implementation. | New projects need definition, governance, and approval before code is generated. | User clarification on 2026-06-19; existing plan-first rules. | Project creation can finish with artifacts even when implementation is intentionally blocked. |
| REQ-034 | The system must provide an automated smoke test proving that a brief can generate a project package and starter software scaffold. | Monday test needs a repeatable command, not only documentation. | User request on 2026-06-19. | `npm test` passes, CLI generates all expected package files from `examples/briefs/project-brief.sample.md`, and generated scaffold tests pass. |
| REQ-035 | The system must select one project idea from a small set of unknown candidate ideas. | Monday board demo will present 3-4 ideas that are not known in advance. | User clarification on 2026-06-19. | `npm run smoke:monday -- --ideas <ideas-file> --out generated-projects` ranks ideas, writes `selected-brief.md`, and continues with package/scaffold generation. |
| REQ-036 | The system must generate blocking legal, privacy, security, AI-risk, technical-plan, and release gates for created projects. | Generated projects need governance before implementation or release. | Missing-gap implementation on 2026-06-19. | Generated packages include `APPROVAL-GATES.md` and `approval-gates.json` with blocking statuses. |
| REQ-037 | The system must provide a local UI for ranking ideas during demos. | Board demo should not require all work to happen in terminal. | Missing-gap implementation on 2026-06-19. | `npm run ui` starts a local UI with `/api/rank`. |
| REQ-038 | Generated scaffolds must expose a minimal runnable HTTP app. | A starter scaffold should prove software can run, not only create files. | Missing-gap implementation on 2026-06-19. | Generated scaffold exposes `/`, `/health`, and `/project` endpoints with tests. |
| REQ-039 | Generated packages must include an execution delivery model and core-agent start prompt covering identity preflight, atomic issue claiming, file-scope boundaries, branching, review gates, and handoff rules. | Created projects need a defined execution layer for agent-driven implementation, not only planning artifacts. | Trusted core-agent start prompt (simple-core delivery model) provided on 2026-07-18. | Generated packages include `DELIVERY-MODEL.md`, `CORE-AGENT-START-PROMPT.md`, and `HANDOFF_CURRENT.md`; tests assert claim protocol, self-approval ban, and file-scope rules. |
| REQ-040 | Generated packages must expose the delivery model in machine-readable form for external orchestrators. | Automated runtimes need claim protocol, branch templates, gates, and stop conditions without parsing prose. | Same source as REQ-039; existing `approval-gates.json` pattern. | Generated packages include `delivery-model.json` with `schema_version`, claim protocol, gates, rules, and stop conditions; tests parse and assert it. |

## Later

| ID | Requirement | Rationale | Verification |
| --- | --- | --- | --- |
| REQ-021 | Provide a UI dashboard for initiatives, phases, requirements, risks, agent tasks, audit, and release gates. | A dashboard improves repeated use. | Prototype route or app shell implemented after PRD/design/backlog approval. |
| REQ-022 | Integrate with issue trackers such as GitHub Issues, Jira, or Linear. | Real teams manage work in existing tools. | Import/export adapter exists with tests. |
| REQ-023 | Integrate with AI model providers and agent runtimes through configurable connectors. | The orchestrator should not be tied to one runtime. | Connector contracts and at least one implementation exist. |
| REQ-024 | Store initiatives and artifacts in a database with version history. | Multi-project usage needs querying and history. | Migration, repository layer, and audit tests exist. |
| REQ-025 | Support multi-user permissions and approval workflows. | Governance requires owners and approvers. | Role matrix, access checks, and approval logs exist. |
| REQ-026 | Provide exportable evidence packs for audits and release reviews. | Compliance and stakeholder review need packages. | Export command produces a complete artifact bundle. |
| REQ-033 | Generate starter repositories or scaffolded codebases for approved project packages. | After project creation, users may want a runnable repo scaffold. | Scaffold generation should wait until stack, PRD, backlog, and technical plan are approved. |

## Out Of Scope For MVP

| ID | Requirement | Reason |
| --- | --- | --- |
| REQ-027 | Fully autonomous legal approval. | Requires qualified human review. |
| REQ-028 | Fully autonomous production deployment. | Release needs explicit human approval. |
| REQ-029 | Replacing `.claude/` immediately. | Existing framework should remain usable during product discovery. |
| REQ-030 | Guaranteeing market validation without research sources. | Market validation must be evidenced. |

## Traceability Rule

Future phase plans must include a table:

| Phase | Plan | Task | Requirement IDs | Verification |
| --- | --- | --- | --- | --- |
| `NN-phase-name` | `NN-PLAN.md` | `TASK-XXX` | `REQ-XXX` | Test, review, UAT, or document check |
