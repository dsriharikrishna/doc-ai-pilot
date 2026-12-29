import { Injectable } from '@nestjs/common';
import { OrgRole, Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

export interface SearchQueryParams {
  q?: string;
  folderId?: string;
  authorId?: string;
  sort?: 'relevance' | 'updated' | 'created';
  cursor?: string;
  limit?: number;
  includeGroups?: boolean;
}

export interface SearchDocRow {
  id: string;
  title: string;
  icon: string | null;
  folderId: string | null;
  updatedAt: Date;
  createdAt: Date;
  authorName: string;
  snippet: string | null;
  rank: number;
}

@Injectable()
export class SearchService {
  constructor(private readonly prisma: PrismaService) {}

  async search(
    organizationId: string,
    userId: string,
    orgRole: OrgRole,
    params: SearchQueryParams,
  ) {
    const q = (params.q ?? '').trim();
    const limit = Math.min(Math.max(params.limit ?? 20, 1), 50);
    const isAdmin = orgRole === OrgRole.OWNER || orgRole === OrgRole.ADMIN;

    const permissionSql = isAdmin
      ? Prisma.sql`TRUE`
      : Prisma.sql`(
          d.author_id = ${userId}::uuid
          OR NOT EXISTS (SELECT 1 FROM document_acls a WHERE a.document_id = d.id)
          OR EXISTS (
            SELECT 1
            FROM document_acls a
            LEFT JOIN department_members dm ON dm.department_id = a.department_id
            LEFT JOIN memberships m ON m.id = dm.membership_id AND m.user_id = ${userId}::uuid
            WHERE a.document_id = d.id
              AND (a.user_id = ${userId}::uuid OR m.user_id = ${userId}::uuid)
          )
        )`;

    const searchFilterSql = q
      ? Prisma.sql`AND (d.search_vector @@ plainto_tsquery('english', ${q}) OR d.title ILIKE ${`%${q}%`})`
      : Prisma.empty;

    const folderFilterSql = params.folderId
      ? Prisma.sql`AND d.folder_id = ${params.folderId}::uuid`
      : Prisma.empty;

    const authorFilterSql = params.authorId
      ? Prisma.sql`AND d.author_id = ${params.authorId}::uuid`
      : Prisma.empty;

    const cursorFilterSql = params.cursor
      ? Prisma.sql`AND d.updated_at < ${new Date(params.cursor)}`
      : Prisma.empty;

    const rankExpr = q
      ? Prisma.sql`ts_rank(d.search_vector, plainto_tsquery('english', ${q}))`
      : Prisma.sql`0::real`;

    const snippetExpr = q
      ? Prisma.sql`ts_headline('english', d.title, plainto_tsquery('english', ${q}), 'StartSel=[[, StopSel=]]')`
      : Prisma.sql`d.title`;

    const orderSql =
      params.sort === 'created'
        ? Prisma.sql`d.created_at DESC`
        : params.sort === 'relevance' && q
          ? Prisma.sql`rank DESC, d.updated_at DESC`
          : Prisma.sql`d.updated_at DESC`;

    const rows = await this.prisma.$queryRaw<SearchDocRow[]>`
      SELECT
        d.id,
        d.title,
        d.icon,
        d.folder_id AS "folderId",
        d.updated_at AS "updatedAt",
        d.created_at AS "createdAt",
        u.full_name AS "authorName",
        ${snippetExpr} AS "snippet",
        ${rankExpr} AS "rank"
      FROM documents d
      JOIN users u ON u.id = d.author_id
      WHERE d.organization_id = ${organizationId}::uuid
        AND d.deleted_at IS NULL
        AND d.is_template = false
        AND ${permissionSql}
        ${searchFilterSql}
        ${folderFilterSql}
        ${authorFilterSql}
        ${cursorFilterSql}
      ORDER BY ${orderSql}
      LIMIT ${limit + 1}
    `;

    const hasMore = rows.length > limit;
    const items = hasMore ? rows.slice(0, limit) : rows;
    const nextCursor =
      hasMore && items.length > 0
        ? items[items.length - 1].updatedAt.toISOString()
        : null;

    if (!params.includeGroups) {
      return {
        data: items,
        meta: { nextCursor, hasMore },
      };
    }

    const [folders, members] = await Promise.all([
      q
        ? this.prisma.folder.findMany({
            where: {
              organizationId,
              deletedAt: null,
              name: { contains: q, mode: 'insensitive' },
            },
            select: { id: true, name: true },
            take: 5,
          })
        : Promise.resolve([]),
      q
        ? this.prisma.membership.findMany({
            where: {
              organizationId,
              user: {
                OR: [
                  { fullName: { contains: q, mode: 'insensitive' } },
                  { email: { contains: q, mode: 'insensitive' } },
                ],
              },
            },
            select: {
              role: true,
              user: { select: { id: true, fullName: true, email: true } },
            },
            take: 5,
          })
        : Promise.resolve([]),
    ]);

    return {
      data: items,
      groups: { folders, members },
      meta: { nextCursor, hasMore },
    };
  }
}
