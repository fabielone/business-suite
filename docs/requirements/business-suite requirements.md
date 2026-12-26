---
tags: [business-suite, requirements, product]
updated: 2026-12-26
aliases: ["Wezut requirements"]
---
# Wezut requirements

← [Wezut hub](<business-suite hub.md>) · [Wezut open decisions](<business-suite open decisions.md>) · [Wezut sources and agent handoff](<business-suite sources and agent handoff.md>)

## Product name

**Confirmed (CR-005).** The product is **Wezut** across the browser, desktop and mobile apps, demos and documentation. Existing identifiers remain stable so the rename preserves access to installed profiles, pending work and backups. See [Wezut screens and flows](<business-suite screens and flows.md>).

## Market domains

**Confirmed (CR-004).** One Wezut backend must support multiple independently named web domains. Adding or replacing a staff domain must require only configuration and routing changes. See [Wezut open decisions](<business-suite open decisions.md>) (BS-DEC-001) and [Wezut security privacy and operations](<business-suite security privacy and operations.md>).

## Status and provenance vocabulary
**Confirmed** means the current human request or interview explicitly supports the requirement. **Proposed** means a recommended design, not a user-selected policy. **Engineering default** means the bounded initial contract needs a choice to implement safely; it must not settle a wider open question. **Unanswered** means no answer should be inferred. **Deferred implementation** means the requirement remains in the product scope.

Sources: `H-LIC-20261024` authorizes public source, attribution, official-project control and contributions under NOTE-011; `H-DESK-20261024` confirms Windows/macOS desktop now in NOTE-009; `H-OFF-20261023` is the later offline-first/native-app requirement recorded in NOTE-008; `H-PRIOR` is earlier direct human direction from this conversation; `H-20261023` is the earlier NOTE-007 human authorization; `I1` is the canonical discovery record; `I2` is its repository snapshot; `E1` is the initial implementation contract; `R1` is supporting architecture research. Exact links and precedence are in [Wezut sources and agent handoff](<business-suite sources and agent handoff.md>). IDs below remain stable if wording evolves; retain superseded text in a dated decision rather than recycling an ID.

## Confirmed product requirements
| ID | Requirement | Evidence | Specification owner |
|---|---|---|---|
| BS-PROD-001 | Build one custom open-source modular business application | I1 `confirmed.product_direction`, `product_structure_decision` | [Wezut architecture](<business-suite architecture.md>) |
| BS-PROD-002 | Businesses enable needed modules; users see permitted screens and features within one app | I1 `confirmed.packaging`, `access_requirement` | [Wezut permissions](<business-suite permissions.md>) |
| BS-PROD-003 | Deliver Android/iOS and Windows/macOS applications alongside browser access; app delivery is part of current scope, not conditional on web-first completion | H-OFF-20261023 supersedes I1 sequencing; H-DESK-20261024 explicitly confirms both desktop platforms now | [Wezut offline and multiplatform](<business-suite offline and multiplatform.md>) |
| BS-PROD-004 | Current operation need not use sales; CRM must be optional | I1 `current_sales_requirement` | [Wezut modules and workflows](<business-suite modules and workflows.md>) |
| BS-PROD-005 | Eventually replace CRM and CocinaCostos and cover additional operations | H-20261023 / NOTE-007 authorization | [Wezut migration](<business-suite migration.md>) |
| BS-PROD-006 | Preserve all listed important areas; do not repeatedly ask the user to reduce them to three priorities | I1 `initial_scope`, `prioritization` | [Wezut roadmap](<business-suite roadmap.md>) |
| BS-PROD-007 | Limit finances to the business; household accounting is excluded | I1 `financial_separation`, `money.household_scope` | [Wezut money and reimbursements](<business-suite money and reimbursements.md>) |
| BS-PROD-008 | Serve small operators in Mexico first, then support international expansion | H-PRIOR; exact locales/currencies and legal adapters unresolved | [Wezut architecture](<business-suite architecture.md>) |
| BS-PROD-009 | Preserve a growth path toward larger businesses without forcing small operators into complex workflows | H-PRIOR; readiness criteria must be tested, not assumed | [Wezut roadmap](<business-suite roadmap.md>) |
| BS-PROD-010 | Make the application offline first because reliable connectivity cannot be assumed | H-OFF-20261023; full scope required, delivered in tested slices | [Wezut offline and multiplatform](<business-suite offline and multiplatform.md>) |
| BS-PROD-011 | Include Windows and macOS desktop applications now | H-DESK-20261024; platform inclusion resolved, release support/signing details pending | [Wezut desktop applications](<business-suite desktop applications.md>) |

