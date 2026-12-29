import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  authorizeCommand,
  executeCommand,
  orderJobs,
  projectForActor,
  projectWorkspaceForActor,
  ROLE_GRANTS,
  sampleData,
  validateData,
  workspaceData,
  type SuiteData,
  type Actor,
} from '../src/operations/index.js';

const NOW = '2026-12-29T15:00:00Z';
const ws = 'insignia';
const actor = (role: string, memberId: string | null, email = 'ignored@example.com'): Actor => ({
  grants: ROLE_GRANTS[role]!,
  memberId,
  email,
});
const manager = actor('manager', null);
let id = 0;
function act(
  data: SuiteData,
  who: Actor,
  type: string,
  payload: Record<string, unknown>,
  key = 'scope-' + ++id,
) {
  const command = { workspaceId: ws, type, payload, id: key };
  authorizeCommand(data, command, who);
  return executeCommand(data, command, NOW);
}

function setup() {
  const source = sampleData(NOW);
  let data = workspaceData(
    source,
    source.workspaces.find((w) => w.id === ws)!,
  );
  const sam = data.contacts.find((c) => c.email === 'sam@example.com')!.id;
  const alex = data.contacts.find((c) => c.email === 'alex@example.com')!.id;
  const other = 'other-person';
  data = act(
    data,
    manager,
    'contact.save',
    {
      kind: 'member',
      name: 'Other member',
      position: 'Supervisor',
      email: 'other@example.com',
    },
    other,
  );
  // Sam leads Production and is an ordinary member of Sales. Alex works for both.
  data = act(data, manager, 'team.save', {
    id: 'sales',
    name: 'Sales',
    leadIds: [other],
    memberIds: [other, sam, alex],
    alert: { unit: 'hours', amount: 1 },
  });
  const order = data.projects.find((o) => o.number === 1)!;
  const orderId = order.id;
  const [shop, sales] = orderJobs(order).map((j) => ({ orderId, jobId: j.id }));
  data = act(data, manager, 'job.save', {
    ...shop,
    name: 'Shop work',
    teamId: 'production',
    assigneeId: alex,
  });
  data = act(data, manager, 'job.save', {
    ...sales,
    name: 'Sales work',
    teamId: 'sales',
    assigneeId: alex,
  });
  data = act(
    data,
    manager,
    'task.save',
    { title: 'Shop task', teamId: 'production', assigneeId: alex },
    'shop-task',
  );
  data = act(
    data,
    manager,
    'task.save',
    { title: 'Sales task', teamId: 'sales', assigneeId: alex },
    'sales-task',
  );
  validateData(data);
  return {
    data,
    sam,
    alex,
    other,
    shop: shop!,
    sales: sales!,
    lead: actor('lead', sam),
    worker: actor('production', alex),
  };
}

const denied = { code: 'ACTION_DENIED' };
test('only roles authorized for the whole workspace can download the unfiltered backup', () => {
  const exporters = Object.entries(ROLE_GRANTS).filter(([, grants]) =>
    grants.includes('backup.export'),
  );
  assert.deepEqual(exporters.map(([role]) => role).sort(), ['manager', 'owner']);
  for (const [, grants] of exporters) {
    for (const required of [
      'workspace.manage',
      'contacts.read',
      'crm.read',
      'work.read',
      'chores.read',
      'referrals.read',
      'prices.read',
      'money.read',
      'time.review',
      'automations.manage',
    ] as const)
      assert.ok(grants.includes(required), required);
  }
  assert.ok(ROLE_GRANTS.finance!.includes('money.read'));
  assert.ok(!ROLE_GRANTS.finance!.includes('backup.export'));
});
test('the server member link outranks email, job title and alert recipient status', () => {
  const { data, sam, alex, shop } = setup();
  for (const memberId of [null, 'missing', data.projects[0]!.contactId]) {
    const unlinked = actor('lead', memberId, 'sam@example.com');
    const visible = projectForActor(data, unlinked);
    assert.deepEqual(visible.projects, []);
    assert.deepEqual(visible.tasks, []);
    assert.deepEqual(visible.contacts, []);
    assert.throws(() => act(data, unlinked, 'job.move', { ...shop, stage: 'Delivered' }), denied);
  }
  const worker = actor('production', sam, 'alex@example.com');
  assert.equal(projectForActor(data, worker).projects.length, 0);
  assert.throws(() => act(data, worker, 'job.move', { ...shop, stage: 'Delivered' }), denied);
  assert.equal(
    projectForActor(data, actor('production', alex, 'sam@example.com')).projects.length,
    1,
  );
  data.contacts.find((c) => c.id === sam)!.archived = true;
  assert.equal(projectForActor(data, actor('lead', sam)).projects.length, 0);
});

