import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  authorizeCommand,
  executeCommand,
  fulfillmentSummary,
  orderLines,
  projectForActor,
  projectMoney,
  ROLE_GRANTS,
  sampleData,
  validateData,
  workspaceData,
  type SuiteData,
} from '../src/operations/index.js';

const now = '2026-12-30T14:00:00.000Z';
const init = () => {
  const all = sampleData(now);
  return workspaceData(
    all,
    all.workspaces.find((w) => w.id === 'insignia')!,
  );
};
let n = 0;
const actor = (role: string) => ({ grants: ROLE_GRANTS[role]!, email: 'alex@example.com' });
function run(
  data: SuiteData,
  type: string,
  payload: Record<string, unknown>,
  role = 'manager',
  key = `sale_${++n}`,
) {
  const cmd = { workspaceId: 'insignia', type, payload, id: key };
  authorizeCommand(data, cmd, actor(role));
  return executeCommand(data, cmd, now);
}
const deal = (d: SuiteData) => d.deals.find((r) => r.title === 'Storefront refresh')!;
const quoteId = (d: SuiteData) => deal(d).quotes!.at(-1)!.id;
const offer = {
  previousQuoteId: '',
  lines: [
    { description: 'Door signs', quantity: 3, unitMinor: 10001 },
    { description: 'Travel', quantity: 1, unitMinor: 2550 },
  ],
  terms: 'Quoted terms with installation',
};
const signed = { by: 'Example customer', evidence: 'Signed delivery note #83' };
function converted() {
  let data = init();
  const id = deal(data).id;
  data = run(data, 'quote.revise', { id, ...offer });
  const quote = quoteId(data);
  data = run(data, 'quote.accept', { id, quoteId: quote, ...signed });
  return run(data, 'deal.convert', { id, quoteId: quote });
}
const order = (d: SuiteData) => d.projects.at(-1)!;

test('a quote is a versioned offer, independent of the estimate and of payment', () => {
  let d = init();
  const id = deal(d).id;
  const original = deal(d).amountMinor;
  assert.throws(() => run(d, 'deal.convert', { id }), /accepted quote/);
  d = run(d, 'quote.revise', { id, ...offer, acceptance: signed }, 'collaborator');
  assert.equal(deal(d).quotes![0]!.acceptance, undefined);
  const first = quoteId(d);
  assert.throws(
    () =>
      run(
        { ...d, commands: [] },
        'quote.revise',
        { id, ...offer, previousQuoteId: first },
        'manager',
        first,
      ),
    /already in use/,
  );
  assert.throws(() => run(d, 'quote.revise', { id, ...offer }), /changed/);
  d = run(d, 'quote.revise', { id, ...offer, previousQuoteId: first, terms: 'Second offer' });
  const second = quoteId(d);
  assert.equal(deal(d).quotes![0]!.terms, offer.terms);
  assert.equal(deal(d).quotes![1]!.revision, 2);
  assert.throws(() => run(d, 'quote.accept', { id, quoteId: first, ...signed }), /latest/);
  assert.throws(
    () => run(d, 'quote.accept', { id, quoteId: second, ...signed, evidence: ' ' }),
    /reference/,
  );
  assert.throws(
    () => run(d, 'quote.accept', { id, quoteId: second, ...signed }, 'collaborator'),
    /does not allow/,
  );
  const count = d.projects.length;
  d = run(d, 'quote.accept', { id, quoteId: second, ...signed });
  assert.equal(d.projects.length, count);
  assert.throws(() => run(d, 'quote.accept', { id, quoteId: second, ...signed }), /already/);
  assert.throws(
    () => run(d, 'quote.revise', { id, ...offer, previousQuoteId: second }),
    /Create the order/,
  );
  const request = { id, quoteId: second };
  assert.throws(() => run(d, 'deal.convert', { ...request, amountMinor: 1 }), /fixes/);
  d = run(d, 'deal.convert', request, 'manager', 'convert_one');
  assert.equal(run(d, 'deal.convert', request, 'manager', 'convert_one'), d);
  assert.throws(() => run(d, 'deal.convert', request), /already/);
  assert.equal(order(d).amountMinor, 32553);
  assert.equal(order(d).status, 'planned');
  assert.equal(order(d).commitment?.acceptance?.by, signed.by);
  assert.equal(order(d).commitment?.terms, 'Second offer');
  assert.equal(deal(d).amountMinor, original);
  assert.equal(projectMoney(d, order(d).id).received, 0);
  assert.throws(() => run(d, 'project.save', { ...order(d), amountMinor: 100 }), /locked/);
  assert.throws(() => run(d, 'deal.save', { ...deal(d), contactId: '' }), /original customer/);
  validateData(d);
});

