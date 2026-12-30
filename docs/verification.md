# Verification records

**Reading the historical evidence after NOTE-028.** Paths and commands below refer to their original revisions. The [current repository map](source-map.md) places the API, business rules, schema, server tests and deployment tools in `backend/platform`. Use the [current test instructions](local-development.md) to repeat checks. These past results do not certify a new deployment.

NOTE-008 added offline and native foundations after NOTE-007. Both records describe the implementation at their respective dates.

## NOTE-007 initial foundation

Scope: local source, fictional fixtures, embedded PostgreSQL and Chromium. This is not a deployed system, completed replacement, legal/security certification or migration result.

## Checks actually executed

| Check | Result | Evidence and limits |
|---|---|---|
| `npm install` | Passed; 141 packages initially added, zero reported vulnerabilities at install | Lockfile committed; this registry snapshot is not a security guarantee |
| `npm run check` | Passed | TypeScript 5.9.3; core, API and web |
| `npm test` | 11 passed, 0 failed | `apps/api/test/backend.test.ts`; PGlite 0.5.11 |
| `npm run build` / `npm run build:demo` | Passed for core, API, default web and explicit demo build | React 19.3.1, Vite 7.3.7, Fastify 5.12.7; actual host Node 25.5.0/npm11.8.0 |
| `npm run test:e2e` | 8 connected Chromium flows passed | `tests/e2e/work-money.spec.ts`; Playwright1.64.1 |
| `npm run format:check` | Passed after final formatting | Source formatted for other agents to review; no minified application source |
| Real server launched with configuration removed | Exited1 with configuration-required error | No successful demo fallback or database connection attempted |
| Visual checks | Desktop1440×1000 and phone390×844 inspected; width320 checked for horizontal overflow | Ignored screenshots generated under `test-results/`; fictional data only |
| Independent code review | No demonstrated serious auth/isolation defect found in the bounded slice | Another agent reviewed code; not an exhaustive security audit |

The backend scenarios cover active grants/modules/membership, business and assignment scope, foreign links, price redaction, server-controlled payer, missing-receipt reason, self-approval denial, stale versions, command replay/key conflicts, audit rollback/immutability, JWT claim/signature/expiry failures and hostile demo origins. Tests also execute a complete API flow with the exact restricted runtime grants documented in `db/README.md` and check RLS/context reset. The simultaneous embedded test is serialized by PGlite: **real PostgreSQL concurrent-session behavior remains unverified**.

Browser checks include manager assignment → worker completion → worker expense → manager review; worker review-note visibility; retry after the API commits but its response is lost (exactly one expense); stale job and expense-review recovery; failed API access without fixture fallback; revoked workspace access clearing cached data; mobile actions and modal behavior; production-mode setup-only screen with no business requests.

## Issues found and resolved

- Review notes were initially not visible to the submitting worker; authorized rows now display them.
- A review conflict originally required closing the form; explicit refresh now preserves the review-note draft and refuses to overwrite an already-reviewed expense.
- Cached data after failed workspace refresh is now cleared.
- Small-screen supporting text and the action panel were adjusted after screenshot inspection; record-version implementation details were removed from the user screen.
- The first browser run passed all six then-existing flows but its test server teardown left detached children running. Those task-owned processes were stopped; graceful SIGTERM shutdown was added and the expanded eight-flow run exited normally in6seconds.
- Startup database-role ownership checks were broadened and safe transport/unknown-route error shapes aligned.

## Checks not performed

- Docker/real PostgreSQL boot, pg pool/network/concurrent-session behavior, deployed migrations or restore: Docker daemon unavailable on initial inspection; no existing shared stack was touched.
- Actual GoTrue/provider sign-in, invitations, session revocation, live frontend/auth integration or account provisioning.
- Receipt upload/download/retention, payment/reimbursement correctness, time/trip capture or other features not implemented yet.
- Legacy code/data reconciliation, imports, external integration delivery, production monitoring or Vercel/VPS deployment.
- CI on GitHub: workflow file is prepared, but no remote repository or hosted CI run exists.
- Complete WCAG audit, physical-device/keyboard testing, offline sync or native clients. Browser checks cover the documented local layouts only.

## Source and specification state

`docs/source-map.md` inventories implemented paths. Final requirements export validation found 15 notes, approximately 15,147 words, 140 resolved wikilinks, zero broken links and matching hashes for all portable copies. Product requirements are canonical in the user's Obsidian `business-suite` folder; `docs/requirements` is its dated portable snapshot. Snapshot provenance is recorded separately from test evidence. The exact product name, license and unanswered workflow decisions remain open. See the NOTE-007 report in the vault for final repository state and handoff.

