import { PrismaService } from '../../prisma/prisma.service';
import { AnalyticsService } from './analytics.service';

describe('AnalyticsService', () => {
  it('aggregates org KPIs and 7-day activity series', async () => {
    const prisma = {
      membership: { count: jest.fn().mockResolvedValue(12) },
      document: { count: jest.fn().mockResolvedValue(45) },
      fileRecord: {
        aggregate: jest.fn().mockResolvedValue({ _sum: { sizeBytes: BigInt(2048) } }),
      },
      documentActivity: {
        findMany: jest
          .fn()
          .mockResolvedValueOnce([{ createdAt: new Date() }])
          .mockResolvedValueOnce([{ actorId: 'u1' }, { actorId: 'u2' }]),
      },
    } as unknown as PrismaService;

    const svc = new AnalyticsService(prisma);
    const res = await svc.getOrgAnalytics('org-1');

    expect(res.totalMembers).toBe(12);
    expect(res.totalDocuments).toBe(45);
    expect(res.activeUsers30d).toBe(2);
    expect(res.storageBytesUsed).toBe(2048);
    expect(res.activitySeries).toHaveLength(7);
  });
});
