/**
 * Chat view of an agent run: pure helpers that turn the run's decisions into a
 * conversation (user messages, the steps taken, the agent's answers).
 *
 * Everything is derived from the run data AgentUI already polls
 * (`/api/v1/streams/results`), so it works against BackendJson backend version.
 */

/** Tool results and workflow payloads are untyped JSON from the backend. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type BackendJson = any;

export type ChatField = { key?: string; value?: string; answer?: string };

export type ChatDecision = {
  i?: number;
  action?: string;
  tool?: string;
  category?: string;
  reason?: string;
  fields?: ChatField[];
  run_details?: {
    id?: string;
    status?: string;
    started_at?: number;
    completed_at?: number;
    raw_response?: string;
    /** Set by newer backends on a held builder step: what approving it covers for the rest of the chat */
    approval_scope?: string;
    approval_covers?: string;
  };
};

export type ChatLookupApp = {
  app_id: string;
  app_name?: string;
  actions?: unknown[];
  setup_url?: string;
  authenticated?: boolean;
};

export type ChatThreadItem =
  | { type: 'user'; key: string; text: string }
  | { type: 'agent'; key: string; text: string; question?: boolean }
  | { type: 'steps'; key: string; steps: ChatDecision[] };

export type ChatStepStatus = 'running' | 'waiting' | 'done' | 'failed';

/** Sent by the chat when the agent changed a workflow. Hosts showing that
 * workflow can reload it and highlight the nodes. */
export const AGENT_WORKFLOW_CHANGED_EVENT = 'shuffle:agent_workflow_changed';
export type AgentWorkflowChangedDetail = { workflowId: string; nodeIds: string[]; reverted?: boolean };

/** Sent when the user asks to see a node the agent touched. */
export const AGENT_FOCUS_NODE_EVENT = 'shuffle:agent_focus_node';
export type AgentFocusNodeDetail = { workflowId: string; nodeId: string };

/** Sent when the agent started a workflow run, or the user asks to see it.
 * Hosts showing that workflow can open the run in their own run view. */
export const AGENT_OPEN_EXECUTION_EVENT = 'shuffle:agent_open_execution';
export type AgentOpenExecutionDetail = { workflowId: string; executionId: string; authorization: string };

import { extractCleanDisplayPrompt } from '@/lib/docsPromptContext';
import { isNoAuthApp } from '@/Shuffle-Core/noAuthApps';

/** Prepended to the user's message in "Ask before changing" mode. */
export const ASK_FIRST_PREFIX =
  '(Mode: ask before changing) Before changing the workflow, use the ask action to show me a short numbered plan of the changes and wait for my confirmation. Then make the changes.\n\n';

export const stripModePrefix = (text?: string | null): string => {
  if (!text) return '';
  const withoutMode = text
    .replace(ASK_FIRST_PREFIX, '')
    .replace(/\n*=== USECASE CONTEXT ===[\s\S]*?(?:=== END USECASE CONTEXT ===|$)/g, '')
    .replace(/\n*=== DOCS ARTICLE CONTEXT ===[\s\S]*?(?:=== END DOCS CONTEXT ===|$)/g, '')
    .trim();
  return extractCleanDisplayPrompt(withoutMode);
};

export const parseJson = (value: unknown): BackendJson => {
  if (value && typeof value === 'object') return value;
  if (typeof value !== 'string' || value.length === 0) return null;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
};

const normalize = (value?: string) => (value || '').toLowerCase().replace(/[_\s-]/g, '');
export const humanize = (value?: string) => (value || '').replace(/_/g, ' ').trim();

/** Executions report seconds, agent decisions milliseconds. */
export const toSeconds = (value: unknown): number => {
  const number = Number(value) || 0;
  return number > 1e11 ? number / 1000 : number;
};

export const getField = (decision: ChatDecision | null | undefined, key: string): ChatField | undefined =>
  (decision?.fields || []).find((field) => field.key === key);

export const isAsk = (decision?: ChatDecision | null) => decision?.action === 'ask' || decision?.category === 'ask';
export const isFinish = (decision?: ChatDecision | null) =>
  ['finish', 'finalise'].includes(decision?.action || '') || ['finish', 'finalise'].includes(decision?.category || '');
export const isAction = (decision: ChatDecision | null | undefined, ...names: string[]) =>
  names.some((name) => normalize(decision?.action) === normalize(name));
/** A "continue" ask is the user's follow-up after a finished turn. */
export const isContinue = (decision?: ChatDecision | null) => isAsk(decision) && !!getField(decision, 'continue');

export const getDecisionOutput = (decision?: ChatDecision | null) => getField(decision, 'output')?.value || '';

// Tool results come back wrapped differently depending on how the tool ran
// ({success, body: {...}} in-process, or the raw app response). Walk until something matches.
const findInResult = (value: BackendJson, match: (v: BackendJson) => boolean, depth = 0): BackendJson => {
  if (!value || typeof value !== 'object' || depth > 6) return null;
  if (match(value)) return value;
  for (const key of Object.keys(value)) {
    const inner = typeof value[key] === 'string' && depth < 2 ? parseJson(value[key]) : value[key];
    const found = findInResult(inner, match, depth + 1);
    if (found) return found;
  }
  return null;
};

export const getResult = (decision?: ChatDecision | null) => parseJson(decision?.run_details?.raw_response);

export const getOperations = (decision?: ChatDecision | null): BackendJson[] => {
  const body = parseJson(getField(decision, 'body')?.value);
  return Array.isArray(body?.operations) ? body.operations : [];
};

export const getLookupApps = (decision?: ChatDecision | null): ChatLookupApp[] => {
  const list = findInResult(getResult(decision), (v) =>
    Array.isArray(v) && v.some((item) => item && typeof item === 'object' && 'app_id' in item && 'actions' in item));
  return Array.isArray(list) ? list : [];
};

