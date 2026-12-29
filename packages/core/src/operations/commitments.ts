import { ensure, sum } from './calculations.js';
import type {
  Acceptance,
  Deal,
  Project,
  QuoteLine,
  QuoteRevision,
  SuiteData,
  Workspace,
} from './types.js';

export const MAX_QUOTE_LINES = 100;
const MAX_QUOTES = 100;
const MAX_HANDOFFS = 1000;

function requiredText(value: unknown, max: number, name: string): string {
  ensure(
    typeof value === 'string' &&
      value.trim().length > 0 &&
      value.length <= max &&
      !/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value),
    `Enter ${name} (up to ${max} characters).`,
  );
  return value.trim();
}
function quantity(value: unknown) {
  ensure(
    typeof value === 'number' && Number.isSafeInteger(value) && value > 0 && value <= 1_000_000,
    'Quantity must be a whole number from 1 to 1,000,000.',
  );
  return value;
}

/** Never take a supplied subtotal or total as the price of the commitment. */
export function quoteTotal(lines: QuoteLine[]) {
  const total = sum(lines.map((line) => line.quantity * line.unitMinor));
  ensure(total >= 0 && total <= 999_999_999_999, 'The quote total exceeds the supported amount.');
  return total;
}

function parseLines(value: unknown): QuoteLine[] {
  ensure(
    Array.isArray(value) && value.length > 0 && value.length <= MAX_QUOTE_LINES,
    `Enter between 1 and ${MAX_QUOTE_LINES} quote lines.`,
  );
  const lines = value.map((input: unknown, index) => {
    ensure(input && typeof input === 'object' && !Array.isArray(input), 'Invalid quote line.');
    const row = input as Record<string, unknown>;
    ensure(
      typeof row.unitMinor === 'number' &&
        Number.isSafeInteger(row.unitMinor) &&
        row.unitMinor >= 0 &&
        row.unitMinor <= 999_999_999_999,
      'Enter a valid unit price in minor units.',
    );
    return {
      id: `line-${index + 1}`,
      description: requiredText(row.description, 300, 'an item or service'),
      quantity: quantity(row.quantity),
      unitMinor: row.unitMinor,
    };
  });
  quoteTotal(lines);
  return lines;
}

export function createQuote(
  deal: Deal,
  currency: Workspace['currency'],
  customer: string,
  p: Record<string, unknown>,
  id: string,
  at: string,
): QuoteRevision {
  const quotes = deal.quotes ?? [];
  const latest = quotes.at(-1);
  ensure(
    (latest?.id ?? '') === p.previousQuoteId,
    'The quote has changed. Review the latest revision.',
    'CONFLICT',
  );
  ensure(quotes.length < MAX_QUOTES, 'This project has reached the quote revision limit.');
  // A restored workspace has no command receipts, but retains its quote history.
  ensure(!quotes.some((q) => q.id === id), 'This quote identifier is already in use.', 'CONFLICT');
  return {
    id,
    revision: quotes.length + 1,
    at,
    currency,
    title: deal.title,
    contactId: deal.contactId,
    customer,
    lines: parseLines(p.lines),
    terms: requiredText(p.terms, 3000, 'the offer terms'),
  };
}

export function recordAcceptance(p: Record<string, unknown>, at: string): Acceptance {
  return {
    by: requiredText(p.by, 150, 'the name of the person accepting'),
    evidence: requiredText(p.evidence, 1500, 'the acceptance reference'),
    at,
  };
}

/** Direct and pre-quote orders have exactly one deliverable. */
export function orderLines(order: Project): QuoteLine[] {
  return (
    order.commitment?.lines ?? [
      { id: 'main', description: order.title, quantity: 1, unitMinor: order.amountMinor },
    ]
  );
}

/** Work can finish before handover. Only an actual handover counts as fulfillment. */
export function fulfillmentSummary(order: Project, lineId?: string) {
  const lines = orderLines(order).filter((l) => lineId === undefined || l.id === lineId);
  ensure(lines.length, 'Choose an item on this order.');
  const handoffs = (order.handoffs ?? []).filter(
    (h) => lineId === undefined || h.lineId === lineId,
  );
  const ordered = sum(lines.map((l) => l.quantity));
  const fulfilled = sum(handoffs.map((h) => h.quantity));
  const accepted = sum(handoffs.filter((h) => h.acceptance).map((h) => h.quantity));
  const status: 'pending' | 'partial' | 'fulfilled' | 'accepted' =
    accepted === ordered
      ? 'accepted'
      : fulfilled === ordered
        ? 'fulfilled'
        : fulfilled
          ? 'partial'
          : 'pending';
  return { ordered, fulfilled, accepted, status };
}

