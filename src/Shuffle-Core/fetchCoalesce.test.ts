import { describe, expect, it, vi } from 'vitest';
import { createCoalescedFetch } from './fetchCoalesce';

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

  it('sends a new request once the earlier one has finished', async () => {
    const original = vi.fn(async () => new Response('ok'));
    const f = createCoalescedFetch(original);
    await f('https://api.test/api/v1/getinfo');
    await f('https://api.test/api/v1/getinfo');
    expect(original).toHaveBeenCalledTimes(2);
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
    f('https://api.test/api/v1/orgs/o/get_cache', { method: 'POST', body: '{}' });
    f('https://api.test/api/v1/workflows');
    expect(original).toHaveBeenCalledTimes(2);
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
});
