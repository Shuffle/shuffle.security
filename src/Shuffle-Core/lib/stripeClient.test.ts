import { describe, expect, it, vi } from 'vitest';
import { createStripeClient } from './stripeClient';

describe('createStripeClient', () => {
  it.each(['', '   ', undefined, null])('does not initialize Stripe for an absent key %s', (key) => {
    const factory = vi.fn(() => { throw new Error('Invalid key'); });
    expect(createStripeClient(key, factory)).toBe('');
    expect(factory).not.toHaveBeenCalled();
  });

  it('keeps a configured Stripe client available for checkout', () => {
    const client = { redirectToCheckout: vi.fn() };
    const factory = vi.fn(() => client);
    expect(createStripeClient('pk_test_demo', factory)).toBe(client);
    expect(factory).toHaveBeenCalledExactlyOnceWith('pk_test_demo');
  });

  it('does not initialize when the Stripe script is unavailable', () => {
    expect(createStripeClient('pk_test_demo', undefined)).toBe('');
  });
});