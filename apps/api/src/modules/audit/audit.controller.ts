import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { OrgRole } from '@prisma/client';
import { TenantContext, TenantCtx } from '../../common/auth/auth.decorators';
import { JwtAuthGuard } from '../../common/auth/jwt-auth.guard';
import { RequireRoles } from '../../common/auth/roles.decorator';
import { RolesGuard } from '../../common/auth/roles.guard';
import { TenantGuard } from '../../common/auth/tenant.guard';
import { AuditService } from './audit.service';

@Controller('admin/audit-logs')
@UseGuards(JwtAuthGuard, TenantGuard, RolesGuard)
@RequireRoles(OrgRole.OWNER, OrgRole.ADMIN)
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get()
  list(
    @TenantContext() tenant: TenantCtx,
    @Query('action') action?: string,
    @Query('q') q?: string,
  ) {
    return this.auditService.queryLogs(tenant.organizationId, { action, q });
  }
}
