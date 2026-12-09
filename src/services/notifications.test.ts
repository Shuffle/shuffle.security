import { afterEach, describe, expect, it, vi } from 'vitest';
import { continueAgentExecution, type AgentNotification } from './notifications';

const notification = (referenceUrl: string): AgentNotification => ({
  id: 'n1',
  title: 'Agent needs your input',
  description: '',
  reference_url: referenceUrl,
  created_at: 0,
  updated_at: 0,
  execution_id: 'exec1',
});

const json = (body: unknown) => new Response(JSON.stringify(body), { status: 200 });

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('continueAgentExecution', () => {
  it('answers as the signed-in user when the link carries no run authorization', async () => {
    const calls: string[] = [];
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
      calls.push(String(url));
      if (String(url).includes('/streams/results')) {
        return json({
          authorization: 'auth1',
          workflow: { id: 'wf1' },
          results: [{ action: { id: 'node1', app_name: 'AI Agent' } }],
        });
      }
      return json({ success: true });
    }));

    await expect(continueAgentExecution({
      notification: notification('/forms/inline?execution_id=exec1&decision_id=dec1'),
      approve: false,
    })).resolves.toBe(true);

    const run = new URL(calls.find((c) => c.includes('/run?')) ?? '', 'https://x.local');
    expect(run.pathname).toContain('/api/v1/workflows/wf1/run');
    expect(run.searchParams.get('authorization')).toBeNull();
    expect(run.searchParams.get('answer')).toBe('false');
    expect(run.searchParams.get('decision_id')).toBe('dec1');
    expect(run.searchParams.get('node_id')).toBe('node1');
  });

  it('fails when the backend refuses the answer with a 200', async () => {
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
      if (String(url).includes('/streams/results')) {
        return json({ authorization: 'auth1', workflow: { id: 'wf1' }, results: [] });
      }
      return json({ success: false, reason: 'Already clicked' });
    }));

    await expect(continueAgentExecution({
      notification: notification('/forms/inline?execution_id=exec1&authorization=auth1&decision_id=dec1'),
      approve: true,
    })).rejects.toThrow('Already clicked');
  });
});
