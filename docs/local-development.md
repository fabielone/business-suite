# Local development

## Repositories

`business-suite` contains the Wezut browser, desktop and mobile clients plus the offline queue. The [backend repository](https://github.com/fabielone/backend) owns `platform/`, including the API, domain rules, SDK, migrations, infrastructure and server tests. The two checkouts can live side by side. There is no need to start a database to work on the frontend.

The client lockfile pins the platform packages in `vendor/suite-core-0.0.1.tgz` and `vendor/suite-sdk-0.0.1.tgz`. Change those packages at their source in `backend/platform/packages` and update them together with the client lockfile. Run `npm run platform:verify` in Wezut to verify the package manifest and installed client dependencies. Do not edit the installed copies. The server validates all live commands even if a client has already checked a pending change locally.

## Frontend only

Use a Node version accepted by the root manifest. From `business-suite`, install with `npm ci`. The [showcase account](demo-account.md) runs on loopback using fictional data and the installed packages. It works without a backend checkout. To run the operations UI against an authorized development API, configure the public API base as described in the [release guide](first-release.md) and omit `?demo=1`.

| Command | Result |
|---|---|
| `npm run check` and `npm test` | Type checks and client tests, including the offline queue |
| `npm run build` | Setup-only browser build |
| `npm run build:release` | Operations browser build in `apps/web/dist-operations` |
| `npm run test:demo` | Chromium tests of the browser-only showcase |

Install Chromium once with `npx playwright install chromium` for browser tests.

## Local API fixtures and integration tests

Use a compatible [platform checkout](https://github.com/fabielone/backend) when testing across the HTTP boundary. With sibling repositories, run the following from `business-suite`.

```sh
npm --prefix ../backend/platform ci
npm --prefix ../backend/platform run build
npm run demo:offline
```

For a different checkout, substitute its path in the first two commands and set `SUITE_BACKEND_ROOT` to the backend repository root, one level above `platform/`. The frontend's integration launchers call the platform's npm scripts in that directory. They do not import service source.

Visit `http://127.0.0.1:5178` for the Work and Money demo. `npm run demo:offline` uses a built shell for offline reopening. `npm run demo` gives hot reload. Both use an ephemeral local API on port 4310. Ctrl-C stops the processes. Restarting the API resets its fictional data and changes the demo session. Device queues survive independently. Never enter customer records or expose a demo to the network.

Stop any running demo first. Each integration suite starts its own temporary services.

| Command | Coverage |
|---|---|
| `npm run test:e2e` | Connected Work and Money flows, offline queue and setup-only gate |
| `npm run test:offline` | Offline reopening, reload persistence and reconnection |
| `npm run build:release` then `npm run test:release` | Built operations UI with signed test sessions and the platform API |
| `npm run build:desktop:renderer`, `npm run build:desktop:demo`, then `npm run test:desktop` | Electron with isolated profiles and a controllable service outage |

Run API and business-rule tests with `npm --prefix ../backend/platform test`. The real PostgreSQL checks require a disposable database and the separate instructions in `backend/platform/tests/postgres/README.md`. Only the backend repository owns database setup, runtime grants and deployment.

## Native clients

[Mobile setup](../apps/mobile/README.md) describes the simulator and emulator. [Desktop setup](../apps/desktop/README.md) covers local packages, profiles and the restricted bridge. Local bundles do not establish physical-device behavior, signing or store readiness.

## Requirements synchronization

The canonical product notes live in the Obsidian `business-suite` folder. A portable snapshot is checked into `docs/requirements` so another agent can review the project without access to this Mac's iCloud path.

```sh
node scripts/export-requirements.mjs '/absolute/path/to/obnotes/business-suite'
```

Run this only after coordinating with active documentation writers. The export includes only this product folder and records hashes, not credentials or the whole vault. Update canonical notes first, then export. Repository technical contracts and actual source/testing evidence remain distinct from product decisions.
