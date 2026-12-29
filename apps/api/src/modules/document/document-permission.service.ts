import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { DocPermission, OrgRole } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

const PERM_RANK: Record<DocPermission, number> = {
  VIEWER: 1,
  COMMENTER: 2,
  EDITOR: 3,
  OWNER: 4,
};

@Injectable()
export class DocumentPermissionService {
  constructor(private readonly prisma: PrismaService) {}

  async resolvePermission(
    organizationId: string,
    documentId: string,
    userId: string,
    orgRole: OrgRole,
  ): Promise<DocPermission> {
    const doc = await this.prisma.document.findFirst({
      where: { id: documentId, organizationId },
      select: {
        id: true,
        authorId: true,
        acls: {
          select: { userId: true, departmentId: true, permission: true },
        },
      },
    });

    if (!doc) {
      throw new NotFoundException('Document not found');
    }

    if (
      orgRole === OrgRole.OWNER ||
      orgRole === OrgRole.ADMIN ||
      doc.authorId === userId
    ) {
      return DocPermission.OWNER;
    }

    // Check explicit ACLs if any exist on this document
    if (doc.acls.length > 0) {
      const userDeptRows = await this.prisma.departmentMember.findMany({
        where: {
          membership: { organizationId, userId },
        },
        select: { departmentId: true },
      });
      const deptIds = new Set(userDeptRows.map((d) => d.departmentId));

      let best: DocPermission | null = null;
      for (const acl of doc.acls) {
        const matchesUser = acl.userId === userId;
        const matchesDept =
          acl.departmentId !== null && deptIds.has(acl.departmentId);
        if (matchesUser || matchesDept) {
          if (!best || PERM_RANK[acl.permission] > PERM_RANK[best]) {
            best = acl.permission;
          }
        }
      }

      if (!best) {
        throw new ForbiddenException(
          'You do not have permission to access this document',
        );
      }
      return best;
    }

    // Workspace-default inheritance when no restrictive ACLs exist
    return orgRole === OrgRole.VIEWER
      ? DocPermission.VIEWER
      : DocPermission.EDITOR;
  }

  assertAtLeast(actual: DocPermission, required: DocPermission) {
    if (PERM_RANK[actual] < PERM_RANK[required]) {
      throw new ForbiddenException(
        `Requires at least ${required} permission on this document`,
      );
    }
  }
}
