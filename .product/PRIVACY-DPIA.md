# Privacy / DPIA Triage

Status: Skeleton for phase `03-legal-privacy-ai-risk`
Date: 2026-06-19

## Disclaimer

This document is a privacy and DPIA triage checklist, not a final DPIA or legal opinion.

## Status Values

- `PASS`
- `WARNING`
- `NEEDS_HUMAN_REVIEW`
- `BLOCKED`

## Data Categories To Assess

| Data Category | Status | Notes |
| --- | --- | --- |
| User prompts and product descriptions | WARNING | May include business-sensitive or personal data. |
| Repository content | WARNING | May include secrets, personal data, customer data, or proprietary code. |
| Agent logs and audit logs | WARNING | Need retention and minimization rules. |
| Generated PRDs/backlogs/reviews | WARNING | May contain sensitive context from inputs. |

## GDPR / RODO Questions

- Who is controller and processor for each deployment model?
- What personal data is processed?
- What is the legal basis?
- What is the retention period for prompts, artifacts, and logs?
- Can users delete or export their data?
- Are subprocessors or model providers involved?
- Are cross-border transfers present?
- Are secrets or credentials excluded from prompts and logs?

## Do Not Proceed If

- Personal data is processed without a defined role, purpose, lawful basis, and retention rule.
- Prompt or audit logs store secrets or unnecessary personal data.
- A DPIA trigger is identified and no human privacy review is completed.
