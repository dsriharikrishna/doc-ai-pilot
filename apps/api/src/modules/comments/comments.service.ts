import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { DocPermission, OrgRole } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { DocumentPermissionService } from '../document/document-permission.service';
import { CreateCommentDto, UpdateCommentDto } from './dto/comment.dto';

export function extractMentions(body: string): string[] {
  const matches = body.match(/@([a-zA-Z0-9._+-]+(?:@[a-zA-Z0-9.-]+)?)/g) ?? [];
  return Array.from(new Set(matches.map((m) => m.slice(1).toLowerCase())));
}

@Injectable()
export class CommentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly permService: DocumentPermissionService,
    private readonly events: EventEmitter2,
  ) {}

  async listComments(
    organizationId: string,
    documentId: string,
    userId: string,
    orgRole: OrgRole,
  ) {
    await this.permService.resolvePermission(
      organizationId,
      documentId,
      userId,
      orgRole,
    );

    return this.prisma.comment.findMany({
      where: { organizationId, documentId, parentId: null },
      include: {
        author: { select: { id: true, fullName: true, email: true } },
        replies: {
          include: {
            author: { select: { id: true, fullName: true, email: true } },
          },
          orderBy: { createdAt: 'asc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createComment(
    organizationId: string,
    documentId: string,
    userId: string,
    orgRole: OrgRole,
    dto: CreateCommentDto,
  ) {
    const perm = await this.permService.resolvePermission(
      organizationId,
      documentId,
      userId,
      orgRole,
    );
    this.permService.assertAtLeast(perm, DocPermission.COMMENTER);

    if (dto.parentId) {
      const parent = await this.prisma.comment.findFirst({
        where: { id: dto.parentId, documentId, organizationId },
      });
      if (!parent) throw new NotFoundException('Parent comment not found');
    }

    const mentions = extractMentions(dto.body);
    const comment = await this.prisma.comment.create({
      data: {
        organizationId,
        documentId,
        parentId: dto.parentId ?? null,
        authorId: userId,
        body: dto.body.trim(),
        anchorText: dto.anchorText?.trim() ?? null,
        mentions,
      },
      include: {
        author: { select: { id: true, fullName: true, email: true } },
      },
    });

    this.events.emit('comment.created', {
      organizationId,
      documentId,
      commentId: comment.id,
      actorId: userId,
      mentions,
    });

    return comment;
  }

  async updateComment(
    organizationId: string,
    commentId: string,
    userId: string,
    dto: UpdateCommentDto,
  ) {
    const comment = await this.prisma.comment.findFirst({
      where: { id: commentId, organizationId },
    });
    if (!comment) throw new NotFoundException('Comment not found');
    if (comment.authorId !== userId) {
      throw new ForbiddenException('You can only edit your own comments');
    }

    return this.prisma.comment.update({
      where: { id: comment.id },
      data: {
        body: dto.body.trim(),
        mentions: extractMentions(dto.body),
      },
    });
  }

  async deleteComment(
    organizationId: string,
    commentId: string,
    userId: string,
    orgRole: OrgRole,
  ) {
    const comment = await this.prisma.comment.findFirst({
      where: { id: commentId, organizationId },
    });
    if (!comment) throw new NotFoundException('Comment not found');

    if (
      comment.authorId !== userId &&
      orgRole !== OrgRole.OWNER &&
      orgRole !== OrgRole.ADMIN
    ) {
      throw new ForbiddenException('Cannot delete another user comment');
    }

    await this.prisma.comment.delete({ where: { id: comment.id } });
    return { ok: true };
  }

  async setResolved(
    organizationId: string,
    commentId: string,
    userId: string,
    orgRole: OrgRole,
    isResolved: boolean,
  ) {
    const comment = await this.prisma.comment.findFirst({
      where: { id: commentId, organizationId },
    });
    if (!comment) throw new NotFoundException('Comment not found');

    const perm = await this.permService.resolvePermission(
      organizationId,
      comment.documentId,
      userId,
      orgRole,
    );
    this.permService.assertAtLeast(perm, DocPermission.COMMENTER);

    return this.prisma.comment.update({
      where: { id: comment.id },
      data: { isResolved },
    });
  }
}