export function recordHandoff(order: Project, p: Record<string, unknown>, id: string, at: string) {
  const line = orderLines(order).find((l) => l.id === p.lineId);
  ensure(line, 'Choose an item on this order.');
  const count = quantity(p.quantity);
  const handoffs = order.handoffs ?? [];
  ensure(handoffs.length < MAX_HANDOFFS, 'This order has reached the handover limit.');
  ensure(!handoffs.some((h) => h.id === id), 'This handover already exists.', 'CONFLICT');
  ensure(
    fulfillmentSummary(order, line.id).fulfilled + count <= line.quantity,
    'Quantity exceeds the remaining units on this item.',
    'CONFLICT',
  );
  order.handoffs = [
    ...handoffs,
    {
      id,
      at,
      lineId: line.id,
      quantity: count,
      evidence: requiredText(p.evidence, 1500, 'a handover reference'),
    },
  ];
}

function validTime(value: unknown) {
  return typeof value === 'string' && value.length <= 40 && Number.isFinite(Date.parse(value));
}
function validId(value: unknown) {
  return typeof value === 'string' && /^[\w-]{1,120}$/.test(value);
}
function validateAcceptance(acceptance: Acceptance | undefined) {
  if (acceptance === undefined) return;
  ensure(acceptance && validTime(acceptance.at), 'Invalid acceptance time.');
  recordAcceptance(acceptance, acceptance.at);
}

/** Compare business fields explicitly. PostgreSQL jsonb can reorder object keys. */
function sameQuote(q: QuoteRevision, copy: QuoteRevision) {
  return (
    copy.id === q.id &&
    copy.revision === q.revision &&
    copy.title === q.title &&
    copy.contactId === q.contactId &&
    copy.customer === q.customer &&
    copy.currency === q.currency &&
    copy.at === q.at &&
    copy.terms === q.terms &&
    copy.acceptance?.at === q.acceptance?.at &&
    copy.acceptance?.by === q.acceptance?.by &&
    copy.acceptance?.evidence === q.acceptance?.evidence &&
    Array.isArray(copy.lines) &&
    copy.lines.length === q.lines.length &&
    copy.lines.every((line, i) => {
      const original = q.lines[i]!;
      return (
        line &&
        line.id === original.id &&
        line.description === original.description &&
        line.quantity === original.quantity &&
        line.unitMinor === original.unitMinor
      );
    })
  );
}

export function validateCommitments(data: SuiteData) {
  const converted = new Set<QuoteRevision>();
  const deals = new Map(data.deals.map((d) => [d.id, d]));
  const workspaces = new Map(data.workspaces.map((w) => [w.id, w]));
  for (const deal of data.deals) {
    if (deal.quotes === undefined) continue;
    ensure(
      Array.isArray(deal.quotes) && deal.quotes.length > 0 && deal.quotes.length <= MAX_QUOTES,
      'Invalid quote history.',
    );
    const seen = new Set<string>();
    deal.quotes.forEach((q, index) => {
      ensure(
        q &&
          validId(q.id) &&
          !seen.has(q.id) &&
          q.revision === index + 1 &&
          validTime(q.at) &&
          q.currency === workspaces.get(deal.workspaceId)?.currency &&
          q.contactId &&
          q.contactId === deal.contactId,
        'Invalid quote revision or customer.',
      );
      seen.add(q.id);
      requiredText(q.title, 200, 'a quote title');
      requiredText(q.customer, 150, 'a customer name');
      requiredText(q.terms, 3000, 'the offer terms');
      const lines = parseLines(q.lines);
      ensure(
        lines.every((l, i) => l.id === q.lines[i]!.id),
        'Invalid quote line identifier.',
      );
      validateAcceptance(q.acceptance);
    });
  }
  for (const order of data.projects) {
    const copy = order.commitment;
    if (copy !== undefined) {
      const deal = deals.get(order.dealId);
      const q = deal?.quotes?.find((q) => q.id === copy?.id);
      ensure(
        copy &&
          deal?.workspaceId === order.workspaceId &&
          q?.acceptance &&
          !converted.has(q) &&
          sameQuote(q, copy) &&
          q.contactId === order.contactId &&
          quoteTotal(q.lines) === order.amountMinor,
        'The order must match one accepted quote revision.',
      );
      converted.add(q);
    }
    if (order.handoffs === undefined) continue;
    ensure(
      Array.isArray(order.handoffs) &&
        order.handoffs.length > 0 &&
        order.handoffs.length <= MAX_HANDOFFS &&
        order.contactId &&
        (order.release || order.status !== 'planned'),
      'Invalid order handovers.',
    );
    const seen = new Set<string>();
    const remaining = new Map(orderLines(order).map((l) => [l.id, l.quantity]));
    for (const h of order.handoffs) {
      ensure(
        h && validId(h.id) && !seen.has(h.id) && validTime(h.at),
        'Invalid or duplicate handover.',
      );
      seen.add(h.id);
      requiredText(h.evidence, 1500, 'a handover reference');
      validateAcceptance(h.acceptance);
      const count = quantity(h.quantity);
      const available = remaining.get(h.lineId);
      ensure(available !== undefined && count <= available, 'Invalid handover item or quantity.');
      remaining.set(h.lineId, available - count);
    }
  }
  for (const deal of data.deals)
    for (const q of deal.quotes?.slice(0, -1) ?? [])
      ensure(
        !q.acceptance || converted.has(q),
        'An accepted quote was superseded without an order.',
      );
}
