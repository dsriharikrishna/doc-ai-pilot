import { ConflictException } from '@nestjs/common';
import { DocPermission, OrgRole } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { DocumentPermissionService } from './document-permission.service';
import { DocumentService } from './document.service';

describe('DocumentService (Optimistic Locking)', () => {
  it('throws 409 Conflict when expectedVersion does not match current version', async () => {
    const prisma = {
      $transaction: jest.fn(async (fn) =>
        fn({
          document: {
            findFirst: jest.fn().mockResolvedValue({ id: 'doc-1', version: 5 }),
          },
        }),
      ),
    } as unknown as PrismaService;

    const permService = {
      resolvePermission: jest.fn().mockResolvedValue(DocPermission.EDITOR),
      assertAtLeast: jest.fn(),
    } as unknown as DocumentPermissionService;

    const svc = new DocumentService(prisma, permService);

    await expect(
      svc.updateDocument('org-1', 'doc-1', 'user-1', OrgRole.EDITOR, {
        title: 'Stale Edit',
        expectedVersion: 3,
      }),
    ).rejects.toThrow(ConflictException);
  });
});
