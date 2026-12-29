import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { TenantContext, TenantCtx } from '../../common/auth/auth.decorators';
import { JwtAuthGuard } from '../../common/auth/jwt-auth.guard';
import { TenantGuard } from '../../common/auth/tenant.guard';
import { RateLimit, RateLimitGuard } from '../../common/redis/rate-limit.guard';
import { SearchService } from './search.service';

@Controller('search')
@UseGuards(JwtAuthGuard, TenantGuard, RateLimitGuard)
export class SearchController {
  constructor(private readonly searchService: SearchService) {}

  @Get()
  @RateLimit(60, 60)
  search(
    @TenantContext() tenant: TenantCtx,
    @Query('q') q?: string,
    @Query('folderId') folderId?: string,
    @Query('authorId') authorId?: string,
    @Query('sort') sort?: 'relevance' | 'updated' | 'created',
    @Query('cursor') cursor?: string,
    @Query('limit') limit?: string,
    @Query('includeGroups') includeGroups?: string,
  ) {
    return this.searchService.search(
      tenant.organizationId,
      tenant.userId,
      tenant.role,
      {
        q,
        folderId,
        authorId,
        sort,
        cursor,
        limit: limit ? Number(limit) : undefined,
        includeGroups: includeGroups === 'true',
      },
    );
  }
}
