import { Controller, Get, UseGuards } from '@nestjs/common';
import { OrgRole } from '@prisma/client';
import { TenantContext, TenantCtx } from '../../common/auth/auth.decorators';
import { JwtAuthGuard } from '../../common/auth/jwt-auth.guard';
import { RequireRoles } from '../../common/auth/roles.decorator';
import { RolesGuard } from '../../common/auth/roles.guard';
import { TenantGuard } from '../../common/auth/tenant.guard';
import { AnalyticsService } from './analytics.service';

@Controller('admin/analytics')
@UseGuards(JwtAuthGuard, TenantGuard, RolesGuard)
@RequireRoles(OrgRole.OWNER, OrgRole.ADMIN)
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get()
  getAnalytics(@TenantContext() tenant: TenantCtx) {
    return this.analyticsService.getOrgAnalytics(tenant.organizationId);
  }
}
