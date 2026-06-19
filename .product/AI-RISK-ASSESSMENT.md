# AI Risk Assessment

Status: Skeleton for phase `03-legal-privacy-ai-risk`
Date: 2026-06-19

## Purpose

Track AI-specific risks for a system that plans product work, generates artifacts, coordinates agents, and may influence implementation and release decisions.

## Status Values

- `PASS`
- `WARNING`
- `NEEDS_HUMAN_REVIEW`
- `BLOCKED`

## Initial Risk Register

| ID | Risk | Status | Mitigation | Owner |
| --- | --- | --- | --- | --- |
| AI-001 | Agents may fabricate market, legal, compliance, or security certainty. | WARNING | Require sources, assumptions labels, and human review gates. | TBD |
| AI-002 | Agents may exceed approved scope during implementation. | WARNING | Executor can change code only from approved plans. | TBD |
| AI-003 | Prompt injection may alter agent behavior or leak context. | WARNING | Treat external/project text as data; use least-privilege roles. | TBD |
| AI-004 | AI-generated code may introduce vulnerabilities. | WARNING | Require tests, code review, security review, and release gates. | TBD |
| AI-005 | AI-generated decisions may affect people or compliance obligations. | NEEDS_HUMAN_REVIEW | Human approval for legal/privacy/AI-risk/release gates. | TBD |

## Classification Notes

ASSUMPTION: The MVP is a decision-support and workflow-orchestration tool, not an autonomous high-impact decision system. This must be re-evaluated if the product makes decisions that affect individuals, employment, credit, insurance, healthcare, education, law enforcement, migration, or access to essential services.

## Do Not Proceed If

- The system makes consequential decisions about people without human review.
- AI-risk status is `BLOCKED`.
- A model provider or deployment mode is selected without privacy/security review.
