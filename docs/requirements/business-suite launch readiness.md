---
tags: [business-suite, launch, status]
updated: 2026-12-26
aliases: ["Wezut launch readiness"]
---
# Wezut launch readiness

← [Wezut hub](<business-suite hub.md>) · [Wezut roadmap](<business-suite roadmap.md>) · [Wezut change process](<business-suite change process.md>) · [Wezut change requests](<business-suite change requests.md>)

Launch acceptance map, based on the repository review of 2026-11-17 and aligned with the 2026-12-12 interview. Rows describe workstream evidence and remaining requirements; assigned tasks own execution status and claims. Current work (Obsidian reference) indexes those tasks. Editing this page does not reverify the code or runtime. The current cross-project decisions are in 00 System Architecture (Obsidian reference).

## Scope decided 2026-11-17 (H-LAUNCH-20261117)
- Moving data out of the old CRM and CocinaCostos is **not required** for launch. See [Wezut migration](<business-suite migration.md>).
- A general way to **import data** is wanted. It does not have to read those two applications.
- Interface and workflow changes are expected before launch; they are collected in [Wezut change requests](<business-suite change requests.md>).

## Proposed launch phases
These phases are an older proposal, not yet confirmed by Fabiel. Reconcile them with the now-confirmed full Cápsula launch scope, offline cash POS, staff/time and existing multiplatform requirements before assigning launch work. A smaller browser slice is not the complete Cápsula launch.

| Phase | Who uses it | Needs |
|---|---|---|
| A. Browser pilot | Fabiel's own team on the web app | LR-01 to LR-09 |
| B. Open browser launch | Other businesses sign up | Phase A plus LR-10 to LR-14 |
| C. Phone and desktop apps | Installed apps with real sign-in | Phase B plus LR-15 |

## Workstreams
Status values: Open, In progress, Blocked, Done. "Owner" says who can move it next.

| ID | Workstream | Status | Owner | Current state and next action |
|---|---|---|---|---|
| LR-01 | Hosted CI gates every merge | Blocked in recorded evidence | Fabiel / assigned task | A read-only 2026-12-12 check found the latest three runs dated 2026-11-28 did not start because of a billing lock. Verify current account state and obtain a successful hosted run; Fabiel handles billing if still needed. Infrastructure inventory (Obsidian reference) owns evidence |
| LR-02 | Dependency advisories | Done for high severity | Agent | Merged 2026-11-17 (`7e05f77`). `npm audit fix` cleared all high advisories (node-forge, Zod, glob). 8 moderate remain, all `minimatch` inside electron-builder and Expo build tooling, fixable only by a breaking upgrade. Type checks, 92 unit tests, web/API build and mobile export pass after the update. Next: revisit the moderate ones with the next Electron/Expo upgrade |
| LR-03 | Production hosting, domain and TLS | Open implementation; host direction confirmed | Assigned operations task; Fabiel owns accounts | Oracle Querétaro selected 2026-12-12; Macs are on-demand development. Verify installed resources, choose production app endpoints, and establish separate staging/production stacks. Infrastructure inventory (Obsidian reference) owns actual-state evidence |
| LR-04 | Monitoring and error reporting | Open | Agent after LR-03 | No error tracking, metrics, uptime check or alerting. Health endpoint only proves the process is alive |
| LR-05 | Backups and recovery | Open | Assigned operations task | Legacy review found manual same-host backups. Target: at most 15 minutes of lost synced data and about four hours to restore. Implement off-host base/WAL recovery and demonstrate a timed fresh-host restore. Hosting and recovery (Obsidian reference) owns the proposal |
| LR-06 | Email and account recovery | Open | Fabiel picks provider | No SMTP: no password reset, no email verification, invitations are hand-shared links. Needs a mail provider, sender domain and the reset/verify screens |
| LR-07 | Security review of the operations API (`/v2`) | In progress | Fabiel reviews; agent continues | First pass done on branch `note-020-operations-api-security` (NOTE-020 (Obsidian reference)): one high finding (team-member takeover by contact editors) and five smaller ones fixed with tests; seven items left open and listed in repository `docs/security-review-2026-11.md`. **Deployments must set `API_TRUSTED_PROXIES` and `SUITE_COOKIE_PATH`** for two of the fixes to take effect. Not a penetration test |
| LR-08 | Interface and workflow changes | Open, waiting for the list | Fabiel lists, agent builds | CR-001 in [Wezut change requests](<business-suite change requests.md>). Each item follows [Wezut change process](<business-suite change process.md>) |
| LR-09 | Data import | In progress | Fabiel tries it; agent follows up | Merged to `main` 2026-11-17, pull request 1 (NOTE-019 (Obsidian reference)): people, companies, pipeline projects and orders import from CSV with preview and templates. Imports never run automations, never record payments and never release an order. Open: opening balances (BS-DEC-012) and already-finished orders. Next: Fabiel tries it with a real export; run it against the Docker backend |
| LR-10 | Receipts and private files | Open | Agent after LR-03 | Receipt and attachment types exist; private storage, size/type limits, retention and download authorization need building against the chosen host |
| LR-11 | Legal and privacy | Open | Fabiel | Terms, privacy notice, data export and deletion requests, retention (BS-DEC-015). Agent can draft; Fabiel approves |
| LR-12 | Spanish and accessibility | Open | Agent | English default with Spanish toggle is decided (BS-DEC-024) but incomplete. No full keyboard, contrast and screen-reader pass yet |
| LR-13 | Subscriptions and billing | Open | Fabiel decides | Entitlements are configuration only and charge nobody. Decide whether launch needs paid plans |
| LR-14 | Release procedure | Open | Assigned operations task | New policy permits tested compatible releases automatically and requires explicit approval for destructive changes. Build staging, immutable promotion and verified recovery under Agent operations and releases (Obsidian reference) |
| LR-15 | Phone and desktop apps | Open, later phase | Agent | Both are demo or setup-only and still on the older `/v1` flows. Needs real sign-in, encrypted local storage, the operations screens, physical-device and Windows tests, signing and notarization, store listings |
| LR-16 | Product name | Done | Fabiel (BS-DEC-001) | Wezut confirmed 2026-12-26. NOTE-026 (Obsidian reference) tracks client and documentation changes. Domain activation stays under LR-03. |

## Code evidence recorded on 2026-11-17
- Sign-in tokens are verified and the API refuses to start with an over-privileged database login.
- Row-level tenant isolation, idempotent commands and an audit trail are in place and tested against real PostgreSQL.
- The browser app has invitations, roles, encrypted offline capture, CSV export and workspace backup/restore.
- Type checks and 92 unit tests pass locally (2026-11-17, Node 25.5 host; Node 22 is the supported version).

## Not checked in the 2026-11-17 review
Browser, real-PostgreSQL, Electron and device suites were not re-run that day; their last recorded results are in repository `docs/verification.md`.
