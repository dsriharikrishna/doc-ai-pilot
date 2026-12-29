import { ForbiddenException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocPermission, OrgRole } from '@prisma/client';
import * as Y from 'yjs';
import { PrismaService } from '../../prisma/prisma.service';
import { DocumentPermissionService } from '../document/document-permission.service';
import { YjsRoomService } from './yjs-room.service';

describe('YjsRoomService', () => {
  const config = {
    getOrThrow: jest.fn().mockReturnValue('redis://localhost:6379'),
  } as unknown as ConfigService;

  it('denies room join if user is not an org member', async () => {
    const prisma = {
      membership: { findUnique: jest.fn().mockResolvedValue(null) },
    } as unknown as PrismaService;
    const perm = {} as DocumentPermissionService;
    const svc = new YjsRoomService(prisma, perm, config);

    await expect(
      svc.authorizeAndJoinRoom('u1', 'org1', 'doc1', 'sock1'),
    ).rejects.toThrow(ForbiddenException);
  });

  it('rejects yjs-update from VIEWER collaborators', async () => {
    const prisma = {} as PrismaService;
    const perm = {} as DocumentPermissionService;
    const svc = new YjsRoomService(prisma, perm, config);

    await expect(
      svc.applyClientUpdate('doc1', new Uint8Array([1, 2]), DocPermission.VIEWER),
    ).rejects.toThrow(ForbiddenException);
  });

  it('loads room, applies CRDT update, and compacts into documents.yjsState', async () => {
    const docUpdate = jest.fn().mockResolvedValue({});
    const deleteMany = jest.fn().mockResolvedValue({ count: 1 });
    const prisma = {
      membership: { findUnique: jest.fn().mockResolvedValue({ role: OrgRole.EDITOR }) },
      document: {
        findUnique: jest.fn().mockResolvedValue({ yjsState: null }),
        update: docUpdate,
      },
      yjsUpdate: {
        findMany: jest.fn().mockResolvedValue([]),
        create: jest.fn().mockResolvedValue({ id: BigInt(1) }),
        findFirst: jest.fn().mockResolvedValue({ id: BigInt(1) }),
        deleteMany,
      },
      $transaction: jest.fn(async (fn) =>
        fn({
          document: { update: docUpdate },
          yjsUpdate: { deleteMany },
        }),
      ),
    } as unknown as PrismaService;

    const perm = {
      resolvePermission: jest.fn().mockResolvedValue(DocPermission.EDITOR),
    } as unknown as DocumentPermissionService;

    const svc = new YjsRoomService(prisma, perm, config);
    await svc.authorizeAndJoinRoom('u1', 'org1', 'doc1', 'sock1');

    const clientDoc = new Y.Doc();
    clientDoc.getText('content').insert(0, 'Hello CRDT');
    const update = Y.encodeStateAsUpdate(clientDoc);

    await svc.applyClientUpdate('doc1', update, DocPermission.EDITOR);
    await svc.compactDocument('doc1');

    expect(docUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'doc1' },
        data: { yjsState: expect.any(Buffer) },
      }),
    );
    expect(deleteMany).toHaveBeenCalled();
  });
});