export const getOpsResponse = (decision?: ChatDecision | null): BackendJson =>
  findInResult(getResult(decision), (v) => !Array.isArray(v) && ('operations_applied' in v || 'id_mapping' in v || 'failed_at_op' in v));

export type AgentTone = 'error' | 'warning' | 'success' | 'note';

const CALLOUT_TONES: Record<string, AgentTone> = {
  ERROR: 'error', CAUTION: 'error', DANGER: 'error', FAILED: 'error', FAILURE: 'error',
  WARNING: 'warning', WARN: 'warning', IMPORTANT: 'warning',
  SUCCESS: 'success', SUCCEEDED: 'success', DONE: 'success', FIXED: 'success',
  NOTE: 'note', INFO: 'note', TIP: 'note',
};

export const getCalloutTone = (text: string): { tone: AgentTone; rest: string } | null => {
  const match = /^\s*\[!([A-Za-z]+)\][ \t]*/.exec(text || '');
  const tone = match ? CALLOUT_TONES[match[1].toUpperCase()] : undefined;
  return match && tone ? { tone, rest: text.slice(match[0].length) } : null;
};

/** Exact status words only, so ordinary inline code is never colored. */
export const getStatusTone = (text: string): Exclude<AgentTone, 'note'> | null => {
  const status = (text || '').trim().toUpperCase();
  if (/^HTTP [45]\d\d$/.test(status) || ['FAILED', 'FAILURE', 'ERROR', 'ABORTED'].includes(status)) return 'error';
  if (/^HTTP 2\d\d$/.test(status) || ['SUCCESS', 'OK', 'FINISHED', 'PASSED'].includes(status)) return 'success';
  if (['WARNING', 'SKIPPED', 'STUCK', 'NOT_STARTED', 'NOT_RUN', 'PENDING'].includes(status)) return 'warning';
  return null;
};

/** Dry runs and no-ops have no reverted_to. */
export const isAppliedRevert = (decision?: ChatDecision | null): boolean =>
  isAction(decision, 'post_revert_workflow', 'revert_workflow') && !!findInResult(getResult(decision), (v) => !Array.isArray(v) && 'reverted_to' in v);

export const getFailureReason = (decision?: ChatDecision | null): string => {
  const result = getResult(decision);
  if (!result) {
    // e.g. "[ERROR] Decision marked as FAILURE due to 5 minute timeout."
    const raw = (decision?.run_details?.raw_response || '').trim();
    return decision?.run_details?.status === 'FAILURE' ? raw.replace(/^\[ERROR\]\s*/, '').substring(0, 200) : '';
  }
  const failed = findInResult(result, (v) => !Array.isArray(v) && v.success === false && (v.reason || v.error));
  return failed ? String(failed.reason || failed.error || '') : '';
};

export const getStepStatus = (decision: ChatDecision): ChatStepStatus => {
  const status = (decision.run_details?.status || '').toUpperCase();
  if (status === 'FAILURE' || getFailureReason(decision)) return 'failed';
  if (status === 'FINISHED' || status === 'SUCCESS') return 'done';
  if (status === 'WAITING') return 'waiting';
  return 'running';
};

export const getStepDuration = (decision: ChatDecision): number => {
  const { started_at: start, completed_at: end } = decision.run_details || {};
  return start && end ? Math.max(0, toSeconds(end) - toSeconds(start)) : 0;
};

/** Node id -> label, from the workflow the agent read or changed, plus nodes it created. */
export const getNodeLabels = (decisions: ChatDecision[]): Record<string, string> => {
  const labels: Record<string, string> = {};
  const addNodes = (workflow: BackendJson) => {
    for (const node of [...(workflow?.actions || []), ...(workflow?.triggers || [])]) {
      if (node?.id) labels[node.id] = node.label || node.app_name;
    }
  };

  for (const decision of decisions) {
    if (isAction(decision, 'get_minimal_workflow')) addNodes(getResult(decision)?.body || getResult(decision));
    const response = getOpsResponse(decision);
    addNodes(response?.workflow);
    for (const op of getOperations(decision)) {
      const data = parseJson(op.data) || {};
      const name = data.label || data.app_name;
      if (!name) continue;
      if (op.temp_id) labels[op.temp_id] = name;
      const realId = response?.id_mapping?.[op.temp_id];
      if (realId) labels[realId] = name;
    }
  }
  return labels;
};

export const describeOperation = (op: BackendJson, labels: Record<string, string>): string => {
  const data = parseJson(op?.data) || {};
  const labelOf = (id?: string) => (id && labels[id]) || 'a node';
  switch (op?.op) {
    case 'add_node':
      return `Added ${data.label || humanize(data.app_name) || 'a node'}${data.app_name && data.label ? ` (${humanize(data.app_name)})` : ''}`;
    case 'edit_node': {
      if (data.app_id || data.app_name) {
        return `Changed ${labelOf(op.id)} to ${humanize(data.app_name) || 'another app'}${data.action_name ? ` (${humanize(data.action_name)})` : ''}`;
      }
      const params = Array.isArray(data.parameters) ? data.parameters.map((param: BackendJson) => param?.name).filter(Boolean) : [];
      const renamed = data.label && data.label !== labels[op.id] ? `, renamed to ${data.label}` : '';
      return `Updated ${labelOf(op.id)}${params.length ? ` (${params.join(', ')})` : ''}${renamed}`;
    }
    case 'delete_node':
    case 'remove_node':
      return `Removed ${labelOf(op.id)}`;
    case 'move_node':
      return `Moved ${labelOf(op.id)}`;
    case 'add_branch':
      return `Connected ${labelOf(data.source_id)} to ${labelOf(data.destination_id)}`;
    case 'edit_branch':
      return data.source_id && data.destination_id
        ? `Reconnected ${labelOf(data.source_id)} to ${labelOf(data.destination_id)}`
        : 'Updated a branch';
    case 'delete_branch':
    case 'remove_branch':
      return 'Removed a branch';
    case 'add_condition':
    case 'edit_condition':
    case 'delete_condition':
      return `${humanize(op.op).replace(/^\w/, (c) => c.toUpperCase())} on a branch`;
    case 'set_start_node':
      return `Set ${labelOf(op.id)} as the start`;
    case 'save_workflow':
      return 'Saved the workflow';
    default:
      return humanize(op?.op);
  }
};

