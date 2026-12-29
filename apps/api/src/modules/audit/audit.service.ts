import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

export interface AuditEntry {
  organizationId: string;
  actorId?: string | null;
  action: string;
  targetType: string;
  targetId?: string | null;
  ipAddress?: string;
  userAgent?: string;
  metadata?: Record<string, unknown>;
}

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  async record(entry: AuditEntry) {
    return this.prisma.auditLog.create({
      data: {
        organizationId: entry.organizationId,
        actorId: entry.actorId ?? null,
        action: entry.action,
        targetType: entry.targetType,
        targetId: entry.targetId ?? null,
        ipAddress: entry.ipAddress,
        userAgent: entry.userAgent,
        metadata: (entry.metadata ?? {}) as Prisma.InputJsonValue,
      },
    });
  }

  @OnEvent('comment.created')
  async onCommentCreated(payload: {
    organizationId: string;
    documentId: string;
    commentId: string;
    actorId: string;
    mentions: string[];
  }) {
    await this.record({
      organizationId: payload.organizationId,
      actorId: payload.actorId,
      action: 'comment.created',
      targetType: 'document',
      targetId: payload.documentId,
      metadata: {
        commentId: payload.commentId,
        mentions: payload.mentions,
      },
    });
  }

  @OnEvent('file.uploaded')
  async onFileUploaded(payload: {
    organizationId: string;
    documentId: string;
    fileId: string;
    mimeType: string;
  }) {
    await this.record({
      organizationId: payload.organizationId,
      action: 'file.uploaded',
      targetType: 'file',
      targetId: payload.fileId,
      metadata: {
        documentId: payload.documentId,
        mimeType: payload.mimeType,
      },
    });
  }

  async queryLogs(
    organizationId: string,
    filters: { action?: string; q?: string; limit?: number },
  ) {
    const where: Prisma.AuditLogWhereInput = {
      organizationId,
      ...(filters.action ? { action: filters.action } : {}),
      ...(filters.q
        ? {
            OR: [
              { action: { contains: filters.q, mode: 'insensitive' } },
              { targetType: { contains: filters.q, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    return this.prisma.auditLog.findMany({
      where,
      include: {
        actor: { select: { id: true, fullName: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: Math.min(filters.limit ?? 50, 200),
    });
  }
}
