import {
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { TenantContext, TenantCtx } from '../../common/auth/auth.decorators';
import { JwtAuthGuard } from '../../common/auth/jwt-auth.guard';
import { TenantGuard } from '../../common/auth/tenant.guard';
import { NotificationService } from './notification.service';

@Controller('notifications')
@UseGuards(JwtAuthGuard, TenantGuard)
export class NotificationController {
  constructor(private readonly notificationService: NotificationService) {}

  @Get()
  list(@TenantContext() tenant: TenantCtx) {
    return this.notificationService.listNotifications(
      tenant.organizationId,
      tenant.userId,
    );
  }

  @Patch(':id/read')
  markRead(@TenantContext() tenant: TenantCtx, @Param('id') id: string) {
    return this.notificationService.markRead(
      tenant.organizationId,
      tenant.userId,
      id,
    );
  }

  @Post('read-all')
  markAllRead(@TenantContext() tenant: TenantCtx) {
    return this.notificationService.markAllRead(
      tenant.organizationId,
      tenant.userId,
    );
  }
}
