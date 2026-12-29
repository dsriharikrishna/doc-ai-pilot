jest.mock('@nestjs/event-emitter', () => ({ EventEmitter2: class {} }));

import { ForbiddenException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { DocPermission, OrgRole } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { DocumentPermissionService } from '../document/document-permission.service';
import { CommentsService, extractMentions } from './comments.service';

describe('CommentsService', () => {
  it('extracts unique @mentions from comment body', () => {
    expect(
      extractMentions('Hey @alice@acme.dev and @bob, cc @alice@acme.dev'),
    ).toEqual(['alice@acme.dev', 'bob']);
  });

  it('blocks VIEWER from creating comments', async () => {
    const prisma = {} as PrismaService;
    const perm = {
      resolvePermission: jest.fn().mockResolvedValue(DocPermission.VIEWER),
      assertAtLeast: jest.fn(() => {
        throw new ForbiddenException('Requires at least COMMENTER');
      }),
    } as unknown as DocumentPermissionService;
    const events = { emit: jest.fn() } as unknown as EventEmitter2;

    const svc = new CommentsService(prisma, perm, events);
    await expect(
      svc.createComment('org1', 'doc1', 'u1', OrgRole.VIEWER, { body: 'Hi' }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('creates comment and emits comment.created event with mentions', async () => {
    const emit = jest.fn();
    const prisma = {
      comment: {
        create: jest.fn().mockResolvedValue({
          id: 'c1',
          body: 'Review @alice@acme.dev',
          mentions: ['alice@acme.dev'],
        }),
      },
    } as unknown as PrismaService;
    const perm = {
      resolvePermission: jest.fn().mockResolvedValue(DocPermission.COMMENTER),
      assertAtLeast: jest.fn(),
    } as unknown as DocumentPermissionService;
    const events = { emit } as unknown as EventEmitter2;

    const svc = new CommentsService(prisma, perm, events);
    const res = await svc.createComment('org1', 'doc1', 'u1', OrgRole.EDITOR, {
      body: 'Review @alice@acme.dev',
    });

    expect(res.id).toBe('c1');
    expect(emit).toHaveBeenCalledWith(
      'comment.created',
      expect.objectContaining({
        commentId: 'c1',
        mentions: ['alice@acme.dev'],
      }),
    );
  });
});
