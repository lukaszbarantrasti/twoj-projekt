# Monday Ideas Sample

## Damage Photo Intake

Problem: Claims teams receive vehicle damage photos without a consistent project brief, requirements, risks, or verification plan.
Cel: Create a small internal tool that turns a damage-reporting idea into an approved project package before implementation.
Uzytkownicy: Product owner, claims operations lead, engineering lead, security reviewer.
Zakres MVP: Intake form, generated requirements, PRD skeleton, backlog skeleton, risk triage, release-readiness checklist, and starter scaffold.
Ograniczenia: No production customer data in the Monday smoke test. No autonomous legal or privacy approval.

### Wymagania

- Import a short project brief from a Markdown file.
- Generate stable requirement IDs for the new project.
- Generate PRD, backlog, risks, and verification artifacts.
- Generate a minimal Node.js scaffold with a smoke test.
- Mark implementation as blocked until the technical plan is approved.

## Renewal Reminder Dashboard

Problem: Sales teams want better visibility into customers approaching renewal dates.
Cel: Prepare a project package for a dashboard that lists upcoming renewals.
Uzytkownicy: Sales manager, customer success, engineering lead.
Zakres MVP: CSV import, renewal list, basic filters, and reminder notes.
Ograniczenia: May use customer data later, but demo should use synthetic data only.

### Wymagania

- Import a CSV file.
- Show upcoming renewals.
- Add filters by month and owner.

## Agent Cost Monitor

Problem: Teams using AI agents do not know which projects consume the most model time and review effort.
Cel: Create a project package for a lightweight internal cost and audit dashboard.
Uzytkownicy: Engineering lead, finance owner, product owner.
Zakres MVP: Manual import of run logs, cost summary, project ranking, and audit notes.
Ograniczenia: No provider API integration in the Monday demo.

### Wymagania

- Import a small run log file.
- Summarize cost by project.
- Show audit notes and review status.

## Autonomous Claims Decision

Problem: Claim decisions take time and require many manual checks.
Cel: Automate claim approval decisions.
Uzytkownicy: Claims operations, legal reviewer, customers.
Zakres MVP: AI recommends whether a claim should be accepted or rejected.
Ograniczenia: Uses personal data and may affect customer outcomes.

### Wymagania

- Read claim documents.
- Recommend approval or rejection.
- Store decision rationale.
