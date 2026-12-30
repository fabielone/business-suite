# Wezut test web host

The root Dockerfile builds only the browser app. It uses the same pinned core and SDK as offline Wezut. Caddy serves the built shell on port 8080 as an unprivileged user. TLS terminates at the approved HTTPS gateway. The container has no host port binding by default.

The private backend test Compose entry is `platform/compose.oracle-test.yaml`. It builds this Dockerfile from a reviewed public client commit. Only the web container joins the HTTPS network. Its private connection to `api:4310` exposes the same-origin `/sharedapi/healthz`, `/sharedapi/v1/` and `/sharedapi/v2/` routes. The front end never receives database credentials or an administrator token. Configure the same external origin in the platform. Keep signup closed. Obtain a test invitation privately from the operator. Do not enter real customer records.

Use `npm run build:release` for a standalone static build at `apps/web/dist-operations`. Any alternate host needs the same HTTPS gateway behavior. Preserve cookie and Origin headers, the account pinning header, no-store for API responses and a service worker scope that cannot cache those responses. Never expose a demo backend to the Internet.

For an integration test with the actual gateway, install Caddy 2.11.7 on the test machine and set `WEZUT_TEST_CADDY=1` for `npm run test:release`. The test runs the gateway on loopback, starts a temporary test API from a compatible backend checkout and exercises the built app. The default release test uses the Vite preview proxy.
