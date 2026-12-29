import type { FastifyInstance, FastifyRequest } from 'fastify';
import { DomainError } from '@suite/core';
import {
  DRAFT_EVENTS,
  draftFollowUp,
  localFollowUp,
  readFollowUp,
  simulateFollowUp,
  type Access,
  type DraftEvent,
  type FollowUp,
  type Workspace,
} from '@suite/core/operations';

type Context = { workspace: Workspace; userId: string; grants: Access[] };
type Authorize = (request: FastifyRequest, id: string) => Promise<Context>;
type Route = { Params: { id: string } };
const unsupported = () =>
  new DomainError(
    400,
    'UNSUPPORTED_DRAFT',
    'Describe a single internal follow-up. You can also create the rule manually.',
  );
const unavailable = () =>
  new DomainError(
    503,
    'MODEL_UNAVAILABLE',
    'OpenAI could not draft this rule. Try the built-in parser or retry later.',
  );

// Send only known workflow words. No raw prompt, names, dates, quantities, IDs,
// business records, model-selected tools or conversation history.
const vocabulary = new Set(
  (
    'follow up check in reach out touch base call chase contact after create add reminder task when if a new every each added created registered sent received no not yet response reply ' +
    'quote quotes estimate proposal quotation prospect prospects lead leads customer customers client clients buyer buyers onboarding signup order customer job service work completed delivered delivery project projects quiet idle inactive inactivity activity dormant ' +
    'seguimiento llamar recordar tarea revisar despues cuando al nuevo nueva cada agregado registrado enviado enviada enviar sin respuesta cotizacion presupuesto propuesta prospecto prospectos cliente clientes comprador bienvenida contacto registro trabajo servicio terminado entrega entregado entregada proyecto proyectos inactivo inactividad actividad'
  ).split(' '),
);

async function classify(prompt: string, key: string, model: string): Promise<FollowUp> {
  const { text, amount, unit } = readFollowUp(prompt);
  const words = text.split(/[^\p{L}]+/u).filter((word) => vocabulary.has(word));
  if (words.length < 2) throw unsupported();
  try {
    const response = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      redirect: 'error',
      signal: AbortSignal.timeout(10000),
      body: JSON.stringify({
        model,
        store: false,
        max_output_tokens: 384,
        instructions:
          'Classify a single internal follow-up from filtered English or Spanish keywords. quote means a sent quote, idle an inactive sales project, lead a new prospect, customer a new customer, delivery a delivered job. Return unsupported for ambiguous, negated, multiple or unrelated requests.',
        input: words.join(' '),
        text: {
          format: {
            type: 'json_schema',
            name: 'follow_up',
            strict: true,
            schema: {
              type: 'object',
              additionalProperties: false,
              required: ['event'],
              properties: { event: { type: 'string', enum: [...DRAFT_EVENTS, 'unsupported'] } },
            },
          },
        },
      }),
    });
    if (!response.ok) throw unavailable();
    const result = (await response.json()) as {
      status: string;
      output: { type: string; content?: { type: string; text?: string }[] }[];
    };
    if (result.status !== 'completed') throw unavailable();
    const messages = result.output.filter((item) => item.type !== 'reasoning');
    const part = messages[0]?.content?.[0];
    if (
      messages.length !== 1 ||
      messages[0]?.type !== 'message' ||
      messages[0].content?.length !== 1 ||
      part?.type !== 'output_text' ||
      !part.text
    )
      throw unavailable();
    const proposal = JSON.parse(part.text);
    if (Object.keys(proposal).length !== 1 || !DRAFT_EVENTS.includes(proposal.event))
      throw unsupported();
    return { event: proposal.event as DraftEvent, amount, unit };
  } catch (error) {
    // Never log or echo a provider response, upstream error, key or input.
    if (error instanceof DomainError) throw error;
    throw unavailable();
  }
}

export function registerAutomationAssistant(app: FastifyInstance, authorize: Authorize) {
  const key = process.env.WEZUT_OPENAI_API_KEY?.trim();
  const model = process.env.WEZUT_OPENAI_MODEL?.trim();
  const path = '/v2/workspaces/:id/automations/';
  const attempts = new Map<string, number>();
  let windowEnd = 0;
  function allowModelRequest(userId: string) {
    if (Date.now() >= windowEnd) {
      attempts.clear();
      windowEnd = Date.now() + 60000;
    }
    const count = attempts.get(userId) ?? 0;
    if (count >= 5 || (!count && attempts.size >= 100))
      throw new DomainError(429, 'DRAFT_LIMIT', 'Please wait a minute before using OpenAI again.');
    attempts.set(userId, count + 1);
  }
  async function access(request: FastifyRequest<Route>) {
    const context = await authorize(request, request.params.id);
    const { workspace, grants } = context;
    if (
      !grants.includes('automations.manage') ||
      !grants.includes('chores.write') ||
      workspace.archived ||
      workspace.preset === 'household' ||
      !workspace.modules.includes('chores')
    )
      throw new DomainError(403, 'ACTION_DENIED', 'This workspace cannot draft task automations.');
    return context;
  }
  app.get<Route>(path + 'assistant', async (request) => {
    await access(request);
    return { modelAvailable: Boolean(key && model) };
  });
  app.post<Route>(path + 'draft', { bodyLimit: 2048 }, async (request) => {
    let context = await access(request);
    const body = request.body as { prompt?: unknown; useModel?: unknown } | undefined;
    if (
      !body ||
      typeof body.prompt !== 'string' ||
      (body.useModel !== undefined && typeof body.useModel !== 'boolean') ||
      Object.keys(body).some((k) => k !== 'prompt' && k !== 'useModel')
    )
      throw unsupported();
    let intent: FollowUp;
    if (body.useModel) {
      if (!key || !model) throw unavailable();
      allowModelRequest(context.userId);
      intent = await classify(body.prompt, key, model);
      // Release the transaction before the provider call, then check current access again.
      context = await access(request);
    } else intent = localFollowUp(body.prompt);
    const read: Access =
      intent.event === 'quote' || intent.event === 'idle'
        ? 'crm.read'
        : intent.event === 'delivery'
          ? 'work.read'
          : 'contacts.read';
    if (!context.grants.includes(read))
      throw new DomainError(403, 'ACTION_DENIED', 'This trigger requires access to its records.');
    const rule = draftFollowUp(context.workspace, intent);
    return { rule, simulation: simulateFollowUp(intent) };
  });
}
