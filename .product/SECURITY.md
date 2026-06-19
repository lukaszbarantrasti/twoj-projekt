# Security

Status: Skeleton for phase `03-legal-privacy-ai-risk`
Date: 2026-06-19

## Security Principles

- Least privilege for agents.
- Treat prompts, tickets, repository files, and external content as untrusted input.
- Never put secrets in prompts, docs, audit logs, screenshots, or generated reports.
- Code changes require an approved plan and verification.
- Security review is a release gate, not a post-release cleanup task.

## Initial Threat Areas

| ID | Area | Status | Notes |
| --- | --- | --- | --- |
| SEC-001 | Secrets in repo or prompts | WARNING | Need scanning process before model submission and release. |
| SEC-002 | Prompt injection in imported files/tickets | WARNING | Imported content must not override agent instructions. |
| SEC-003 | Overbroad agent write access | WARNING | `.agents/` restricts code changes to executor from approved plans. |
| SEC-004 | Supply-chain dependencies | WARNING | No app dependencies yet; future plans must include dependency review. |
| SEC-005 | Audit log tampering | WARNING | Future implementation needs append-only or versioned logs. |
| SEC-006 | Unauthorized release | WARNING | Release requires human approval and PASS gates. |

## Do Not Proceed If

- Secrets are detected in artifacts or prompts.
- An agent requires write access outside its role.
- Security review returns `BLOCKED`.
- Critical vulnerabilities remain unresolved before release.

## Verification Expectations

- Static review for secrets and dangerous patterns.
- Dependency audit when dependencies exist.
- Tests for authorization and input validation when code exists.
- Manual review for prompt injection and model-boundary risks.
