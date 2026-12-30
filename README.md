# Wezut

Wezut brings CRM, work, resources and money into one application. Each business chooses its modules and controls what each person can see and do.

**Try the [demo account](docs/demo-account.md)** with fictional data. On macOS, double-click [Run Wezut demo.command](<Run Wezut demo.command>). Wezut is still in development and is not ready to replace CRM or CocinaCostos for live business data.

The product was previously called Business Suite and Zut CRM. The repository path, `@suite` packages, `business_suite` backend identifiers and existing storage and backup formats stay the same. No data migration is needed for the rename.

## Independent client repository

This repository owns the Wezut web, Android/iOS and Windows/macOS clients. The shared business platform lives in the separate backend repository under `platform/`. Its API owns authorization, business rules and transactions across Wezut and authorized sales channels. Each business has its own private records. No change to live databases or existing applications is implied by this split.

### Build or preview Wezut

Use a supported Node release (see `.nvmrc`). No registry token or private backend checkout is needed for the standalone build.

```sh
npm ci
npm run check
npm test
npm run build:release
npm run preview --workspace @suite/web -- --mode operations --port 5181
```

Open [the fictional account](http://127.0.0.1:5181/?demo=1) on this Mac. The operations build is in `apps/web/dist-operations`. The standard `npm run build` preserves the setup-only entry point for the original foundation. The [release guide](docs/first-release.md) covers teams, quotes, orders, customer tracking and assisted rules. See [web hosting](deploy/README.md) for the test gateway.

### Integration with the platform

Wezut consumes [versioned client packages](vendor/README.md) and sends signed-in requests through `/sharedapi`. See [local development](docs/local-development.md) for paired tests. Server configuration, migrations, deployment manifests and PostgreSQL checks belong to the backend repository. Keep all service credentials out of client builds.

## Offline-first, multiple platforms

**Human direction updated 2026-10-24:** offline operation, Android/iOS and installable Windows/macOS apps are current requirements, alongside browser access. This supersedes the earlier web-first/native-later assumption.

- **Android and iOS:** `apps/mobile`, React Native with Expo and SQLite. Native application source, not a webview wrapper. Current demo targets simulators; real sign-in and physical-device use are not ready.
- **Windows and macOS:** `apps/desktop`, Electron with locally bundled screens, persistent IndexedDB and a restricted API bridge. Separate setup and fictional-demo artifacts.
- **Browser:** `apps/web`, React with IndexedDB and a service worker that saves the built application shell for offline reopening.
- **Shared behavior:** `@suite/core` and `packages/offline`; the same typed commands and sync rules, with platform-specific storage and interfaces.
- **Server:** Fastify/PostgreSQL remains the authority for permissions, accepted changes and business balances.

The current offline slice supports previously downloaded work, job-completion requests and missing-receipt expense capture. Saved entries survive app/page reopening and retry with the same command key. Pending entries, conflicts and server-confirmed records remain distinct. Job creation and expense review are online-only in the browser for now. Full receipt/time/trip/money offline flows remain on the roadmap. Desktop installation/runtime evidence is recorded separately for each OS in the verification record.

See [the offline contract](docs/offline-contract.md), [native setup](apps/mobile/README.md), [desktop setup](apps/desktop/README.md), and [verification](docs/verification.md). The current client workflows use fictional demo data; do not enter real business data.

## Requirements and agent entry point

Read [AGENTS.md](AGENTS.md), [initial implementation contract](docs/implementation-contract.md), and the [interview evidence snapshot](docs/interview-snapshot.json).

Canonical product specifications are in the iCloud Obsidian vault:

`/Users/fabiel/Library/Mobile Documents/iCloud~md~obsidian/Documents/obnotes/business-suite/business-suite hub.md`

Initial foundation: `NOTE-007`. Offline/native continuation: `NOTE-008 Offline first and native clients`. Windows/macOS extension: `NOTE-009 Windows and macOS desktop apps`. Shared backend and source publication: `NOTE-010`. Wezut naming: `NOTE-026`. Requirements distinguish user-confirmed behavior, engineering defaults and open decisions. Snapshot status describes the interview at capture time, not current implementation progress. For handoff from another computer, read the [portable requirements snapshot](docs/requirements/README.md), [implemented source map](docs/source-map.md) and [verification record](docs/verification.md).

## Checks and examples

- [Demo guide](docs/demo-account.md) and [order walkthrough](docs/first-release.md)
- [Source map](docs/source-map.md) and [client dependencies](vendor/README.md)
- [General file import](docs/data-import.md) and [teams](docs/teams.md)
- [Verification history](docs/verification.md) and [launch gates](<docs/requirements/business-suite launch readiness.md>)

`npm run test:demo` exercises the fictional browser account. `npm run test:release`, `test:e2e`, `test:offline` and the desktop integration runner start separate loopback platform processes and require a prepared backend checkout. Hosted test sessions should use only fictional data.

## Preview

These screenshots contain fictional local-demo data.

![Wezut demo workspace](docs/preview/operations-desktop-light.png)

[Dark mode](docs/preview/operations-desktop-dark.png) · [Tablet](docs/preview/operations-tablet-money.png) · [Phone](docs/preview/operations-phone-dark-money.png) · [Work and Money demo](docs/preview/desktop.png)

[Phone overview](docs/preview/phone-overview.png) · [Phone expense form](docs/preview/phone-expense.png) · [Offline queue](docs/preview/offline-phone.png) · [Mac app after offline restart](docs/preview/native-desktop-offline.png)

## Scope still to build

The full product includes receipts, customer deposits/partial payments and balances, grouped/partial worker reimbursements, quotes, job/visit management, timer/manual hours, trips, allocations, lightweight CRM, private attachments and professional-service integrations. Early slices do not remove any of those requirements. See the requirements and development queue for dependencies, open questions and migration gates.

## License and contributions

Copyright (C) 2026 Fabiel ([@fabielone](https://github.com/fabielone)).

The [repository is public](https://github.com/fabielone/business-suite). Wezut is licensed under **GNU AGPL version 3 only**
(`AGPL-3.0-only`). See [LICENSE](LICENSE) for the complete terms and
[LICENSING.md](LICENSING.md) for attribution, source-sharing and dependency
boundaries. This OSI-approved copyleft license permits commercial use and forks;
covered distributions and modified versions offered over a network must meet its
corresponding-source requirements. Preserve the required copyright and license
notices.

Fabiel is the sole maintainer of the official
[repository](https://github.com/fabielone/business-suite), with control over its
merges, roadmap and releases. Forks and pull requests are welcome: read
[CONTRIBUTING.md](CONTRIBUTING.md). Contributors retain rights to their own work;
maintainership does not imply control of independent compliant forks.

Hosted CI has a recorded startup failure before jobs run (see [verification](docs/verification.md)).
`private: true` in the npm manifests prevents accidental npm publication and is
independent of GitHub visibility. Source publication is not a production or app
store release.
