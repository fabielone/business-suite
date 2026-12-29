import type { FastifyInstance, FastifyRequest } from 'fastify';
import { createHash, randomBytes } from 'node:crypto';
import { DomainError, uuid } from '@suite/core';
import { fulfillmentSummary, type Project } from '@suite/core/operations';
import type { Database, Sql } from './database.js';

type Audit = (action: string, order: string, summary: string) => Promise<unknown>;
type Manage = <T>(
  request: FastifyRequest,
  space: string,
  run: (tx: Sql, user: string, audit: Audit) => Promise<T>,
) => Promise<T>;
const digest = (key: string) => createHash('sha256').update(key).digest('hex');
const unavailable = () =>
  new DomainError(
    404,
    'LINK_UNAVAILABLE',
    'This tracking link is invalid, expired or no longer shared.',
  );
const available = `s.config->>'archived'='false' AND s.config->'modules' ? 'work'
                    AND p.payload->>'archived'='false'
                    AND EXISTS(SELECT 1 FROM suite_contacts c WHERE c.space_id=p.space_id AND c.id=p.payload->>'contactId'
                      AND c.payload->>'kind'='customer' AND c.payload->>'archived'='false')`;

export function registerOrderSharing(app: FastifyInstance, db: Database, manage: Manage) {
  app.post<{ Params: { id: string } }>('/v2/workspaces/:id/order-sharing', async (request) => {
    const space = request.params.id;
    return manage(request, space, async (tx, user, audit) => {
      const body = request.body as { orderId: string; action: string } | undefined;
      const order = body?.orderId;
      if (
        typeof order !== 'string' ||
        !order ||
        order.length > 256 ||
        !body ||
        !['create', 'revoke', 'status'].includes(body.action)
      )
        throw new DomainError(400, 'INVALID_INPUT', 'Choose an order and a tracking action.');
      if (body.action === 'revoke') {
        const result = await tx.query(
          'UPDATE suite_order_shares SET expires_at=now() WHERE space_id=$1 AND order_id=$2 AND expires_at>now() RETURNING order_id',
          [space, order],
        );
        if (result.rows.length) await audit('tracking.revoke', order, 'Revoked customer tracking');
        return { expiresAt: null };
      }
      const found = await tx.query(
        `SELECT p.id FROM suite_projects p JOIN suite_spaces s ON s.id=p.space_id
        WHERE p.space_id=$1 AND p.id=$2 AND ${available} FOR SHARE OF s`,
        [space, order],
      );
      if (!found.rows.length) throw unavailable();
      if (body.action === 'status') {
        const current = await tx.query<{ expires_at: Date }>(
          'SELECT expires_at FROM suite_order_shares WHERE space_id=$1 AND order_id=$2 AND expires_at>now()',
          [space, order],
        );
        return { expiresAt: current.rows[0]?.expires_at ?? null };
      }
      const token = randomBytes(32).toString('base64url');
      const result = await tx.query<{ expires_at: Date }>(
        `INSERT INTO suite_order_shares(space_id,order_id,created_by,token_hash,expires_at)
        VALUES($1,$2,$3,$4,now()+interval '7 days')
        ON CONFLICT(space_id,order_id) DO UPDATE SET created_by=excluded.created_by,token_hash=excluded.token_hash,expires_at=excluded.expires_at
        RETURNING expires_at`,
        [space, order, user, digest(token)],
      );
      await audit(
        'tracking.create',
        order,
        'Issued a seven-day customer tracking link. Previous link invalidated.',
      );
      return { token, expiresAt: result.rows[0]!.expires_at };
    });
  });

  const attempts = new Map<string, { end: number; count: number }>();
  app.post<{ Params: { id: string } }>('/v2/tracking/:id', { bodyLimit: 512 }, async (request) => {
    const now = Date.now();
    if (attempts.size >= 5000)
      for (const [ip, limit] of attempts) if (limit.end <= now) attempts.delete(ip);
    const old = attempts.get(request.ip);
    const limit = old && old.end > now ? old : { end: now + 60000, count: 0 };
    if ((!old && attempts.size >= 5000) || ++limit.count > 60)
      throw new DomainError(429, 'RATE_LIMIT', 'Please wait a minute and try again.');
    attempts.set(request.ip, limit);
    const token = (request.body as { token?: unknown })?.token;
    if (typeof token !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(token)) throw unavailable();
    const space = uuid(request.params.id, 'Workspace');
    return db.transaction(async (tx) => {
      await tx.query("SELECT set_config('suite.space_id',$1,true)", [space]);
      const result = await tx.query<{ payload: Project; business: string }>(
        `SELECT p.payload,s.config->>'name' AS business
        FROM suite_order_shares t JOIN suite_projects p ON p.space_id=t.space_id AND p.id=t.order_id
        JOIN suite_spaces s ON s.id=t.space_id
        WHERE t.space_id=$1 AND t.token_hash=$2 AND t.expires_at>now() AND ${available}`,
        [space, digest(token)],
      );
      const row = result.rows[0];
      if (!row) throw unavailable();
      const order = row.payload;
      // This allowlist is independent of the staff projections and excludes free-text fields.
      return {
        business: row.business,
        number: order.number ?? null,
        due: order.due,
        status: order.status,
        progress: fulfillmentSummary(order),
      };
    });
  });
}
