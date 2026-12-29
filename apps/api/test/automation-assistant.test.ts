import assert from 'node:assert/strict';
import { randomUUID, randomBytes } from 'node:crypto';
import { test } from 'node:test';
import { SignJWT } from 'jose';
import { createWorkspace } from '@suite/core/operations';
import { buildApp } from '../src/app.js';
import { DemoDatabase, migrate } from '../src/database.js';

test('Authenticated draft, opt-in provider, explicit save and activation all respect workspace limits', async (t) => {
  const db = new DemoDatabase();
  const auth = {
    issuer: 'https://auth.example.test',
    audience: 'authenticated',
    secret: randomBytes(32).toString('hex'),
  };
  const owner = randomUUID(),
    viewer = randomUUID(),
    id = randomUUID();
  const space = createWorkspace(id, 'Example ' + randomUUID(), 'signage', new Date().toISOString());
  const savedKey = process.env.WEZUT_OPENAI_API_KEY,
    savedModel = process.env.WEZUT_OPENAI_MODEL;
  delete process.env.WEZUT_OPENAI_API_KEY;
  delete process.env.WEZUT_OPENAI_MODEL;
  const start = () => buildApp({ database: db, mode: 'real', auth });
  let app = start();
  t.after(async () => {
    if (savedKey === undefined) delete process.env.WEZUT_OPENAI_API_KEY;
    else process.env.WEZUT_OPENAI_API_KEY = savedKey;
    if (savedModel === undefined) delete process.env.WEZUT_OPENAI_MODEL;
    else process.env.WEZUT_OPENAI_MODEL = savedModel;
    await app.close();
    await db.close();
  });
  await migrate(db);
  await db.query(
    'INSERT INTO suite_spaces(id,owner_id,config,revision) VALUES($1,$2,$3::jsonb,1)',
    [id, owner, JSON.stringify(space)],
  );
  const login = async (user: string, role: string) => {
    const email = user + '@example.test';
    await db.query(
      'INSERT INTO suite_space_members(space_id,user_id,email,name,role) VALUES($1,$2,$3,$4,$5)',
      [id, user, email, role, role],
    );
    const token = await new SignJWT({ email })
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuer(auth.issuer)
      .setAudience(auth.audience)
      .setSubject(user)
      .setExpirationTime('5m')
      .sign(new TextEncoder().encode(auth.secret));
    return { authorization: 'Bearer ' + token };
  };
  const headers = await login(owner, 'owner'),
    readOnly = await login(viewer, 'viewer');
  const path = '/v2/workspaces/' + id;
  const prompt = 'Follow up 3 days after a quote is sent';
  const draft = (
    payload: Record<string, unknown>,
    account: Record<string, string> = headers,
    spaceId = id,
  ) =>
    app.inject({
      method: 'POST',
      url: '/v2/workspaces/' + spaceId + '/automations/draft',
      headers: account,
      payload,
    });
  const command = (type: string, payload: Record<string, unknown>, account = headers) =>
    app.inject({
      method: 'POST',
      url: path + '/commands',
      headers: account,
      payload: { id: randomUUID(), workspaceId: id, type, payload },
    });
  const status = () => app.inject({ url: path + '/automations/assistant', headers });
  assert.equal((await draft({ prompt }, {})).statusCode, 401);
  assert.equal((await draft({ prompt }, readOnly)).statusCode, 403);
  assert.equal((await draft({ prompt }, headers, randomUUID())).statusCode, 403);
  assert.equal((await draft({ prompt, enabled: true })).statusCode, 400);
  assert.equal(
    (await draft({ prompt: 'Approve a payment and follow up on new leads' })).statusCode,
    400,
  );
  assert.equal((await draft({ prompt, useModel: true })).statusCode, 503);
  assert.deepEqual((await status()).json(), { modelAvailable: false });
  const result = await draft({ prompt });
  assert.equal(result.statusCode, 200, result.body);
  const { rule, simulation } = result.json();
  assert.equal(rule.enabled, false);
  assert.match(simulation.created, /Sample project/);
  assert.equal((await app.inject({ url: path, headers })).json().data.automations.length, 0);
  assert.equal((await command('automation.save', rule, readOnly)).statusCode, 403);
  const saved = await command('automation.save', rule);
  assert.equal(saved.statusCode, 200, saved.body);
  const stored = saved.json().data.automations[0];
  assert.equal(stored.enabled, false);
  const enable = { id: stored.id, enabled: true };
  assert.equal((await command('automation.enable', enable, readOnly)).statusCode, 403);
  assert.equal(
    (await command('automation.enable', enable)).json().data.automations[0].enabled,
    true,
  );

  await app.close();
  const key = randomUUID();
  process.env.WEZUT_OPENAI_API_KEY = key;
  process.env.WEZUT_OPENAI_MODEL = 'test-model';
  let providerData: unknown;
  const provider = t.mock.method(
    globalThis,
    'fetch',
    async (_url: unknown, _options: RequestInit) => {
      if (providerData instanceof Error) throw providerData;
      return Response.json(providerData);
    },
  );
  app = start();
  assert.deepEqual((await status()).json(), { modelAvailable: true });
  assert.equal((await draft({ prompt })).statusCode, 200);
  assert.equal((await draft({ prompt, useModel: true }, readOnly)).statusCode, 403);
  assert.equal(provider.mock.callCount(), 0);
  const message = (data: unknown) => ({
    status: 'completed',
    output: [{ type: 'message', content: [{ type: 'output_text', text: JSON.stringify(data) }] }],
  });
  providerData = message({ event: 'quote' });
  const request = {
    prompt: 'Check in after a proposal is sent to FictionalAlias in 3 days',
    useModel: true,
  };
  const ai = await draft(request);
  assert.equal(ai.statusCode, 200, ai.body);
  assert.deepEqual(ai.json().rule, rule);
  const [url, options] = provider.mock.calls[0]!.arguments;
  assert.equal(url, 'https://api.openai.com/v1/responses');
  const body = JSON.parse(options.body as string);
  assert.equal(body.input, 'check in after a proposal sent in');
  assert.equal(body.store, false);
  assert.equal(body.text.format.strict, true);
  for (const privateValue of [owner, key, space.id, space.name, 'FictionalAlias', request.prompt]) {
    assert.equal(JSON.stringify(body).includes(privateValue), false);
    assert.equal(ai.body.includes(privateValue), false);
  }
  for (const invalid of [
    message({ event: 'quote', enabled: true }),
    message({ event: 'payment.add' }),
    { status: 'incomplete' },
    new Error(key),
  ]) {
    providerData = invalid;
    const denied = await draft(request);
    assert.ok([400, 503].includes(denied.statusCode));
    assert.equal(denied.body.includes(key), false);
  }
  assert.equal((await draft(request)).statusCode, 429);
  assert.equal(provider.mock.callCount(), 5);
  assert.equal((await draft({ prompt })).statusCode, 200);
});