test('a lead cannot combine rights from separate teams or use direct commands on another team', () => {
  const { data, lead, shop, sales, alex, other } = setup();
  const visible = projectForActor(data, lead);
  assert.deepEqual(
    visible.projects.flatMap(orderJobs).map((j) => j.name),
    ['Shop work'],
  );
  assert.ok(
    visible.tasks.some((t) => t.id === 'sales-task'),
    'ordinary teammates see the queue',
  );
  act(data, lead, 'job.move', { ...shop, stage: 'Delivered' });
  act(data, lead, 'task.complete', { id: 'shop-task' });
  for (const [type, payload] of [
    ['job.move', { ...sales, stage: 'Delivered' }],
    ['job.unclaim', sales],
    ['job.save', { ...sales, teamId: 'production', name: 'Sales work', assigneeId: alex }],
    ['job.save', { ...shop, teamId: 'sales', name: 'Shop work', assigneeId: alex }],
    ['task.save', { id: 'shop-task', teamId: 'sales', assigneeId: alex, title: 'New' }],
    ['task.save', { id: 'sales-task', teamId: 'production', assigneeId: alex, title: 'New' }],
    ['task.complete', { id: 'sales-task' }],
    ['task.unclaim', { id: 'sales-task' }],
    ['record.archive', { id: 'sales-task', collection: 'tasks' }],
    ['time.clockIn', { memberId: other }],
    ['time.clockIn', { memberId: alex }],
    ['time.clockIn', { memberId: alex, orderId: shop.orderId }],
    ['time.clockIn', { memberId: alex, ...sales }],
  ] as const)
    assert.throws(() => act(data, lead, type, payload), denied, type);
  assert.throws(
    () => act(data, lead, 'job.save', { ...shop, name: 'Shop work', assigneeId: other }),
    /selected team/,
  );
  const shift = act(data, lead, 'time.clockIn', { memberId: alex, ...shop });
  assert.equal(projectForActor(shift, lead).timeEntries.length, 1);
  const otherShift = act(data, manager, 'time.clockIn', { memberId: alex, ...sales });
  assert.equal(projectForActor(otherShift, lead).timeEntries.length, 0);
  for (const type of ['time.clockOut', 'time.adjust'])
    assert.throws(() => act(otherShift, lead, type, { id: otherShift.timeEntries[0]!.id }), denied);
});

test('team jobs can be claimed once, cannot be claimed for another person, and can be returned', () => {
  const { data, worker, lead, alex, sam, other, shop } = setup();
  const unclaimed = act(data, lead, 'job.unclaim', shop);
  const claim = { ...shop, memberId: alex };
  assert.ok(
    projectForActor(unclaimed, worker)
      .projects.flatMap(orderJobs)
      .some((j) => j.id === shop.jobId),
  );
  assert.throws(() => act(unclaimed, worker, 'job.claim', { ...shop, memberId: sam }), denied);
  assert.throws(
    () => act(unclaimed, actor('production', other), 'job.claim', { ...shop, memberId: other }),
    denied,
  );
  assert.throws(() => act(unclaimed, worker, 'job.move', { ...shop, stage: 'Delivered' }), denied);
  const assigned = act(unclaimed, worker, 'job.claim', claim, 'single-claim');
  assert.equal(act(assigned, worker, 'job.claim', claim, 'single-claim'), assigned);
  assert.throws(() => act(assigned, lead, 'job.claim', { ...shop, memberId: sam }), {
    code: 'ALREADY_CLAIMED',
  });
  const back = act(assigned, worker, 'job.unclaim', shop);
  const picked = act(back, lead, 'job.claim', { ...shop, memberId: sam });
  assert.ok(
    !projectForActor(picked, worker)
      .projects.flatMap(orderJobs)
      .some((j) => j.id === shop.jobId),
  );
  validateData(picked);
});