**Licensing supersession — NOTE-011, 2026-10-24:** the human explicitly authorizes public source with attribution, independent forks and pull requests while retaining control of official merges/releases. AGPL-3.0-only is selected for original project work; copyright notice: 2026 Fabiel (@fabielone). Repository installation and public-visibility verification are tracked in NOTE-011. Contributors retain their own rights and contribute under the same license; third-party terms remain intact. See [Wezut open source and contributions](<business-suite open source and contributions.md>). See [Wezut open decisions](<business-suite open decisions.md>) for the name, pilot and language decisions and remaining market questions. Earlier six-person food examples are architecture fixtures, not evidence that the current five-person test group has a settled food workflow.

## Confirmed operational requirements
| ID | Requirement | Evidence |
|---|---|---|
| BS-WORK-001 | Track jobs, worker assignments and amounts due | I1 `initial_scope` |
| BS-WORK-002 | Authorized workers can close jobs directly | I1 `workflow.completion_authority` |
| BS-WORK-003 | Support both start/stop timers and manual time entry | I1 `workflow.time_capture` |
| BS-WORK-004 | Track trips with driver, vehicle, origin/destination, distance, fuel and toll expenses | I1 `workflow.trip_tracking` |
| BS-WORK-005 | Design for physical work and installation businesses and preserve food/restaurant variation | I1 `pilot_evidence`, H-PRIOR; exact initial pilot unresolved |
| BS-WORK-006 | Support worker/resource allocation and man-hours | H-PRIOR; exact resource conflicts, rate and approval policies unresolved |
| BS-SALES-001 | Provide a light CRM sales pipeline as an optional operational capability | H-PRIOR; I1 confirms current operation need not activate sales |
| BS-SALES-002 | Support quotations and site visits | H-PRIOR; acceptance channel, revision policy and scheduling details unresolved |
| BS-INTEGRATION-001 | Support future professional payroll, tax/fiscal and bookkeeping integrations | H-PRIOR; providers, posting authority and regulated behavior unresolved |
| BS-ACCESS-001 | User privileges control access to modules, screens and features including expense receipts and trips | I1 `access_requirement` |
| BS-MONEY-001 | Track receipts, expenses, income and amounts owed | I1 `initial_scope` |
| BS-MONEY-002 | Record who paid; exclude personal portions of mixed purchases from business finances | I1 `financial_separation` |
| BS-MONEY-003 | Ordinary submissions receive manager review; authorized users may post directly | I1 `workflow.expense_approval`, `round_two_interpretation` |
| BS-MONEY-004 | Missing receipts require a reason and manager approval, including for normally direct-posting users | I1 `money.missing_receipts`, `round_three_interpretation` |
| BS-MONEY-005 | Support expenses paid personally and later reimbursed | I1 `workflow.expense_funding` |
| BS-MONEY-006 | Select several expenses for one reimbursement payment; allow partial reimbursement and show remaining due | I1 `money.reimbursements` |
| BS-MONEY-007 | Use estimated costs to inform quotations but preserve the agreed selling price independently of actual costs | I1 `money.selling_price`, `round_three_interpretation` |
| BS-MONEY-008 | Support customer deposits, partial payments and remaining balances | I1 `money.customer_payments` |
| BS-MONEY-009 | Direct expense posting does not itself grant reimbursement approval or actual payment authority | I1 `round_two_interpretation.authority_limit` |

Confirmation does not imply full implementation. Timer, trips, real receipt uploads, direct-posting paths and actual reimbursements remain required later capabilities; their absence from E1 is explicitly recorded in [Wezut roadmap](<business-suite roadmap.md>).

## Proposed design requirements
| ID | Proposal | Basis and decision boundary |
|---|---|---|
| BS-DES-001 | Separate commercial agreement, work execution, obligations and cash/allocations | R1; avoids one universal job/sale/payment record |
| BS-DES-002 | Backend checks membership, enabled module, action, record scope and sensitive fields | E1/R1 implementation design for BS-ACCESS-001; exact grants pending |
| BS-DES-003 | Preserve revisions, actor/time/reason and source links for consequential changes | E1/R1; correction/retention policy still needs decisions |
| BS-DES-004 | One internal command implementation and local transaction for each consequential action | R1/E1; SQL constraints reinforce rules |
| BS-DES-005 | Use adapters and one external statutory authority rather than build an initial statutory engine | Proposed architecture for confirmed BS-INTEGRATION-001; providers and authority details pending |
| BS-DES-006 | Business packs configure trusted modules; no arbitrary tenant code | R1; not a prerequisite for the first slice |
| BS-DES-007 | Task views hide optional complexity without removing correct financial records | R1; names/navigation require usability verification |
| BS-DES-008 | Default one business/entity/site while retaining explicit ownership for growth | R1; shared-resource/multi-entity policies pending |

