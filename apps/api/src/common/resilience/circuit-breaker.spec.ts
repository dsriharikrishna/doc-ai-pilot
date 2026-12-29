import { CircuitBreaker, withTimeout } from './circuit-breaker';

describe('CircuitBreaker & withTimeout', () => {
  it('opens circuit after threshold failures and blocks subsequent calls', async () => {
    const cb = new CircuitBreaker(2, 10_000);
    const fail = () => Promise.reject(new Error('upstream error'));

    await expect(cb.execute(fail)).rejects.toThrow('upstream error');
    await expect(cb.execute(fail)).rejects.toThrow('upstream error');
    expect(cb.getState()).toBe('OPEN');
    await expect(cb.execute(() => Promise.resolve('ok'))).rejects.toThrow(
      'Circuit breaker is OPEN',
    );
  });

  it('rejects with timeout error when promise exceeds deadline', async () => {
    const slow = new Promise((resolve) => setTimeout(resolve, 200));
    await expect(withTimeout(slow, 20, 'ExternalCall')).rejects.toThrow(
      /timed out after 20ms/,
    );
  });
});
