import { describe, expect, it, vi } from 'vitest';
import { createCoalescedFetch, reuseWindowMs } from './fetchCoalesce';

const deferred = () => {
  let resolve!: (r: Response) => void;
  const promise = new Promise<Response>((r) => { resolve = r; });
  return { promise, resolve };
};

describe('createCoalescedFetch', () => {
  it('sends one request for the same GET asked for at the same time', async () => {
    const d = deferred();
    const original = vi.fn(() => d.promise);
    const f = createCoalescedFetch(original);
    const calls = [f('https://api.test/api/v1/workflows'), f('https://api.test/api/v1/workflows'), f('https://api.test/api/v1/workflows')];
    d.resolve(new Response('[1,2]'));
    const bodies = await Promise.all(calls.map(async (c) => (await c).text()));
    expect(original).toHaveBeenCalledTimes(1);
    expect(bodies).toEqual(['[1,2]', '[1,2]', '[1,2]']);
  });

  it('reuses an answer for one second, then asks again', async () => {
    vi.useFakeTimers();
    try {
      const original = vi.fn(async () => new Response('ok'));
      const f = createCoalescedFetch(original);
      await f('https://api.test/api/v1/getinfo');
      expect(await (await f('https://api.test/api/v1/getinfo')).text()).toBe('ok');
      expect(original).toHaveBeenCalledTimes(1);
      vi.advanceTimersByTime(1001);
      await f('https://api.test/api/v1/getinfo');
      expect(original).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it('asks again right after a save, and after a failed answer', async () => {
    const original = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) =>
      new Response('x', { status: init?.method === 'POST' ? 200 : 200 }));
    const f = createCoalescedFetch(original);
    await f('https://api.test/api/v1/workflows');
    await f('https://api.test/api/v1/workflows/1', { method: 'PUT', body: '{}' });
    await f('https://api.test/api/v1/workflows');
    expect(original).toHaveBeenCalledTimes(3);

    const failing = vi.fn(async () => new Response('no', { status: 500 }));
    const g = createCoalescedFetch(failing);
    await g('https://api.test/api/v1/getusers');
    await g('https://api.test/api/v1/getusers');
    expect(failing).toHaveBeenCalledTimes(2);
  });

  it('shares requests that differ only in harmless headers', () => {
    const original = vi.fn(() => new Promise<Response>(() => {}));
    const f = createCoalescedFetch(original);
    f('https://api.test/api/v1/getusers', { headers: { Authorization: 'Bearer a' } });
    f('https://api.test/api/v1/getusers', { headers: { Authorization: 'Bearer a', 'Content-Type': 'application/json' } });
    expect(original).toHaveBeenCalledTimes(1);
  });

  it('keeps requests apart when the address or account differs', () => {
    const original = vi.fn(() => new Promise<Response>(() => {}));
    const f = createCoalescedFetch(original);
    f('https://api.test/api/v1/getusers', { headers: { Authorization: 'Bearer a' } });
    f('https://api.test/api/v1/getusers', { headers: { Authorization: 'Bearer b' } });
    f('https://api.test/api/v1/workflows', { headers: { Authorization: 'Bearer a' } });
    expect(original).toHaveBeenCalledTimes(3);
  });

  it('never shares writes, and a read after a write is sent again', () => {
    const original = vi.fn(() => new Promise<Response>(() => {}));
    const f = createCoalescedFetch(original);
    f('https://api.test/api/v1/workflows');
    f('https://api.test/api/v1/workflows', { method: 'POST', body: '{}' });
    f('https://api.test/api/v1/workflows', { method: 'POST', body: '{}' });
    f('https://api.test/api/v1/workflows');
    expect(original).toHaveBeenCalledTimes(4);
  });

  it('a stored-item lookup sent as POST does not split shared reads', () => {
    const original = vi.fn(() => new Promise<Response>(() => {}));
    const f = createCoalescedFetch(original);
    f('https://api.test/api/v1/workflows');
    f('https://api.test/api/v1/orgs/o/get_cache', { method: 'POST', body: '{"key":"a"}' });
    f('https://api.test/api/v1/orgs/o/get_cache', { method: 'POST', body: '{"key":"a"}' });
    f('https://api.test/api/v1/orgs/o/get_cache', { method: 'POST', body: '{"key":"b"}' });
    f('https://api.test/api/v1/workflows');
    expect(original).toHaveBeenCalledTimes(3);
  });

  it('cancelling one caller does not cancel the others', async () => {
    const d = deferred();
    const original = vi.fn(() => d.promise);
    const f = createCoalescedFetch(original);
    const controller = new AbortController();
    const cancelled = f('https://api.test/api/v1/getinfo', { signal: controller.signal });
    const kept = f('https://api.test/api/v1/getinfo');
    controller.abort();
    await expect(cancelled).rejects.toBeDefined();
    d.resolve(new Response('ok'));
    expect(await (await kept).text()).toBe('ok');
    expect(original).toHaveBeenCalledTimes(1);
  });
  it('reuses a slow answer for longer, up to ten seconds', () => {
    expect(reuseWindowMs(200)).toBe(1000);
    expect(reuseWindowMs(3000)).toBe(6000);
    expect(reuseWindowMs(32000)).toBe(10000);
  });

  it('saving stored data only drops the reads of that category', async () => {
    const original = vi.fn(async () => new Response('ok'));
    const f = createCoalescedFetch(original);
    const users = 'https://api.test/api/v1/getusers';
    const incidents = 'https://api.test/api/v2/shuffle-security_incidents?top=50';
    await f(users);
    await f(incidents);
    await f('https://api.test/api/v2/datastore', {
      method: 'POST',
      body: JSON.stringify([{ key: 'a', category: 'shuffle-security_incidents', value: '{"category":"x"}' }]),
    });
    await f(users);
    expect(original).toHaveBeenCalledTimes(3);
    await f(incidents);
    expect(original).toHaveBeenCalledTimes(4);
  });

  it('a save that names no category drops everything', async () => {
    const original = vi.fn(async () => new Response('ok'));
    const f = createCoalescedFetch(original);
    await f('https://api.test/api/v1/getusers');
    await f('https://api.test/api/v1/workflows/generate', { method: 'POST', body: '{}' });
    await f('https://api.test/api/v1/getusers');
    expect(original).toHaveBeenCalledTimes(3);
  });

  it('an answer requested before a save of its category is not reused after it', async () => {
    const d = deferred();
    const original = vi.fn((_i: RequestInfo | URL, init?: RequestInit) =>
      init?.method === 'POST' ? Promise.resolve(new Response('{}')) : d.promise);
    const f = createCoalescedFetch(original);
    const incidents = 'https://api.test/api/v2/shuffle-security_incidents?top=50';
    const first = f(incidents);
    await f('https://api.test/api/v2/datastore', { method: 'POST', body: '[{"key":"a","category":"shuffle-security_incidents"}]' });
    d.resolve(new Response('old'));
    await first;
    void f(incidents);
    expect(original).toHaveBeenCalledTimes(3);
  });

  it('a correlation lookup does not drop stored answers', async () => {
    const original = vi.fn(async () => new Response('ok'));
    const f = createCoalescedFetch(original);
    await f('https://api.test/api/v1/getusers');
    await f('https://api.test/api/v2/correlations', { method: 'POST', body: '{"type":"value","key":"t"}' });
    await f('https://api.test/api/v1/getusers');
    expect(original).toHaveBeenCalledTimes(2);
  });
});
