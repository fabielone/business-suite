---
tags: [business-suite, decisions, discovery]
updated: 2026-12-30
aliases: ["Wezut open decisions"]
---
# Wezut open decisions

← [Wezut hub](<business-suite hub.md>) · [Wezut requirements](<business-suite requirements.md>) · [Wezut architecture](<business-suite architecture.md>)

**This is the decision queue, not an instruction to stop independent authorized work.** Do not invent answers or ask again for choices already confirmed. Each item needs a dated human answer or a clearly bounded engineering default. Current implementation defaults do not close these questions.

| ID | Decision and status | What depends on it | Safe current position |
|---|---|---|---|
| BS-DEC-001 | Resolved 2026-12-26 · Fabiel chose **Wezut** as the product name (CR-005). | Use Wezut across clients and documentation. The first planned market is Mexico. Domain activation and release dates remain separate. | Preserve the domain-independent backend decision (CR-004) in [Wezut security privacy and operations](<business-suite security privacy and operations.md>). |
| BS-DEC-002 | Resolved policy 2026-10-24: AGPL-3.0-only for original project work; public source; sole official maintainer welcomes contributions | License installation/publication evidence under NOTE-011; compatible dependencies and future binaries still need review | Preserve attribution; compliant independent commercial forks allowed; contributors retain their rights; see [Wezut open source and contributions](<business-suite open source and contributions.md>) |
| BS-DEC-003 | Pilot resolved 2026-12-12: Wezut with Cápsula in Colima; Zalatitán is a separate Jalisco pilot. Exact operating-day walkthrough remains open | Full food/POS/staff launch scope and lead → quote → paid-order flow | 00 System Architecture (Obsidian reference) owns confirmed scope; detailed walkthrough does not cancel other Wezut modules |
| BS-DEC-004 | Quote acceptance: manager-recorded shared/PDF acceptance, customer web acceptance, or both | Evidence, portal, approval signatures | No fabricated acceptance; quote implementation deferred |
| BS-DEC-005 | Resolved 2026-11-03 (H-CRM-20261103): Project = the sales deal (no container above it); a Project leads to Orders; Orders hold Jobs; Jobs hold Tasks | Navigation, grouping, job closure semantics | See [Wezut CRM workflow and terminology](<business-suite CRM workflow and terminology.md>); NOTE-013 `deals` = Project, NOTE-013 `projects` = Order |
| BS-DEC-006 | Recurrence: automatic generation versus manual creation/copy | Contracts, scheduler, pause/cancel rules | Do not generate future jobs automatically |
| BS-DEC-007 | Scheduling conflicts: warn/override, block, or no warning | Resource reservation and dispatch | Record assignments; do not claim conflict prevention |
| BS-DEC-008 | Materials: purchase/use costing, stock balances, reservations | Inventory schema, commitments and shortage UI | Record cost only where supported; never claim stock availability |
| BS-DEC-009 | Treatment of submitted/rejected expenses in job cost reports | Management margin and committed/actual figures | Show status categories separately; no single unlabeled total |
| BS-DEC-010 | Self-approval and separation of expense review/reimbursement/payment authority | Roles and single-owner operations | E1 blocks self-approval; this is a conservative default, not human policy |
| BS-DEC-011 | Mixed funding, company advances and unused cash returns | Claim amounts and cash custody | Do not infer a full reimbursement from an uncertain funding split |
| BS-DEC-012 | What creates customer, supplier, worker and advance balances | Billing/claims and opening balances | Preserve separate event types; no sales-minus-all-payments shortcut |
| BS-DEC-013 | Exact individual role/grant templates and who grants them | Invitations, field visibility, revocation | E1 synthetic manager/worker test grants only |
| BS-DEC-014 | Who records cash, confirms transfers and records reimbursements | Posting and reconciliation controls | Expense submission/review grants do not confer payment authority |
| BS-DEC-015 | Privacy, employee/driver visibility, location/time consent and retention | Uploads, tracking, exports, deletion | Minimum necessary data; no continuous GPS or legal retention invented |
| BS-DEC-016 | Partly resolved 2026-11-03: Project (deal) and Order are separate records; an Order is created by an explicit action from the accepted quote; an Order may exist without a Deal. Agreed-price amendments remain open | Commercial model and billed amounts | No automatic won-to-order creation; no compulsory invoice per job; see [Wezut CRM workflow and terminology](<business-suite CRM workflow and terminology.md>) |
| BS-DEC-017 | Time approval, timer overlap and corrections | Labor costing and payroll export | Timer/manual capture required; policies pending |
| BS-DEC-018 | Labor rate basis, overhead allocation and costing recognition | Estimates, actual cost, margin labels | Label basis; no automatic repricing or statutory-profit claim |
| BS-DEC-019 | Businesses, legal entities and resources shared across them | Access, intercompany records, consolidation | Explicit scope; no cross-business sharing by default |
| BS-DEC-020 | Offline need resolved; each device completing cash sales and syncing later confirmed 2026-12-12. Remaining policy details stay open | Offline access duration, prefetch, stock/authority conflicts and device recovery | Backend modules and channels (Obsidian reference) owns POS invariants; the old two-command demo does not limit the requirement |
| BS-DEC-021 | Partly resolved 2026-11-17 (H-LAUNCH-20261117): importing from the old CRM and CocinaCostos is not required; a general file import is wanted. Opening-balance rules remain open | Import formats, opening balances | Build the general import (LR-09); old apps stay untouched; see [Wezut migration](<business-suite migration.md>) |
| BS-DEC-022 | Accountant, payroll/fiscal/payment providers and authoritative books | Connectors and legal mappings | No provider selected or live connector claimed |
| BS-DEC-023 | Partly resolved 2026-12-12: Oracle, on-demand Macs, separate environments, 15-minute synced-data loss/four-hour restore targets; compatible automatic releases and explicit destructive approval | Installed configuration, actual resource limits, operations implementation and demonstrated recovery remain open | 00 System Architecture (Obsidian reference) owns decisions; Infrastructure inventory (Obsidian reference) owns actual-state evidence; targets are not achieved guarantees |
| BS-DEC-024 | Partly resolved 2026-11-03: English UI by default with a Spanish toggle. Locale formats and currencies beyond MXN remain open | Copy, timestamps, number input | E1 MXN; English/Spanish UI strings |
| BS-DEC-025 | Resolved 2026-10-24: Windows and macOS desktop apps now | Current desktop delivery under NOTE-009 | Human selected both; Linux not added; release details move to BS-DEC-029/030/031 |
| BS-DEC-026 | Offline access after token expiry, logout, revocation or device loss | Cache lock, queue retention, shared-device behavior and authentication recovery | Fictional demo only until live auth/storage privacy is designed and tested |
| BS-DEC-027 | Local storage retention, capacity, recovery and encryption policy | Cached records, receipt blobs, backups and unsynced loss risk | No promise that browser eviction/reinstall/device loss preserves unsynced work |
| BS-DEC-028 | Full offline workflow and conflict resolution policy | Receipt/time/trip/assignment/money workflows beyond initial allowlist | Preserve requirements; no automatic financial merge or silent server-version rebase |
| BS-DEC-029 | Desktop minimum OS versions and processor architectures | Windows/macOS compatibility and test matrix | Packaging targets are bounded evidence, not support promises |
| BS-DEC-030 | Desktop distribution, signing/notarization and update policy | Installer format, credentials, release channel and rollback | Local packages only unless separately authorized; no automatic updater or signing claim |
| BS-DEC-031 | Desktop profile, installation/removal and local-data recovery policy | Branding changes, updates, uninstall, retention and shared devices | No app-controlled silent deletion of unsynced work; exact paths/behavior require verification |
| BS-DEC-032 | Resolved 2026-11-03: a manager can complete other people's tasks, as can the assignee and their team lead | Task permissions, audit | Record who completed each task |
| BS-DEC-033 | Resolved 2026-11-03: a manager can release an Order into production without a deposit and must give a reason | Release grant, activity history | Record actor, basis and reason; release never implies payment |
| BS-DEC-034 | Resolved 2026-11-03: an Order split between team members shows one "Order / Job" card per piece; a shared marker shows the pieces belong to the same Order; each team member sees only their pieces; an unsplit Order is one card | Worker screens, Job records | Jobs are real records assigned to members |
| BS-DEC-035 | 2026-12-29 The owner requested implementation of an AI-native Wezut first release, emphasizing staff permissions and workflows around Orders across business types. | [business-suite modules and workflows](<business-suite modules and workflows.md>) | NOTE-027 proposes an initial implementation. Open policy decisions, launch checks and merge ownership remain. |
| BS-DEC-036 | 2026-12-30 Fabiel confirmed separate client repositories and one authoritative platform in backend. Keep existing app identifiers and business isolation. Serve Wezut and other approved channels via scoped APIs. Publish both changes for review and deploy the backend and browser to Oracle staging for testing. Production remains separate. | [business-suite architecture](<business-suite architecture.md>) · NOTE-028 Shared platform repository (Obsidian reference) |

