import { ExecutionContext, HttpException, HttpStatus } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RateLimitGuard } from './rate-limit.guard';
import { RedisCacheService } from './redis-cache.service';

describe('RateLimitGuard', () => {
  it('allows request under threshold and returns 429 with Retry-After when exceeded', async () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue({ max: 2, windowSeconds: 60 }),
    } as unknown as Reflector;

    const cache = {
      incrementSlidingWindow: jest
        .fn()
        .mockResolvedValueOnce({ count: 1, ttlRemaining: 60 })
        .mockResolvedValueOnce({ count: 3, ttlRemaining: 42 }),
    } as unknown as RedisCacheService;

    const setHeader = jest.fn();
    const ctx = {
      getHandler: jest.fn(),
      getClass: jest.fn(),
      switchToHttp: () => ({
        getRequest: () => ({ ip: '127.0.0.1', path: '/api/v1/search' }),
        getResponse: () => ({ setHeader }),
      }),
    } as unknown as ExecutionContext;

    const guard = new RateLimitGuard(reflector, cache);
    await expect(guard.canActivate(ctx)).resolves.toBe(true);

    try {
      await guard.canActivate(ctx);
      fail('Expected 429');
    } catch (err) {
      expect(err).toBeInstanceOf(HttpException);
      expect((err as HttpException).getStatus()).toBe(HttpStatus.TOO_MANY_REQUESTS);
      expect(setHeader).toHaveBeenCalledWith('Retry-After', '42');
    }
  });
});
