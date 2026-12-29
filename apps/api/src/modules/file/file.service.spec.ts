jest.mock('@nestjs/event-emitter', () => ({ EventEmitter2: class {} }));

import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { FileStatus, OrgRole } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { DocumentPermissionService } from '../document/document-permission.service';
import { FileService } from './file.service';

describe('FileService', () => {
  const config = {
    get: jest.fn((_k: string, def: string) => def),
  } as unknown as ConfigService;
  const events = { emit: jest.fn() } as unknown as EventEmitter2;

  it('rejects disallowed MIME types on presignUpload', async () => {
    const svc = new FileService(
      {} as PrismaService,
      {} as DocumentPermissionService,
      config,
      events,
    );

    await expect(
      svc.presignUpload('org1', 'u1', OrgRole.EDITOR, {
        documentId: 'doc1',
        fileName: 'malware.exe',
        mimeType: 'application/x-msdownload',
        sizeBytes: 1024,
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('blocks unauthorized users from obtaining presigned download URLs', async () => {
    const prisma = {
      fileRecord: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'f1',
          documentId: 'doc1',
          s3Key: 'org1/doc1/file.pdf',
          status: FileStatus.READY,
        }),
      },
    } as unknown as PrismaService;
    const perm = {
      resolvePermission: jest
        .fn()
        .mockRejectedValue(new ForbiddenException('No access')),
    } as unknown as DocumentPermissionService;

    const svc = new FileService(prisma, perm, config, events);
    await expect(
      svc.getDownloadUrl('org1', 'f1', 'stranger', OrgRole.VIEWER),
    ).rejects.toThrow(ForbiddenException);
  });
});