## Confirmed delivery correction
On 2026-10-23 the human required offline-first operation and native multiplatform apps. BS-PROD-003/010 now state the current requirement. BS-DEC-020 retains its ID for unresolved policy detail; whether offline is needed is no longer unanswered. Historical reports and the interview snapshot remain unchanged as dated evidence.

On 2026-10-24 the human answered BS-DEC-025: include Windows and macOS now. The current platform question is resolved; only the release/support details above remain open. See [Wezut desktop applications](<business-suite desktop applications.md>).

## Licensing resolution — NOTE-011, 2026-10-24
The human explicitly requests public source, credit, official-project control, forks and pull requests, and identifies themselves as the sole owner and current maintainer. Within that authorization, AGPL-3.0-only is the selected strong-copyleft policy for original project work. The exact license choice is no longer unanswered; repository installation and public visibility remain verification steps in NOTE-011 License and publicly release Business Suite (Obsidian reference). Official merge/release authority does not confer control over compliant independent forks. Contributor ownership, third-party terms and future distribution checks are defined in [Wezut open source and contributions](<business-suite open source and contributions.md>).

## Preserve these interpretations
The earlier physical-work/job/trip/expense clarification remains part of full Wezut scope. The 2026-12-12 interview explicitly chooses Cápsula's complete food/POS operation for launch and a separate Zalatitán referral pilot. Preserve the broader modules while defining those walkthroughs. The planning assumption of 1–10 businesses, up to 50 staff and about 100 orders/day is not measured capacity.

