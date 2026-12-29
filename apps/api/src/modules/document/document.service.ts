import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DocPermission, OrgRole, Prisma } from '@prisma/client';
import { sanitizeTipTapJson } from '../../common/security/tiptap-sanitizer';
import { PrismaService } from '../../prisma/prisma.service';
import { DocumentPermissionService } from './document-permission.service';
import {
  CreateDocumentDto,
  CreateFolderDto,
  ShareDocumentDto,
  UpdateDocumentDto,
  UpdateFolderDto,
} from './dto/document.dto';

@Injectable()
export class DocumentService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly permService: DocumentPermissionService,
  ) {}

  async getTree(organizationId: string) {
    const [folders, documents] = await Promise.all([
      this.prisma.folder.findMany({
        where: { organizationId, deletedAt: null },
        orderBy: { name: 'asc' },
      }),
      this.prisma.document.findMany({
        where: { organizationId, deletedAt: null, isTemplate: false },
        select: {
          id: true,
          title: true,
          icon: true,
          folderId: true,
          isFavorite: true,
          version: true,
          updatedAt: true,
        },
        orderBy: { updatedAt: 'desc' },
      }),
    ]);
    return { folders, documents };
  }

  async createFolder(
    organizationId: string,
    orgRole: OrgRole,
    dto: CreateFolderDto,
  ) {
    if (orgRole === OrgRole.VIEWER) {
      throw new BadRequestException('Viewers cannot create folders');
    }
    return this.prisma.folder.create({
      data: {
        organizationId,
        parentId: dto.parentId ?? null,
        name: dto.name.trim(),
      },
    });
  }

  async updateFolder(
    organizationId: string,
    folderId: string,
    dto: UpdateFolderDto,
  ) {
    const folder = await this.prisma.folder.findFirst({
      where: { id: folderId, organizationId, deletedAt: null },
    });
    if (!folder) throw new NotFoundException('Folder not found');

    return this.prisma.folder.update({
      where: { id: folder.id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
        ...(dto.parentId !== undefined ? { parentId: dto.parentId } : {}),
      },
    });
  }

  async deleteFolder(organizationId: string, folderId: string) {
    const folder = await this.prisma.folder.findFirst({
      where: { id: folderId, organizationId, deletedAt: null },
    });
    if (!folder) throw new NotFoundException('Folder not found');

    const now = new Date();
    await this.prisma.$transaction([
      this.prisma.folder.update({
        where: { id: folder.id },
        data: { deletedAt: now },
      }),
      this.prisma.document.updateMany({
        where: { organizationId, folderId: folder.id, deletedAt: null },
        data: { deletedAt: now },
      }),
    ]);
    return { ok: true };
  }

  async listDocuments(
    organizationId: string,
    filter: 'recent' | 'favorites' | 'templates' | 'trash',
  ) {
    const where: Prisma.DocumentWhereInput = { organizationId };

    if (filter === 'trash') {
      where.deletedAt = { not: null };
    } else if (filter === 'templates') {
      where.deletedAt = null;
      where.isTemplate = true;
    } else if (filter === 'favorites') {
      where.deletedAt = null;
      where.isTemplate = false;
      where.isFavorite = true;
    } else {
      where.deletedAt = null;
      where.isTemplate = false;
    }

    return this.prisma.document.findMany({
      where,
      select: {
        id: true,
        title: true,
        icon: true,
        tags: true,
        folderId: true,
        isTemplate: true,
        isFavorite: true,
        version: true,
        deletedAt: true,
        updatedAt: true,
        author: { select: { id: true, fullName: true, email: true } },
      },
      orderBy: { updatedAt: 'desc' },
      take: 50,
    });
  }

  async createDocument(
    organizationId: string,
    userId: string,
    orgRole: OrgRole,
    dto: CreateDocumentDto,
  ) {
    if (orgRole === OrgRole.VIEWER) {
      throw new BadRequestException('Viewers cannot create documents');
    }

    let initialContent: Prisma.InputJsonValue = sanitizeTipTapJson(
      dto.contentJson ?? {
        type: 'doc',
        content: [{ type: 'paragraph' }],
      },
    ) as Prisma.InputJsonValue;

    if (dto.templateId) {
      const tpl = await this.prisma.document.findFirst({
        where: { id: dto.templateId, organizationId, deletedAt: null },
      });
      if (!tpl) throw new NotFoundException('Template not found');
      initialContent = tpl.contentJson as Prisma.InputJsonValue;
    }

    return this.prisma.$transaction(async (tx) => {
      const doc = await tx.document.create({
        data: {
          organizationId,
          folderId: dto.folderId ?? null,
          authorId: userId,
          title: dto.title.trim(),
          isTemplate: dto.isTemplate ?? false,
          contentJson: initialContent,
          version: 1,
        },
      });

      await tx.documentVersion.create({
        data: {
          documentId: doc.id,
          createdById: userId,
          versionNumber: 1,
          title: doc.title,
          contentJson: initialContent,
        },
      });

      await tx.documentActivity.create({
        data: {
          organizationId,
          documentId: doc.id,
          actorId: userId,
          action: 'doc.created',
          metadata: { title: doc.title },
        },
      });

      return doc;
    });
  }

  async getDocument(
    organizationId: string,
    documentId: string,
    userId: string,
    orgRole: OrgRole,
  ) {
    const permission = await this.permService.resolvePermission(
      organizationId,
      documentId,
      userId,
      orgRole,
    );

    const doc = await this.prisma.document.findFirst({
      where: { id: documentId, organizationId },
      include: {
        author: { select: { id: true, fullName: true, email: true } },
        folder: { select: { id: true, name: true } },
        acls: {
          include: {
            user: { select: { id: true, fullName: true, email: true } },
            department: { select: { id: true, name: true } },
          },
        },
      },
    });

    if (!doc) throw new NotFoundException('Document not found');
    return { ...doc, permission };
  }

  async updateDocument(
    organizationId: string,
    documentId: string,
    userId: string,
    orgRole: OrgRole,
    dto: UpdateDocumentDto,
  ) {
    const permission = await this.permService.resolvePermission(
      organizationId,
      documentId,
      userId,
      orgRole,
    );
    this.permService.assertAtLeast(permission, DocPermission.EDITOR);

    return this.prisma.$transaction(async (tx) => {
      const current = await tx.document.findFirst({
        where: { id: documentId, organizationId, deletedAt: null },
      });
      if (!current) throw new NotFoundException('Document not found');

      if (
        dto.expectedVersion !== undefined &&
        current.version !== dto.expectedVersion
      ) {
        throw new ConflictException({
          code: 'OPTIMISTIC_LOCK_CONFLICT',
          message: `Document was modified by another user (expected v${dto.expectedVersion}, found v${current.version})`,
        });
      }

      const nextVersion = current.version + 1;
      const updated = await tx.document.update({
        where: { id: current.id },
        data: {
          ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
          ...(dto.icon !== undefined ? { icon: dto.icon } : {}),
          ...(dto.tags !== undefined ? { tags: dto.tags } : {}),
          ...(dto.folderId !== undefined ? { folderId: dto.folderId } : {}),
          ...(dto.isFavorite !== undefined
            ? { isFavorite: dto.isFavorite }
            : {}),
          ...(dto.contentJson !== undefined
            ? {
                contentJson: sanitizeTipTapJson(
                  dto.contentJson,
                ) as Prisma.InputJsonValue,
              }
            : {}),
          version: nextVersion,
        },
      });

      return updated;
    });
  }

  async createVersionSnapshot(
    organizationId: string,
    documentId: string,
    userId: string,
    orgRole: OrgRole,
  ) {
    const permission = await this.permService.resolvePermission(
      organizationId,
      documentId,
      userId,
      orgRole,
    );
    this.permService.assertAtLeast(permission, DocPermission.EDITOR);

    const doc = await this.prisma.document.findFirst({
      where: { id: documentId, organizationId, deletedAt: null },
    });
    if (!doc) throw new NotFoundException('Document not found');

    return this.prisma.$transaction(async (tx) => {
      const latest = await tx.documentVersion.findFirst({
        where: { documentId: doc.id },
        orderBy: { versionNumber: 'desc' },
      });
      const versionNumber = (latest?.versionNumber ?? 0) + 1;

      const snapshot = await tx.documentVersion.create({
        data: {
          documentId: doc.id,
          createdById: userId,
          versionNumber,
          title: doc.title,
          contentJson: doc.contentJson as Prisma.InputJsonValue,
        },
        include: {
          createdBy: { select: { id: true, fullName: true, email: true } },
        },
      });

      await tx.documentActivity.create({
        data: {
          organizationId,
          documentId: doc.id,
          actorId: userId,
          action: 'doc.version_saved',
          metadata: { versionNumber },
        },
      });

      return snapshot;
    });
  }

  async listVersions(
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

    return this.prisma.documentVersion.findMany({
      where: { documentId },
      include: {
        createdBy: { select: { id: true, fullName: true, email: true } },
      },
      orderBy: { versionNumber: 'desc' },
    });
  }

  async restoreVersion(
    organizationId: string,
    documentId: string,
    versionId: string,
    userId: string,
    orgRole: OrgRole,
  ) {
    const permission = await this.permService.resolvePermission(
      organizationId,
      documentId,
      userId,
      orgRole,
    );
    this.permService.assertAtLeast(permission, DocPermission.EDITOR);

    const version = await this.prisma.documentVersion.findFirst({
      where: { id: versionId, documentId },
    });
    if (!version) throw new NotFoundException('Version snapshot not found');

    return this.prisma.$transaction(async (tx) => {
      const current = await tx.document.findFirst({
        where: { id: documentId, organizationId },
      });
      if (!current) throw new NotFoundException('Document not found');

      const nextDocVersion = current.version + 1;
      const updated = await tx.document.update({
        where: { id: current.id },
        data: {
          title: version.title,
          contentJson: version.contentJson as Prisma.InputJsonValue,
          version: nextDocVersion,
        },
      });

      await tx.documentActivity.create({
        data: {
          organizationId,
          documentId: current.id,
          actorId: userId,
          action: 'doc.version_restored',
          metadata: { restoredVersionNumber: version.versionNumber },
        },
      });

      return updated;
    });
  }

  async shareDocument(
    organizationId: string,
    documentId: string,
    userId: string,
    orgRole: OrgRole,
    dto: ShareDocumentDto,
  ) {
    const permission = await this.permService.resolvePermission(
      organizationId,
      documentId,
      userId,
      orgRole,
    );
    this.permService.assertAtLeast(permission, DocPermission.OWNER);

    if ((!dto.userId && !dto.departmentId) || (dto.userId && dto.departmentId)) {
      throw new BadRequestException(
        'Provide either userId or departmentId (not both)',
      );
    }

    const existing = await this.prisma.documentAcl.findFirst({
      where: {
        documentId,
        ...(dto.userId ? { userId: dto.userId } : { departmentId: dto.departmentId }),
      },
    });

    if (existing) {
      return this.prisma.documentAcl.update({
        where: { id: existing.id },
        data: { permission: dto.permission },
      });
    }

    const acl = await this.prisma.documentAcl.create({
      data: {
        organizationId,
        documentId,
        userId: dto.userId ?? null,
        departmentId: dto.departmentId ?? null,
        permission: dto.permission,
      },
    });

    await this.prisma.documentActivity.create({
      data: {
        organizationId,
        documentId,
        actorId: userId,
        action: 'doc.shared',
        metadata: { permission: dto.permission },
      },
    });

    return acl;
  }

  async removeAcl(
    organizationId: string,
    documentId: string,
    aclId: string,
    userId: string,
    orgRole: OrgRole,
  ) {
    const permission = await this.permService.resolvePermission(
      organizationId,
      documentId,
      userId,
      orgRole,
    );
    this.permService.assertAtLeast(permission, DocPermission.OWNER);

    await this.prisma.documentAcl.deleteMany({
      where: { id: aclId, documentId, organizationId },
    });
    return { ok: true };
  }

  async softDeleteDocument(
    organizationId: string,
    documentId: string,
    userId: string,
    orgRole: OrgRole,
  ) {
    const permission = await this.permService.resolvePermission(
      organizationId,
      documentId,
      userId,
      orgRole,
    );
    this.permService.assertAtLeast(permission, DocPermission.OWNER);

    await this.prisma.document.updateMany({
      where: { id: documentId, organizationId, deletedAt: null },
      data: { deletedAt: new Date() },
    });
    return { ok: true };
  }

  async restoreFromTrash(
    organizationId: string,
    documentId: string,
    userId: string,
    orgRole: OrgRole,
  ) {
    const permission = await this.permService.resolvePermission(
      organizationId,
      documentId,
      userId,
      orgRole,
    );
    this.permService.assertAtLeast(permission, DocPermission.OWNER);

    return this.prisma.document.update({
      where: { id: documentId },
      data: { deletedAt: null },
    });
  }

  async permanentDelete(
    organizationId: string,
    documentId: string,
    userId: string,
    orgRole: OrgRole,
  ) {
    const permission = await this.permService.resolvePermission(
      organizationId,
      documentId,
      userId,
      orgRole,
    );
    this.permService.assertAtLeast(permission, DocPermission.OWNER);

    await this.prisma.document.deleteMany({
      where: { id: documentId, organizationId },
    });
    return { ok: true };
  }

  async listActivities(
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

    return this.prisma.documentActivity.findMany({
      where: { documentId, organizationId },
      include: {
        actor: { select: { id: true, fullName: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 30,
    });
  }
}
