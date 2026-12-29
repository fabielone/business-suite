import {
  type SuiteData,
  type Project,
  type Job,
  type Command,
  type Row,
  type Task,
  type Workspace,
  type TimeEntry,
} from './types.js';
import { type Access, commandAccess } from './permissions.js';
import { ensure } from './calculations.js';
import { activeTeams, teamIdsFor } from './teams.js';
import { normalizeLead } from './intake.js';

/** Live membership carries a verified member contact or null. Only legacy examples omit it. */
export type Actor = { grants: Access[]; email: string; memberId?: string | null };

/** Orders created before Jobs existed are shown as a single job until first changed. */
export function orderJobs(order: Project): Job[] {
  if (order.jobs) return order.jobs;
  return [
    {
      id: `${order.id}-main`,
      name: 'Production',
      assigneeId: order.assigneeId,
      stage: !isReleased(order)
        ? 'Awaiting release'
        : order.status === 'completed'
          ? 'Closed'
          : 'Design',
      due: order.due,
      notes: '',
    },
  ];
}
/** Older orders already moved past planning count as released. */
export const isReleased = (order: Project) => Boolean(order.release) || order.status !== 'planned';
export function orderNumber(data: SuiteData, order: Project): number {
  if (order.number) return order.number;
  const older = data.projects.filter(
    (p) => p.workspaceId === order.workspaceId && !p.number && p.createdAt <= order.createdAt,
  );
  return older.length;
}
/** Member contacts in the workspace whose email matches the signed-in user. */
export function actorMemberIds(data: SuiteData, workspaceId: string, email: string): string[] {
  const normalized = email.trim().toLowerCase();
  if (!normalized) return [];
  return data.contacts
    .filter(
      (c) =>
        c.workspaceId === workspaceId &&
        c.kind === 'member' &&
        !c.archived &&
        c.email.toLowerCase() === normalized,
    )
    .map((c) => c.id);
}
const deny = (message: string) => ensure(false, message, 'ACTION_DENIED');
const assignedOnly = (grants: Access[]) =>
  !grants.includes('work.read') && grants.includes('work.read.assigned');

/** Seeing another person's team task does not confer the right to complete or edit it. */
export function seesTask(task: Task, grants: Access[], mine: string[], myTeams: string[]): boolean {
  if (grants.includes('work.assign')) return true;
  if (task.teamId) return myTeams.includes(task.teamId);
  return mine.includes(task.assigneeId) || grants.includes('work.read');
}

export function actorScope(data: SuiteData, workspaceId: string, actor: Actor) {
  const ws = data.workspaces.find((w) => w.id === workspaceId);
  const matches =
    actor.memberId === undefined
      ? actorMemberIds(data, workspaceId, actor.email)
      : data.contacts
          .filter(
            (c) =>
              c.workspaceId === workspaceId &&
              c.kind === 'member' &&
              !c.archived &&
              c.id === actor.memberId,
          )
          .map((c) => c.id);
  const mine = matches.length === 1 ? matches : [];
  const myTeams = teamIdsFor(ws, mine);
  const led = activeTeams(ws).filter(
    (team) =>
      actor.grants.includes('work.lead') &&
      myTeams.includes(team.id) &&
      team.leadIds.some((id) => mine.includes(id)),
  );
  const ledMembers = [...new Set(led.flatMap((team) => team.memberIds))];
  const outside = new Set(
    activeTeams(ws)
      .filter((team) => !led.includes(team))
      .flatMap((team) => team.memberIds),
  );
  return {
    mine,
    myTeams,
    ledTeams: led.map((team) => team.id),
    ledMembers,
    // A general shift has no team ID. Only review it if no other team could own it.
    unambiguousMembers: ledMembers.filter((id) => !outside.has(id)),
  };
}
type Scope = ReturnType<typeof actorScope>;
/** Teams are explicit on each job. A member may work for several different leads. */
export function seesJob(job: Job, grants: Access[], scope: Scope): boolean {
  if (grants.includes('work.read')) return true;
  if (!grants.includes('work.read.assigned')) return false;
  if (!job.teamId) return scope.mine.includes(job.assigneeId);
  return (
    scope.myTeams.includes(job.teamId) &&
    (scope.ledTeams.includes(job.teamId) ||
      scope.mine.includes(job.assigneeId) ||
      (!job.assigneeId && job.stage !== 'Closed'))
  );
}
export function canSuperviseTeam(teamId: string | undefined, grants: Access[], scope: Scope) {
  return grants.includes('work.assign') || Boolean(teamId && scope.ledTeams.includes(teamId));
}
/** Separate full-workspace reviewers from leads of a specific team. For a shift
 * linked to an order, a lead needs the job in the same team as the worker. */
