import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request, Response } from 'express';
import { RedisCacheService } from './redis-cache.service';

export const RATE_LIMIT_KEY = 'rate_limit_config';

export interface RateLimitConfig {
  max: number;
  windowSeconds: number;
}

export const RateLimit = (max: number, windowSeconds: number) =>
  SetMetadata(RATE_LIMIT_KEY, { max, windowSeconds } satisfies RateLimitConfig);

@Injectable()
export class RateLimitGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly cache: RedisCacheService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const cfg = this.reflector.getAllAndOverride<RateLimitConfig>(
      RATE_LIMIT_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!cfg) return true;

    const req = context.switchToHttp().getRequest<Request>();
    const res = context.switchToHttp().getResponse<Response>();
    const ip = req.ip ?? 'unknown';
    const key = `rl:${req.path}:${ip}`;

    const { count, ttlRemaining } = await this.cache.incrementSlidingWindow(
      key,
      cfg.windowSeconds,
    );

    if (count > cfg.max) {
      res.setHeader('Retry-After', String(ttlRemaining));
      throw new HttpException(
        {
          code: 'RATE_LIMIT_EXCEEDED',
          message: 'Too many requests. Please try again later.',
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    return true;
  }
}
