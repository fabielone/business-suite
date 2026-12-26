---
tags: [business-suite, security, privacy, operations]
updated: 2026-12-26
aliases: ["Wezut security privacy and operations"]
---
# Wezut security privacy and operations

← [Wezut hub](<business-suite hub.md>) · [Wezut permissions](<business-suite permissions.md>) · [Wezut quality and verification](<business-suite quality and verification.md>)

This note proposes operational safeguards and records E1 security boundaries. It is not a security audit, legal opinion or evidence of a deployed system. Detailed retention, employee tracking, customer privacy and self-approval policy remain human decisions in [Wezut open decisions](<business-suite open decisions.md>).

## Market domains

Configure only the exact HTTPS addresses approved for Wezut staff. Keep one identity issuer per environment and a private Auth connection. Route browser API calls through each site's own origin. Keep session cookies host-only. Invitations use the approved site that created them or a configured primary site for requests without a matching site. Never derive invitation destinations or identity from a forwarded hostname. Domains grant no business membership, permissions or data access. Separate customer intake origins remain scoped to their own keys.

## Trust and business isolation
Verify authentication before using the subject. Load active membership and grants from server-controlled data, then enforce business module, action, record and field scopes. A requested business ID is a selector to validate, not authority. The first real API requires explicit context; demo fixture defaults are not a production tenancy policy.

A tenant/business account defines isolation. Legal entity and site add ownership and operational boundaries. A role workspace is only a view. Test list and detail queries, guessed IDs, command relationships, assignments, background jobs, file access, exports and aggregate counts. A denied request must not disclose another business's customer, balance or record existence.

Use restricted runtime database roles and transaction-local scope, and test row-level security where adopted. Owners/superusers and bypass-capable roles can undermine RLS; a written policy is not sufficient. Migration/maintenance credentials must not be exposed to browser code or ordinary workers. No shared portfolio service changes are authorized by this specification.

## Identity sessions and privilege changes
Real mode follows E1 issuer/audience/expiry verification and DB membership/grants. Signing secrets stay server-side. Future invite, account recovery, session revocation, deactivation and multi-business switching require explicit flows and tests. Define how quickly a revoked grant becomes effective and how ongoing jobs or queued commands are handled; do not claim immediate revocation without implementation evidence.

User-supplied role or demo headers cannot grant real privileges. Initial frontend demo mode lacks a production sign-in experience, which must remain visible as a limitation. Avoid embedding access tokens in URLs, logs, analytics, exports or screenshots. Native clients are now required; their real-user tokens belong in platform secure storage, with deliberate local data retention and device-loss handling. The current native/offline demo does not establish that protection.

## Sensitive business and personal information
Customer contacts, site addresses, receipts, worker reimbursements, time entries and travel records may contain personal or sensitive operational information. Collect only fields needed for the approved workflow. Proposed field policies protect selling prices, other workers' claims, wages/rates, supplier terms and employee contact details separately from basic job access.

Trip origin/destination and distance are confirmed fields. Continuous GPS, location history, background tracking, biometric attendance and employee surveillance are not authorized requirements. Decide purpose, notice, access and retention before adding them. A note about future payroll integration is not permission to collect national identifiers or bank details in an unprotected prototype.

Use fixtures for development and screenshots. Do not copy production contacts, receipt images or credentials into these notes, source control or demo databases. A future privacy review should identify controller/service roles, notices, processor contracts, access/correction requests and country-specific obligations with qualified support; this note does not assert a legally sufficient policy.

## Receipts files and exports
Real receipt upload is outside E1. Before it launches, define private object storage, allowed types/sizes, scanning/handling, metadata minimization, upload authorization, download authorization, expiry and deletion/retention. Bind evidence to business and parent record; a secret-looking file URL is not an authorization model. Review thumbnails/OCR and temporary upload failure cleanup without exposing another employee's evidence.

Exports need the same record/field checks as screens. Restrict bulk extraction where appropriate, audit actor/scope, and avoid public storage. Include generation time, business and reporting basis so an old file is not mistaken for a current balance. Retention and data-subject requests must account for legal record-preservation obligations; policy requires professional input rather than automatic destructive deletion.

## Runtime and recovery
The demo API uses loopback-only ephemeral fixtures. NOTE-008 client storage is intended to survive normal client restart, but a server fixture reset is a separate generation that must not silently accept old queued work. Neither local cache nor the demo API is a backup, staging environment or durable operational system. PostgreSQL server behavior, concurrent commands, network timeouts, workers and restore procedures need their own verification before a real pilot.

For future deployment, separate development/test/production settings and credentials; configure HTTPS, supported runtimes, dependency maintenance, controlled migration execution, bounded connection pools, request limits and structured logs. Health checks should distinguish API/database/worker availability without exposing secrets. Keep legacy hosts and unrelated applications separate from the unified backend.

Backups need an owner, frequency, retention, off-host protection and measured recovery objectives. A backup job reporting success is not proof of restoration. Restore into an isolated environment; verify memberships, financial allocations, evidence references and pending integration work. Define lost-device/local-disk and VPS failure recovery before storing real business records.

Audit records need actor, business, command/source ID, timestamp and consequential change context. Avoid writing raw tokens, full receipts or unnecessary personal data to logs. Decide retention and access to audit trails; auditability does not justify unlimited employee monitoring.