/** A plain-language label for one step, plus extra detail lines. */
export const describeStep = (decision: ChatDecision, labels: Record<string, string>): { label: string; details: string[] } => {
  if (isAction(decision, 'get_minimal_workflow')) return { label: 'Read the workflow', details: [] };
  if (isAction(decision, 'post_get_app_actions_summary', 'get_app_actions_summary')) {
    const body = parseJson(getField(decision, 'body')?.value) || {};
    const requested = body.app_names || getField(decision, 'app_names')?.value;
    const names = (Array.isArray(requested) ? requested : [requested]).filter(Boolean).map(humanize);
    return {
      label: `Looked up ${names.join(', ') || 'apps'}`,
      details: getLookupApps(decision).map((app) =>
        `${humanize(app.app_name)}: ${app.actions?.length || 0} actions, ${app.setup_url && !app.authenticated && !isNoAuthApp(app.app_name) ? 'needs credentials' : 'ready to use'}`),
    };
  }
  if (isAction(decision, 'put_agent_update')) {
    const ops = getOperations(decision);
    const details = ops.filter((op) => op?.op !== 'save_workflow').map((op) => describeOperation(op, labels));
    const label = details.length === 0
      ? (ops.length ? 'Saved the workflow' : 'Updated the workflow')
      : details.length === 1 ? details[0] : `${details[0]} and ${details.length - 1} more`;
    return { label, details: details.length > 1 ? details : [] };
  }
  if (isAction(decision, 'post_create_workflow')) return { label: 'Created a new workflow', details: [] };
  if (isAction(decision, 'post_run_workflow')) return { label: 'Ran the workflow', details: [] };
  if (isAction(decision, 'get_workflow_run', 'get_workflow_execution', 'post_check_execution_results')) return { label: 'Checked the run results', details: [] };
  if (isAction(decision, 'get_workflow_runs')) return { label: 'Looked through the recent runs', details: [] };
  if (isAction(decision, 'get_workflow_revisions')) return { label: 'Listed the saved versions', details: [] };
  if (isAction(decision, 'post_compare_workflow')) return { label: 'Compared two versions', details: [] };
  if (isAction(decision, 'post_revert_workflow')) return { label: 'Reverted the workflow', details: [] };
  if (isAction(decision, 'get_workflow_issues')) return { label: 'Checked the workflow for issues', details: [] };
  if (isAction(decision, 'get_apps_summary')) return { label: "Listed the org's apps", details: [] };
  return { label: [humanize(decision.tool), humanize(decision.action)].filter(Boolean).join(': ') || 'Step', details: [] };
};

/** Node ids a finished workflow edit touched, for highlighting on a canvas. */
/** Something the agent created or changed (a workflow, an incident ...), declared by the app's
 *  spec (x-shuffle-resource) and added to the step result by the backend. `url` is its page. */
export type ChatResource = { kind: string; id: string; name?: string; url?: string };

/** Every item the chat created or changed, once each; later steps know the latest name. */
export const getChatResources = (decisions: ChatDecision[]): ChatResource[] => {
  const byKey = new Map<string, ChatResource>();
  for (const decision of decisions) {
    const resource = getStepStatus(decision) === 'done' ? getResult(decision)?.resource : null;
    if (!resource?.kind || !resource?.id) continue;
    const key = `${resource.kind}:${resource.id}`;
    byKey.set(key, { ...resource, name: resource.name || byKey.get(key)?.name });
  }
  return [...byKey.values()];
};

/** The same for a chat in the history list: light runs carry `resources` in their summary. */
export const getRunResources = (run: BackendJson): ChatResource[] => {
  for (const result of Array.isArray(run?.results) ? run.results : []) {
    const resources = parseJson(result?.result)?.resources;
    if (Array.isArray(resources)) return resources;
  }
  return [];
};

export const getChangedNodeIds = (decision: ChatDecision): string[] => {
  const response = getOpsResponse(decision);
  const ids: string[] = [];
  for (const op of getOperations(decision)) {
    if (['edit_node', 'move_node'].includes(op?.op) && op.id) ids.push(op.id);
    if (op?.op === 'add_node') ids.push(response?.id_mapping?.[op.temp_id] || op.temp_id);
  }
  return ids.filter(Boolean);
};

