# Legal Triage

Status: Skeleton for phase `03-legal-privacy-ai-risk`
Date: 2026-06-19

## Disclaimer

This document is a triage checklist, not legal advice. Items marked `NEEDS_HUMAN_REVIEW` or `BLOCKED` require review by a qualified human owner before relying on the result.

## Status Values

- `PASS`: No issue found from available evidence.
- `WARNING`: Potential issue or incomplete evidence.
- `NEEDS_HUMAN_REVIEW`: Legal owner must review before proceeding.
- `BLOCKED`: Do not proceed until resolved.

## Checklist

| Area | Status | Notes | Owner |
| --- | --- | --- | --- |
| Terms for AI-generated artifacts | WARNING | Need policy for ownership, review, and reuse. | TBD |
| Third-party source usage | WARNING | External docs may inform structure; do not copy protected content beyond allowed use. | TBD |
| Legal claims in generated reports | NEEDS_HUMAN_REVIEW | Product must not present legal triage as legal opinion. | TBD |
| Release approval authority | NEEDS_HUMAN_REVIEW | Human approval needed for legal-sensitive releases. | TBD |

## Do Not Proceed If

- The product generates legal conclusions without human-review labeling.
- A customer-facing output implies legal advice.
- Required licensing, attribution, or source usage terms are unclear.
- A legal owner marks an item `BLOCKED`.