## Offline and native requirement supersession
H-OFF-20261023 changes delivery architecture, not the business/finance requirements above. Earlier web-first/native-later wording and an unanswered offline need are historical. Windows and macOS desktop applications were explicitly added for current delivery on 2026-10-24, alongside Android/iOS/browser. Desktop is no longer an unanswered priority; OS versions, architectures and release policy remain open. Full required workflows—including receipt capture, time, trips, assignments and money—need deliberate offline behavior; queuing two initial commands does not fulfill all of them.

The following are derived design requirements for the confirmed direction, not additional verbatim user policies:

| ID | Derived requirement | Boundary |
|---|---|---|
| BS-OFF-001 | Durably save supported work locally before network submission | Failed local storage is not successful save |
| BS-OFF-002 | Preserve identity/business/environment scope and stable command keys through retries/restart | Never replay under a different user or silently regenerate an uncertain command |
| BS-OFF-003 | Show cached, pending, synchronized, conflict and denial outcomes distinctly | Synchronized expense can still await approval; no payment implied |
| BS-OFF-004 | Revalidate current server authorization and expected versions at synchronization | Cached grants cannot authorize a server mutation |
| BS-OFF-005 | Preserve pending work across supported client/schema updates with explicit recovery | No automatic financial merge or queue deletion |
| BS-OFF-006 | Keep protected local data and credentials isolated with explicit retention/lock policy | Live auth/privacy implementation remains incomplete |
| BS-OFF-007 | Share command semantics across browser/mobile/desktop while using appropriate local storage | Browser IndexedDB/shell cache; mobile Expo SQLite; desktop Electron persistent profile/IndexedDB; shared engine |
| BS-OFF-008 | Test connectivity loss, restart, lost acknowledgements, conflicts and revocation per client | Source/build success does not certify a physical device or all offline workflows |

The exact current allowlist and state contract are in [Wezut offline and multiplatform](<business-suite offline and multiplatform.md>). NOTE-008 queues missing-receipt expense submission and job closure; job creation and expense review remain online initially. This is an engineering slice, not a reduction of BS-PROD-010.

## Initial engineering defaults
`E1` currently specifies React/Vite, Fastify/TypeScript, PostgreSQL migration files and integer MXN centavos for settled money. It supports a small job and missing-receipt expense review flow. Self-approval is blocked conservatively. No real receipt upload, actual reimbursement payment, full CRM/Resources, time/trips or production sign-in experience is promised by that slice. These are implementation limits, not changes to BS-WORK/BS-MONEY requirements.

## Outcomes to measure
Measure owner/worker task completion without assistance, duplicate entry, unresolved expense review, unexplained amounts due, partial reimbursement correctness, and time to identify a job's next action. Define actual events and baselines in [Wezut quality and verification](<business-suite quality and verification.md>). No fabricated time-saved percentage, scale promise or delivery estimate is approved.

## Change procedure
The full step-by-step path for any change is [Wezut change process](<business-suite change process.md>) (adopted 2026-11-17). In short: record a later human answer under its decision ID, date and provenance; update the related requirement and dependent specifications. Preserve historical sources. A research suggestion, implementer's shortcut or demo behavior cannot silently change a confirmed requirement.

## Desktop derived delivery requirements
BS-PROD-011 confirms the platforms; the following are engineering requirements for that delivery, not claims of implementation:

| ID | Requirement | Evidence boundary |
|---|---|---|
| BS-DESKTOP-001 | Bundle the desktop UI so the shell starts without a development web server | Prepared work/sync still follows the offline contract |
| BS-DESKTOP-002 | Preserve pending intent and confirmed snapshots in an application-controlled profile across ordinary restart/update | Actual persistence must be tested on each supported platform |
| BS-DESKTOP-003 | Isolate renderer privileges and expose only a validated narrow API bridge | Backend still enforces business authority |
| BS-DESKTOP-004 | Keep live/setup mode separate from explicit fictional demo with no fallback | Real desktop authentication/privacy remains incomplete |
| BS-DESKTOP-005 | Do not silently delete unsynced work during app-controlled update/uninstall/reset flows | Detailed installation/retention/recovery policy pending |
| BS-DESKTOP-006 | Report package, runtime, signing/notarization and update evidence separately | A built target is not a verified release |

[Wezut desktop applications](<business-suite desktop applications.md>) owns platform lifecycle and verification details. No existing financial or offline requirement is removed by adding desktop clients.

## Human scope expansion — 2026-10-30, NOTE-013
The human now explicitly includes household expense sharing, expected/actual contributions and chores with CRM disabled. This supersedes BS-PROD-007's previous household exclusion for household workspaces; business workspaces continue excluding personal portions. At least three configurable scenarios are required: Insignia signage/medium-company CRM, household (with food-business history and an optional food template), and online referrals/recruiter tracking with reusable information and email composition. Templates, modules, role permissions and subscription entitlements are distinct configuration concerns. Preserve records across settings and plan changes. NOTE-013 Configurable CRM money household and referrals (Obsidian reference) owns implementation and evidence.
