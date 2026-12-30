# Wezut browser release candidate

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

Run these commands in the Wezut repository. The client-only build and role-switching showcase use the pinned core and SDK archives in [the package manifest](../vendor/platform-packages.json).

```sh
npm ci
npm run check
npm run format:check
npm test
npm run build:release
npx playwright install chromium
npm run test:demo
```

The release build writes the browser app to `apps/web/dist-operations`. The ordinary `npm run build` keeps the setup-only browser entry. The SDK expects a same-origin `/sharedapi` gateway by default. Strip that prefix before Fastify. Set `VITE_SUITE_API_BASE` at build time to change it. The SDK adds `/v2`. Serve static files over HTTPS from a trusted origin per environment. Keep third-party scripts and credentials out of the browser bundle. Disallow framing and caching of API responses.

## Test with the platform API

Prepare a compatible [backend checkout](local-development.md#repositories) alongside Wezut. Run the following in Wezut after building the browser.

```sh
npm --prefix ../backend/platform ci
npm --prefix ../backend/platform run build
npm --prefix ../backend/platform test
npm run test:release
npm run test:e2e
npm run test:offline
```

The platform build writes its API to `backend/platform/apps/api/dist`. The release test starts the Wezut preview on loopback port 5194 and the platform's temporary sign-in service and API on ports 5195 and 5196. It uses signed test JWTs, real Fastify routes and PGlite. It exercises account linkage, guest tracking and revocation, encrypted capture, offline reload, a changed login in another tab and replay under the original identity. No real users or external model calls are involved. Set `WEZUT_CAPTURE=1` to regenerate the two fictional screenshots under `artifacts/`. Follow `backend/platform/tests/postgres/README.md` for separate concurrency and tenant-isolation checks on disposable PostgreSQL.

## Release boundaries

- The [backend repository](https://github.com/fabielone/backend) owns API deployment, migrations, grants and environment configuration. Keep WIP, staging and production isolated. Use fictional test data and keep automatic deployment off for review branches. See `platform/ops/oracle-staging/README.md` in that repository for the private staging recipe.
- Existing workspace accounts start **unlinked** after migration 006. Owners must confirm staff links before assigned work and punches are available. Workspace backups do not transfer access grants or tracking links.
- The English and Spanish rule helper works locally in the demo. Optional model classification is configured on the platform. Users opt in per draft. Only recognized workflow keywords go to the provider. The API validates the selected trigger and ordinary application code builds the proposal. The model cannot query the database, approve changes or record payments.
- Enabling offline access creates a passphrase-encrypted snapshot on that device. Treat offline permissions as last known. A server cannot erase an already downloaded copy from a disconnected device. Lock the device and sign out online before transferring it. Pending work needs server acceptance. Quote, job claim, handover and acceptance commands require a connection. Resolve conflicts explicitly. Never erase a device vault or reset a queue to recover from an authorization change.

## Before real customers

1. Obtain a green hosted build and review security and isolation, including shared-device sessions, revoked members, stale tabs, import and backup access. Resolve the remaining dependency findings for each target platform.
2. Back up both databases and private files off-host, restore into a clean isolated test environment and reconcile record counts, permissions, totals and audit history. Record recovery time. Test rollback with a compatible image against the migrated schema. If compatibility is uncertain, pause writes and reconcile changes before restoring. Never delete a volume to roll back.
3. Verify the approved HTTPS gateway with real staging GoTrue activation, sign-in, refresh, account recovery, logout, customer-link expiry, denied cross-tenant requests and reconnect on physical devices. Verify email delivery, monitoring, alert routing, limits, backup jobs, file privacy and retention. Keep customer tracking URLs and invitation secrets out of telemetry.
4. Confirm product scope, billing, privacy policy, accessibility and translations. Native mobile and desktop sign-in, offline cash POS, marketplace checkout, programmable custom roles, customer e-signatures and post-acceptance amendments remain outside this candidate. Wezut can model its own business as another workspace. It has no platform-wide privilege.
