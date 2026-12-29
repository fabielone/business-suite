// Only the token issuer is a stand-in. This uses the built browser, real Fastify
// routes, signed JWTs, restricted cookies and fresh in-memory Postgres (PGlite).
import { createServer } from 'node:http';
import { randomBytes, randomUUID } from 'node:crypto';
import { SignJWT } from 'jose';
import { preview } from 'vite';
import { buildApp } from '../../apps/api/src/app.js';
import { DemoDatabase, migrate } from '../../apps/api/src/database.js';
import { emptyData, executeCommand } from '@suite/core/operations';

const host = '127.0.0.1';
const origin = 'http://' + host + ':5194';
const secret = randomBytes(48).toString('base64url');
const owner = randomUUID(),
  second = randomUUID(),
  space = randomUUID();
const issuer = 'http://' + host + ':5195';
const auth = { issuer, audience: 'authenticated', secret };
const identity = createServer(async (req, res) => {
  let body = '';
  for await (const chunk of req) body += chunk;
  const { email, password } = JSON.parse(body || '{}');
  res.setHeader('content-type', 'application/json');
  if (
    !req.url?.startsWith('/token?grant_type=password') ||
    !['owner@example.invalid', 'second@example.invalid'].includes(email) ||
    password !== 'fictional-browser-test'
  ) {
    res.writeHead(400).end('{}');
    return;
  }
  const token = await new SignJWT({ email, user_metadata: { name: 'Demo owner' } })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(email.startsWith('owner') ? owner : second)
    .setAudience(auth.audience)
    .setIssuer(issuer)
    .setIssuedAt()
    .setExpirationTime('10m')
    .sign(new TextEncoder().encode(secret));
  res.end(JSON.stringify({ access_token: token, refresh_token: randomUUID(), expires_in: 600 }));
});
await new Promise<void>((resolve) => identity.listen(5195, host, resolve));
process.env.SUITE_AUTH_INTERNAL_URL = issuer;
process.env.SUITE_SECURE_COOKIES = 'false';
delete process.env.WEZUT_OPENAI_API_KEY;
const db = new DemoDatabase();
await migrate(db);
const data = executeCommand(emptyData(), {
  id: space,
  workspaceId: space,
  type: 'workspace.create',
  payload: { name: 'Example Studio', preset: 'signage' },
});
await db.query('INSERT INTO suite_spaces(id,owner_id,config,revision) VALUES($1,$2,$3::jsonb,1)', [
  space,
  owner,
  JSON.stringify(data.workspaces[0]),
]);
for (const [user, email, role] of [
  [owner, 'owner@example.invalid', 'owner'],
  [second, 'second@example.invalid', 'manager'],
])
  await db.query(
    'INSERT INTO suite_space_members(space_id,user_id,email,name,role) VALUES($1,$2,$3,$3,$4)',
    [space, user, email, role],
  );
const app = buildApp({ mode: 'real', auth, database: db, allowedOrigins: [origin] });
await app.listen({ host, port: 5196 });
const server = await preview({
  configFile: false,
  root: 'apps/web',
  build: { outDir: 'dist-operations' },
  preview: {
    host,
    port: 5194,
    strictPort: true,
    proxy: {
      '/sharedapi': {
        target: 'http://127.0.0.1:5196',
        rewrite: (path) => path.replace(/^\/sharedapi/, ''),
      },
    },
  },
});
async function close() {
  await server.close();
  await app.close();
  identity.close();
  await db.close();
}
process.once('SIGTERM', () => void close());
process.once('SIGINT', () => void close());
