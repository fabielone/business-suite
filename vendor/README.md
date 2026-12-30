# Pinned client dependencies

`backend/platform` owns `@suite/core` and `@suite/sdk`. These npm archives are release inputs, including their exact TypeScript sources, configuration and AGPL-3.0-only notices. Review with `tar -tzf` or extract into an empty directory. They contain no server runtime, database access, deployment settings or private app configurations.

## Updating the client

1. Change business rules or transport in the platform repository. Increment the changed package versions and align consumers in that repository. Do not replace the bytes for an already published version.
2. In `backend/platform`, run `npm ci`, `npm run check`, `npm test` and `npm run pack:clients`.
3. Copy the manifest and the two archives named in it from `platform/artifacts/clients` into this folder. Update the root file dependencies and the appropriate app and offline dependency versions. Run `npm install --ignore-scripts` to refresh the client lockfile. Retire unused archives after checking the lock.
4. Run `npm run platform:verify -- --compare`, `npm run check`, `npm test`, `npm run build:release` and `npm run test:release`. The comparison accepts `SUITE_BACKEND_ROOT` for a nonsibling checkout. Pull requests should identify both tested commits.

The normal client build needs only this repository and its locked npm dependencies. The browser demo and offline engine use the same packaged rules for provisional decisions. Only the authenticated server can confirm real changes.
