import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { OrgRole } from '@prisma/client';
import { TenantContext, TenantCtx } from '../../common/auth/auth.decorators';
import { JwtAuthGuard } from '../../common/auth/jwt-auth.guard';
import { RequireRoles } from '../../common/auth/roles.decorator';
import { RolesGuard } from '../../common/auth/roles.guard';
import { TenantGuard } from '../../common/auth/tenant.guard';
import { AiProxyService } from './ai-proxy.service';

@Controller('ai')
export class AiProxyController {
  constructor(private readonly aiService: AiProxyService) {}

  @Get('status')
  status() {
    return { enabled: this.aiService.isEnabled() };
  }

  @Post('index/:docId')
  @UseGuards(JwtAuthGuard, TenantGuard)
  indexDoc(
    @TenantContext() tenant: TenantCtx,
    @Param('docId') docId: string,
  ) {
    return this.aiService.indexDocument(
      tenant.organizationId,
      docId,
      tenant.userId,
      tenant.role,
    );
  }

  @Post('assist')
  @UseGuards(JwtAuthGuard, TenantGuard)
  assist(
    @TenantContext() tenant: TenantCtx,
    @Body()
    body: {
      documentId: string;
      action: 'summarize' | 'improve' | 'action_items';
      contentText: string;
    },
  ) {
    return this.aiService.assist(
      tenant.organizationId,
      tenant.userId,
      tenant.role,
      body,
    );
  }

  @Post('qa')
  @UseGuards(JwtAuthGuard, TenantGuard)
  qa(
    @TenantContext() tenant: TenantCtx,
    @Body() body: { question: string },
  ) {
    return this.aiService.qa(
      tenant.organizationId,
      tenant.userId,
      tenant.role,
      body.question,
    );
  }

  @Get('usage')
  @UseGuards(JwtAuthGuard, TenantGuard, RolesGuard)
  @RequireRoles(OrgRole.OWNER, OrgRole.ADMIN)
  usage(@TenantContext() tenant: TenantCtx) {
    return this.aiService.getUsage(tenant.organizationId);
  }

  @Patch('budget')
  @UseGuards(JwtAuthGuard, TenantGuard, RolesGuard)
  @RequireRoles(OrgRole.OWNER, OrgRole.ADMIN)
  updateBudget(
    @TenantContext() tenant: TenantCtx,
    @Body() body: { budgetLimit: number },
  ) {
    return this.aiService.updateBudget(
      tenant.organizationId,
      body.budgetLimit,
    );
  }
}
