jest.mock('@nestjs/event-emitter', () => ({ OnEvent: () => () => {} }));

import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from './audit.service';

describe('AuditService', () => {
  it('appends immutable audit log scoped by organizationId', async () => {
    const create = jest.fn().mockResolvedValue({ id: 'a1' });
    const prisma = { auditLog: { create } } as unknown as PrismaService;
    const svc = new AuditService(prisma);

    await svc.record({
      organizationId: 'org-1',
      actorId: 'user-1',
      action: 'doc.shared',
      targetType: 'document',
      targetId: 'doc-1',
    });

    expect(create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        organizationId: 'org-1',
        action: 'doc.shared',
        targetId: 'doc-1',
      }),
    });
  });

  it('queries logs strictly filtered by organizationId', async () => {
    const findMany = jest.fn().mockResolvedValue([]);
    const prisma = { auditLog: { findMany } } as unknown as PrismaService;
    const svc = new AuditService(prisma);

    await svc.queryLogs('org-1', { action: 'comment.created' });

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          organizationId: 'org-1',
          action: 'comment.created',
        }),
      }),
    );
  });
});
