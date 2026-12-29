import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { OrgRole } from '@prisma/client';

export interface AuthUser {
  userId: string;
  email: string;
}

export interface TenantCtx {
  userId: string;
  organizationId: string;
  role: OrgRole;
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthUser => {
    const req = ctx.switchToHttp().getRequest<{ user: AuthUser }>();
    return req.user;
  },
);

export const TenantContext = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): TenantCtx => {
    const req = ctx.switchToHttp().getRequest<{ tenantContext: TenantCtx }>();
    return req.tenantContext;
  },
);