test('quote inputs require valid whole quantities and safe minor-unit totals', () => {
  const d = init();
  const id = deal(d).id;
  for (const lines of [
    [],
    [null],
    [{ description: '', quantity: 1, unitMinor: 50 }],
    [{ description: 'Test', quantity: 0.5, unitMinor: 1 }],
    [{ description: 'Test', quantity: 1, unitMinor: -1 }],
    [{ description: 'Test', quantity: 1, unitMinor: 1.1 }],
    [{ description: 'Test', quantity: 2, unitMinor: 999999999999 }],
    [{ description: 'Test', quantity: 1000000, unitMinor: 999999999999 }],
  ])
    assert.throws(() => run(d, 'quote.revise', { id, ...offer, lines }));
  assert.throws(() => run(d, 'quote.revise', { id, ...offer }, 'production'), /does not allow/);
  const disabled = structuredClone(d);
  disabled.workspaces[0]!.modules = disabled.workspaces[0]!.modules.filter((m) => m !== 'crm');
  assert.throws(() => run(disabled, 'quote.revise', { id, ...offer }), /Enable crm/);
});

test('job closure, partial handover, acceptance and collections move independently', () => {
  let d = converted();
  const id = order(d).id;
  const handover = { id, lineId: 'line-1', quantity: 2, evidence: 'Site A · delivery ticket' };
  assert.throws(() => run(d, 'order.handover', handover), /Release/);
  assert.throws(() => run(d, 'project.save', { ...order(d), status: 'completed' }), /jobs/);
  d = run(d, 'order.release', { id, basis: 'manager', reason: 'Established client' });
  d = run(d, 'job.move', { orderId: id, jobId: order(d).jobs![0]!.id, stage: 'Closed' });
  assert.equal(order(d).status, 'completed');
  assert.equal(fulfillmentSummary(order(d)).status, 'pending');
  assert.throws(() => run(d, 'order.handover', { ...handover, lineId: 'fake' }), /item/);
  assert.throws(() => run(d, 'order.handover', { ...handover, evidence: '' }), /reference/);
  assert.throws(() => run(d, 'order.handover', handover, 'production'), /does not allow/);
  d = run(d, 'order.handover', handover, 'manager', 'partial');
  assert.equal(run(d, 'order.handover', handover, 'manager', 'partial'), d);
  assert.deepEqual(fulfillmentSummary(order(d)), {
    ordered: 4,
    fulfilled: 2,
    accepted: 0,
    status: 'partial',
  });
  assert.throws(() => run(d, 'order.handover', handover), /remaining/);
  assert.throws(
    () => run(d, 'order.accept', { id, handoffId: 'elsewhere', ...signed }),
    /handover/,
  );
  assert.throws(
    () => run(d, 'order.accept', { id, handoffId: 'partial', ...signed }, 'collaborator'),
    /does not allow/,
  );
  d = run(d, 'order.accept', { id, handoffId: 'partial', ...signed });
  assert.throws(() => run(d, 'order.accept', { id, handoffId: 'partial', ...signed }), /already/);
  d = run(d, 'order.handover', { ...handover, quantity: 1 });
  d = run(d, 'order.handover', { ...handover, lineId: 'line-2', quantity: 1 });
  assert.deepEqual(fulfillmentSummary(order(d)), {
    ordered: 4,
    fulfilled: 4,
    accepted: 2,
    status: 'fulfilled',
  });
  for (const h of order(d).handoffs!.slice(1))
    d = run(d, 'order.accept', { id, handoffId: h.id, ...signed });
  assert.equal(fulfillmentSummary(order(d)).status, 'accepted');
  d = run(d, 'job.move', { orderId: id, jobId: order(d).jobs![0]!.id, stage: 'Fabrication' });
  assert.equal(order(d).status, 'active');
  assert.equal(fulfillmentSummary(order(d)).accepted, 4);
  assert.equal(projectMoney(d, id).due, 32553);
  d = run(d, 'payment.add', {
    kind: 'receipt',
    projectId: id,
    amountMinor: 10000,
    date: '2026-12-30',
    fromId: order(d).contactId,
    method: 'cash',
    reference: 'Example receipt 81',
  });
  assert.equal(projectMoney(d, id).due, 22553);
  assert.equal(fulfillmentSummary(order(d)).accepted, 4);
  validateData(d);
});

