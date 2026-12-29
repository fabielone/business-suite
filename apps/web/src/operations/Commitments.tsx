import { useEffect, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  MAX_QUOTE_LINES,
  fulfillmentSummary,
  isReleased,
  moneyInput,
  orderLines,
  orderNumber,
  quoteTotal,
  type Deal,
  type Project,
  type QuoteRevision,
} from '@suite/core/operations';
import { Badge, Button, PageTitle, Panel, formatMoney } from './components';
import type { PageProps } from './pages';
import './commitments.css';

type DraftItem = { description: string; units: string; price: string };
const emptyItem = (): DraftItem => ({ description: '', units: '1', price: '' });
const amounts = (rows: DraftItem[]) =>
  rows.map((r, index) => ({
    id: String(index),
    description: r.description,
    quantity: Number(r.units),
    unitMinor: moneyInput(r.price),
  }));
const when = (at: string) => new Date(at).toLocaleString();

function QuoteEditor({
  p,
  deal,
  cancel,
  done,
}: {
  p: PageProps;
  deal: Deal;
  cancel: () => void;
  done: () => void;
}) {
  const previous = deal.quotes?.at(-1);
  const previousQuoteId = useRef(previous?.id ?? '');
  const key = useRef(crypto.randomUUID());
  const [rows, setRows] = useState<DraftItem[]>(
    () =>
      previous?.lines.map((l) => ({
        description: l.description,
        units: String(l.quantity),
        price: (l.unitMinor / 100).toFixed(2),
      })) ?? [{ description: deal.title, units: '1', price: (deal.amountMinor / 100).toFixed(2) }],
  );
  const [terms, setTerms] = useState(previous?.terms ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const change = (i: number, field: keyof DraftItem, value: string) =>
    setRows((current) => current.map((r, index) => (index === i ? { ...r, [field]: value } : r)));
  let total = '—';
  try {
    if (rows.every((row) => Number.isSafeInteger(Number(row.units)) && Number(row.units) > 0))
      total = formatMoney(quoteTotal(amounts(rows)), p.ws.currency);
  } catch {
    /* An incomplete price is allowed while typing. */
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const lines = amounts(rows).map(({ description, quantity, unitMinor }) => ({
        description,
        quantity,
        unitMinor,
      }));
      await p.run(
        'quote.revise',
        { id: deal.id, previousQuoteId: previousQuoteId.current, lines, terms },
        key.current,
      );
      done();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save the quote.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <Panel title={previous ? `New revision · v${previous.revision + 1}` : 'New quote'}>
      <form className="op-quote" onSubmit={submit}>
        {rows.map((r, i) => (
          <div key={i} className="op-quote-item">
            <label>
              <span>Item or service {i + 1}</span>
              <input
                required
                maxLength={300}
                value={r.description}
                disabled={busy}
                onChange={(e) => change(i, 'description', e.target.value)}
              />
            </label>
            <label>
              <span>Quantity</span>
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={1000000}
                step={1}
                required
                value={r.units}
                disabled={busy}
                onChange={(e) => change(i, 'units', e.target.value)}
              />
            </label>
            <label>
              <span>Unit price ({p.ws.currency})</span>
              <input
                type="text"
                inputMode="decimal"
                required
                value={r.price}
                disabled={busy}
                onChange={(e) => change(i, 'price', e.target.value)}
              />
            </label>
            <button
              type="button"
              className="op-text-button danger"
              aria-label={`Remove item ${i + 1}`}
              disabled={busy || rows.length === 1}
              onClick={() => setRows(rows.filter((_, idx) => i !== idx))}
            >
              Remove
            </button>
          </div>
        ))}
        <div className="op-quote-actions">
          <Button
            icon="plus"
            secondary
            disabled={busy || rows.length >= MAX_QUOTE_LINES}
            onClick={() => setRows([...rows, emptyItem()])}
          >
            Add item
          </Button>
          <strong aria-live="polite">Total · {total}</strong>
        </div>
        <label>
          <span>Terms and delivery</span>
          <textarea
            rows={3}
            required
            maxLength={3000}
            value={terms}
            disabled={busy}
            placeholder="Include scope, validity, timing and any deposit terms."
            onChange={(e) => setTerms(e.target.value)}
          />
        </label>
        <p className="op-prose">
          Saving keeps a copy of this offer. You can print it or save a PDF before sharing it with
          your customer.
        </p>
        {error && (
          <p className="op-error" role="alert">
            {error}
          </p>
        )}
        <div className="op-form-actions">
          <Button secondary onClick={cancel} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" disabled={busy}>
            {busy ? 'Saving…' : previous ? 'Save revision' : 'Save quote'}
          </Button>
        </div>
      </form>
    </Panel>
  );
}

function Offer({ quote: q }: { quote: QuoteRevision }) {
  return (
    <div className="op-quote-body">
      {q.lines.map((l) => (
        <div className="op-quote-line" key={l.id}>
          <span>
            {l.description}
            <small>
              {l.quantity} × {formatMoney(l.unitMinor, q.currency)}
            </small>
          </span>
          <strong>{formatMoney(l.quantity * l.unitMinor, q.currency)}</strong>
        </div>
      ))}
      <div className="op-quote-line">
        <strong>Total · {q.currency}</strong>
        <strong>{formatMoney(quoteTotal(q.lines), q.currency)}</strong>
      </div>
      <h3>Terms and delivery</h3>
      <p className="op-quote-note">{q.terms}</p>
    </div>
  );
}

function acceptance(
  p: PageProps,
  id: string,
  subject: { quoteId: string } | { handoffId: string },
  description: string,
) {
  const quote = 'quoteId' in subject;
  p.form({
    title: quote ? 'Record quote acceptance' : 'Record handover acceptance',
    description,
    submitLabel: 'Record acceptance',
    fields: [
      { name: 'by', label: 'Accepted by', required: true, wide: true },
      {
        name: 'evidence',
        label: 'Acceptance reference',
        type: 'textarea',
        required: true,
        hint: 'Record how and when the customer agreed. Include a signed document or message reference.',
      },
    ],
    submit: (v, key) =>
      p.run(quote ? 'quote.accept' : 'order.accept', { id, ...subject, ...v }, key),
  });
}

function createOrder(p: PageProps, deal: Deal, q: QuoteRevision) {
  p.form({
    title: 'Create order',
    description: `Revision ${q.revision} for ${q.customer} · ${formatMoney(quoteTotal(q.lines), q.currency)} ${q.currency}. The project will be marked won. The new order awaits release and has no payment recorded.`,
    fields: [
      { name: 'title', label: 'Order title', wide: true, required: true },
      { name: 'due', label: 'Due date', type: 'date' },
    ],
    initial: { title: q.title, due: '' },
    submitLabel: 'Create order',
    submit: (v, key) => p.run('deal.convert', { id: deal.id, quoteId: q.id, ...v }, key),
  });
}

export function Quotes({ p, deal, close }: { p: PageProps; deal: Deal; close: () => void }) {
  const quote = deal.quotes?.at(-1);
  const [editing, setEditing] = useState(!quote);
  const root = useRef<HTMLDivElement>(null);
  const contact = p.data.contacts.find((c) => c.id === deal.contactId);
  const order =
    quote && p.data.projects.find((o) => o.dealId === deal.id && o.commitment?.id === quote.id);
  useEffect(() => {
    root.current?.scrollIntoView({ block: 'start' });
  }, [editing, quote?.id]);
  const hasWork = p.ws.modules.includes('work') && p.grants.includes('work.write');
  return (
    <div className="op-quote" ref={root}>
      <PageTitle
        title={deal.title}
        description={`${contact?.name ?? 'Customer'} · ${p.ws.currency}`}
        action={
          <Button secondary onClick={close}>
            Back to pipeline
          </Button>
        }
      />
      {editing ? (
        <QuoteEditor
          p={p}
          deal={deal}
          cancel={() => (quote ? setEditing(false) : close())}
          done={() => setEditing(false)}
        />
      ) : (
        quote && (
          <>
            <Panel
              title={`Quote · Revision ${quote.revision}`}
              action={
                <Badge tone={quote.acceptance ? 'good' : 'attention'}>
                  {order ? 'Order created' : quote.acceptance ? 'Accepted' : 'Awaiting acceptance'}
                </Badge>
              }
            >
              <p className="op-prose">
                {quote.customer} · Saved {when(quote.at)}
              </p>
              <Offer quote={quote} />
              {quote.acceptance && (
                <p className="op-quote-note">
                  Accepted by {quote.acceptance.by} · Recorded {when(quote.acceptance.at)}
                  <br />
                  {quote.acceptance.evidence}
                </p>
              )}
              {!quote.acceptance && !p.grants.includes('work.assign') && (
                <p className="op-prose">An owner or manager can record customer acceptance.</p>
              )}
              {quote.acceptance && !hasWork && (
                <p className="op-prose">Order management requires access to the Work module.</p>
              )}
              <div className="op-actions">
                {!quote.acceptance && p.grants.includes('work.assign') && (
                  <Button
                    onClick={() =>
                      acceptance(
                        p,
                        deal.id,
                        { quoteId: quote.id },
                        `Record approval of revision ${quote.revision} for ${quote.customer} at ${formatMoney(quoteTotal(quote.lines), quote.currency)} ${quote.currency}. Creating an order is a separate step.`,
                      )
                    }
                  >
                    Record acceptance
                  </Button>
                )}
                {quote.acceptance && hasWork && !order && (
                  <Button onClick={() => createOrder(p, deal, quote)}>Create order</Button>
                )}
                {order && (
                  <Button onClick={() => p.go('work')}>
                    Go to orders · #{orderNumber(p.data, order)}
                  </Button>
                )}
                {(!quote.acceptance || order) && (
                  <Button secondary onClick={() => setEditing(true)}>
                    {order ? 'New offer' : 'Revise quote'}
                  </Button>
                )}
                <Button secondary onClick={() => window.print()}>
                  Print / save PDF
                </Button>
              </div>
            </Panel>
            {createPortal(
              <article className="op-quote-paper">
                <h1>{p.ws.name}</h1>
                <p>
                  Quote · Revision {quote.revision} · {when(quote.at)}
                </p>
                <h2>{quote.title}</h2>
                <p>Prepared for {quote.customer}</p>
                <Offer quote={quote} />
              </article>,
              document.body,
            )}
          </>
        )
      )}
      {!editing && (deal.quotes?.length ?? 0) > 1 && (
        <Panel title="Previous offers">
          {deal
            .quotes!.slice(0, -1)
            .reverse()
            .map((q) => (
              <details key={q.id}>
                <summary>
                  Revision {q.revision} · {when(q.at)} ·{' '}
                  {formatMoney(quoteTotal(q.lines), q.currency)} ·{' '}
                  {q.acceptance ? 'Accepted' : 'Superseded'}
                </summary>
                <Offer quote={q} />
                {q.acceptance && (
                  <p className="op-quote-note">
                    Accepted by {q.acceptance.by} · {q.acceptance.evidence}
                  </p>
                )}
              </details>
            ))}
        </Panel>
      )}
    </div>
  );
}

export function Handover({ p, order }: { p: PageProps; order: Project }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    root.current?.closest('section')?.scrollIntoView({ block: 'start' });
  }, [order.id]);
  const { ordered, fulfilled, accepted } = fulfillmentSummary(order);
  const quote = order.commitment;
  if (!order.contactId)
    return (
      <p ref={root} className="op-prose">
        Internal work · no customer handover.
      </p>
    );
  return (
    <div className="op-quote" ref={root}>
      {quote && (
        <details>
          <summary>
            Accepted quote · Revision {quote.revision} · {quote.customer}
          </summary>
          <Offer quote={quote} />
          <p className="op-quote-note">
            Accepted by {quote.acceptance?.by} · {quote.acceptance?.evidence}
          </p>
        </details>
      )}
      <div>
        <h3>Customer handover</h3>
        <p className="op-prose">
          {fulfilled} of {ordered} handed over · {accepted} accepted
        </p>
      </div>
      {!isReleased(order) && (
        <p className="op-prose">Release this order before recording a handover.</p>
      )}
      {orderLines(order).map((line) => {
        const remaining = line.quantity - fulfillmentSummary(order, line.id).fulfilled;
        return (
          <div className="op-quote-line" key={line.id}>
            <span>
              {line.description}
              <small>{remaining ? `${remaining} remaining` : 'Handed over'}</small>
            </span>
            {isReleased(order) && remaining > 0 && p.grants.includes('work.write') && (
              <Button
                secondary
                onClick={() =>
                  p.form({
                    title: 'Record handover',
                    description: `${line.description} · ${remaining} remaining. Only record items already delivered or services performed. Acceptance and payment are separate.`,
                    fields: [
                      {
                        name: 'quantity',
                        label: 'Quantity handed over',
                        type: 'number',
                        min: 1,
                        required: true,
                      },
                      {
                        name: 'evidence',
                        label: 'Handover reference',
                        type: 'textarea',
                        hint: 'Include the location, delivery receipt or other evidence.',
                        required: true,
                      },
                    ],
                    initial: { quantity: remaining },
                    submitLabel: 'Record handover',
                    submit: (v, key) =>
                      p.run('order.handover', { id: order.id, lineId: line.id, ...v }, key),
                  })
                }
              >
                Record handover
              </Button>
            )}
          </div>
        );
      })}
      {!!order.handoffs?.length && <h3>Handover history</h3>}
      {order.handoffs?.map((h) => {
        const item = orderLines(order).find((l) => l.id === h.lineId)!;
        return (
          <div className="op-quote-line" key={h.id}>
            <span>
              {h.quantity} × {item.description}
              <small>
                {when(h.at)} · {h.evidence}
              </small>
              {h.acceptance ? (
                <small>
                  Accepted by {h.acceptance.by} · {when(h.acceptance.at)} · {h.acceptance.evidence}
                </small>
              ) : (
                <small>Awaiting customer acceptance</small>
              )}
            </span>
            {!h.acceptance && p.grants.includes('work.assign') && (
              <Button
                secondary
                onClick={() =>
                  acceptance(
                    p,
                    order.id,
                    { handoffId: h.id },
                    `${h.quantity} × ${item.description} handed over ${when(h.at)}. This does not record a payment.`,
                  )
                }
              >
                Record acceptance
              </Button>
            )}
          </div>
        );
      })}
    </div>
  );
}
