import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { OrgRole } from '@prisma/client';
import { RolesGuard } from './roles.guard';

describe('RolesGuard', () => {
  function createGuard(requiredRoles: OrgRole[] | undefined, userRole: OrgRole) {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(requiredRoles),
    } as unknown as Reflector;
    const ctx = {
      getHandler: jest.fn(),
      getClass: jest.fn(),
      switchToHttp: () => ({
        getRequest: () => ({
          tenantContext: { userId: 'u1', organizationId: 'o1', role: userRole },
        }),
      }),
    } as unknown as ExecutionContext;
    return { guard: new RolesGuard(reflector), ctx };
  }

  it('allows access when user has required role', () => {
    const { guard, ctx } = createGuard([OrgRole.OWNER, OrgRole.ADMIN], OrgRole.ADMIN);
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('denies EDITOR when OWNER/ADMIN is required', () => {
    const { guard, ctx } = createGuard([OrgRole.OWNER, OrgRole.ADMIN], OrgRole.EDITOR);
    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  });
});
