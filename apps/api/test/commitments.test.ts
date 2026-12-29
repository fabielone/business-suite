import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { SignJWT } from 'jose';
import { validateData } from '@suite/core/operations';
import { buildApp } from '../src/app.js';
import { DemoDatabase, migrate } from '../src/database.js';

test('quoted order survives API round trips, competing updates and scoped customer tracking', async (t) => {
  const db = new DemoDatabase();
  const auth = {
    issuer: 'https://auth.example.test',
    audience: 'authenticated',
    secret: randomUUID() + randomUUID(),
  };
  const app = buildApp({ mode: 'real', database: db, auth });
  t.after(async () => {
    await app.close();
    await db.close();
  });
  await migrate(db);
  const space = randomUUID();
  const url = '/v2/workspaces/' + space;
  const headers = async (id: string, email: string) => {
    const token = await new SignJWT({ email })
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuer(auth.issuer)
      .setSubject(id)
      .setAudience(auth.audience)
      .setIssuedAt()
      .setExpirationTime('5m')
      .sign(new TextEncoder().encode(auth.secret));
    return { authorization: 'Bearer ' + token };
  };
  const owner = await headers(randomUUID(), 'owner@example.test');
  const created = await app.inject({
    method: 'POST',
    url: '/v2/workspaces',
    headers: owner,
    payload: { id: space, preset: 'signage', name: 'Example Studio', currency: 'MXN' },
  });
  assert.equal(created.statusCode, 200, created.body);
  async function add(role: string) {
    const id = randomUUID();
    const email = role + '@example.test';
    await db.query(
      'INSERT INTO suite_space_members(space_id,user_id,email,name,role) VALUES($1,$2,$3,$4,$5)',
      [space, id, email, role, role],
    );
    return headers(id, email);
  }
  const sales = await add('collaborator');
  const manager = await add('manager');
  const viewer = await add('viewer');
  const execute = (
    actor: typeof sales,
    type: string,
    payload: Record<string, unknown>,
    id: string = randomUUID(),
  ) =>
    app.inject({
      method: 'POST',
      url: url + '/commands',
      headers: actor,
      payload: { id, workspaceId: space, type, payload },
    });
  const ok = async (
    actor: typeof sales,
    type: string,
    payload: Record<string, unknown>,
    id?: string,
  ) => {
    const result = await execute(actor, type, payload, id);
    assert.equal(result.statusCode, 200, result.body);
    return result.json().data;
  };
  const contactId = randomUUID();
  await ok(sales, 'contact.save', { name: 'Fictional buyer', kind: 'customer' }, contactId);
  const dealId = randomUUID();
  await ok(
    sales,
    'deal.save',
    { title: 'Example signs', contactId, stageId: 'new', amountMinor: 99999 },
    dealId,
  );
  const quoteId = randomUUID();
  await ok(
    sales,
    'quote.revise',
    {
      id: dealId,
      previousQuoteId: '',
      lines: [{ description: 'Window panels', quantity: 3, unitMinor: 501 }],
      terms: 'Includes installation',
    },
    quoteId,
  );
  const approval = { id: dealId, quoteId, by: 'Fictional buyer', evidence: 'Signed offer #9' };
  assert.equal((await execute(sales, 'quote.accept', approval)).statusCode, 403);
  await ok(manager, 'quote.accept', approval);
  const orderId = randomUUID();
  const convert = { id: dealId, quoteId };
  const data = await ok(sales, 'deal.convert', convert, orderId);
  assert.equal(data.projects[0].amountMinor, 1503);
  assert.equal(data.projects[0].commitment.acceptance.evidence, approval.evidence);
  assert.equal((await ok(sales, 'deal.convert', convert, orderId)).projects.length, 1);
  assert.equal((await execute(sales, 'deal.convert', convert)).statusCode, 409);
  await ok(manager, 'order.release', {
    id: orderId,
    basis: 'manager',
    reason: 'Longstanding client.',
  });
  const delivery = { id: orderId, lineId: 'line-1', quantity: 2, evidence: 'Ticket #87' };
  // PGlite serializes transactions. The losing request must observe the committed quantity.
  const replies = await Promise.all([
    execute(sales, 'order.handover', delivery),
    execute(manager, 'order.handover', delivery),
  ]);
  assert.deepEqual(replies.map((r) => r.statusCode).sort(), [200, 409]);
  const h = replies.find((r) => r.statusCode === 200)!.json().data.projects[0].handoffs[0];
  const accept = {
    id: orderId,
    handoffId: h.id,
    by: 'Fictional buyer',
    evidence: 'Signed delivery receipt',
  };
  assert.equal((await execute(sales, 'order.accept', accept)).statusCode, 403);
  const after = await ok(manager, 'order.accept', accept);
  assert.equal(after.payments.length, 0);
  assert.equal(after.projects[0].status, 'active');
  const view = (await app.inject({ url, headers: viewer })).json().data;
  assert.equal(view.projects[0].commitment, undefined);
  assert.equal(view.projects[0].handoffs, undefined);
  assert.equal(view.deals[0].quotes, undefined);
  const share = await app.inject({
    method: 'POST',
    url: url + '/order-sharing',
    headers: owner,
    payload: { orderId, action: 'create' },
  });
  assert.equal(share.statusCode, 200, share.body);
  const tracked = await app.inject({
    method: 'POST',
    url: '/v2/tracking/' + space,
    payload: { token: share.json().token },
  });
  assert.deepEqual(tracked.json(), {
    business: 'Example Studio',
    number: 1,
    due: '',
    status: 'active',
    progress: { ordered: 3, fulfilled: 2, accepted: 2, status: 'partial' },
  });
  const backup = await app.inject({ url: url + '/backup', headers: owner });
  const restored = validateData(backup.json().data);
  assert.equal(restored.projects[0]!.handoffs![0]!.acceptance?.evidence, accept.evidence);
});
