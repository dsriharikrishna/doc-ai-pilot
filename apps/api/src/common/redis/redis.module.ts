import { Global, Module } from '@nestjs/common';
import { RateLimitGuard } from './rate-limit.guard';
import { RedisCacheService } from './redis-cache.service';

@Global()
@Module({
  providers: [RedisCacheService, RateLimitGuard],
  exports: [RedisCacheService, RateLimitGuard],
})
export class RedisModule {}