const DISCOVERY_OR_META_ACTIONS = new Set([
  'getminimalworkflow',
  'postgetappactionssummary',
  'getappactionssummary',
  'getappssummary',
  'putagentupdate',
  'postcreateworkflow',
  'postrunworkflow',
  'runworkflow',
  'executeworkflow',
  'getworkflowexecution',
  'postcheckexecutionresults',
  'ask',
  'finish',
  'finalise',
]);

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const isAppRequestedInWaitingQuestion = (
  questionText: string,
  appName: string,
  rawAppName?: string,
): boolean => {
  const text = (questionText || '').trim();
  if (!text) return false;

  const candidates = Array.from(
    new Set([appName, humanize(rawAppName), rawAppName].map((s) => (s || '').trim()).filter((s) => s.length >= 2)),
  );
  if (candidates.length === 0) return false;

  const containsCandidate = (line: string) =>
    candidates.some((candidate) => new RegExp(`\\b${escapeRegExp(candidate)}\\b`, 'i').test(line));
  const isRejectedInLine = (line: string) =>
    /\b(instead\s+of|rather\s+than|without|skip|skipping|not\s+using|won't\s+use|will\s+not\s+use|don't\s+need|do\s+not\s+need|so\s+i\s+will\s+use|so\s+i'll\s+use)\b/i.test(
      line,
    );

  // If the question contains a numbered plan, only include apps that are part of the plan steps.
  const planLines = text
    .split('\n')
    .map((line) => line.match(/^\s*\d+[.)]\s+(.+)$/))
    .filter((match): match is RegExpMatchArray => !!match)
    .map((match) => match[1]);

  if (planLines.length >= 2) {
    return planLines.some((line) => containsCandidate(line) && !isRejectedInLine(line));
  }

  // Otherwise, only include the app if the question is asking for credentials/setup and mentions the app positively.
  if (!/\b(connect|credential|authenticat|api\s*key|log\s*in|sign\s*in|set\s*up|configure)\b/i.test(text)) {
    return false;
  }

  const sentences = text.split(/(?<=[.!?])\s+|\n+/).filter(Boolean);
  return sentences.some((sentence) => containsCandidate(sentence) && !isRejectedInLine(sentence));
};

const getUsedWorkflowAndDecisionApps = (decisions: ChatDecision[]): { ids: Set<string>; names: Set<string> } => {
  const workflowNodes = new Map<string, { appId?: string; appName?: string }>();
  const directIds = new Set<string>();
  const directNames = new Set<string>();

  for (const decision of decisions) {
    if (isAction(decision, 'get_minimal_workflow')) {
      const wf = getResult(decision)?.body || getResult(decision);
      for (const node of [...(wf?.actions || []), ...(wf?.triggers || [])]) {
        if (node?.id) {
          workflowNodes.set(String(node.id), {
            appId: node.app_id ? String(node.app_id) : undefined,
            appName: node.app_name ? String(node.app_name) : undefined,
          });
        }
      }
      continue;
    }

    if (isAction(decision, 'put_agent_update')) {
      const response = getOpsResponse(decision);
      for (const op of getOperations(decision)) {
        const data = parseJson(op?.data) || {};
        if (op?.op === 'add_node') {
          const id = response?.id_mapping?.[op.temp_id] || op.temp_id || data.id;
          if (id) {
            workflowNodes.set(String(id), {
              appId: data.app_id ? String(data.app_id) : undefined,
              appName: data.app_name ? String(data.app_name) : undefined,
            });
          }
        } else if (op?.op === 'edit_node' && op.id) {
          const prev = workflowNodes.get(String(op.id)) || {};
          workflowNodes.set(String(op.id), {
            appId: data.app_id ? String(data.app_id) : prev.appId,
            appName: data.app_name ? String(data.app_name) : prev.appName,
          });
        } else if ((op?.op === 'delete_node' || op?.op === 'remove_node') && op.id) {
          workflowNodes.delete(String(op.id));
        }
      }

      const wf = response?.workflow;
      if (wf && (Array.isArray(wf.actions) || Array.isArray(wf.triggers))) {
        const surviving = new Map<string, { appId?: string; appName?: string }>();
        for (const node of [...(wf.actions || []), ...(wf?.triggers || [])]) {
          if (!node?.id) continue;
          const id = String(node.id);
          const prev = workflowNodes.get(id);
          surviving.set(id, {
            appId: (node.app_id ? String(node.app_id) : undefined) || prev?.appId,
            appName: (node.app_name ? String(node.app_name) : undefined) || prev?.appName,
          });
        }
        workflowNodes.clear();
        surviving.forEach((val, key) => workflowNodes.set(key, val));
      }
      continue;
    }

    const actionNorm = normalize(decision.action);
    if (actionNorm === 'appauthentication' || (actionNorm && !DISCOVERY_OR_META_ACTIONS.has(actionNorm))) {
      const fieldAppId = getField(decision, 'app_id')?.value;
      const fieldAppName = getField(decision, 'app_name')?.value;
      if (fieldAppId) directIds.add(String(fieldAppId));
      if (fieldAppName && !isNoAuthApp(fieldAppName)) directNames.add(normalize(fieldAppName));
      if (decision.tool && !isNoAuthApp(decision.tool) && normalize(decision.tool) !== 'subflow') {
        directNames.add(normalize(decision.tool));
      }
    }
  }

  const ids = new Set<string>(directIds);
  const names = new Set<string>(directNames);
  workflowNodes.forEach(({ appId, appName }) => {
    if (appId) ids.add(appId);
    if (appName && !isNoAuthApp(appName) && normalize(appName) !== 'subflow') {
      names.add(normalize(appName));
    }
  });

  return { ids, names };
};

/** Apps the agent actually used (or is currently asking to connect) that need credentials and haven't been set up since. */
export const getAppsNeedingAuth = (decisions: ChatDecision[]): { id: string; name: string; url?: string }[] => {
  const byId: Record<string, { id: string; name: string; rawName: string; url?: string }> = {};
  for (const decision of decisions) {
    for (const app of getLookupApps(decision)) {
      if (!app?.app_id) continue;
      if (isNoAuthApp(app.app_name) || isNoAuthApp(app.app_id) || normalize(app.app_name) === 'subflow') {
        delete byId[app.app_id];
        continue;
      }
      if (app.setup_url && !app.authenticated) {
        byId[app.app_id] = {
          id: app.app_id,
          name: humanize(app.app_name),
          rawName: app.app_name || '',
          url: app.setup_url,
        };
      } else {
        delete byId[app.app_id];
      }
    }
  }

  const candidates = Object.values(byId);
  if (candidates.length === 0) return [];

  const { ids: usedAppIds, names: usedAppNames } = getUsedWorkflowAndDecisionApps(decisions);
  const waitingQuestion = decisions.find((d) => isAsk(d) && (d.run_details?.status || '').toUpperCase() === 'WAITING');
  const waitingQuestionText = waitingQuestion ? getField(waitingQuestion, 'question')?.value || '' : '';

  return candidates
    .filter((app) => {
      const normName = normalize(app.rawName || app.name);
      if (usedAppIds.has(app.id) || (normName && usedAppNames.has(normName))) return true;
      if (waitingQuestionText && isAppRequestedInWaitingQuestion(waitingQuestionText, app.name, app.rawName)) return true;
      return false;
    })
    .map(({ id, name, url }) => ({ id, name, url }));
};

