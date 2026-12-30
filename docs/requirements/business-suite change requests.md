---
tags: [business-suite, process, backlog]
updated: 2026-12-30
aliases: ["Wezut change requests"]
---
# Wezut change requests

← [Wezut hub](<business-suite hub.md>) · [Wezut change process](<business-suite change process.md>) · [Wezut launch readiness](<business-suite launch readiness.md>)

The intake list for interface, workflow and behavior changes. **Fabiel: add a row or just write a line under "Inbox" below; rough wording is fine.** An agent turns each line into a numbered row, asks only what it cannot work out, and links the task that delivers it. A row here is a request, not yet an authorization to build; it becomes work when it is attached to a task.

## Inbox
Write new requests here, one per line. Say which screen and which role when you can.

-

## Requests
Status values: New → Clarifying → Specified → In task → Done / Dropped.

| ID | Date | Request | Area | Status | Decision / spec note | Task |
|---|---|---|---|---|---|---|
| CR-001 | 2026-11-17 | "a lot of changes needed to be done to ui and work flow" | Screens and workflow, not yet itemized | Clarifying: the specific screens and steps are needed | [Wezut screens and flows](<business-suite screens and flows.md>) | NOTE-018 (Obsidian reference) |
| CR-003 | 2026-11-18 | Import online orders from connected merchant sites into Wezut. | Integrations: receiving Orders from another system | Clarifying: researched, not specified. Fabiel 2026-11-18: the product is an all-in-one app to run a business; restaurants are one kind of owner and online orders must land in their own workspace. It must be general for any business type (neutral order payload, per-channel arrival setting; see the note). Still needed: may a channel key create Orders and deliver them already released, order line items, payments | salad and Wezut integration (Obsidian reference) | none yet |
| CR-002 | 2026-11-17 | "a way to import data would be good i do not need to imort data from those apps necessarily" | Import | In task: projects and orders built, awaiting review | [Wezut API and integrations · Data import](<business-suite API and integrations.md#data-import>) | NOTE-019 (Obsidian reference) |
| CR-004 | 2026-12-23 | Support separate domains for different markets and industries. | Wezut hosting and invitation links | In task | [Wezut open decisions](<business-suite open decisions.md>) BS-DEC-001 · [Wezut security privacy and operations](<business-suite security privacy and operations.md>) | NOTE-025 (Obsidian reference) |
| CR-005 | 2026-12-26 | Rename the product to Wezut and update the Obsidian notes. | Product name and documentation | In task | [Wezut open decisions](<business-suite open decisions.md>) BS-DEC-001 · [Wezut screens and flows](<business-suite screens and flows.md>) | NOTE-026 (Obsidian reference) |
| CR-006 | 2026-12-29 | Implement the first production-ready Wezut app and backend. Prioritize people, Order workflows and AI-assisted business configuration. | Product and release | In task | [business-suite open decisions](<business-suite open decisions.md>) BS-DEC-035 | NOTE-027 Wezut first release (Obsidian reference) |
| CR-007 | 2026-12-30 | Make backend the central platform repository and keep Wezut and other channel clients in independent repositories. | Architecture | In task | [business-suite open decisions](<business-suite open decisions.md>) BS-DEC-036 | NOTE-028 Shared platform repository (Obsidian reference) |

## Writing a useful request
- **Where:** screen or step, for example "Pipeline card" or "Releasing an Order".
- **Who:** the role that is affected.
- **Now:** what happens today.
- **Wanted:** what should happen instead.
- A phone photo or screenshot with fictional data helps more than a long description.