test('backup checks reject mismatched terms, cross-item excess and unrecorded acceptance', () => {
  let d = converted();
  const id = order(d).id;
  d = run(d, 'order.release', { id, basis: 'manager', reason: 'Approved' });
  d = run(d, 'order.handover', { id, lineId: 'line-1', quantity: 1, evidence: 'Ticket #1' });
  const mutations: Array<(data: SuiteData) => void> = [
    (x) => {
      order(x).commitment!.lines[0]!.unitMinor = 500;
    },
    (x) => {
      order(x).commitment!.terms = 'Altered';
    },
    (x) => {
      order(x).amountMinor++;
    },
    (x) => {
      delete deal(x).quotes![0]!.acceptance;
    },
    (x) => {
      order(x).handoffs![0]!.quantity = 4;
    },
    (x) => {
      order(x).handoffs![0]!.lineId = 'fake';
    },
    (x) => {
      order(x).handoffs![0]!.acceptance = { ...signed, evidence: '', at: now };
    },
    (x) => {
      order(x).handoffs!.push({ ...order(x).handoffs![0]! });
    },
    (x) => {
      x.projects.push({ ...order(x), id: 'second_copy' });
    },
  ];
  for (const change of mutations) {
    const copy = structuredClone(d);
    change(copy);
    assert.throws(() => validateData(copy));
  }
  assert.deepEqual(validateData(JSON.parse(JSON.stringify(d))), d);
  const viewer = projectForActor(d, actor('viewer'));
  assert.equal(deal(viewer).quotes, undefined);
  assert.equal(order(viewer).commitment, undefined);
  assert.equal(order(viewer).handoffs, undefined);
  assert.equal(JSON.stringify(viewer).includes(offer.terms), false);
});

test('an unquoted direct order has one deliverable and cannot fake handover via edit', () => {
  let d = init();
  const payload = {
    title: 'Site visit',
    contactId: deal(d).contactId,
    amountMinor: 10000,
    status: 'planned',
    due: '',
    notes: '',
    assigneeId: '',
  };
  d = run(d, 'project.save', { ...payload, commitment: offer, handoffs: [{ quantity: 1 }] });
  assert.equal(order(d).commitment, undefined);
  assert.equal(order(d).handoffs, undefined);
  assert.equal(orderLines(order(d))[0]!.id, 'main');
  const id = order(d).id;
  d = run(d, 'order.release', { id, basis: 'manager', reason: 'Existing contract' });
  d = run(d, 'order.handover', { id, lineId: 'main', quantity: 1, evidence: 'Signed report' });
  assert.equal(fulfillmentSummary(order(d)).status, 'fulfilled');
  assert.throws(() => run(d, 'project.save', { ...order(d), contactId: '' }), /locked/);
  validateData(d);
});