/** The newest saved version of the workflow from before a chat started, from its
 *  revisions (`edited` and `startedAt` both in unix seconds). Every save writes one,
 *  and the editor saves right before starting a chat. */
export const pickRevisionBefore = (revisions: BackendJson[], startedAt: number): BackendJson | undefined => {
  let best: BackendJson | undefined;
  for (const revision of revisions || []) {
    const edited = Number(revision?.edited);
    if (!edited || edited > startedAt) continue;
    if (!best || edited > Number(best.edited)) best = revision;
  }
  return best;
};

const NODE_OPS = new Set(['add_node', 'edit_node', 'move_node', 'set_start_node']);

export type ChatWorkflowChange = {
  text: string;
  nodeId?: string;
  decisionId?: string;
  decisionIndex?: number;
  operationIndex?: number;
};

/** What the agent changed since the user's latest message. Only changes to nodes that
 *  are still in the workflow carry a nodeId; every change carries the originating
 *  decision and operation index so clicking it can jump to and highlight the step in Timeline. */
export const getLatestChanges = (
  decisions: ChatDecision[],
  labels: Record<string, string>,
): ChatWorkflowChange[] => {
  const lastContinue = decisions.map(isContinue).lastIndexOf(true);
  const list: ChatWorkflowChange[] = [];
  const lastUpdate = [...decisions].reverse().find((decision) => isAction(decision, 'put_agent_update') && getOpsResponse(decision)?.workflow);
  const workflow = getOpsResponse(lastUpdate)?.workflow;
  const existing = workflow ? new Set([...(workflow.actions || []), ...(workflow.triggers || [])].map((node: BackendJson) => node?.id)) : null;
  for (let idx = lastContinue + 1; idx < decisions.length; idx += 1) {
    const decision = decisions[idx];
    if (!isAction(decision, 'put_agent_update') || getStepStatus(decision) !== 'done') continue;
    const response = getOpsResponse(decision);
    const decisionId = decision.run_details?.id || (decision.i !== undefined ? String(decision.i) : undefined);
    const nonSaveOps = getOperations(decision).filter((op) => op?.op !== 'save_workflow');
    for (let opIdx = 0; opIdx < nonSaveOps.length; opIdx += 1) {
      const op = nonSaveOps[opIdx];
      const nodeId = !NODE_OPS.has(op?.op) ? undefined : op.op === 'add_node' ? response?.id_mapping?.[op.temp_id] : op.id;
      list.push({
        text: describeOperation(op, labels),
        nodeId: nodeId && (!existing || existing.has(nodeId)) ? nodeId : undefined,
        decisionId,
        decisionIndex: idx,
        operationIndex: opIdx,
      });
    }
  }
  return list;
};

export const getChangesAfter = (decisions: ChatDecision[], labels: Record<string, string>, until: number): string[] =>
  decisions
    .filter((decision) => (isAction(decision, 'put_agent_update') || isAppliedRevert(decision)) && getStepStatus(decision) === 'done' && toSeconds(decision.run_details?.completed_at) > until)
    .flatMap((decision) => isAppliedRevert(decision)
      ? [`Reverted to ${findInResult(getResult(decision), (v) => !Array.isArray(v) && 'reverted_to' in v)?.reverted_to || 'an earlier version'}`]
      : getOperations(decision).filter((op) => op?.op !== 'save_workflow').map((op) => describeOperation(op, labels)));

/** Problems the last workflow edit reported (node errors), for a "before you run" list. */
export const getWorkflowProblems = (
  decisions: ChatDecision[],
): { text: string; nodeId?: string; decisionId?: string; decisionIndex?: number }[] => {
  let lastUpdateIdx = -1;
  for (let i = decisions.length - 1; i >= 0; i -= 1) {
    if (isAction(decisions[i], 'put_agent_update') && getOpsResponse(decisions[i])?.workflow) {
      lastUpdateIdx = i;
      break;
    }
  }
  const lastUpdate = lastUpdateIdx >= 0 ? decisions[lastUpdateIdx] : undefined;
  const decisionId = lastUpdate?.run_details?.id || (lastUpdate?.i !== undefined ? String(lastUpdate.i) : undefined);
  const decisionIndex = lastUpdateIdx >= 0 ? lastUpdateIdx : undefined;
  const workflow = getOpsResponse(lastUpdate)?.workflow;
  const list: { text: string; nodeId?: string; decisionId?: string; decisionIndex?: number }[] = (workflow?.errors || []).map((error: string) => ({
    text: error,
    decisionId,
    decisionIndex,
  }));
  for (const node of [...(workflow?.actions || []), ...(workflow?.triggers || [])]) {
    for (const error of node.errors || []) {
      list.push({ text: `${node.label}: ${error}`, nodeId: node.id, decisionId, decisionIndex });
    }
  }
  return list;
};

// The decisions in one stored model reply ({choices: [{message: {content}}]})
const parseModelDecisions = (reply: unknown): ChatDecision[] => {
  const content = parseJson(reply)?.choices?.[0]?.message?.content;
  if (typeof content !== 'string') return [];
  const start = content.indexOf('[');
  const end = content.lastIndexOf(']');
  if (start < 0 || end <= start) return [];
  const parsed = parseJson(content.substring(start, end + 1));
  return Array.isArray(parsed) ? parsed : [];
};

