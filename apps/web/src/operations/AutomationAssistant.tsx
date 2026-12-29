import { useEffect, useState, type FormEvent } from 'react';
import {
  DRAFT_PROMPT_LIMIT,
  draftFollowUp,
  localFollowUp,
  simulateFollowUp,
  type ProposedRule,
  type Workspace,
} from '@suite/core/operations';
import { api } from './client';
import { Badge, Button, Panel } from './components';

type Proposal = { rule: ProposedRule; simulation: ReturnType<typeof simulateFollowUp> };

export function AutomationAssistant({
  workspace,
  example,
  edit,
  describe,
}: {
  workspace: Workspace;
  example: boolean;
  edit: (rule: ProposedRule) => void;
  describe: (rule: ProposedRule) => { when: string; wait: string; conditions: string[] };
}) {
  const [prompt, setPrompt] = useState('');
  const [proposal, setProposal] = useState<Proposal>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [modelAvailable, setModelAvailable] = useState(false);
  const [useModel, setUseModel] = useState(false);
  const base = '/workspaces/' + encodeURIComponent(workspace.id) + '/automations/';
  useEffect(() => {
    if (example) return;
    let cancelled = false;
    void api<{ modelAvailable: boolean }>(base + 'assistant')
      .then((result) => {
        if (!cancelled) setModelAvailable(result.modelAvailable);
      })
      .catch(() => {
        /* The optional provider stays off. Drafting reports transport errors. */
      });
    return () => {
      cancelled = true;
    };
  }, [example, base]);
  const examples = [
    ...(workspace.modules.includes('crm')
      ? [
          ['Sent quote', 'Follow up 3 days after a quote is sent'],
          ['Quiet project', 'Follow up after 7 days of project inactivity'],
        ]
      : []),
    ...(workspace.modules.includes('work')
      ? [['Delivered job', 'Follow up 24 hours after a job is delivered']]
      : []),
    ['New lead', 'Create a task for every new lead'],
    ['Nuevo cliente', 'Dar seguimiento a un nuevo cliente en 2 días'],
  ] as const;
  const change = (value: string) => {
    setPrompt(value);
    setProposal(undefined);
    setError('');
    setUseModel(false);
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy || !prompt.trim()) return;
    setBusy(true);
    setError('');
    setProposal(undefined);
    try {
      if (example) {
        const intent = localFollowUp(prompt);
        setProposal({
          rule: draftFollowUp(workspace, intent),
          simulation: simulateFollowUp(intent),
        });
      } else {
        setProposal(await api<Proposal>(base + 'draft', { prompt, useModel }));
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Draft unavailable. Please try again.');
    } finally {
      setBusy(false);
    }
  };
  const steps = proposal && describe(proposal.rule);
  return (
    <Panel
      title="Follow-up assistant"
      action={<Badge tone="plain">{useModel ? 'OpenAI' : 'Built-in parser'}</Badge>}
    >
      <form className="op-automation-form" onSubmit={submit}>
        <label>
          <span>Describe an internal follow-up task in English or Spanish</span>
          <textarea
            rows={2}
            maxLength={DRAFT_PROMPT_LIMIT}
            value={prompt}
            disabled={busy}
            required
            placeholder={examples[0]![1]}
            onChange={(e) => change(e.currentTarget.value)}
          />
        </label>
        <div className="op-actions">
          <span className="op-caption">Try</span>
          {examples.map(([label, sample]) => (
            <Button key={label} variant="text" disabled={busy} onClick={() => change(sample!)}>
              {label}
            </Button>
          ))}
        </div>
        {modelAvailable && !example && (
          <div>
            <label className="op-switch">
              <input
                type="checkbox"
                role="switch"
                disabled={busy}
                checked={useModel}
                onChange={(e) => {
                  change(prompt);
                  setUseModel(e.target.checked);
                }}
              />
              <span>Use OpenAI for this draft</span>
            </label>
            <p className="op-caption">
              Only recognized workflow keywords go to OpenAI. Leave out private details. Provider
              usage may incur charges.
            </p>
          </div>
        )}
        <div className="op-actions">
          <Button type="submit" disabled={busy || !prompt.trim()} icon="automations">
            {busy ? 'Drafting…' : 'Draft rule'}
          </Button>
          <span className="op-caption">Drafts stay off until you turn them on and save.</span>
        </div>
      </form>
      {error && (
        <p role="alert" className="op-error">
          {error}
        </p>
      )}
      {proposal && steps && (
        <div className="op-automation-form">
          <div role="status" className="op-automation-preview">
            <strong>{proposal.rule.name}</strong>
            <p>
              <b>When</b> {steps.when}
            </p>
            {steps.wait && (
              <p>
                <b>Wait</b> {steps.wait}
              </p>
            )}
            {steps.conditions.length > 0 && (
              <p>
                <b>If</b> {steps.conditions.join(' and ')}
              </p>
            )}
            <p>
              <b>Then</b> Create an unassigned task due that day.
            </p>
            <h3>Test results with fictional records</h3>
            <p>
              <b>Created</b> {proposal.simulation.created}
            </p>
            <p>
              <b>Skipped</b> {proposal.simulation.skipped}
            </p>
          </div>
          <div className="op-actions">
            <Button
              onClick={() => {
                edit(proposal.rule);
                setProposal(undefined);
                setUseModel(false);
              }}
            >
              Review and edit
            </Button>
            <Button secondary onClick={() => change('')}>
              Discard draft
            </Button>
          </div>
        </div>
      )}
    </Panel>
  );
}
