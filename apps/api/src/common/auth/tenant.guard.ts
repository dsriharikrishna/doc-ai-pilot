import {
  BadRequestException,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Request } from 'express';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthUser, TenantCtx } from './auth.decorators';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

@Injectable()
export class TenantGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context
      .switchToHttp()
      .getRequest<Request & { user?: AuthUser; tenantContext?: TenantCtx }>();

    const orgId = request.headers['x-organization-id'] as string | undefined;
    if (!orgId || !UUID_REGEX.test(orgId)) {
      throw new BadRequestException(
        'Valid X-Organization-Id header is required',
      );
    }

    const userId = request.user?.userId;
    if (!userId) {
      throw new ForbiddenException('Authenticated user required');
    }

    const membership = await this.prisma.membership.findUnique({
      where: {
        organizationId_userId: {
          organizationId: orgId,
          userId,
        },
      },
      select: { role: true },
    });

    if (!membership) {
      throw new ForbiddenException(
        'You do not have access to this organization',
      );
    }

    request.tenantContext = {
      userId,
      organizationId: orgId,
      role: membership.role,
    };

    return true;
  }
}
