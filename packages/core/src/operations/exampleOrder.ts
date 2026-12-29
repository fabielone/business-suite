import type { Deal } from './types.js';

/** Exercise the commercial workflow in both fictional fixtures. */
export function exampleOrder(
  run: (workspace: string, type: string, payload: Record<string, unknown>) => string,
  deal: Deal,
  title = deal.title,
  total = deal.amountMinor,
  quantity = 1,
) {
  const quoteId = run(deal.workspaceId, 'quote.revise', {
    id: deal.id,
    previousQuoteId: deal.quotes?.at(-1)?.id ?? '',
    lines: [{ description: title, quantity, unitMinor: total / quantity }],
    terms: 'Example offer including installation and handover.',
  });
  run(deal.workspaceId, 'quote.accept', {
    id: deal.id,
    quoteId,
    by: 'Example customer',
    evidence: 'Fictional signed approval',
  });
  return run(deal.workspaceId, 'deal.convert', { id: deal.id, quoteId, title, due: deal.due });
}
