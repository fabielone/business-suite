import { parseAutomation } from './automations.js';
import { ensure } from './calculations.js';
import { createWorkspace, executeCommand, runDueAutomations } from './commands.js';
import { emptyData, type Workspace } from './types.js';

/** The assistant can suggest a single internal follow-up, never executable commands. */
export const DRAFT_EVENTS = ['quote', 'idle', 'lead', 'customer', 'delivery'] as const;
export type DraftEvent = (typeof DRAFT_EVENTS)[number];
export type FollowUp = { event: DraftEvent; amount: number; unit: 'days' | 'hours' };
export type ProposedRule = ReturnType<typeof parseAutomation>;
export const DRAFT_PROMPT_LIMIT = 300;
const instructions =
  'Describe one internal follow-up for a sent quote, an inactive project, a new lead or customer, or a delivered job. Use one delay in days or hours.';
const topics: Record<DraftEvent, RegExp> = {
  quote: /\b(quote|quotation|estimate|cotizacion|presupuesto)s?\b/,
  idle: /\b(inactive|idle|inactivity|quiet|dormant|no activity|inactiv[oa]s?|inactividad|sin actividad|sin movimiento)\b/,
  lead: /\b(lead|prospecto?|interesado)s?\b/,
  customer: /\b(customer|client|cliente)s?\b/,
  delivery: /\b(delivered|delivery|entregad[oa]s?|entrega)\b/,
};
const counts = new Map<string, number>([
  ['a', 1],
  ['an', 1],
  ['un', 1],
  ['una', 1],
  ['one', 1],
  ['two', 2],
  ['dos', 2],
  ['three', 3],
  ['tres', 3],
  ['four', 4],
  ['cuatro', 4],
  ['five', 5],
  ['cinco', 5],
  ['six', 6],
  ['seis', 6],
  ['seven', 7],
  ['siete', 7],
]);

