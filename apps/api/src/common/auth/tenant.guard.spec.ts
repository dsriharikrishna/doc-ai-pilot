import { BadRequestException, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { OrgRole } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { TenantGuard } from './tenant.guard';

describe('TenantGuard (Multi-Tenant Isolation)', () => {
  const orgIdA = '11111111-1111-1111-1111-111111111111';
  const orgIdB = '22222222-2222-2222-2222-222222222222';

  function createCtx(headers: Record<string, string>, userId = 'user-1') {
    const req: Record<string, unknown> = {
      headers,
      user: { userId, email: 'u@acme.dev' },
    };
    const ctx = {
      switchToHttp: () => ({ getRequest: () => req }),
    } as unknown as ExecutionContext;
    return { ctx, req };
  }

  it('rejects missing or non-UUID X-Organization-Id header', async () => {
    const prisma = { membership: { findUnique: jest.fn() } } as unknown as PrismaService;
    const guard = new TenantGuard(prisma);
    const { ctx } = createCtx({ 'x-organization-id': 'not-a-uuid' });

    await expect(guard.canActivate(ctx)).rejects.toThrow(BadRequestException);
  });

  it('blocks cross-tenant access with 403 Forbidden when user is not a member of Org B', async () => {
    const prisma = {
      membership: { findUnique: jest.fn().mockResolvedValue(null) },
    } as unknown as PrismaService;
    const guard = new TenantGuard(prisma);
    const { ctx } = createCtx({ 'x-organization-id': orgIdB });

    await expect(guard.canActivate(ctx)).rejects.toThrow(ForbiddenException);
  });

  it('attaches tenantContext when user has an active membership in Org A', async () => {
    const prisma = {
      membership: { findUnique: jest.fn().mockResolvedValue({ role: OrgRole.ADMIN }) },
    } as unknown as PrismaService;
    const guard = new TenantGuard(prisma);
    const { ctx, req } = createCtx({ 'x-organization-id': orgIdA });

    await expect(guard.canActivate(ctx)).resolves.toBe(true);
    expect(req.tenantContext).toEqual({
      userId: 'user-1',
      organizationId: orgIdA,
      role: OrgRole.ADMIN,
    });
  });
});