function canReviewShift(
  data: SuiteData,
  grants: Access[],
  scope: Scope,
  entry: Pick<TimeEntry, 'memberId' | 'orderId' | 'jobId' | 'workspaceId'>,
) {
  if (!grants.includes('time.review')) return false;
  if (!assignedOnly(grants)) return true;
  if (!scope.ledMembers.includes(entry.memberId)) return false;
  if (!entry.orderId) return scope.unambiguousMembers.includes(entry.memberId);
  const order = data.projects.find(
    (o) => o.id === entry.orderId && o.workspaceId === entry.workspaceId,
  );
  if (!order) return false;
  const assigned = orderJobs(order).filter(
    (job) => (!entry.jobId || job.id === entry.jobId) && job.assigneeId === entry.memberId,
  );
  return (
    assigned.length > 0 &&
    assigned.every((job) => job.teamId && scope.ledTeams.includes(job.teamId))
  );
}

/** Server-side and example-mode authorization; record rules need the current data. */
export function authorizeCommand(data: SuiteData, command: Command, actor: Actor) {
  const { grants } = actor;
  const p = command.payload ?? {};
  const scope = actorScope(data, command.workspaceId, actor);
  const { mine, myTeams } = scope;
  const manager = grants.includes('work.assign');
  const supervises = (teamId?: string) => canSuperviseTeam(teamId, grants, scope);
  const has = (access: Access) =>
    grants.includes(access) ||
    deny('Your role does not allow this action. Ask the workspace owner.');
  const findOrder = (id: unknown) =>
    data.projects.find((o) => o.workspaceId === command.workspaceId && o.id === id && !o.archived);
  if (
    (command.type.startsWith('task.') || command.type.startsWith('time.')) &&
    p.by !== undefined &&
    p.by !== '' &&
    !mine.includes(p.by as string)
  )
    deny('You can only act as yourself.');
  const taskArchive =
    (command.type === 'record.archive' || command.type === 'record.restore') &&
    p.collection === 'tasks';
  if (command.type.startsWith('task.') || taskArchive) {
    has('chores.write');
    const task = data.tasks.find((t) => t.id === p.id && t.workspaceId === command.workspaceId);
    if (p.id && !task) deny('This task is not available to you.');
    const held = task && mine.includes(task.assigneeId);
    const leadsTask = supervises(task?.teamId);
    if (command.type === 'task.complete' && !leadsTask && !held)
      deny(
        'Only the assigned person, their team lead or a manager can complete this task. Claim it first if available.',
      );
    if (task && !seesTask(task, grants, mine, myTeams)) deny('This task is not available to you.');
    if (command.type === 'task.claim') {
      if (!mine.includes(p.memberId as string)) deny('You can only claim tasks for yourself.');
      if (!task?.teamId || !myTeams.includes(task.teamId))
        deny('Only a member of this team can claim its tasks.');
      return;
    }
    if (command.type === 'task.unclaim') {
      if (!leadsTask && !held)
        deny('Only the person holding this task, their team lead or a manager can give it back.');
      return;
    }
    if (command.type === 'task.complete') return;
    if (taskArchive) {
      if (!leadsTask && !held) deny('You can archive tasks you hold.');
      return;
    }
    if (command.type !== 'task.save') deny('This task action is not supported.');
    if (manager) return;
    if (task && !leadsTask && !held) deny('You can edit tasks you hold. Claim this task first.');
    const teamId = p.teamId === undefined ? task?.teamId : p.teamId;
    if (teamId && !myTeams.includes(teamId as string)) deny('Choose one of your teams.');
    if (
      task &&
      (teamId || '') !== (task.teamId || '') &&
      (!leadsTask || !supervises(teamId as string))
    )
      deny('Only a manager or a lead of both teams can move a task.');
    if (!supervises(teamId as string)) {
      if (p.assigneeId && !mine.includes(p.assigneeId as string))
        deny('Only a team lead or a manager can give a task to someone else.');
      if (task && held && !p.assigneeId && p.title !== undefined)
        deny('Use Give back to return a task to its team.');
      if (!task && !teamId && !p.assigneeId && assignedOnly(grants))
        deny('Assign the task to yourself or choose your team.');
    }
    if (p.projectId && assignedOnly(grants) && p.projectId !== task?.projectId) {
      const order = findOrder(p.projectId);
      if (!order || !orderJobs(order).some((j) => seesJob(j, grants, scope)))
        deny('Choose an order available to you.');
    }
    return;
  }
  if (['job.move', 'job.claim', 'job.unclaim', 'job.save'].includes(command.type)) {
    const order = findOrder(p.orderId);
    const job = order && orderJobs(order).find((j) => j.id === p.jobId);
    if (command.type === 'job.save') {
      if (manager) return;
      has('work.lead');
      if (
        !job?.teamId ||
        !supervises(job.teamId) ||
        (p.teamId !== undefined && p.teamId !== job.teamId)
      )
        deny('Only a manager can add jobs or change their team.');
      return;
    }
    if (!manager) has('work.read.assigned');
    if (command.type === 'job.claim') {
      if (!mine.includes(p.memberId as string)) deny('You can only claim jobs for yourself.');
      if (!job?.teamId || !myTeams.includes(job.teamId))
        deny('Only a member of this team can claim its jobs.');
      return;
    }
    if (
      !job ||
      (!supervises(job.teamId) && !(mine.includes(job.assigneeId) && seesJob(job, grants, scope)))
    )
      deny('Only the assigned team member, their team lead or a manager can move this job.');
    return;
  }
  if (['time.clockIn', 'time.clockOut', 'time.adjust'].includes(command.type)) {
    const adjustment = command.type === 'time.adjust';
    has(adjustment ? 'time.review' : 'time.track');
    const entry =
      command.type === 'time.clockIn'
        ? {
            memberId: p.memberId as string,
            orderId: p.orderId as string,
            jobId: p.jobId as string,
            workspaceId: command.workspaceId,
          }
        : data.timeEntries?.find((e) => e.id === p.id && e.workspaceId === command.workspaceId);
    const own = entry && mine.includes(entry.memberId);
    if ((adjustment || !own) && (!entry || !canReviewShift(data, grants, scope, entry)))
      deny(
        adjustment
          ? 'You can only correct hours in your team.'
          : 'You can only clock yourself in and out.',
      );
    if (own && command.type === 'time.clockIn' && p.orderId && assignedOnly(grants)) {
      const order = findOrder(p.orderId);
      if (
        !order ||
        !orderJobs(order).some(
          (j) =>
            mine.includes(j.assigneeId) &&
            seesJob(j, grants, scope) &&
            (!p.jobId || j.id === p.jobId),
        )
      )
        deny('You can only log time against jobs assigned to you.');
    }
    return;
  }
  if (command.type === 'notification.read') {
    const note = data.notifications?.find(
      (n) => n.id === p.id && n.workspaceId === command.workspaceId,
    );
    if (!note || !mine.includes(note.recipientId))
      deny('This notification is not addressed to you.');
    return;
  }
  has(commandAccess(command.type, p.collection));
  if (
    command.type === 'project.save' &&
    !manager &&
    (p.assigneeId || '') !== (findOrder(p.id)?.assigneeId || '')
  )
    deny('Only a manager can assign the order to a team member.');
  if (command.type === 'deal.convert') has('work.write');
  // Member contacts carry assignments. Editing them requires workspace administration.
  const isMember = (contactId: unknown) =>
    data.contacts.some(
      (c) => c.id === contactId && c.workspaceId === command.workspaceId && c.kind === 'member',
    );
  const teamOnly = () =>
    grants.includes('workspace.manage') ||
    deny('Only an owner or manager can add or change team members.');
  if (command.type === 'contact.save' && (p.kind === 'member' || isMember(p.id))) teamOnly();
  if (
    (command.type === 'record.archive' || command.type === 'record.restore') &&
    p.collection === 'contacts' &&
    isMember(p.id)
  )
    teamOnly();
  if (
    command.type === 'contact.import' &&
    (p.kind === 'member' ||
      (Array.isArray(p.rows) &&
        p.rows.some(
          (row) =>
            row &&
            typeof row === 'object' &&
            normalizeLead(row as Record<string, unknown>).person?.kind === 'member',
        )))
  )
    teamOnly();
  // These imports also add the customers their rows name.
  if (command.type === 'deal.import' || command.type === 'project.import') has('contacts.write');
  if (command.type === 'order.release' && p.basis === 'manager') has('work.assign');
}