## NOTE-008 offline/native foundation — 2026-10-23

**Implemented:** Android/iOS React Native + Expo source (`apps/mobile`), native SQLite adapter, browser IndexedDB adapter and generated offline shell, shared durable command queue (`packages/offline`), API demo-generation guard and16 revised product notes. Supported offline capture is missing-receipt expense submission and job-completion requests. Confirmed work remains readable after a prepared browser is disconnected/reopened. Queued work is visibly separate from confirmed work and never treated as approved/paid. Initial job creation/expense review remain online in the browser; remaining modules are still outstanding.

**Checks passed:** Node22.23.4, TypeScript6.0.3; `npm run check`; `npm test` (16 shared queue +12 API +2 native money parsing tests); `npm run build`; `npm run build:mobile` and `npm run build:mobile:demo` (Android+iOS Hermes exports in both modes); `expo install --check` (dependencies up to date); `npm run test:e2e` (8 connected Chromium flows); `npm run test:offline` (2 built-shell offline/reconnect scenarios); formatting and Git whitespace checks. Desktop and390px offline screenshots were inspected;320px browser overflow was checked. Screenshot: [offline phone](/Users/fabiel/Desktop/business-suite/docs/preview/offline-phone.png).

**Meaningful failure coverage:** save-before-send; lost server response and local acknowledgement failure retain the same key; concurrent captures; account/business isolation; malformed persisted paths/bodies cannot replay arbitrary commands; stale versions remain conflicts; denial clears protected snapshots and locks replay; new demo generation blocks old requests; late acknowledgements cannot repopulate reset local state. Browser tests disconnect, reload, save, reload again and reconnect to exactly one server expense; pending completion does not show as confirmed. Service-worker cache contains no API responses.

**Limits:** Shared engine tests use a serialized JSON adapter; API uses PGlite, not real PostgreSQL concurrency. Native source/type/bundles are verified, but no Expo Go/development client was installed on a simulator and no native UI, actual SQLite runtime, OS termination, physical device, Xcode/Gradle binary, signing or store distribution was tested. Native setup is deliberately simulator-only fictional demo; actual devices/live mode remain setup-only until real auth/service configuration/local privacy controls exist. Browser storage is subject to browser eviction; offline onboarding, encryption/retention, durable receipt blobs, full sync recovery/migrations and all remaining workflows require implementation. Windows/macOS installable clients remain an unanswered packaging priority. No deployment, legacy migration, remote push or shared-backend changes.