Both expense review and privileged direct posting were selected. The missing-receipt exception still requires manager review. Direct posting does not imply self-approval or payment authority. The current missing-receipt-only implementation cannot demonstrate the complete receipt-present/direct-posting policy.

## Recording a resolution
Use: decision ID; date; human wording or source; selected policy; affected requirement IDs; data/API/UI/test consequences; migration effect; implementation evidence link. Keep rejected options only where they explain a consequential tradeoff. A later technical implementation report records what was built, not a new human answer.

## Current execution

Current work (Obsidian reference) lists existing claims and unresolved work, including NOTE-018/020. TODO Queue (Obsidian reference) contains proposed shared-backend packages; neither list authorizes a new implementation. Only unresolved choices that affect an assigned feature need to block that feature. Historical foundation, license and deployment reports are optional evidence, not an onboarding chain.

## CRM workflow and terminology resolution — 2026-11-03
The human defined the shared CRM/ERP vocabulary and the Insignia workflow in a planning conversation (H-CRM-20261103) and stated that the decisions in that conversation control. A second round of answers the same day replaced the first round where they differ. Result: BS-DEC-005, 032 and 033 resolved; BS-DEC-016, 024 and 034 partly resolved. Confirmed points: a Project is the sales deal (no container above it) and a Person or Company can have many; Project and Order are separate; Order / Job cards form the production timeline; production sees work only once an Order exists and never sees prices; the assignee, team lead or a manager can complete a task; the deposit normally releases an Order into production and a manager can release without one by giving a reason; one Project can lead to several Orders; each team member sees only work assigned to them, and the manager assigns members and sets assignment automations; English UI with a Spanish toggle; "qualified" on a Person means decision maker; automations use When/then and When/wait/then. Full record: [Wezut CRM workflow and terminology](<business-suite CRM workflow and terminology.md>).
