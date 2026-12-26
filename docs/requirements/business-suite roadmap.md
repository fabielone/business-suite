---
updated: 2026-12-26
kind: roadmap
lifecycle: current
project: "business-suite"
aliases: ["Wezut roadmap"]
---
# Wezut roadmap

← [Wezut hub](<business-suite hub.md>) · Current work (Obsidian reference) · TODO Queue (Obsidian reference)

Full Wezut scope remains: commercial/CRM, quotes/orders, work/resources, money, food operations, staff/time, browser/mobile/desktop and offline behavior. Cápsula's full Colima food/POS launch and the separate Zalatitán referral pilot are confirmed. Standalone CRM and CocinaCostos are retired; their useful capabilities belong here.

## Current evidence and assignments

[Wezut launch readiness](<business-suite launch readiness.md>) separates dated code evidence from remaining launch requirements. Infrastructure inventory (Obsidian reference) owns deployment facts. Current work (Obsidian reference) links the existing NOTE-013 through NOTE-020 work and CAPSULA-001; task records own state and claims. This roadmap does not restart or reassign them.

## Proposed delivery sequence

| Outcome | Owning plan / dependencies |
|---|---|
| Verify installation, CI and authoritative source layout | TODO Queue (Obsidian reference) Q01–Q02 |
| Local database/fixtures, shared workforce/tenant/channel boundaries | Q03–Q04; real PostgreSQL, denied access and reset safety |
| Staging, constrained operations, queues, recovery and production promotion | Q05–Q07; hosted checks and demonstrated restore |
| Complete sales and food/POS workflows, offline cash correctness and channel adapters | Q08–Q10; full Cápsula acceptance, not only a demo slice |
| Worker-money and resource depth | Receipts/mixed funding, partial reimbursements and collections; jobs/assignments, timers, trips, vehicles/equipment and corrections |
| Acquisition/outreach and industry variation | [Wezut acquisition and outreach](<business-suite acquisition and outreach.md>); quotes/site visits, recurring work, materials and [Wezut food operations](<business-suite food operations.md>) |
| Provider connectors and general import | Accounting/payroll/fiscal/payment contracts; explicit authority and reconciliation; legacy-app import is not required |
| Measured launch and growth | Q11; client/device checks, cost/resource measurements, privacy and honest release evidence |

## Decisions and progress

[Wezut open decisions](<business-suite open decisions.md>) owns unresolved product choices; 00 System Architecture (Obsidian reference) owns shared-platform decisions. [Wezut change requests](<business-suite change requests.md>) owns proposed UI/workflow changes. Use Working together (Obsidian reference) and the Wezut-specific [Wezut change process](<business-suite change process.md>). Current outcomes go to Progress (Obsidian reference); completed implementation evidence is archived. No old task's historical claim is a new deployment authorization.
