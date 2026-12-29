import { OrgRole } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { SearchService } from './search.service';

describe('SearchService', () => {
  it('computes cursor pagination (hasMore + nextCursor) from limit+1 query', async () => {
    const now = new Date('2026-12-29T10:00:00Z');
    const older = new Date('2026-12-28T10:00:00Z');
    const oldest = new Date('2026-12-27T10:00:00Z');

    const prisma = {
      $queryRaw: jest.fn().mockResolvedValue([
        { id: '1', title: 'Doc 1', updatedAt: now, createdAt: now, authorName: 'A', snippet: 'Doc 1', rank: 0.5, icon: null, folderId: null },
        { id: '2', title: 'Doc 2', updatedAt: older, createdAt: older, authorName: 'A', snippet: 'Doc 2', rank: 0.4, icon: null, folderId: null },
        { id: '3', title: 'Doc 3', updatedAt: oldest, createdAt: oldest, authorName: 'A', snippet: 'Doc 3', rank: 0.3, icon: null, folderId: null },
      ]),
    } as unknown as PrismaService;

    const svc = new SearchService(prisma);
    const res = await svc.search('org-1', 'user-1', OrgRole.EDITOR, {
      q: 'Doc',
      limit: 2,
    });

    expect(res.data).toHaveLength(2);
    expect(res.meta.hasMore).toBe(true);
    expect(res.meta.nextCursor).toBe(older.toISOString());
  });
});
