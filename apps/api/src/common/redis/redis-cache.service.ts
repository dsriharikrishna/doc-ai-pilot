import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

@Injectable()
export class RedisCacheService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisCacheService.name);
  private client?: Redis;

  constructor(private readonly config: ConfigService) {}

  async onModuleInit() {
    const redisUrl = this.config.get<string>('REDIS_URL');
    if (!redisUrl) return;
    this.client = new Redis(redisUrl, {
      lazyConnect: true,
      maxRetriesPerRequest: 1,
      connectTimeout: 2000,
    });
    await this.client.connect().catch((err) => {
      this.logger.warn(`Redis cache unavailable: ${err}`);
    });
  }

  async onModuleDestroy() {
    await this.client?.quit().catch(() => {});
  }

  async getJson<T>(key: string): Promise<T | null> {
    if (this.client?.status !== 'ready') return null;
    try {
      const raw = await this.client.get(key);
      return raw ? (JSON.parse(raw) as T) : null;
    } catch {
      return null;
    }
  }

  async setJson(key: string, value: unknown, ttlSeconds = 60): Promise<void> {
    if (this.client?.status !== 'ready') return;
    try {
      await this.client.set(key, JSON.stringify(value), 'EX', ttlSeconds);
    } catch {
      // Cache write failure should never break request flow
    }
  }

  async del(key: string): Promise<void> {
    if (this.client?.status !== 'ready') return;
    await this.client.del(key).catch(() => {});
  }

  async incrementSlidingWindow(
    key: string,
    windowSeconds: number,
  ): Promise<{ count: number; ttlRemaining: number }> {
    if (this.client?.status !== 'ready') {
      return { count: 1, ttlRemaining: windowSeconds };
    }
    const count = await this.client.incr(key);
    if (count === 1) {
      await this.client.expire(key, windowSeconds);
    }
    const ttl = await this.client.ttl(key);
    return { count, ttlRemaining: ttl > 0 ? ttl : windowSeconds };
  }
}
