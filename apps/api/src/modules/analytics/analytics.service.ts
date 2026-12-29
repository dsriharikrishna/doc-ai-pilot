import { Injectable } from '@nestjs/common';
import { FileStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class AnalyticsService {
  constructor(private readonly prisma: PrismaService) {}

  async getOrgAnalytics(organizationId: string) {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const [
      totalMembers,
      totalDocuments,
      storageAgg,
      recentActivities,
      activeActors,
    ] = await Promise.all([
      this.prisma.membership.count({ where: { organizationId } }),
      this.prisma.document.count({
        where: { organizationId, deletedAt: null, isTemplate: false },
      }),
      this.prisma.fileRecord.aggregate({
        where: { organizationId, status: FileStatus.READY },
        _sum: { sizeBytes: true },
      }),
      this.prisma.documentActivity.findMany({
        where: { organizationId, createdAt: { gte: sevenDaysAgo } },
        select: { createdAt: true },
      }),
      this.prisma.documentActivity.findMany({
        where: { organizationId, createdAt: { gte: thirtyDaysAgo } },
        distinct: ['actorId'],
        select: { actorId: true },
      }),
    ]);

    const dailyMap = new Map<string, number>();
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
      dailyMap.set(d.toISOString().slice(0, 10), 0);
    }
    for (const act of recentActivities) {
      const key = act.createdAt.toISOString().slice(0, 10);
      if (dailyMap.has(key)) {
        dailyMap.set(key, (dailyMap.get(key) ?? 0) + 1);
      }
    }

    return {
      totalMembers,
      activeUsers30d: activeActors.length,
      totalDocuments,
      storageBytesUsed: Number(storageAgg._sum.sizeBytes ?? 0),
      storageQuotaBytes: 1024 * 1024 * 1024, // 1 GB baseline org quota
      activitySeries: Array.from(dailyMap.entries()).map(([date, count]) => ({
        date,
        count,
      })),
    };
  }
}