export function readFollowUp(prompt: unknown) {
  ensure(typeof prompt === 'string' && prompt.length <= DRAFT_PROMPT_LIMIT, instructions);
  const text = prompt
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/\b[a-z]+(?= (?:days?|dias?|hours?|horas?)\b)/g, (word) =>
      String(counts.get(word) ?? word),
    );
  ensure(text && !/[^\p{L}\d ,.;?!¡¿'-]/u.test(text), instructions);
  // Decline compound or unsupported changes instead of silently acting on part of the request.
  ensure(
    !/\b(pay\w*|paid|price\w*|discount\w*|refund\w*|invoice\w*|approv\w*|release\w*|delet\w*|cancel\w*|charge\w*|pag\w*|preci\w*|cobr\w*|aprob\w*|factur\w*|reembols\w*|descuent\w*|liber\w*|elimin\w*|borr\w*|email|sms|whatsapp|text|message\w*|mail|mensaje\w*|correo\w*|assign\w*|asign\w*|before|antes|week\w*|month\w*|semana\w*|meses|mes|business|habiles|minutes?|minutos?|daily|diari\w*|never|nunca|don'?t|not)\b/.test(
      text,
    ),
    instructions,
  );
  const delay = text.match(/\b(\d{1,3})\s*(days?|dias?|hours?|horas?|hrs?)\b/);
  ensure(
    !/\d|\b(days?|dias?|hours?|horas?|hrs?)\b/.test(text.replace(delay?.[0] ?? '', '')) &&
      !/-\s*\d|[.,]\d/.test(text),
    'Use one whole number of days or hours, for example 3 days or 12 horas.',
  );
  const amount = Number(delay?.[1] ?? 0);
  const unit = delay?.[2]?.startsWith('h') ? ('hours' as const) : ('days' as const);
  ensure(
    !delay || (amount > 0 && amount <= (unit === 'hours' ? 720 : 365)),
    'Use 1–365 days or 1–720 hours.',
  );
  return { text, amount, unit };
}

export function localFollowUp(prompt: string): FollowUp {
  const { text, amount, unit } = readFollowUp(prompt);
  const matches = DRAFT_EVENTS.filter((event) => topics[event].test(text));
  // An inactive quote is a quote follow-up guarded by no.activity.
  if (matches.includes('quote') && matches.includes('idle'))
    matches.splice(matches.indexOf('idle'), 1);
  const event = matches[0];
  ensure(matches.length === 1 && event, instructions);
  if (event === 'lead' || event === 'customer')
    ensure(
      /\b(new|added|created|every|each|nuev[oa]s?|cada|agreg\w*|crea\w*|registr\w*)\b/.test(text),
      instructions,
    );
  ensure(
    /\b(follow[ -]?up|remind\w*|task\w*|check[ -]?in|seguimiento|record\w*|recuerd\w*|tarea\w*|revis\w*)\b/.test(
      text,
    ),
    instructions,
  );
  return { event, amount, unit };
}

const titles: Record<DraftEvent, string> = {
  quote: 'Follow up on the quote',
  idle: 'Review the inactive project',
  lead: 'Follow up with the new lead',
  customer: 'Welcome the new customer',
  delivery: 'Follow up on the delivery',
};
export function draftFollowUp(ws: Workspace, intent: FollowUp): ProposedRule {
  const { event, amount, unit } = intent;
  ensure(DRAFT_EVENTS.includes(event) && !ws.archived, instructions);
  ensure(
    event !== 'idle' || (unit === 'days' && amount > 0),
    'Give an inactivity period in whole days.',
  );
  ensure(event !== 'quote' || amount > 0, 'Specify how long to wait after sending the quote.');
  const stage = ws.stages.find((s) => s.id === 'quoted' && s.outcome === 'open');
  ensure(
    event !== 'quote' || stage,
    'This pipeline has no open quote stage. Choose a stage manually.',
  );
  const trigger =
    event === 'quote'
      ? { type: 'deal.stage', stageId: stage!.id }
      : event === 'idle'
        ? { type: 'deal.inactive', days: amount }
        : event === 'delivery'
          ? { type: 'job.stage', stage: 'Delivered' }
          : { type: 'contact.created', kind: event };
  const conditions =
    event === 'quote'
      ? [{ type: 'no.activity' }, { type: 'deal.stage.is', stageId: stage!.id }]
      : event === 'delivery' && amount > 0
        ? [{ type: 'job.stage.is', stage: 'Delivered' }]
        : [];
  return parseAutomation(
    {
      name: titles[event],
      enabled: false,
      trigger,
      conditions,
      wait: { amount: event === 'idle' ? 0 : amount, unit },
      actions: [
        { type: 'task.create', title: titles[event] + ' · {record}', memberId: '', dueInDays: 0 },
      ],
    },
    emptyData(),
    ws,
    true,
  );
}

/** Exercise the production command engine twice with isolated, fictional records. No workspace rows enter the simulation. */
export function simulateFollowUp(intent: FollowUp) {
  const start = '2026-01-05T10:00:00.000Z';
  const at = (hours: number) => new Date(Date.parse(start) + hours * 3600000).toISOString();
  const hours = intent.amount * (intent.unit === 'days' ? 24 : 1);
  const workspace = createWorkspace('simulation', 'Example', 'signage', start);
  const rule = draftFollowUp(workspace, intent);
  const simulate = (match: boolean) => {
    let data = emptyData();
    data.workspaces = [workspace];
    const apply = (type: string, payload: Record<string, unknown>, hour = 0) => {
      data = executeCommand(
        data,
        { id: 'sim-' + data.revision, workspaceId: workspace.id, type, payload },
        at(hour),
      );
    };
    apply('automation.save', { ...rule, enabled: true });
    if (intent.event === 'lead' || intent.event === 'customer') {
      apply('contact.save', { name: 'Sample contact', kind: match ? intent.event : 'supplier' });
    } else if (intent.event === 'delivery') {
      apply('project.save', { title: 'Sample sign', amountMinor: 0, status: 'planned' });
      const order = data.projects[0]!;
      apply('order.release', { id: order.id, basis: 'manager', reason: 'Fictional order' });
      apply('job.move', {
        orderId: order.id,
        jobId: order.jobs![0]!.id,
        stage: match ? 'Delivered' : 'Design',
      });
    } else {
      const deal = {
        title: 'Sample project',
        amountMinor: 0,
        stageId: intent.event === 'quote' ? 'quoted' : 'new',
      };
      apply('deal.save', deal);
      if (!match)
        apply('deal.save', { ...deal, id: data.deals[0]!.id, notes: 'Followed up' }, hours / 2);
    }
    const result = runDueAutomations(data, workspace.id, at(hours), 'simulation-tick');
    ensure(
      result.tasks.length === Number(match),
      'This draft failed its test. Create a rule manually.',
    );
    return result.tasks[0]?.title;
  };
  const created = simulate(true)!;
  simulate(false);
  return {
    created,
    skipped:
      intent.event === 'delivery'
        ? 'The job is still in design.'
        : intent.event === 'lead' || intent.event === 'customer'
          ? 'A supplier was added instead.'
          : 'Someone updated the project during the wait.',
  };
}
