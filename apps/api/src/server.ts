import { PostgresDatabase, verifyRuntimeSchema } from './database.js';
import { authConfig } from './auth.js';
import { buildApp } from './app.js';
import { registerStaticApp } from './static-app.js';

// Read/validate authentication before attempting any connection. No fixture
// initialization or auth-failure fallback can start the demo process.
const auth = authConfig(process.env);
if (!process.env.DATABASE_URL)
  throw new Error(
    'DATABASE_URL is required. Run migrations separately before starting the real API.',
  );
const port = Number(process.env.API_PORT ?? 4310);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('API_PORT is invalid.');
const database = new PostgresDatabase(process.env.DATABASE_URL);
try {
  const role = (
    await database.query<{
      rolsuper: boolean;
      rolbypassrls: boolean;
      owns_tables: boolean;
      elevated: boolean;
    }>(
      "SELECT r.rolsuper,r.rolbypassrls,(r.rolcreatedb OR r.rolcreaterole OR r.rolreplication OR pg_has_role(current_user,(SELECT datdba FROM pg_database WHERE datname=current_database()),'MEMBER')) AS elevated,EXISTS(SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace " +
        "WHERE pg_has_role(current_user,c.relowner,'USAGE') AND n.nspname='public' AND c.relkind IN ('r','p')) AS owns_tables " +
        'FROM pg_roles r WHERE r.rolname=current_user',
    )
  ).rows[0];
  if (!role || role.rolsuper || role.rolbypassrls || role.owns_tables || role.elevated) {
    throw new Error(
      'The real API requires a non-owner PostgreSQL role without SUPERUSER or BYPASSRLS.',
    );
  }
  await verifyRuntimeSchema(database);
  const list = (value: string | undefined) =>
    (value ?? '')
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  // Trusting every sender would let anyone forge their address; name the proxies exactly.
  const trustedProxies = list(process.env.API_TRUSTED_PROXIES);
  if (trustedProxies.some((proxy) => !/^[0-9a-fA-F:.]+(\/\d{1,3})?$/.test(proxy)))
    throw new Error('API_TRUSTED_PROXIES must list IP addresses or CIDR ranges, comma separated.');
  const app = buildApp({
    database,
    mode: 'real',
    auth,
    trustedProxies,
    cookiePath: process.env.SUITE_COOKIE_PATH || '/',
    allowedOrigins: (process.env.API_ALLOWED_ORIGINS ?? '')
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
  });
  app.addHook('onClose', () => database.close());
  if (process.env.SUITE_WEB_DIRECTORY) registerStaticApp(app, process.env.SUITE_WEB_DIRECTORY);
  for (const signal of ['SIGINT', 'SIGTERM'])
    process.once(signal, () => {
      void app.close();
    });
  await app.listen({ host: process.env.API_HOST ?? '127.0.0.1', port });
  console.log('Wezut authenticated API listening on port ' + port + '. Demo headers are ignored.');
} catch (error) {
  await database.close();
  throw error;
}
