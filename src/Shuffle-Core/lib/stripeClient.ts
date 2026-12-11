// Unconfigured previews must not call Stripe with an empty publishable key.
export function createStripeClient<T>(
  key: unknown,
  factory: ((publishableKey: string) => T) | undefined,
): T | '' {
  if (typeof key !== 'string' || !key.trim() || !factory) return '';
  return factory(key);
}