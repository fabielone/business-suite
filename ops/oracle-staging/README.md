# Oracle staging backend

Run this Compose service in the **staging** environment of the Business Suite Dokploy project. It starts PostgreSQL 17, GoTrue and the Fastify API on one internal Docker network. Vercel hosts the frontend separately. This first deployment has no public domain, no sample accounts and no enrollment.

## First deployment

1. Create a Docker Compose service using this repository as its Git source. Select the reviewed revision and set the Compose path to `./compose.oracle-staging.yaml`. Leave automatic deployment off while testing a branch.
2. Set five independent, randomly generated 64-character hex values in the service Environment editor. Use `STAGING_ADMIN_PASSWORD`, `STAGING_OWNER_PASSWORD`, `STAGING_RUNTIME_PASSWORD`, `STAGING_AUTH_PASSWORD` and `STAGING_JWT_SECRET`. Keep these values stable across deployments. Changing an environment value on its own cannot rotate an existing database password.
3. Leave Domains empty. Use the network defined by Compose. Inspect the rendered service configuration for unexpected shared networks or port bindings before deploying. The named volume belongs to the service's Compose project. Keep its project name stable.
4. Deploy. The bootstrap job creates roles and the identity database. The migration job applies the application's checksum-tracked migrations as the schema owner. The grants job gives the API its table permissions. These three jobs should exit successfully. The database, Auth and API should stay healthy.
5. Run the read-only smoke check in the API container. From a checkout against a local Docker host, use the command below with the same Compose project and environment file used to start the service. In Dokploy's API service terminal run `node /app/staging-smoke.mjs` if using the staging target.

```sh
docker compose -p suite-staging --env-file /private/path/staging.env \
  -f compose.oracle-staging.yaml exec -T api node /app/staging-smoke.mjs
```

The check verifies API and Auth health, anonymous request rejection, the applied schema and the runtime role's lack of access to the identity database. Re-deploy with the same settings and repeat the check. The database system identifier and migration timestamps should survive.

## Data and release boundaries

The database volume holds `suite_staging` and `identity_staging`. Only the one-time bootstrap job receives the cluster admin password in addition to the database container. The API connects as `business_suite_runtime`. GoTrue owns only the identity database. Bootstrap never resets users or records.

Stop the service through Dokploy to pause it. Keep its named volume and credentials. Before adding a public API route, configure the final HTTPS issuer, allowed Vercel origins and auth redirects for that environment. Before production, verify off-host backups and recovery, and promote a tested image digest.

[Dokploy Compose configuration and storage](https://docs.dokploy.com/docs/core/docker-compose)
