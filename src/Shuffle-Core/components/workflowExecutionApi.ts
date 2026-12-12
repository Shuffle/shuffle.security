/**
 * Fetches one workflow run. Kept apart from the run explorer so services can
 * read a run without loading the explorer UI.
 */
import { getApiUrl, getAuthHeader } from '@/Shuffle-Core/api';
import type { WorkflowExecution } from './WorkflowRunExplorer';

export const fetchExecution = async (
  executionId: string,
  authorization?: string,
): Promise<WorkflowExecution | null> => {
  try {
    const resp = await fetch(getApiUrl('/api/v1/streams/results'), {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeader(),
      },
      // The execution authorization token is required for agent//streams runs.
      // Fall back to the execution id for runs opened without one.
      body: JSON.stringify({ execution_id: executionId, authorization: authorization || executionId }),
    });
    if (!resp.ok) return null;
    const text = await resp.text();
    if (!text || text === '{}' || text === 'null') return null;
    return JSON.parse(text) as WorkflowExecution;
  } catch {
    return null;
  }
};
