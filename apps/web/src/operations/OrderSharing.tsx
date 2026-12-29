import { useEffect, useState } from 'react';
import type { Project } from '@suite/core/operations';
import type { PageProps } from './pages';
import { Button } from './components';
import { api } from './client';
import { WezutMark } from '../WezutMark';
import './tracking.css';

type Share = { token?: string; expiresAt: string | null };
export function OrderSharing({ p, order }: { p: PageProps; order: Project }) {
  if (
    !p.serverConnected ||
    !p.grants.includes('work.assign') ||
    order.archived ||
    !p.data.contacts.some(
      (c) =>
        c.workspaceId === p.ws.id &&
        !c.archived &&
        c.id === order.contactId &&
        c.kind === 'customer',
    )
  )
    return null;
  return (
    <ShareLink
      key={p.ws.id + ':' + order.id + ':' + order.contactId}
      space={p.ws.id}
      orderId={order.id}
    />
  );
}
function ShareLink({ space, orderId }: { space: string; orderId: string }) {
  const [share, setShare] = useState<Share>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const url = share?.token
    ? location.origin + location.pathname + '#track=' + space + '.' + share.token
    : '';
  async function update(action: 'create' | 'revoke' | 'status') {
    setError('');
    setBusy(true);
    setCopied(false);
    try {
      setShare(await api<Share>('/workspaces/' + space + '/order-sharing', { orderId, action }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <details
      className="op-share"
      onToggle={(e) => {
        if (e.currentTarget.open && !busy && !share) void update('status');
      }}
    >
      <summary>Customer tracking</summary>
      <p>
        Anyone with the link can see your business name, order number, due date, progress and
        quantities for seven days. Prices, names of people, notes and files stay private.
      </p>
      {share?.expiresAt && (
        <p>
          Link expires {new Date(share.expiresAt).toLocaleString()}. Creating a replacement closes
          the previous link.
        </p>
      )}
      {url && (
        <label className="op-field">
          Private tracking link
          <input readOnly value={url} onFocus={(e) => e.target.select()} />
          <small>Copy this link now. You cannot retrieve it later.</small>
        </label>
      )}
      <div className="tracking-actions">
        {url && (
          <Button
            disabled={busy}
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(url);
                setCopied(true);
              } catch {
                setError('Select and copy the link above.');
              }
            }}
          >
            {copied ? 'Copied' : 'Copy link'}
          </Button>
        )}
        {share ? (
          <Button secondary disabled={busy} onClick={() => void update('create')}>
            {share.expiresAt ? 'Replace link' : 'Create tracking link'}
          </Button>
        ) : (
          <Button secondary disabled={busy} onClick={() => void update('status')}>
            {busy ? 'Checking…' : 'Check link'}
          </Button>
        )}
        {share?.expiresAt && (
          <Button variant="danger" disabled={busy} onClick={() => void update('revoke')}>
            Revoke link
          </Button>
        )}
      </div>
      {error && <p role="alert">{error}</p>}
    </details>
  );
}

type PublicOrder = {
  business: string;
  number: number | null;
  due: string;
  status: Project['status'];
  progress: {
    ordered: number;
    fulfilled: number;
    accepted: number;
    status: 'pending' | 'partial' | 'fulfilled' | 'accepted';
  };
};
export function TrackingPage({ fragment }: { fragment: string }) {
  const [record, setRecord] = useState<PublicOrder>();
  const [error, setError] = useState('');
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    let live = true;
    const [space, token] = fragment.split('.');
    setError('');
    setRecord(undefined);
    if (!/^[a-f\d-]{36}\.[\w-]{43}$/i.test(fragment)) {
      setError('This tracking link is incomplete. Ask the business for a new one.');
      return;
    }
    void api<PublicOrder>('/tracking/' + space, { token })
      .then((r) => {
        if (live) setRecord(r);
      })
      .catch((e) => {
        if (live) setError(e.message);
      });
    return () => {
      live = false;
    };
  }, [fragment, refresh]);
  const stage =
    record &&
    (record.progress.status === 'accepted'
      ? 'Accepted'
      : record.progress.status === 'fulfilled'
        ? 'Handed over'
        : record.progress.status === 'partial'
          ? 'Partially handed over'
          : record.status === 'completed'
            ? 'Work complete'
            : record.status === 'active'
              ? 'In progress'
              : 'Order received');
  return (
    <main className="operations tracking-page">
      <article aria-live="polite">
        <div className="tracking-mark">
          <WezutMark /> Wezut
        </div>
        <h1>{record?.business ?? 'Order tracking'}</h1>
        {record ? (
          <>
            <p>
              Order {record.number ? '#' + record.number : 'status'}
              {record.due && ' · Due ' + record.due}
            </p>
            <h2>{stage}</h2>
            <progress
              aria-label="Handed over"
              value={record.progress.fulfilled}
              max={record.progress.ordered}
            />
            <dl>
              {[
                ['Ordered', record.progress.ordered],
                ['Handed over', record.progress.fulfilled],
                ['Accepted', record.progress.accepted],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          </>
        ) : (
          <p>{error || 'Checking your order…'}</p>
        )}
        {(error || record) && (
          <Button secondary onClick={() => setRefresh((r) => r + 1)}>
            Refresh status
          </Button>
        )}
        <p className="op-caption">
          Keep this link private. For changes, contact the business directly.
        </p>
      </article>
    </main>
  );
}
