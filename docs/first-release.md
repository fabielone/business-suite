# Wezut browser and API release candidate

NOTE-027 implements [the first release design](<requirements/business-suite modules and workflows.md#first-release-design-bs-dec-035>) for review. Use fictional records until the [launch checks](<requirements/business-suite launch readiness.md>) are closed. There is no deployment, DNS change, data transfer or billing activation in this change.

## Try one complete order

Start the fictional demo with [the demo launcher](demo-account.md). Use the signage workspace to try the sales, owner, lead and production views. The demo stays on loopback. Tracking links and account administration require the authenticated API.

1. Under **People**, create a customer and staff records. In **Settings**, the owner invites accounts and links each to a staff record. Assign members and leads to a team. A position describes a person's job. Their account role, record assignment and team memberships determine access. Use the [access preview](teams.md) to check a proposed assignment.
2. In **Pipeline**, create a sales project and revise a quote with whole quantities, prices and terms. Print the current revision. An owner or manager records who accepted it and the supporting evidence. Convert that accepted revision into an order. For a walk-in sale, create an order directly.
3. In **Production**, release the order, assign jobs or offer them to a team. A worker can claim available team work. A lead can manage work in the teams they lead. Changing contact email does not transfer these rights.
4. Open the order to record quantities handed over, including partial deliveries. Capture the customer's acceptance separately. A direct order has one deliverable. Completing production or obtaining acceptance never records payment. Use **Money** to record collections.
5. A manager or owner can open **Customer tracking** for an active customer's order and issue a read-only link. Copy it immediately. Anyone holding it sees business name, order number, due date, work state and quantity totals. The link expires after seven days. Replacement, revocation, order archive or changing customers invalidates it. Customers cannot sign or pay through this page.
6. Under **Automations**, try “Follow up 3 days after a quote is sent.” Review the simulated matches and skipped examples. Inspect the proposed task before enabling and saving the rule. Drafts have no side effects.

[Desktop order](evidence/note-027/order-desktop.png) · [Phone tracking](evidence/note-027/tracking-phone.png). Both examples use fictional data.

## Build and test

Use the supported Node versions in the root manifest. Run from the repository root.

```sh
npm ci
npm run check
npm run format:check
npm test
npm run build:release
npx playwright install chromium
npm run test:release
npm run test:demo
npm run test:e2e
npm run test:offline
```

The release build writes the API to `apps/api/dist` and the browser app to `apps/web/dist-operations`. The ordinary `npm run build` keeps the setup-only browser entry. The standalone browser build expects a same-origin `/sharedapi` gateway. Strip that prefix before Fastify. To change it, set `VITE_SUITE_API_BASE` at build time. Use a separate trusted origin per environment. Serve the static shell over HTTPS with a same-origin content security policy, no framing, no third-party scripts and no cache for API calls. Never put credentials in a Vite variable.

The release browser test starts ephemeral loopback services on ports 5194–5196. It uses signed test JWTs, a stand-in password issuer, real Fastify routes and PGlite. It exercises account linkage, guest tracking and revocation, encrypted capture, offline reload, a changed login in another tab and replay under the original identity. No real users or provider requests are involved. Set `WEZUT_CAPTURE=1` to regenerate the two fictional screenshots under `artifacts/`. Run [the separate real PostgreSQL suite](../tests/postgres/README.md) on a fresh disposable database for concurrent writes, forced row security and deployment grants.

## Release boundaries

- Keep WIP, staging and production isolated. Each needs separate identity and business databases, secrets, uploads, backups and outbound integrations. Use generated fixtures with realistic volumes in staging. Do not clone live data. Keep auto-deployment off for review branches. The [Oracle staging files](../ops/oracle-staging/README.md) are based on the private-network recipe from PR #4, revision `22d634e`. They do not expose a public route or enroll users.
- Apply versioned migrations through 006 as the schema owner in the intended environment. Apply [runtime grants](../ops/oracle-staging/grants.sql) separately. Start the API with a restricted non-owner login. Startup checks the migration file checksums, role, required tracking grants and forced row security. Existing workspace accounts start **unlinked**. Owners must explicitly confirm staff links before assigned work and punches are available. Backups do not transfer access grants or tracking links.
- For browser sessions, configure `DATABASE_URL`, `AUTH_ISSUER`, `AUTH_AUDIENCE`, `AUTH_JWT_SECRET`, `SUITE_AUTH_INTERNAL_URL`, exact `API_ALLOWED_ORIGINS` and a cookie path that includes the public API prefix. Keep secure cookies enabled. Only trust explicit gateway proxy addresses. The GoTrue administrator role must match the activation service. Keep public sign-up closed. A JWKS-only setup can verify bearer tokens but cannot activate accounts or seal these browser sessions.
- The English and Spanish rule helper works without a model. For optional classification, set `WEZUT_OPENAI_MODEL` and `WEZUT_OPENAI_API_KEY` on the server and provide controlled outbound access. Users opt in per draft. Only recognized workflow keywords go to the provider. The API validates the selected trigger. Deterministic code creates the task proposal. There is no model access to accounts, database queries, payments or approvals.
- Enabling offline access creates a passphrase-encrypted snapshot on that device. Treat offline permissions as last known. A server cannot erase an already downloaded copy from a disconnected device. Lock the device and sign out online before transferring it. Pending work needs server acceptance. Quote, job claim, handover and acceptance commands require a connection. Resolve conflicts explicitly. Never erase a device vault or reset a queue to recover from an authorization change.

## Before real customers

1. Obtain a green hosted build and review security and isolation, including shared-device sessions, revoked members, stale tabs, import and backup access. Resolve the remaining dependency findings for each target platform.
2. Back up both databases and private files off-host, restore into a clean isolated test environment and reconcile record counts, permissions, totals and audit history. Record recovery time. Test rollback with a compatible image against the migrated schema. If compatibility is uncertain, pause writes and reconcile changes before restoring. Never delete a volume to roll back.
3. Verify the approved HTTPS gateway with real staging GoTrue activation, sign-in, refresh, account recovery, logout, customer-link expiry, denied cross-tenant requests and reconnect on physical devices. Verify email delivery, monitoring, alert routing, limits, backup jobs, file privacy and retention. Keep customer tracking URLs and invitation secrets out of telemetry.
4. Confirm product scope, billing, privacy policy, accessibility and translations. Native mobile and desktop sign-in, offline cash POS, marketplace checkout, programmable custom roles, customer e-signatures and post-acceptance amendments remain outside this candidate. Wezut can model its own business as another workspace. It has no platform-wide privilege.
