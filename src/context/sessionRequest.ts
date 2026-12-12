/** Bound the entire account check, including reading the response body. */
export const SESSION_CHECK_TIMEOUT_MS = 15_000;

export async function sessionRequest<T>(run: (signal: AbortSignal) => Promise<T>): Promise<T> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new DOMException('Session check timed out', 'TimeoutError'));
      controller.abort();
    }, SESSION_CHECK_TIMEOUT_MS);
  });
  try {
    return await Promise.race([run(controller.signal), timeout]);
  } finally {
    clearTimeout(timer);
  }
}