/** Every answer the agent gave, oldest first. Continuing a chat rewrites the
 * previous finish decision into the user's follow-up, so older answers only
 * survive in the stored model replies. */
export const getAnswersFromModelReplies = (replies: unknown): string[] =>
  (Array.isArray(replies) ? replies : [])
    .flatMap(parseModelDecisions)
    .filter(isFinish)
    .map(getDecisionOutput)
    .filter(Boolean);

/**
 * The chat as turns: user message, the steps taken, then the agent's answer.
 * `knownAnswers` (finish decision id -> answer, seen earlier in this session)
 * wins over answers recovered from model replies, which are matched to turns
 * from the newest backwards in case older replies weren't kept.
 */
export const buildChatThread = ({
  prompt,
  decisions,
  finalAnswer,
  finished,
  knownAnswers = {},
  modelAnswers = [],
}: {
  prompt?: string;
  decisions: ChatDecision[];
  finalAnswer?: string;
  finished: boolean;
  knownAnswers?: Record<string, string>;
  modelAnswers?: string[];
}): ChatThreadItem[] => {
  const items: ChatThreadItem[] = [];
  if (prompt) items.push({ type: 'user', text: stripModePrefix(prompt), key: 'prompt' });

  // Right after a follow-up is sent the run already counts as working, but its last
  // decision is still the previous answer until the backend turns it into a continuation.
  const answered = finished || isFinish(decisions[decisions.length - 1]);
  const answeredTurns = decisions.filter(isContinue).length + (answered ? 1 : 0);
  const offset = modelAnswers.length - answeredTurns;
  const recovered = (turn: number) => (offset + turn >= 0 ? modelAnswers[offset + turn] : '');

  let turn = 0;
  let group: { type: 'steps'; key: string; steps: ChatDecision[] } | null = null;
  const closeGroup = () => {
    if (group) items.push(group);
    group = null;
  };

  for (const decision of decisions) {
    const id = decision.run_details?.id || `${decision.i}`;
    if (isAsk(decision)) {
      closeGroup();
      const continueField = getField(decision, 'continue');
      if (continueField) {
        // The backend keeps the replaced answer in the continue decision's "output" field (older runs don't have it)
        const answer = knownAnswers[id] || getField(decision, 'output')?.value || recovered(turn);
        if (answer) items.push({ type: 'agent', text: answer, key: `answer-turn-${turn}` });
        turn += 1;
        if (continueField.answer) items.push({ type: 'user', text: stripModePrefix(continueField.answer), key: `continue-${id}` });
        continue;
      }

      const question = getField(decision, 'question');
      if (question?.value) items.push({ type: 'agent', text: question.value, key: `ask-${id}`, question: true });
      if (question?.answer) items.push({ type: 'user', text: stripModePrefix(question.answer), key: `answer-${id}` });
      continue;
    }

    if (isFinish(decision)) {
      closeGroup();
      continue;
    }

    if (!group) group = { type: 'steps', key: `group-${id}`, steps: [] };
    (group as { steps: ChatDecision[] }).steps.push(decision);
  }
  closeGroup();

  if (answered) {
    const answer = finalAnswer || recovered(turn);
    if (answer) items.push({ type: 'agent', text: answer, key: `answer-turn-${turn}` });
  }
  return items;
};

/** Questions that also want a yes before changing anything (e.g. a plan plus a
 * credentials link). Adding credentials must not count as that yes. */
export const asksForApproval = (question?: string | null) =>
  /\b(confirm|proceed|approve|go ahead|shall i|should i|would you like|do you want|ok to)\b/i.test(question || '');

/** Button text for a quick reply. Display only: the full reply is what gets sent. */
export const quickReplyLabel = (reply: string) => (reply.length > 60 ? `${reply.substring(0, 57)}...` : reply);

/** One-click replies: the numbered options the agent listed, or Yes/No. */
export const getQuickReplies = (question?: string | null): string[] => {
  const text = (question || '').trim();
  if (!text) return [];
  const options = text
    .split('\n')
    .map((line) => line.match(/^\s*(\d+)[.)]\s+(.+)$/))
    .filter((match): match is RegExpMatchArray => !!match)
    .map((match) => match[2].replace(/\*\*/g, '').trim());
  // Full text: the reply is sent as the answer, so only the button label may be shortened (quickReplyLabel)
  if (options.length >= 2 && options.length <= 6) return options;

  const lastSentence = text.split(/(?<=[.!?])\s+/).pop() || '';
  if (/\?\s*$/.test(lastSentence) && /^(should|do|does|can|could|would|will|is|are|shall|may|want)\b/i.test(lastSentence.trim())) return ['Yes', 'No'];
  return asksForApproval(text) ? ['Yes, go ahead', 'No'] : [];
};

export const formatDuration = (seconds: number): string => {
  if (!seconds || seconds < 0) return '';
  if (seconds < 1) return '<1s';
  if (seconds < 60) return `${Math.round(seconds)}s`;
  return `${Math.floor(seconds / 60)}m ${Math.round(seconds % 60)}s`;
};

export type ChatWorkflowRun = { decisionId: string; workflowId: string; executionId: string; authorization: string };

/** Workflow runs the agent started, from the run tool's response. */
export const getWorkflowRuns = (decisions: ChatDecision[]): ChatWorkflowRun[] =>
  decisions.flatMap((decision) => {
    if (!isAction(decision, 'post_run_workflow', 'run_workflow', 'execute_workflow')) return [];
    const started = findInResult(getResult(decision), (v) => !Array.isArray(v) && typeof v.execution_id === 'string' && typeof v.authorization === 'string');
    if (!started) return [];
    const workflowId = getField(decision, 'workflowId')?.value || getField(decision, 'workflow_id')?.value || started.workflow_id || '';
    return [{ decisionId: decision.run_details?.id || `${decision.i}`, workflowId: String(workflowId), executionId: started.execution_id, authorization: started.authorization }];
  });

