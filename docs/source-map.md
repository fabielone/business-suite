# Source map and review entry points

NOTE-028 divides ownership between Wezut and the [shared backend](https://github.com/fabielone/backend). For a local setup, see [working with both repositories](local-development.md). The [release guide](first-release.md) covers the browser candidate. The [launch checklist](<requirements/business-suite launch readiness.md>) records the remaining scope.

## Wezut clients

Paths in this table start at the root of `business-suite`.

| Area | Source | Responsibility |
|---|---|---|
| Operations web app | `apps/web/src/operations/{OperationsApp,pages,Settings,TeamsSettings}.tsx` | Workspace selection, authorized views, account links, team configuration and work queues |
| Orders and automation | `apps/web/src/operations/{Commitments,OrderSharing,AutomationAssistant}.tsx` | Quote revisions, staff-recorded acceptance, customer tracking and follow-up previews |
| Imports | `apps/web/src/operations/{Import,RecordImport}.tsx` | File mapping and review before authorized [import commands](data-import.md) |
| Platform transport | `apps/web/src/operations/client.ts`, `vendor/platform-packages.json` | Pinned `@suite/sdk` HTTP client, account binding and the encrypted device vault |
| Local showcase | `Run Wezut demo.command`, `playwright.demo.config.ts`, `tests/demo/` | Loopback preview of fictional data and roles from the installed `@suite/core` package |
| Earlier Work and Money browser | `apps/web/src/{App.tsx,api.ts,offline.ts,platform.ts}` | Setup-only or explicit local demo, IndexedDB and desktop transport |
| Offline queue and shell | `packages/offline/src/index.ts`, `apps/web/offline-shell.ts` | Persisted intent, conflicts, replay, cached build assets and offline reopening |
| Native mobile | `apps/mobile/src/{App.tsx,client.ts,sqliteStore.ts}` | Android and iOS UI, SQLite and simulator demo |
| Desktop | `apps/desktop/src/{main,preload,security,bridge}.ts` | Windows and macOS shell, persistent profile and restricted bridge |
| Integration tests | `tests/{e2e,offline,desktop,release}/`, `scripts/platform.mjs` | Browser and desktop scenarios. Local runners start fixture commands in the separate platform checkout. |

## Shared business platform

Paths in this table start at `platform/` inside the backend repository. Make business rule changes here. Other clients can adopt the same HTTP contract independently of Wezut.

| Area | Source | Responsibility |
|---|---|---|
| SDK | `packages/sdk/src/index.ts`, `packages/sdk/README.md` | Fetch transport, typed operations calls, tracking and channel integration examples |
| Domain logic | `packages/core/src/operations/` | Command validation, role and record scope, quotes, orders, handover, money, teams, imports and automations |
| API and identity | `apps/api/src/{app,auth,operations-auth,operations}.ts` | Authentication, workspace membership, command replay, transactions and authorized projections |
| Customer tracking | `apps/api/src/order-sharing.ts` | Read-only order summaries, expiring capabilities and revocation |
| Reviewed automation | `apps/api/src/automation-assistant.ts` | Authorization and optional provider requests |
| Earlier Work and Money API | `apps/api/src/{context,jobs,expenses}.ts` | Version 1 workspace access, assignment, review and idempotency |
| Persistence | `apps/api/src/database.ts`, `db/migrations/` | Ordered schema changes, startup checks, tenant isolation and immutable audit records |
| Local fixtures | `apps/api/src/demo.ts`, `tests/browser/serve.ts`, `tests/desktop/server.ts` | Explicit loopback API, signed browser test sessions and controllable desktop outages |
| Verification | `apps/api/test/`, `packages/core/test/`, `packages/sdk/test/`, `tests/postgres/` | API, domain, channel, concurrency and restricted database role tests |
| Deployment | `Dockerfile`, `compose.oracle-staging.yaml`, `ops/` | Backend packaging and operator tools. No client build performs a deployment. |

## Wezut product name

[Web titles](../apps/web/src/main.tsx), the [install manifest](../apps/web/public/manifest.webmanifest), [desktop packaging](../apps/desktop/electron-builder.cjs) and [mobile app configuration](../apps/mobile/app.json) set the names users see. The [icon renderer](../scripts/render-icons.mjs) generates desktop and mobile PNGs from the browser icon. The [Mac launcher](<../Run Wezut demo.command>) opens the operations demo. The rename leaves the app IDs, desktop profile and origin, browser storage keys, SQLite files and version 1 backup format unchanged.
