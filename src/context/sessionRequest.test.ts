import { afterEach, describe, expect, it, vi } from 'vitest';
import { sessionRequest } from './sessionRequest';

afterEach(() => vi.useRealTimers());

describe('session checks', () => {
  it('stops after 15 seconds even when the transport ignores cancellation', async () => {
    vi.useFakeTimers();
    let signal: AbortSignal | undefined;
    const request = sessionRequest((current) => {
      signal = current;
      return new Promise(() => {});
    });
    const result = expect(request).rejects.toMatchObject({ name: 'TimeoutError' });
    await vi.advanceTimersByTimeAsync(15_000);
    await result;
    expect(signal?.aborted).toBe(true);
  });

  it('includes a stalled response body in the deadline', async () => {
    vi.useFakeTimers();
    const request = sessionRequest(async () => {
      const response = new Response(new ReadableStream({ start() {} }));
      return response.json();
    });
    const result = expect(request).rejects.toMatchObject({ name: 'TimeoutError' });
    await vi.advanceTimersByTimeAsync(15_000);
    await result;
  });

  it('returns a successful check and clears its timer', async () => {
    vi.useFakeTimers();
    await expect(sessionRequest(async () => ({ success: true }))).resolves.toEqual({ success: true });
    expect(vi.getTimerCount()).toBe(0);
  });
});