**Dependency finding:** `npm audit` reports5 high entries in the Expo development-toolchain dependency tree, driven by [node-forge signature verification](https://github.com/advisories/GHSA-86w9-cpqp-85rv) and [Zod oversized collections](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5). Registry inspection found node-forge1.4.0 still latest; Expo CLI uses Zod3.25.76 while the advisory's fixed version is4.6.6+. No forced major downgrade/override was applied. Resolve/review these before release or enabling signing/update workflows; passing functional checks is not release security clearance. The initial Node25 unsupported-engine warnings were resolved for final checks by using supported Node22; the initial TypeScript5.9 compatibility recommendation was resolved by aligning all workspaces to6.0.3. One npm-exec wrapper invocation failed with usage help and was corrected; the actual Expo dependency check passed.

Run `npm run demo:offline` for the built browser demo; run `npm run mobile:demo` alongside the API for the native development entry. Read [offline contract](/Users/fabiel/Desktop/business-suite/docs/offline-contract.md) and [native instructions](/Users/fabiel/Desktop/business-suite/apps/mobile/README.md). These results complete the scoped local extension, not the full business replacement.

## NOTE-009 Windows/macOS desktop foundation — 2026-10-24

**Implemented:** `apps/desktop` bundles the React interface in Electron45.0.0/electron-builder26.18.0, sharing IndexedDB and the existing offline engine. Separate immutable setup/demo build metadata, profiles, application IDs and titles prevent silent demo fallback. The sandboxed isolated renderer has no Node globals and only a three-field preload API; validated main-process requests use a fixed loopback origin, a64KiB cap, ten-second deadline, no credentials/redirects and a direct proxy setting. The server still decides permissions and acceptance. Browser mode ignores an injected desktop-shaped object. Windows/macOS are now current canonical requirements.

Host: macOS27.0.1 build26A434, arm64; Node22.23.4. Local work only.

| Check actually executed | Result and boundary |
|---|---|
| Workspace type checks | Passed for core/offline/API/web/mobile/desktop |
| Unit/API checks | 38 passed in aggregate:16 shared offline,12 API,2 mobile parsing and8 desktop security/bridge; PGlite remains embedded |
| Desktop runtime | All3 Playwright Electron scenarios passed on macOS: isolation/CSP/IPC/navigation, setup refusal despite `--demo`, two-intent outage/quit/reopen/account-isolation/stable-ID/exactly-once sync |
| Packaged Mac smoke | Generated `.app` launched with `isPackaged=true`, arm64, `suite://app/`, demo bridge/no renderer Node; no Vite/API running; expected connect-once empty/offline state |
| Renderer/builds | Setup+demo desktop renderers and shell compile/stage; default+demo browser and API builds passed |
| Browser regressions | 8 connected flows and2 built-shell offline flows passed |
| macOS packages | Demo arm64 DMG and ZIP built; DMG checksum and ZIP CRC passed; signing deliberately skipped/not notarized |
| Windows package | Demo x64 ZIP built; CRC passed and executable identified as PE32+ x86-64. No Windows execution |
| Windows NSIS | Failed cross-build: downloaded macOS `makensis` is x86_64 and cannot spawn on this ARM host (error -86). Native Windows build command/manual CI is prepared, not executed |
| Formatting/whitespace | Prettier and `git diff --check` passed |
| Dependency audit | Still5 high entries in Expo development-toolchain tree (node-forge/Zod); no forced incompatible downgrade/override |

**Issues resolved:** exact-document IPC validation originally rejected `#main` after the accessibility skip link. It now permits same-document fragments while refusing query/other document/frame/origin. Regression verified in pure tests and actual Electron. Test assertions were corrected for Electron cancelling external navigation (Playwright's pending URL could be blank despite unchanged committed document) and the fictional role picker resetting its session on restart; the correct worker queue remained durable. The first packaged cold-start assertion incorrectly expected a downloaded workspace without an API; it was corrected to require the honest connect-once screen. An initial full unit run raced the new skip-link regression before its source fix; the desktop eight-test rerun passed.

**Artifacts:** ignored under `apps/desktop/artifacts/demo`: `Business Suite Demo-0.1.0-mac-arm64.dmg`, `Business Suite Demo-0.1.0-mac-arm64.zip`, `Business Suite Demo-0.1.0-win-x64.zip`. Hashes/sizes are in the NOTE-009 vault report. The desktop demo still needs the local ephemeral API for first preparation/synchronization; no backend is packaged into the app. Screens themselves launch offline. Artifact generation does not prove an installed updater/uninstaller.

**Still unverified/unimplemented:** Windows runtime/installer; Intel Mac/Windows ARM; minimum supported OS matrix; signing, notarization, OS trust/install/uninstall walkthrough; upgrades/downgrades/crash recovery; real login/device provisioning/local encryption and privacy; full receipt/money/time/trip/CRM/Resources flows. Android/iOS source and exports were verified in NOTE-008, not rerun or newly device-tested here. No remote CI run, push, deployment, old-app removal or migration. The local desktop foundation is ready for continued development, not live business use.

Desktop runtime previews: [pending work after restart](preview/native-desktop-offline.png) and [after reconnect](preview/native-desktop-reconnected.png). Captured from the actual macOS Electron runtime using fictional records.

Final NOTE-009 requirements export:17 canonical notes,17 verified source hashes and207 resolved wikilinks with zero broken targets. Export time is recorded in `docs/requirements/snapshot.json`.

## NOTE-010 shared Docker backend — 2026-10-24

Deployment target: existing `lean-backend` Docker host, independent `business_suite` database/Auth/API. PostgreSQL17.11, Node22.23.4 production image. Local and public HTTPS health returns `demo:false`. No client login/cutover or production-ready claim.

Actual checks passed:
- Production Docker build and check-stage image build; nonroot service runs with a read-only root and restricted database login.
- `npm run check` across all workspaces; `npm test`:38 shared/API/desktop/native tests.
- `tests/postgres/verify.ts`:9 groups on a disposable real PostgreSQL database, including concurrent replay/version races, restricted grants, RLS, context reset and migration checksums. Temporary database/login/private env removed.
- `python3 ops/test_deploy_shared.py -v`:7 staged configuration/rollback/token/backup tests. `python3 ops/lean-backend/test_adapter.py --backend /Users/fabiel/Desktop/backend -v`:5 generator/installer tests.
- `ops/verify_deployed.py`:8 live Auth/API verification groups, including actual password-issued JWTs, denied permissions, CORS, job/expense commands and persistence across an API-only restart. Two fictional accounts and marked test tenant removed; no email sent.
- Runtime login cannot CONNECT to any of7 peer app databases. All21 prior containers retain their IDs; start times unchanged except shared gateway; prior healthy services remain healthy.
- Complete pre/post deployment private backups. Suite archive restored into a temporary same-cluster DB with `--no-owner --no-privileges`; table/RLS/migration/count/audit-trigger fingerprint matched. Temp DB removed. This is an empty-data schema restore drill, not fresh-host role or off-site disaster recovery.
- Configured credential-value scan:127 current source files and187 historical Git blobs checked against32 private values, zero matches. Final pre-push source scan repeated after documentation export.

The public endpoint is `https://api-dev.fabiel.org/apps/business_suite/api/healthz`. Authenticated smoke requests used the local gateway; public health used HTTPS. Web/mobile/desktop real identity, offline local-data security, native-device release, receipt storage, full workflows and legacy migration remain unfinished. No UI change occurred in NOTE-010; prior UI evidence is retained above. GitHub publication/CI evidence is recorded after push in the final task report.

### GitHub publication and CI outcome

Source commit `25d2acd1592998af3d8a88fa9616524ac11de394` was pushed to private [fabielone/business-suite](https://github.com/fabielone/business-suite), branch main, and matched `git ls-remote`. The first push required the user to authorize GitHub CLI's workflow scope; that authorization was completed. Commit `ca329c4631bc51df5980c0ec2ee7f16317e3763a` adds a manual workflow trigger without changing deployed application code.

The initial push run40119290812 and subsequent push/manual runs40119507838/40119507706 all reported `startup_failure` before creating jobs. [Manual run details](https://github.com/fabielone/business-suite/actions/runs/40119507706). GitHub Actions is enabled for the repository, both workflows are registered, and actionlint1.7.12 validates both without diagnostics. GitHub API/CLI returns no specific annotation; the exact startup cause remains unresolved. **No hosted CI test pass is claimed.** The successful local and deployed checks above are independent evidence. Documentation-only commits record the handoff and are configured to skip source checks; GitHub still emits a pre-job startup failure even for these pushes.

## NOTE-018 launch readiness review — 2026-11-17

Scope: repository review, dependency update and process documentation on branch `note-018-launch-readiness`. No application behavior changed. Host macOS 27.0, Node 25.5.0 (outside the supported Node 22 line; `.nvmrc` remains 22).

| Check actually executed | Result |
|---|---|
| `npm audit fix` (non-breaking) | `package-lock.json` only. High advisories cleared (node-forge, Zod, glob). 8 moderate remain: `minimatch` under electron-builder and Expo build tooling, fixable only with `--force` major changes, not applied |
| `npm run check` | Passed for core, offline, API, web, mobile, desktop |
| `npm test` | 92 passed, 0 failed: 50 core, 16 offline, 16 API, 8 desktop, 2 mobile |
| `npm run build` | Passed |
| `npm run build:mobile` | Android and iOS export passed |
| GitHub Actions run 44090490899 | Did not start. Annotation: "The job was not started because your account is locked due to a billing issue." This is the cause of every hosted failure since publication; the workflow files are not at fault |

Not run in this task: Playwright browser, offline, demo and operations suites; real-PostgreSQL checks; Electron runtime; local or deployed backend verifiers. Their last results are in the sections above. Launch gaps and their status are tracked in `docs/requirements/business-suite launch readiness.md`.

## NOTE-019 import of projects and orders — 2026-11-17

Scope: `deal.import` and `project.import` commands, their preview and screen, on branch `note-019-data-import`. Local only, fictional data, host Node 25.5.0. The browser demo runs the shared command engine in the browser; the API and PostgreSQL path was not exercised.

| Check actually executed | Result |
|---|---|
| `npm run check` | Passed, all workspaces |
| `npm test` | 99 passed, 0 failed: 57 core (7 new in `record-import.test.ts`), 16 offline, 16 API, 8 desktop, 2 mobile |
| `npm run format:check`, `npm run build` | Passed |
| `npm run test:demo` | 1 showcase flow passed |
| `npm run test:e2e` | 8 connected flows passed |
| Manual browser, 1280 px, demo workspace | Pipeline import of a 7-row file: 2 new, 1 repeated, 4 left out with reasons (ambiguous amount `1.234`, unknown stage, missing title, 31/02 date). After import, open projects 8 → 10 and pipeline value rose by exactly MX$17,300.50. Loading the same file again offered 0 rows |
| Manual browser, 375 px | Orders import with Spanish headings mapped without correction; 3 orders created as Order 4–6, all awaiting release; no horizontal page scroll after two fixes found here (panel grid column, wrapping problem text) |

New tests cover: amount and date parsing including refused cases; header mapping; customer matching and single creation; repeat import adds nothing; orders created unreleased with no payment or expense; company-only rows; denied roles and the `contacts.write` requirement; whole-batch rejection with row number; an automation that fires for a hand-saved project does not fire for an imported one.

Not run: operations suite against a real local backend (`SUITE_LOCAL_E2E`), real-PostgreSQL checks, offline suite, desktop and mobile. No API-level test of the new commands; authorization is tested through the shared `authorizeCommand` the API calls. Files larger than a few rows were not timed.

## NOTE-020 operations API security review — 2026-11-17

Scope and findings: [security review](security-review-2026-11.md). Branch `note-020-operations-api-security`, local only, host Node 25.5.0, PGlite for API tests.

| Check actually executed | Result |
|---|---|
| Probe before the fix | A collaborator changed a member contact's email to their own and then clocked in as that member. Confirmed S1 |
| `npm test` | 107 passed, 0 failed: 60 core (3 new, `member-identity.test.ts`), 16 offline, 21 API (5 new, `operations-security.test.ts`), 8 desktop, 2 mobile |
| Mutation check | With the owner guard removed, the invitation test fails with `'viewer' !== 'owner'` |
| `npm run check`, `format:check`, `build` | Passed |
| `npm run test:demo`, `npm run test:e2e` | 1 and 8 browser flows passed; the new team-member rule did not break the showcase |

Not run: real-PostgreSQL checks, local or deployed backend verifiers, operations browser suite against a real backend. The new environment settings are not applied to any deployment. The error logging change has no test. Sign-in in the API tests uses a stand-in service, not GoTrue.

## NOTE-026 · Wezut name and icons · 2026-12-26

CR-005 and BS-DEC-001 confirm Wezut as the product name. The private npm root is now `wezut`. Workspace packages, app IDs, the desktop profile path and origin, database names, service routes, authentication context and backup format are unchanged. The legacy Docker adapter and its marker remain byte-for-byte unchanged because installation checks their identity.

| Local check on macOS with Node 26.4.0 | Result |
|---|---|
| `npm run check`, `npm run format:check`, `npm test` | Passed all type and formatting checks and 107 workspace tests. |
| `npm run build`, operations web build, `npm run test:e2e`, `npm run test:offline` | Builds passed. Eight connected browser tests and two offline tests passed, including setup and demo titles, the install manifest, offline reload and replay. |
| `npm run test:demo` | Two tests passed, including export and restore preview of the existing version 1 backup format. A concurrent build interrupted the initial showcase run. Both isolated reruns passed. |
| Operations UI | The three-workspace example in `tests/operations/browser.spec.ts` passed against a local Vite preview. Four additional Chromium checks passed at 375 and 1280 px in light and dark mode, including the W mark on sign-in and horizontal overflow checks. Also captured an 820 px tablet view. [Desktop](preview/operations-desktop-light.png) · [Dark](preview/operations-desktop-dark.png) · [Tablet](preview/operations-tablet-money.png) · [Phone](preview/operations-phone-dark-money.png) |
| Desktop | Setup renderer and desktop demo builds passed. Three Electron tests passed on macOS, including mode-specific names and offline restart. Unsigned x64 macOS and Windows demo directories were packaged locally. Checked the Mac display name, application ID and icon, and the Windows executable name, product metadata and converted icon. |
| `npm run build:mobile` | Both iOS and Android Expo bundles exported. Verified the 1024 px mobile launcher image has no alpha channel. |
| `python3 -B ops/test_deploy_shared.py -v` | Seven synthetic deployment-plan tests passed. No services changed. |
| Requirements | Verified 25 source hashes, local Markdown links and product references in current notes. The export includes the intervening vault reorganization and omits private planning details. |

No production deployment, DNS change, hosted sign-in, live backend verification, OS installer test, Windows runtime test, physical-device test or release signing was part of this check.