// The workspace picker must not expose settings that the detail view withholds.
export function projectWorkspaceForActor(workspace: Workspace, actor: Actor): Workspace {
  const ws = structuredClone(workspace);
  if (!actor.grants.includes('money.read')) ws.monthlyBudgetMinor = 0;
  if (!actor.grants.includes('workspace.manage')) {
    ws.teams = activeTeams(ws).filter(
      (t) => actor.memberId && t.memberIds.includes(actor.memberId),
    );
  }
  return ws;
}

/** Removes what the actor may not read. Hiding in the UI is never the only control. */
export function projectForActor(data: SuiteData, actor: Actor): SuiteData {
  const { grants } = actor;
  const copy = structuredClone(data);
  ensure(copy.workspaces.length === 1, 'Select one workspace before checking access.');
  const ws = copy.workspaces[0]!;
  const scope = actorScope(data, ws.id, actor);
  copy.workspaces[0] = projectWorkspaceForActor(ws, { ...actor, memberId: scope.mine[0] ?? null });
  const access = {
    contacts: 'contacts.read',
    companies: 'contacts.read',
    deals: 'crm.read',
    projects: 'work.read',
    expenses: 'money.read',
    payments: 'money.read',
    tasks: 'chores.read',
    referrals: 'referrals.read',
    templates: 'referrals.read',
    drafts: 'referrals.read',
  } as const;
  const modules: Partial<Record<keyof typeof access, string>> = {
    deals: 'crm',
    projects: 'work',
    expenses: 'money',
    payments: 'money',
    tasks: 'chores',
    referrals: 'referrals',
    templates: 'referrals',
    drafts: 'referrals',
  };
  const restricted = assignedOnly(grants);
  for (const key of Object.keys(access) as (keyof typeof access)[]) {
    const readable = grants.includes(access[key]) || (key === 'projects' && restricted);
    if (!readable || (modules[key] && !ws?.modules.includes(modules[key] as never)))
      (copy[key] as Row[]) = [];
  }
  copy.tasks = copy.tasks.filter((t) => seesTask(t, grants, scope.mine, scope.myTeams));
  if (restricted) {
    copy.projects = copy.projects
      .map((o) => ({
        ...o,
        jobs: orderJobs(o).filter((job) => seesJob(job, grants, scope)),
        dealId: '',
        assigneeId: '',
        notes: '',
      }))
      .filter((o) => o.jobs.length > 0);
    // A task in a queue can refer to work that is not yet assigned to the viewer.
    const orders = new Set(copy.projects.map((o) => o.id));
    for (const task of copy.tasks) if (!orders.has(task.projectId)) task.projectId = '';
    const customers = new Set(copy.projects.map((o) => o.contactId));
    const crew = new Set([
      ...scope.mine,
      ...activeTeams(copy.workspaces[0]).flatMap((t) => t.memberIds),
    ]);
    copy.contacts = copy.contacts
      .filter((c) => (c.kind === 'member' ? crew.has(c.id) : customers.has(c.id)))
      .map((c) => ({
        id: c.id,
        name: c.name,
        kind: c.kind,
        workspaceId: c.workspaceId,
        version: c.version,
        archived: c.archived,
        createdAt: c.createdAt,
        updatedAt: c.updatedAt,
        email: scope.mine.includes(c.id) ? c.email : '',
        position: c.kind === 'member' ? c.position : '',
        company: '',
        phone: '',
        url: '',
        notes: '',
        weight: 1,
      }));
    copy.companies = [];
  }
  if (!grants.includes('prices.read')) {
    copy.projects.forEach((o) => {
      o.amountMinor = 0;
      delete o.commitment;
      delete o.handoffs;
      delete o.release;
      o.notes = '';
    });
    copy.deals.forEach((d) => {
      d.amountMinor = 0;
      delete d.quotes;
    });
    copy.referrals.forEach((r) => {
      r.rewardMinor = 0;
    });
  }
  // A sales role can read agreed prices without seeing payment evidence.
  if (!grants.includes('money.read')) for (const order of copy.projects) delete order.release;
  if (!grants.includes('automations.manage')) {
    copy.automations = [];
    copy.automationRuns = [];
  }
  copy.timeEntries = ws.modules.includes('work')
    ? (copy.timeEntries ?? []).filter(
        (e) =>
          (grants.includes('time.track') && scope.mine.includes(e.memberId)) ||
          canReviewShift(data, grants, scope, e),
      )
    : [];
  // Notifications may contain titles. Re-check the related record after a reassignment.
  copy.notifications = (copy.notifications ?? []).filter((n) => {
    if (!scope.mine.includes(n.recipientId)) return false;
    const { kind, id, jobId } = n.subject;
    if (kind === 'order')
      return copy.projects.some(
        (o) => o.id === id && (!jobId || orderJobs(o).some((j) => j.id === jobId)),
      );
    if (kind === 'deal') return copy.deals.some((d) => d.id === id);
    if (kind === 'task') return copy.tasks.some((t) => t.id === id);
    return copy.contacts.some((c) => c.id === id);
  });
  if (!grants.includes('workspace.manage')) copy.audit = [];
  copy.commands = [];
  return copy;
}