test('commercial details, private contact fields and unrelated team rosters stay off worker devices', () => {
  const { data, worker, alex, other } = setup();
  const ws = data.workspaces[0]!;
  ws.monthlyBudgetMinor = 4321987;
  const order = data.projects.find((o) => o.number === 1)!;
  assert.ok(order.commitment);
  const secret = 'Private commercial terms';
  order.notes = secret;
  order.release!.reason = secret;
  data.contacts.find((c) => c.id === order.contactId)!.notes = secret;
  const visible = projectForActor(data, worker);
  assert.equal(visible.workspaces[0]!.monthlyBudgetMinor, 0);
  assert.ok(!JSON.stringify(visible).includes(secret));
  assert.equal(visible.projects[0]!.amountMinor, 0);
  assert.equal(visible.projects[0]!.commitment, undefined);
  assert.equal(visible.projects[0]!.release, undefined);
  assert.ok(visible.contacts.every((c) => c.id === alex || !c.email));
  assert.deepEqual(visible.companies, []);
  const sales = projectWorkspaceForActor(ws, actor('production', other));
  assert.deepEqual(
    sales.teams?.map((t) => t.id),
    ['sales'],
  );
  assert.equal(sales.monthlyBudgetMinor, 0);
  const readonly = projectForActor(data, actor('viewer', other));
  assert.ok(readonly.deals.every((d) => !d.quotes));
  assert.ok(readonly.projects.every((o) => !o.commitment && !o.handoffs));
  assert.equal(projectForActor(data, manager).projects[0]!.notes, secret);
  const salesView = projectForActor(data, actor('collaborator', other));
  assert.ok(salesView.projects[0]!.amountMinor > 0);
  assert.equal(salesView.projects[0]!.release, undefined);
  assert.deepEqual(salesView.payments, []);
});

test('team changes and restore preserve open jobs, and no-op stage changes cannot release an order', () => {
  const { data, sam, shop, other } = setup();
  const held = data.projects.find((o) => o.number === 2)!;
  assert.throws(
    () =>
      act(data, manager, 'job.move', {
        orderId: held.id,
        jobId: orderJobs(held)[0]!.id,
        stage: 'Awaiting release',
      }),
    /Release the order/,
  );
  assert.throws(
    () =>
      act(data, manager, 'team.save', {
        id: 'production',
        name: 'Production',
        memberIds: [sam],
        leadIds: [sam],
        alert: { unit: 'hours', amount: 1 },
      }),
    /Reassign/,
  );
  assert.throws(
    () =>
      act(data, actor('collaborator', other), 'project.save', {
        title: 'Wrong holder',
        assigneeId: sam,
        status: 'planned',
        amountMinor: 0,
      }),
    denied,
  );
  const job = data.projects.flatMap(orderJobs).find((j) => j.id === shop.jobId)!;
  job.teamId = 'unknown';
  assert.throws(() => validateData(data), /unknown team/);
  job.teamId = 'production';
  job.assigneeId = other;
  assert.throws(() => validateData(data), /holder from that team/);
});

test('adding a job reopens work without changing money, and jobs block archiving a busy team', () => {
  const { data, shop, sales } = setup();
  const closed = [shop, sales].reduce(
    (state, link) => act(state, manager, 'job.move', { ...link, stage: 'Closed' }),
    data,
  );
  assert.equal(closed.projects.find((o) => o.id === shop.orderId)!.status, 'completed');
  const reopened = act(closed, manager, 'job.save', {
    orderId: shop.orderId,
    name: 'Second visit',
    teamId: 'marketing',
    assigneeId: '',
  });
  assert.equal(reopened.projects.find((o) => o.id === shop.orderId)!.status, 'active');
  assert.deepEqual(reopened.payments, data.payments);
  assert.throws(() => act(reopened, manager, 'team.archive', { id: 'marketing' }), /open jobs/);
  validateData(reopened);
});
