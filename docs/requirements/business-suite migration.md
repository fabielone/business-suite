---
updated: 2026-12-26
kind: integration
lifecycle: current
project: "business-suite"
aliases: ["Wezut migration"]
---
# Wezut adoption and migration

← [Wezut hub](<business-suite hub.md>) · [Wezut food operations](<business-suite food operations.md>) · [Wezut acquisition and outreach](<business-suite acquisition and outreach.md>)

**Confirmed 2026-12-12:** standalone CRM/xcrm and CocinaCostos will receive no further work. Their project notes and standalone tasks are archived as superseded. Wezut owns the continuing capabilities. This documentation decision does not delete source code/data or stop a running service.

**Confirmed earlier:** migrating old CRM/CocinaCostos data is not required for launch. A general file import is wanted; opening-balance and historical-completion policies remain in [Wezut open decisions](<business-suite open decisions.md>). Existing data was reported as demo/test data and rebuilding is acceptable; that is not a command to erase an installation.

## Current successor homes

- [Wezut acquisition and outreach](<business-suite acquisition and outreach.md>): inquiry intake, campaigns, sales follow-up, recruitment, outreach and visit planning.
- [Wezut food operations](<business-suite food operations.md>): purchasing, recipes, costing, kitchen/delivery, food POS and staff/time.
- salad and Wezut integration (Obsidian reference): website → Wezut business commands, customer tracking and any temporary legacy adapter.
- [Wezut CRM workflow and terminology](<business-suite CRM workflow and terminology.md>) and existing Work/Money/permission notes keep their current domain rules. The old app vocabulary never overrides them.

## If an import or live cutover is later assigned

1. Identify the exact source, owner, records, business boundaries and authorized data scope. No cross-business account merge merely because emails match.
2. Map typed records and stable source IDs. Separate order/fulfillment/payment facts; recruitment success is not a sale. Flag ambiguous amounts, receipts, approvals and opening balances.
3. Rehearse in isolation: repeat import safely, compare records and totals by currency/business, retain rejected-record evidence, test recovery.
4. Define which system owns new writes, any write freeze/delta handling, rollback conditions and the supported outstanding obligations.
5. Handle unsynced mobile/browser/desktop commands and app profiles explicitly before changing API origin, business, account or schema generation.
6. Switch only the assigned integration after verification. Retire old endpoints/data separately after outstanding work and recovery obligations have homes.

No import, retargeting, shutdown or production cutover occurred in the project cleanup. History is available for a specific compatibility question; normal Wezut implementation starts from current notes above.