## Financial and operational abuse cases
Test self-approval denial under E1; unauthorized direct posting; changing payer through request fields; accessing another worker's expense; hiding a personal portion; duplicate reimbursement; reusing an idempotency key with altered amount; stale approval; tenant-crossing job association; price exposure in hidden UI/JSON/export; and demo headers in real mode. When payments later exist, include repeated webhooks, forged confirmation, cash reconciliation and refund allocation.

NOTE-011 selects AGPL-3.0-only for original project work; [Wezut open source and contributions](<business-suite open source and contributions.md>) records attribution, reciprocity and contributor boundaries. Hosted service terms, privacy policy and fulfillment of third-party dependency/distribution obligations remain unresolved. Do not present this local foundation as compliant, production-ready or independently audited without corresponding evidence.

## Offline threat and recovery boundaries from NOTE-008
Offline-first is confirmed, so a prior assumption that all sensitive data stays server-side is insufficient. Local caches and queues must be scoped by environment, business and identity; hide/lock previous-user data on account changes and prevent cross-identity replay. Protect tokens separately from queued payloads. SQLite and IndexedDB are storage choices, not proof of encryption, access control against device compromise or recovery after loss.

Cached grants support local UX validation but cannot authorize a committed server action. Recheck current membership and permissions at synchronization. A disconnected client cannot learn revocation immediately; offline-access duration, device lock, stale-session access, cache retention and shared-device policy remain open in BS-DEC-026/027. Do not promise instant remote erasure or silently allow unlimited offline access to real business data.

The inspected demo client clears its protected snapshot and locks replay on 401/403, retains intents in the locked local store and guards against a restarted demo server's generation. This is a conservative prototype mechanism, not a finished logout/recovery/privacy policy. Any UI that shows retained queue payloads still needs identity protection; clearing the snapshot alone does not prove all sensitive data has been purged. Demo data must remain fictional until real authentication and storage privacy are completed.

A service worker should cache only the intended shell/assets, with explicit version/update policy. Avoid generic caching of authenticated API responses. Browser storage may be removed or unavailable; handle quota/write failure before reporting saved. Native app data, attachments and backups need an explicit protection/retention policy. Future capture permissions for receipts/location must stay within confirmed purposes; offline operation does not authorize continuous driver tracking.

Device loss or uninstall can lose unsynced work. Backups, user-visible sync status, recovery and migration tests must address local as well as server state. Never solve an uncertain delivery by deleting a queued command and resending with a new key. See [Wezut offline and multiplatform](<business-suite offline and multiplatform.md>) for the recovery protocol and [Wezut quality and verification](<business-suite quality and verification.md>) for required tests.

## Electron desktop security and local privacy
Windows/macOS desktop is confirmed current scope. Electron adds a privileged main process, so renderer isolation, sandboxing, restricted navigation/new windows, CSP and validated narrow IPC are separate controls to inspect and test. Do not expose generic Node, shell, filesystem, raw IPC or unrestricted fetch APIs to the UI. Serve only packaged assets under controlled `suite://app/`; validate host/path and prevent traversal. The demo main-process API destination is fixed to loopback, with no live-to-demo fallback.

An app-controlled persistent profile remains sensitive local storage. Sandbox/context isolation does not encrypt IndexedDB or establish a live session/retention policy. Account/business isolation, offline expiry, known-revocation lock, credentials, diagnostics, queued-payload protection and shared-device policy remain required before real data. Removing an app must not silently delete unsynced work through app-controlled cleanup, while deliberate retention after removal also needs a clear privacy policy.

A signed/notarized artifact is distinct from a secure app implementation, and an unsigned package is not a production release. Keep signing secrets out of source and notes; no credential acquisition, external upload or automatic update service is authorized by this local foundation. Security-source mechanisms and release limits are documented in [Wezut desktop applications](<business-suite desktop applications.md>).

## Deployment boundaries

Oracle staging has a private API, Auth service and PostgreSQL cluster. The legacy Mac deployment has separate credentials and data. Keep the runtime login restricted, with no schema ownership, elevated permissions or access to the identity database. Enforce business isolation through server authorization and row-level security. Public signup stays disabled. Credentials, backups and synthetic verification identities stay outside Git. See Infrastructure inventory (Obsidian reference) for deployment evidence and remaining recovery checks.

## Operations API review — 2026-11-17
NOTE-020 (Obsidian reference) reviewed the `/v2` API. The full list with severities is in the repository at `docs/security-review-2026-11.md`. Current rules that came out of it:

- Only an owner or manager may add or change team member contacts (see [Wezut permissions](<business-suite permissions.md>)).
- Behind a reverse proxy, `API_TRUSTED_PROXIES` must name the proxy so rate limits count each visitor. Unset, all visitors share one limit.
- Where other applications share the host, `SUITE_COOKIE_PATH` limits the session cookie to Wezut's path. Production should have its own origin.
- An invitation never changes an owner's role. Expired sessions are removed at sign-in. Unexpected server errors are written to the service log without request contents.

Still open: a per-account sign-in limit (decide with password recovery), quotas for workspace creation, restore and command volume, token refresh inside a database transaction, the self-approval rule in a restored workspace, and session lifetime policy (BS-DEC-026).
