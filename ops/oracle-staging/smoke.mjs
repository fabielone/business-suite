// Run inside the API container via stdin. This probe is read-only.
import assert from 'node:assert/strict';
import pg from 'pg';

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try {
  const {
    rows: [role],
  } = await client.query(`
    SELECT current_database() AS db, current_user AS name, rolsuper, rolbypassrls,
           rolcreatedb, rolcreaterole, rolreplication,
           has_database_privilege(current_user,'identity_staging','CONNECT') AS identity_access,
           has_schema_privilege(current_user,'public','CREATE') AS can_create,
           has_table_privilege(current_user,'suite_schema_migrations','UPDATE') AS can_rewrite_history
    FROM pg_roles WHERE rolname = current_user
  `);
  assert.deepEqual(role, {
    db: 'suite_staging',
    name: 'business_suite_runtime',
    rolsuper: false,
    rolbypassrls: false,
    rolcreatedb: false,
    rolcreaterole: false,
    rolreplication: false,
    identity_access: false,
    can_create: false,
    can_rewrite_history: false,
  });
  const migrations = await client.query('SELECT name FROM suite_schema_migrations ORDER BY name');
  assert.ok(migrations.rows.some(({ name }) => name === '006_staff_and_order_tracking.sql'));
  const health = await fetch('http://127.0.0.1:4310/healthz');
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), { status: 'ok', demo: false });
  assert.equal((await fetch('http://auth:9999/health')).status, 200);
  assert.equal((await fetch('http://127.0.0.1:4310/v1/workspace')).status, 401);
  assert.equal((await fetch('http://127.0.0.1:4310/v2/workspaces')).status, 401);
  console.log(
    `Private API and Auth healthy. Runtime permissions verified. ${migrations.rowCount} migrations applied.`,
  );
} finally {
  await client.end();
}
