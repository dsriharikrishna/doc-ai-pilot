import { ForbiddenException } from '@nestjs/common';
import { DocPermission, OrgRole } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { DocumentPermissionService } from './document-permission.service';

describe('DocumentPermissionService', () => {
  it('grants OWNER to org ADMIN regardless of doc ACLs', async () => {
    const prisma = {
      document: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'doc-1',
          authorId: 'other-user',
          acls: [],
        }),
      },
    } as unknown as PrismaService;

    const svc = new DocumentPermissionService(prisma);
    const perm = await svc.resolvePermission('org-1', 'doc-1', 'admin-1', OrgRole.ADMIN);
    expect(perm).toBe(DocPermission.OWNER);
  });

  it('denies access when explicit ACLs exist and user is not listed', async () => {
    const prisma = {
      document: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'doc-1',
          authorId: 'other-user',
          acls: [{ userId: 'allowed-user', departmentId: null, permission: DocPermission.EDITOR }],
        }),
      },
      departmentMember: { findMany: jest.fn().mockResolvedValue([]) },
    } as unknown as PrismaService;

    const svc = new DocumentPermissionService(prisma);
    await expect(
      svc.resolvePermission('org-1', 'doc-1', 'stranger', OrgRole.EDITOR),
    ).rejects.toThrow(ForbiddenException);
  });

  it('throws ForbiddenException when assertAtLeast fails', () => {
    const svc = new DocumentPermissionService({} as PrismaService);
    expect(() =>
      svc.assertAtLeast(DocPermission.VIEWER, DocPermission.EDITOR),
    ).toThrow(ForbiddenException);
  });
});
