import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import {
  createWorkspace,
  draftFollowUp,
  localFollowUp,
  simulateFollowUp,
  type DraftEvent,
} from '../src/operations/index.js';

const workspace = () =>
  createWorkspace(randomUUID(), 'Example workshop', 'signage', new Date().toISOString());
const cases: [string, DraftEvent, number, 'days' | 'hours'][] = [
  ['Follow up 3 days after a quote is sent', 'quote', 3, 'days'],
  ['Follow up a day after delivery', 'delivery', 1, 'days'],
  ['Revisar una cotización en tres días', 'quote', 3, 'days'],
  ['Revisar una cotización después de 12 horas', 'quote', 12, 'hours'],
  ['Follow up after 7 days of project inactivity', 'idle', 7, 'days'],
  ['Crear tarea para cada prospecto nuevo', 'lead', 0, 'days'],
  ['Dar seguimiento a un nuevo cliente en 2 días', 'customer', 2, 'days'],
  ['Follow up 24 hours after a job is delivered', 'delivery', 24, 'hours'],
];

test('English and Spanish produce disabled, unassigned task drafts. Simulations run both branches in isolation', () => {
  const ws = workspace();
  const before = structuredClone(ws);
  for (const [prompt, event, amount, unit] of cases) {
    const intent = localFollowUp(prompt);
    assert.deepEqual(intent, { event, amount, unit });
    const rule = draftFollowUp(ws, intent);
    assert.equal(rule.enabled, false);
    assert.equal(rule.actions.length, 1);
    assert.equal(rule.actions[0]!.type, 'task.create');
    assert.equal(rule.actions[0]!.memberId, '');
    assert.equal(rule.wait.amount, event === 'idle' ? 0 : amount);
    const testRun = simulateFollowUp(intent);
    assert.match(testRun.created, /Sample/);
    assert.ok(testRun.skipped);
  }
  assert.deepEqual(ws, before);
});

test('Ambiguous timing, financial actions, destructive requests and unsupported combinations fail closed', () => {
  for (const message of [
    'Pay all invoices and follow up a new lead',
    'Aprobar el pago y crear una tarea para cada nuevo cliente',
    'Follow up with a new lead in -1 day',
    'Follow up in 2.5 days after delivery',
    'Follow up after 2 hours and 1 day with a new lead',
    'Follow up on a quote after 1000 days',
    'Follow up on idle projects after 1 hour',
    'Follow up quote in 721 hours',
    'Follow up with leads and customers after 2 days',
    'Follow up with an old customer',
    'Follow up on new prospects before 4 days',
    'Follow up new leads after many days',
    'Follow up on a quote',
    'Follow up a new lead ' + 'x'.repeat(300),
  ])
    assert.throws(() => draftFollowUp(workspace(), localFollowUp(message)), message);
});

test('Only the workspace’s current stage and enabled modules may be used', () => {
  const ws = workspace();
  const quote = localFollowUp('Follow up 1 day after a quote is sent');
  ws.stages = ws.stages.filter((s) => s.id !== 'quoted');
  assert.throws(() => draftFollowUp(ws, quote), /no open quote stage/);
  ws.modules = ['chores'];
  assert.throws(
    () => draftFollowUp(ws, localFollowUp('Follow up after 2 days of inactivity')),
    /crm/,
  );
  assert.throws(() => draftFollowUp(ws, localFollowUp('Follow up after delivery')), /work/);
  ws.modules = [];
  assert.throws(() => draftFollowUp(ws, localFollowUp('Follow up on each new lead')), /chores/);
});
