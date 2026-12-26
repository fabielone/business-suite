---
updated: 2026-12-26
kind: project
lifecycle: current
aliases: ["Wezut", "Wezut hub", "Business Suite", "Zut CRM"]
---
# Wezut

← Start here (Obsidian reference) · Projects (Obsidian reference) · Current work (Obsidian reference)

One modular business-management app, with permissions appropriate to each business and person. Merchant websites and marketplaces are sales channels. The product name is confirmed. Domain activation is separate. See [Wezut open decisions](<business-suite open decisions.md>) (BS-DEC-001).

## What we are building

Wezut includes optional CRM, quotes/orders, work/resources, money and staff/time, with browser/mobile/desktop and offline requirements. Initial adopters: Cápsula's complete food/POS operation in Colima, plus a separate Zalatitán merchant-discovery pilot in Jalisco. The confirmed current platform decisions are in 00 System Architecture (Obsidian reference).

## Where things stand

Existing source contains a Fastify/TypeScript/PostgreSQL and multiplatform/offline foundation. Older local/demo/development checks are history, not proof of current production readiness. The private Oracle staging API, Auth and PostgreSQL are healthy. The Vercel client still needs a verified route and a signed-in workspace test. See Connecting apps to the backend (Obsidian reference). Current resource evidence: Infrastructure inventory (Obsidian reference).

Delivery sequence: [Wezut roadmap](<business-suite roadmap.md>). Shared-backend packages: TODO Queue (Obsidian reference). Assigned or unresolved work: Current work (Obsidian reference). Detailed launch questions: [Wezut launch readiness](<business-suite launch readiness.md>). No task is automatically started by these links.

## Open only the relevant specification

| Topic | Owning note |
|---|---|
| Product scope and open policies | [Wezut requirements](<business-suite requirements.md>) · [Wezut open decisions](<business-suite open decisions.md>) |
| CRM vocabulary and operational workflows | [Wezut CRM workflow and terminology](<business-suite CRM workflow and terminology.md>) · [Wezut modules and workflows](<business-suite modules and workflows.md>) |
| Permissions | [Wezut permissions](<business-suite permissions.md>) |
| Money and reimbursements | [Wezut money and reimbursements](<business-suite money and reimbursements.md>) |
| Data and APIs | [Wezut data model](<business-suite data model.md>) · [Wezut API and integrations](<business-suite API and integrations.md>) |
| Screens and clients | [Wezut screens and flows](<business-suite screens and flows.md>) · [Wezut offline and multiplatform](<business-suite offline and multiplatform.md>) · [Wezut desktop applications](<business-suite desktop applications.md>) |
| Security and verification | [Wezut security privacy and operations](<business-suite security privacy and operations.md>) · [Wezut quality and verification](<business-suite quality and verification.md>) |
| Shared-backend implementation design | 00 System Architecture (Obsidian reference) and its relevant technical chapter |
| Source/repository handoff | [Wezut sources and agent handoff](<business-suite sources and agent handoff.md>) |
| License/contributions | [Wezut open source and contributions](<business-suite open source and contributions.md>) |

Ideas go to Ideas and questions (Obsidian reference) or the Wezut [change requests](<business-suite change requests.md>). We work through Working together (Obsidian reference) and the repository-specific [Wezut change process](<business-suite change process.md>). Historical reports are not a prerequisite for a new task.

## Continuing capabilities from retired projects

Standalone CRM and CocinaCostos are retired. Their ongoing product needs live in [Wezut acquisition and outreach](<business-suite acquisition and outreach.md>) and [Wezut food operations](<business-suite food operations.md>). Website adoption: salad and Wezut integration (Obsidian reference). [Wezut migration](<business-suite migration.md>) separates capability replacement from any later data/service cutover.