export type RunNodeStatus = 'done' | 'failed' | 'skipped' | 'running' | 'waiting' | 'not run';
export type RunNode = { id: string; label: string; status: RunNodeStatus; reason?: string };

const resultReason = (result: unknown): string => {
  const parsed = parseJson(result);
  if (parsed && typeof parsed === 'object') {
    const text = parsed.reason || parsed.error || parsed.message || parsed.details;
    if (typeof text === 'string') return text.substring(0, 300);
  }
  return typeof result === 'string' ? result.substring(0, 300) : '';
};

/** Each node of a workflow run as the engine recorded it, in workflow order.
 * Nodes without a result are "waiting" when everything before them is done, else "not run". */
export const getRunNodes = (execution: BackendJson): RunNode[] => {
  const actions: BackendJson[] = execution?.workflow?.actions || [];
  const branches: BackendJson[] = execution?.workflow?.branches || [];
  const results: BackendJson[] = execution?.results || [];
  const byId: Record<string, BackendJson> = {};
  results.forEach((result) => { if (result?.action?.id) byId[result.action.id] = result; });
  const finished = ['FINISHED', 'ABORTED', 'FAILURE'].includes(String(execution?.status || '').toUpperCase());

  return actions.map((action) => {
    const result = byId[action.id];
    const label = humanize(action.label || action.name || action.app_name);
    const status = String(result?.status || '').toUpperCase();
    if (status === 'SUCCESS') return { id: action.id, label, status: 'done' };
    if (status === 'FAILURE' || status === 'ABORTED') return { id: action.id, label, status: 'failed', reason: resultReason(result.result) };
    if (status === 'SKIPPED') return { id: action.id, label, status: 'skipped' };
    if (status) return { id: action.id, label, status: 'running' };
    if (finished) return { id: action.id, label, status: 'not run' };
    const parents = branches.filter((branch) => branch.destination_id === action.id).map((branch) => branch.source_id);
    const ready = parents.length === 0 ? action.id === execution?.start : parents.every((id) => byId[id]);
    return { id: action.id, label, status: ready ? 'waiting' : 'not run' };
  });
};

/** Seconds since the run last made progress (started, or a node finished). */
export const getRunIdleSeconds = (execution: BackendJson, nowMs: number): number => {
  const times = [toSeconds(execution?.started_at), ...((execution?.results || []) as BackendJson[]).map((r) => toSeconds(r?.completed_at))].filter(Boolean);
  return times.length ? nowMs / 1000 - Math.max(...times) : 0;
};

// ── Approval previews ──
// What a held step will do, built only from its own fields, for the approval card. The kind comes
// from the backend's approval scope (read, write, destructive, code, http, run, exact); older
// backends send none, and the card falls back to the step's fields.

export type ApprovalKind = 'read' | 'write' | 'destructive' | 'code' | 'http' | 'run' | 'exact' | 'unknown';
export type ApprovalRow = { label: string; value: string };
export type ApprovalPreview = {
  kind: ApprovalKind;
  /** What will happen, in plain words */
  title: string;
  app: string;
  /** Short label for the kind, e.g. "Read access" */
  kindLabel: string;
  rows: ApprovalRow[];
  /** Message or body text */
  text?: string;
  code?: string;
  /** A warning from the backend, e.g. the last attempt timed out */
  note?: string;
  /** What approving covers for the rest of the chat */
  covers?: string;
  approveLabel: string;
};

const APPROVAL_KIND_LABELS: Record<ApprovalKind, string> = {
  read: 'Read access', write: 'Makes changes', destructive: 'Deletes data', code: 'Runs code',
  http: 'Web request', run: 'Runs the workflow', exact: 'One call', unknown: 'Needs approval',
};
const APPROVAL_SECRET_KEY = /pass(word)?|secret|token|api[_-]?key|authori[sz]ation|cookie|private[_-]?key|credential/i;
const APPROVAL_SKIP_FIELDS = new Set(['approve', 'headers', 'ssl_verify', 'to_file', 'queries']);
const APPROVAL_VALUE_LIMIT = 240;

const approvalValueText = (value: unknown): string => {
  const text = typeof value === 'string' ? value : JSON.stringify(value);
  return text.length > APPROVAL_VALUE_LIMIT ? `${text.slice(0, APPROVAL_VALUE_LIMIT)}...` : text;
};

const decodeBase64Text = (value: string): string | null => {
  try {
    const normalized = value.replace(/\s/g, '').replace(/-/g, '+').replace(/_/g, '/');
    const binary = atob(normalized + '='.repeat((4 - (normalized.length % 4)) % 4));
    return new TextDecoder().decode(Uint8Array.from(binary, (char) => char.charCodeAt(0)));
  } catch {
    return null;
  }
};

const decodeQuotedPrintable = (value: string) =>
  value.replace(/=\r?\n/g, '').replace(/=([0-9A-F]{2})/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)));

// "=?UTF-8?B?...?=" and "=?UTF-8?Q?...?=" header words
const decodeHeaderWords = (value: string) =>
  value.replace(/=\?[^?]+\?([BQ])\?([^?]*)\?=/gi, (whole, encoding: string, text: string) =>
    encoding.toUpperCase() === 'B' ? decodeBase64Text(text) ?? whole : decodeQuotedPrintable(text.replace(/_/g, ' ')));

const splitMimePart = (part: string): { headers: Record<string, string>; body: string } => {
  const split = part.search(/\r?\n\r?\n/);
  const head = split >= 0 ? part.slice(0, split) : part;
  const headers: Record<string, string> = {};
  head.replace(/\r?\n[ \t]+/g, ' ').split(/\r?\n/).forEach((line) => {
    const colon = line.indexOf(':');
    if (colon > 0) headers[line.slice(0, colon).trim().toLowerCase()] = line.slice(colon + 1).trim();
  });
  return { headers, body: split >= 0 ? part.slice(split).trim() : '' };
};

