# Design Spec

Status: Skeleton for phase `05-design-spec-prototype`
Date: 2026-06-19

## Purpose

Define the MVP user experience before implementation. Use this document to specify screens, flows, components, states, accessibility, and visible security/privacy warnings.

## Design System Context

The existing repo includes Trasti design-system docs in `docs/brand/`. If the MVP includes UI, use those tokens and rules unless a later decision explicitly changes design direction.

## Proposed MVP Screens

| Screen | Purpose | Status |
| --- | --- | --- |
| Initiatives Dashboard | View initiatives, phase status, risks, and blockers. | ASSUMPTION |
| Initiative Intake | Import or write raw product requirements. | ASSUMPTION |
| Phase Workspace | Review phase context, plan, outputs, and verification gates. | ASSUMPTION |
| Requirements Traceability | Map requirements to phases, tasks, tests, and verification. | ASSUMPTION |
| Risk & Compliance Review | Show legal/privacy/AI/security gates and statuses. | ASSUMPTION |
| Agent Task Monitor | Track agent assignments, permissions, and outputs. | ASSUMPTION |
| Release Gate | Show final readiness and blockers. | ASSUMPTION |

## Required States

- Empty.
- Loading.
- Error.
- Success.
- No permission.
- Needs human approval.
- Blocked by gate.

## Accessibility Basics

- Keyboard navigation for all controls.
- Visible labels, not placeholder-only fields.
- Clear focus styles.
- Status text not conveyed by color alone.
- Error messages tied to fields.
- Meaningful page headings and landmarks.

## Open Questions

- Is the MVP a CLI/document workflow, a web app, or both?
- Should the first prototype be static, interactive, or integrated with `.product/` files?
- Which users need approval screens in MVP?
