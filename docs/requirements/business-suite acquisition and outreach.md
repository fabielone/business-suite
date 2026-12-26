---
updated: 2026-12-26
kind: requirements
lifecycle: current
project: "business-suite"
aliases: ["Wezut acquisition and outreach"]
---
# Acquisition and outreach in Wezut

← [Wezut hub](<business-suite hub.md>) · [Wezut roadmap](<business-suite roadmap.md>) · [Wezut CRM workflow and terminology](<business-suite CRM workflow and terminology.md>)

**Confirmed 2026-12-12:** standalone CRM/xcrm is retired. Sales and relationship work belongs to Wezut. This note preserves useful acquisition/outreach requirements and proposals; it does not claim that the old implementation is integrated or authorize sending messages.

## Ownership and vocabulary

Wezut's current vocabulary controls: Person/Company → Project (sales deal) → explicit Order → Jobs → Tasks. A person marked qualified means the decision maker under the newer CRM interview. The old lead-lifecycle labels, automatic qualified-to-deal creation and automatic won-to-order handoff are not Wezut defaults. Commercial owns agreed terms; Money owns collections. Winning a provider-recruitment campaign is not a sale.

Contacts, companies, campaigns, activities, source attribution and private notes belong to a business. A shared staff login does not expose another business's leads. Similar contact details may suggest a scoped duplicate; they never authorize a cross-business merge. Permission and opt-out scopes must be explicit.

## Capabilities to retain

| Area | Required behavior or retained proposal | Current owning detail |
|---|---|---|
| Intake | Website/landing forms, manual entry and file import; source/UTM/referral, consent, normalized contact data, campaign mapping and stable request/event IDs | [Wezut API and integrations](<business-suite API and integrations.md>); external connector contract still to define |
| Sales follow-up | Configurable pipelines and required stage fields, reasons for loss/disqualification, activities, assigned next actions, callbacks and stalled-work visibility | [Wezut CRM workflow and terminology](<business-suite CRM workflow and terminology.md>) |
| Campaigns | Target segment/zone, offer, scripts/templates, qualification fields, assignment rules and goals; Insignia signage/site-survey and web-services examples remain useful | Campaign-specific defaults are proposals, not compulsory fields for every business |
| Recruitment | Unkitty verification, Boda vendor/packages and Zalatitán merchant claim/publication are distinct outcomes; tracked referrals preserve destination identifiers | Backend modules and channels (Obsidian reference); receive signed, deduplicated outcome events when implemented |
| Outreach | Explicit call/WhatsApp/email actions, outcome and next task; templates and a business-specific sender identity | Device handoff does not prove a call/message was delivered; provider delivery needs evidence |
| Automation | When/then and When/wait/then; cancel pending outreach on reply, meeting, opt-out or bad contact | [Wezut CRM workflow and terminology](<business-suite CRM workflow and terminology.md>); provider/quiet-hours/consent rules must be chosen before activation |
| Map and visits | Address/pin/imported coordinates with provenance, clearly approximate locations, opt-in device location, filtered visit lists, route planning and task scheduling | [Wezut modules and workflows](<business-suite modules and workflows.md>); estimates are not measured travel times |
| Reporting | Source/campaign/rep outcomes, time in stage, qualified-lead cost, acquisition cost and return measures with defined denominators and attribution | Metrics must distinguish booked revenue, paid money and recruitment outcomes |

Fit/engagement scoring, temperature thresholds, cadences, automated ad-spend/conversion feedback, browser dialer/recordings, a shared WhatsApp inbox, AI summaries, site-photo check-in and territory maps are **retained proposals**. Earlier sample scores, six-attempt schedules, provider prices and commission assumptions are not newly accepted Wezut policies. Prior MapLibre work is a reusable implementation candidate, not an obligation to keep an old deployment.

## Integration acceptance

An Agency inquiry must be durably received, scoped to the intended business/campaign, deduplicated on retry and visible for authorized follow-up. Signature/credential checks, rejected payloads, provider outages, replay and reconciliation need explicit contracts. Avoid storing unnecessary raw personal data; retain only what the approved privacy/retention policy requires. Provider-specific APIs, account permissions and legal rules must be checked at implementation time.

Agency and food waitlist inquiries target Wezut capabilities. Existing external integrations are not retargeted by this note. No new xcrm database, service or migration is required. Legacy data import is optional and requires a separate request; [Wezut migration](<business-suite migration.md>) owns that boundary.
