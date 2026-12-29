import { after, afterEach, before, beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { SignJWT } from 'jose';
import { DemoDatabase, migrate } from '../src/database.js';
import { buildApp } from '../src/app.js';
import { emptyData, executeCommand } from '@suite/core/operations';

const auth = {
  issuer: 'https://auth.example.test',
  audience: 'authenticated',
  secret: 'test-only-secret-not-a-production-credential-0123456789',
};
const APP_ORIGIN = 'https://suite.example.test';
const token = (id: string, email: string) =>
  new SignJWT({ email, user_metadata: { name: email.split('@')[0] } })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuer(auth.issuer)
    .setAudience(auth.audience)
    .setSubject(id)
    .setIssuedAt()
    .setExpirationTime('10m')
    .sign(new TextEncoder().encode(auth.secret));
const sha = (value: string) => createHash('sha256').update(value).digest('hex');

describe('operations API security (PGlite, stand-in sign-in service)', () => {
  let db: DemoDatabase;
  let app: ReturnType<typeof buildApp>;
  let upstream: Server;
  const space = randomUUID();
  const owner = { id: randomUUID(), email: 'owner@example.com' };
  const sales = { id: randomUUID(), email: 'sales@example.com' };
  const viewer = { id: randomUUID(), email: 'viewer@example.com' };
  const bearer = async (user: { id: string; email: string }) => ({
    authorization: `Bearer ${await token(user.id, user.email)}`,
  });
  const command = async (
    user: { id: string; email: string },
    type: string,
    payload: Record<string, unknown>,
  ) =>
    app.inject({
      method: 'POST',
      url: `/v2/workspaces/${space}/commands`,
      headers: await bearer(user),
      payload: { id: randomUUID(), workspaceId: space, type, payload },
    });

  before(async () => {
    // Answers password sign-in the way the real service does, for owner@example.com only.
    upstream = createServer((request, response) => {
      let body = '';
      request.on('data', (chunk) => (body += chunk));
      request.on('end', async () => {
        const sent = JSON.parse(body || '{}') as { email?: string; password?: string };
        response.setHeader('content-type', 'application/json');
        if (request.url?.startsWith('/token') && sent.email === owner.email && sent.password) {
          response.end(
            JSON.stringify({
              access_token: await token(owner.id, owner.email),
              refresh_token: 'stand-in-refresh',
              expires_in: 600,
            }),
          );
        } else {
          response.statusCode = 400;
          response.end(JSON.stringify({ error: 'invalid_grant' }));
        }
      });
    });
    await new Promise<void>((resolve) => upstream.listen(0, '127.0.0.1', resolve));
    process.env.SUITE_AUTH_INTERNAL_URL = `http://127.0.0.1:${(upstream.address() as AddressInfo).port}`;
  });
  after(async () => {
    delete process.env.SUITE_AUTH_INTERNAL_URL;
    await new Promise((resolve) => upstream.close(resolve));
  });
  const start = (options: { trustedProxies?: string[]; cookiePath?: string } = {}) =>
    buildApp({ database: db, mode: 'real', auth, allowedOrigins: [APP_ORIGIN], ...options });
  beforeEach(async () => {
    db = new DemoDatabase();
    await migrate(db);
    const data = executeCommand(emptyData(), {
      id: space,
      workspaceId: space,
      type: 'workspace.create',
      payload: { name: 'Example signs', preset: 'signage' },
    });
    await db.query(
      'INSERT INTO suite_spaces(id,owner_id,config,revision) VALUES($1,$2,$3::jsonb,1)',
      [space, owner.id, JSON.stringify(data.workspaces[0])],
    );
    for (const [user, role] of [
      [owner, 'owner'],
      [sales, 'collaborator'],
      [viewer, 'viewer'],
    ] as const)
      await db.query(
        'INSERT INTO suite_space_members(space_id,user_id,email,name,role) VALUES($1,$2,$3,$4,$5)',
        [space, user.id, user.email, user.email, role],
      );
    app = start();
  });
  afterEach(async () => {
    await app.close();
    await db.close();
  });

  test('a contact editor cannot take over a team member through the API', async () => {
    const member = {
      name: 'Alex',
      kind: 'member',
      email: 'alex@example.com',
      phone: '',
      url: '',
      notes: '',
      company: '',
    };
    const created = await command(owner, 'contact.save', member);
    assert.equal(created.statusCode, 200, created.body);
    const alex = (
      await db.query<{ id: string }>('SELECT id FROM suite_contacts WHERE space_id=$1', [space])
    ).rows[0]!;
    const hijack = await command(sales, 'contact.save', {
      ...member,
      id: alex.id,
      email: sales.email,
    });
    assert.equal(hijack.statusCode, 403, hijack.body);
    assert.match(hijack.body, /owner or manager/);
    const stored = await db.query<{ payload: { email: string } }>(
      'SELECT payload FROM suite_contacts WHERE space_id=$1',
      [space],
    );
    assert.equal(stored.rows[0]!.payload.email, 'alex@example.com');
    const clock = await command(sales, 'time.clockIn', { memberId: alex.id });
    assert.equal(clock.statusCode, 403, clock.body);
  });

  test('only an owner can bind one active staff record to one account. Matching email grants nothing', async () => {
    const created = await command(owner, 'contact.save', {
      name: 'Fictional staff',
      kind: 'member',
      email: sales.email,
      phone: '',
      url: '',
      notes: '',
      company: '',
    });
    assert.equal(created.statusCode, 200, created.body);
    const memberId = created.json().data.contacts[0].id;
    const link = async (actor: typeof owner, id: string, value: string | null) =>
      app.inject({
        method: 'POST',
        url: '/v2/workspaces/' + space + '/members/link',
        headers: await bearer(actor),
        payload: { id, memberId: value },
      });
    const detail = async () =>
      (await app.inject({ url: '/v2/workspaces/' + space, headers: await bearer(sales) })).json();
    assert.equal((await detail()).memberId, null);
    assert.equal((await command(sales, 'time.clockIn', { memberId })).statusCode, 403);
    assert.equal((await link(sales, sales.id, memberId)).statusCode, 403);
    assert.equal((await link(owner, sales.id, 'absent')).statusCode, 400);
    assert.equal((await link(owner, sales.id, memberId)).statusCode, 200);
    assert.equal((await link(owner, viewer.id, memberId)).statusCode, 409);
    assert.equal((await detail()).memberId, memberId);
    const list = await app.inject({ url: '/v2/workspaces', headers: await bearer(sales) });
    assert.equal(list.json().workspaces[0].memberId, memberId);
    const clock = await command(sales, 'time.clockIn', { memberId });
    assert.equal(clock.statusCode, 200, clock.body);
    assert.equal((await link(owner, sales.id, null)).statusCode, 200);
    assert.equal((await detail()).memberId, null);
    assert.equal((await detail()).data.timeEntries.length, 0);
    assert.equal(
      (await db.query("SELECT id FROM suite_space_audit WHERE payload->>'action'='member.link'"))
        .rows.length,
      2,
    );
  });

  test('tracking is a short-lived, revocable, single-order view with no identity or money', async () => {
    const buyer = await command(owner, 'contact.save', { name: 'Buyer', kind: 'customer' });
    const contactId = buyer.json().data.contacts[0].id;
    const saved = await command(owner, 'project.save', {
      title: 'Private title',
      notes: 'Private remarks',
      contactId,
      status: 'planned',
      amountMinor: 92054,
      assigneeId: '',
      due: '2030-07-04',
    });
    assert.equal(saved.statusCode, 200, saved.body);
    const orderId = saved.json().data.projects[0].id;
    const share = async (user: typeof owner, action: string) =>
      app.inject({
        method: 'POST',
        url: '/v2/workspaces/' + space + '/order-sharing',
        headers: await bearer(user),
        payload: { orderId, action },
      });
    const track = (token: string, id = space) =>
      app.inject({ method: 'POST', url: '/v2/tracking/' + id, payload: { token } });
    assert.equal((await share(sales, 'create')).statusCode, 403);
    assert.equal((await share(viewer, 'status')).statusCode, 403);
    const created = await share(owner, 'create');
    assert.equal(created.statusCode, 200, created.body);
    const secret = created.json().token;
    assert.equal((await share(owner, 'status')).json().token, undefined);
    const rows = await db.query<{ token_hash: string }>(
      'SELECT token_hash FROM suite_order_shares',
    );
    assert.equal(rows.rows[0]!.token_hash, sha(secret));
    assert.equal((await track(secret, randomUUID())).statusCode, 404);
    const response = await track(secret);
    assert.equal(response.statusCode, 200);
    assert.deepEqual(response.json(), {
      business: 'Example signs',
      due: '2030-07-04',
      number: saved.json().data.projects[0].number,
      status: 'planned',
      progress: { ordered: 1, fulfilled: 0, accepted: 0, status: 'pending' },
    });
    assert.match(String(response.headers['cache-control']), /no-store/);
    const replacement = (await share(owner, 'create')).json().token;
    assert.equal((await track(secret)).statusCode, 404);
    assert.equal((await track(replacement)).statusCode, 200);
    assert.equal((await share(owner, 'revoke')).statusCode, 200);
    assert.equal((await track(replacement)).statusCode, 404);
    const expired = (await share(owner, 'create')).json().token;
    await db.query("UPDATE suite_order_shares SET expires_at=now()-interval '1 minute'");
    assert.equal((await track(expired)).statusCode, 404);
    const internal = await command(owner, 'project.save', {
      title: 'Internal job',
      notes: '',
      contactId: '',
      status: 'planned',
      amountMinor: 0,
      assigneeId: '',
      due: '',
    });
    const internalId = internal
      .json()
      .data.projects.find((o: { title: string }) => o.title === 'Internal job').id;
    const denied = await app.inject({
      method: 'POST',
      url: '/v2/workspaces/' + space + '/order-sharing',
      headers: await bearer(owner),
      payload: { orderId: internalId, action: 'create' },
    });
    assert.equal(denied.statusCode, 404);
  });

  test('imports are refused for roles that cannot create the records', async () => {
    const rows = [
      {
        title: 'Sign',
        amountMinor: 100,
        stage: '',
        due: '',
        notes: '',
        customerName: '',
        customerEmail: '',
        customerPhone: '',
        company: '',
      },
    ];
    for (const type of ['deal.import', 'project.import']) {
      const denied = await command(viewer, type, { rows });
      assert.equal(denied.statusCode, 403, `${type}: ${denied.body}`);
    }
    const allowed = await command(sales, 'deal.import', { rows });
    assert.equal(allowed.statusCode, 200, allowed.body);
    const deals = await db.query('SELECT 1 FROM suite_deals WHERE space_id=$1', [space]);
    assert.equal(deals.rows.length, 1);
    const orders = await db.query('SELECT 1 FROM suite_projects WHERE space_id=$1', [space]);
    assert.equal(orders.rows.length, 0);
  });

  test('an owner who accepts an invitation to their own workspace stays the owner', async () => {
    const invite = async (email: string, role: string) => {
      const secret = randomUUID() + randomUUID();
      await db.query(
        "INSERT INTO suite_invitations(id,token_hash,space_id,email,role,created_by,expires_at) VALUES($1,$2,$3,$4,$5,$6,now()+interval '1 day')",
        [randomUUID(), sha(secret), space, email, role, owner.id],
      );
      return secret;
    };
    const accept = async (user: { id: string; email: string }, secret: string) =>
      app.inject({
        method: 'POST',
        url: '/v2/invitations/accept',
        headers: await bearer(user),
        payload: { token: secret },
      });
    const role = async (userId: string) =>
      (
        await db.query<{ role: string }>(
          'SELECT role FROM suite_space_members WHERE space_id=$1 AND user_id=$2',
          [space, userId],
        )
      ).rows[0]?.role;

    assert.equal((await accept(owner, await invite(owner.email, 'viewer'))).statusCode, 200);
    assert.equal(await role(owner.id), 'owner');
    // Other members can still be moved to a new role by invitation.
    assert.equal((await accept(sales, await invite(sales.email, 'finance'))).statusCode, 200);
    assert.equal(await role(sales.id), 'finance');
    assert.equal(
      (
        await app.inject({
          url: '/v2/workspaces/' + space + '/backup',
          headers: await bearer(sales),
        })
      ).statusCode,
      403,
    );
    // Somebody else's invitation is useless even with its secret.
    const forViewer = await invite(viewer.email, 'manager');
    assert.equal((await accept(sales, forViewer)).statusCode, 403);
    assert.equal(await role(viewer.id), 'viewer');
    const changed = await app.inject({
      method: 'POST',
      url: '/v2/workspaces/' + space + '/members',
      headers: await bearer(owner),
      payload: { id: viewer.id, role: 'viewer', active: false },
    });
    assert.equal(changed.statusCode, 200);
    assert.equal((await accept(viewer, forViewer)).statusCode, 403);
    assert.equal(
      (await app.inject({ url: '/v2/workspaces/' + space, headers: await bearer(viewer) }))
        .statusCode,
      403,
    );
  });

  test('sign-in sets a restricted cookie, clears expired sessions and refuses foreign origins', async () => {
    await app.close();
    app = start({ cookiePath: '/apps/business_suite/' });
    await db.query(
      "INSERT INTO suite_sessions(token_hash,encrypted_tokens,expires_at) VALUES('old','x',now()-interval '1 day'),('current','x',now()+interval '1 day')",
    );
    const login = await app.inject({
      method: 'POST',
      url: '/v2/auth/login',
      headers: { origin: APP_ORIGIN },
      payload: { email: owner.email, password: 'a-long-test-password' },
    });
    assert.equal(login.statusCode, 200, login.body);
    const cookie = String(login.headers['set-cookie']);
    assert.match(
      cookie,
      /^suite_session=[\w-]{40,60}; Path=\/apps\/business_suite\/; HttpOnly; SameSite=Lax; Max-Age=604800; Secure$/,
    );
    const sessions = await db.query<{ token_hash: string }>(
      'SELECT token_hash FROM suite_sessions',
    );
    assert.equal(
      sessions.rows.some((s) => s.token_hash === 'old'),
      false,
    );
    assert.equal(
      sessions.rows.some((s) => s.token_hash === 'current'),
      true,
    );
    // The cookie value itself is never stored, only its hash.
    const value = /suite_session=([^;]+)/.exec(cookie)![1]!;
    assert.equal(
      sessions.rows.some((s) => s.token_hash === value),
      false,
    );
    assert.equal(
      sessions.rows.some((s) => s.token_hash === sha(value)),
      true,
    );

    const me = await app.inject({
      url: '/v2/auth/me',
      headers: { cookie: `suite_session=${value}` },
    });
    assert.equal(me.statusCode, 200, me.body);
    const switched = await app.inject({
      url: '/v2/workspaces/' + space,
      headers: { cookie: `suite_session=${value}`, 'x-wezut-account': sales.id },
    });
    assert.equal(switched.statusCode, 401);
    // A page on another site cannot use the signed-in browser to post commands.
    const foreign = await app.inject({
      method: 'POST',
      url: `/v2/workspaces/${space}/commands`,
      headers: { cookie: `suite_session=${value}`, origin: 'https://evil.example.test' },
      payload: { id: randomUUID(), workspaceId: space, type: 'contact.save', payload: {} },
    });
    assert.equal(foreign.statusCode, 403);
    assert.match(foreign.body, /ORIGIN_DENIED/);

    const logout = await app.inject({
      method: 'POST',
      url: '/v2/auth/logout',
      headers: { cookie: `suite_session=${value}`, origin: APP_ORIGIN },
    });
    assert.match(String(logout.headers['set-cookie']), /Path=\/apps\/business_suite\/;.*Max-Age=0/);
    const after = await app.inject({
      url: '/v2/auth/me',
      headers: { cookie: `suite_session=${value}` },
    });
    assert.equal(after.statusCode, 401);
    assert.throws(() => start({ cookiePath: 'apps; Domain=example.test' }), /cookie path/);
  });

  test('sign-in attempts are counted per visitor only behind a named proxy', async () => {
    const attempt = (server: ReturnType<typeof buildApp>, visitor: string) =>
      server.inject({
        method: 'POST',
        url: '/v2/auth/login',
        headers: { 'x-forwarded-for': visitor },
        payload: { email: 'nobody@example.com', password: 'wrong-password-123' },
      });
    // Without a named proxy the forwarded address is ignored, so it cannot be forged to
    // escape the limit; every request counts against the connecting address.
    for (let i = 0; i < 15; i++)
      assert.equal((await attempt(app, `203.0.113.${i}`)).statusCode, 401);
    assert.equal((await attempt(app, '203.0.113.200')).statusCode, 429);

    const proxied = start({ trustedProxies: ['127.0.0.1'] });
    try {
      for (let i = 0; i < 15; i++)
        assert.equal((await attempt(proxied, '203.0.113.7')).statusCode, 401);
      assert.equal((await attempt(proxied, '203.0.113.7')).statusCode, 429);
      // One noisy visitor no longer locks everybody else out.
      assert.equal((await attempt(proxied, '203.0.113.8')).statusCode, 401);
    } finally {
      await proxied.close();
    }
  });
});