const decodeMimeBody = (headers: Record<string, string>, body: string): string => {
  const encoding = (headers['content-transfer-encoding'] || '').toLowerCase();
  const decoded = encoding === 'base64' ? decodeBase64Text(body) ?? body : encoding === 'quoted-printable' ? decodeQuotedPrintable(body) : body;
  return /text\/html/i.test(headers['content-type'] || '') ? decoded.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() : decoded.trim();
};

/** Headers and text of a base64url RFC 822 message (Gmail's "raw"), or null when it can't be read. */
export const parseRawEmail = (raw: string): { headers: Record<string, string>; text: string } | null => {
  const decoded = decodeBase64Text(raw);
  if (!decoded || !/^[\w-]+:/m.test(decoded)) return null;
  const { headers, body } = splitMimePart(decoded);
  const boundary = /boundary="?([^";]+)"?/i.exec(headers['content-type'] || '')?.[1];
  let text = decodeMimeBody(headers, body);
  if (boundary) {
    const parts = body.split(`--${boundary}`).map(splitMimePart);
    const pick = parts.find((part) => /text\/plain/i.test(part.headers['content-type'] || ''))
      || parts.find((part) => /text\/html/i.test(part.headers['content-type'] || ''));
    text = pick ? decodeMimeBody(pick.headers, pick.body) : '';
  }
  Object.keys(headers).forEach((key) => { headers[key] = decodeHeaderWords(headers[key]); });
  return { headers, text };
};

/** Every field as a row, body fields flattened one level, secrets hidden. */
const approvalFieldRows = (decision: ChatDecision): ApprovalRow[] => {
  const rows: ApprovalRow[] = [];
  const add = (key: string, value: unknown) => {
    if (value === undefined || value === null || value === '') return;
    rows.push({ label: humanize(key), value: APPROVAL_SECRET_KEY.test(key) ? '(hidden)' : approvalValueText(value) });
  };
  (decision.fields || []).forEach((field) => {
    const key = field.key || '';
    if (!key || APPROVAL_SKIP_FIELDS.has(key.toLowerCase())) return;
    const body = key.toLowerCase() === 'body' ? parseJson(field.value) : null;
    if (body && typeof body === 'object' && !Array.isArray(body)) Object.entries(body).forEach(([bodyKey, value]) => add(bodyKey, value));
    else add(key, field.value);
  });
  return rows;
};

const approvalKindOf = (scope?: string): ApprovalKind => {
  const prefix = (scope || '').split(':')[0] as ApprovalKind;
  return prefix in APPROVAL_KIND_LABELS ? prefix : 'unknown';
};

// The backend puts a timeout warning in front of the covers text
const APPROVAL_NOTE = /^(The last attempt timed out.*?Check before approving\.)\s*/;

/** The approval card's content for a held step. */
export const getApprovalPreview = (decision: ChatDecision, label: string): ApprovalPreview => {
  const app = humanize(decision.tool).replace(/\b[a-z]/g, (letter) => letter.toUpperCase()) || 'App';
  let kind = approvalKindOf(decision.run_details?.approval_scope);
  let covers = decision.run_details?.approval_covers || '';
  const note = APPROVAL_NOTE.exec(covers)?.[1];
  if (note) covers = covers.slice(note.length).trim();

  const preview: ApprovalPreview = { kind, title: label, app, kindLabel: '', rows: [], note, covers: covers || undefined, approveLabel: '' };
  const raw = parseJson(getField(decision, 'body')?.value)?.raw;
  const email = typeof raw === 'string' ? parseRawEmail(raw) : null;

  if (isAction(decision, 'execute_python')) {
    if (kind === 'unknown') kind = 'code';
    preview.title = 'Run Python code';
    preview.code = getField(decision, 'code')?.value || '';
  } else if (normalize(decision.tool) === 'http') {
    if (kind === 'unknown') kind = 'http';
    const method = (decision.action || '').toUpperCase();
    preview.title = `${method} request`;
    preview.rows = [{ label: 'URL', value: getField(decision, 'url')?.value || '' }];
    const body = getField(decision, 'body')?.value;
    if (body) preview.text = body;
    const headers = getField(decision, 'headers')?.value;
    if (headers) preview.rows.push({ label: 'Headers', value: headers.split('\n').map((line) => line.split(/[:=]/)[0].trim()).filter(Boolean).join(', ') });
  } else if (isAction(decision, 'post_run_workflow', 'run_workflow')) {
    if (kind === 'unknown') kind = 'run';
    preview.title = 'Run the workflow';
    preview.text = 'Runs the saved workflow with your real apps, so its steps that send or change data will do so.';
  } else if (email) {
    preview.title = 'Send an email';
    preview.rows = ['to', 'cc', 'bcc', 'subject'].filter((key) => email.headers[key]).map((key) => ({ label: humanize(key[0].toUpperCase() + key.slice(1)), value: email.headers[key] }));
    if (email.text) preview.text = email.text;
  } else if (typeof raw === 'string') {
    preview.rows = [{ label: 'Message', value: "Couldn't read this message. Check the parameters below." }];
  } else {
    if (kind === 'read') preview.title = `Read your ${app} data`;
    preview.rows = approvalFieldRows(decision);
  }

  preview.kind = kind;
  preview.kindLabel = APPROVAL_KIND_LABELS[kind];
  preview.approveLabel = kind === 'read' || kind === 'write' || kind === 'http' ? 'Allow for this chat'
    : kind === 'code' ? 'Allow this code'
    : kind === 'run' ? 'Allow run'
    : 'Allow once';
  return preview;
};
