import { ForbiddenException, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocPermission, OrgRole } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { DocumentPermissionService } from '../document/document-permission.service';
import {
  AiProxyService,
  extractPlainTextFromTipTap,
} from './ai-proxy.service';

describe('AiProxyService', () => {
  it('extracts plain text recursively from TipTap JSON', () => {
    const text = extractPlainTextFromTipTap({
      type: 'doc',
      content: [
        { type: 'heading', content: [{ type: 'text', text: 'RFC Title' }] },
        { type: 'paragraph', content: [{ type: 'text', text: 'Details here.' }] },
      ],
    });
    expect(text).toBe('RFC Title Details here.');
  });
  it('throws 503 ServiceUnavailableException when AI_ENABLED=false', async () => {
    const config = {
      get: jest.fn((_k: string, def: unknown) => (def === false ? false : def)),
    } as unknown as ConfigService;

    const svc = new AiProxyService(
      config,
      {} as PrismaService,
      { resolvePermission: jest.fn() } as unknown as DocumentPermissionService,
    );

    await expect(
      svc.assist('org1', 'u1', OrgRole.EDITOR, {
        documentId: 'doc1',
        action: 'summarize',
        contentText: 'hello',
      }),
    ).rejects.toThrow(ServiceUnavailableException);
  });

  it('passes only permitted documentIds to Python RAG /v1/qa', async () => {
    const config = {
      get: jest.fn((k: string, def: unknown) =>
        k === 'AI_ENABLED' ? true : def,
      ),
    } as unknown as ConfigService;

    const prisma = {
      document: {
        findMany: jest
          .fn()
          .mockResolvedValue([{ id: 'doc-allowed' }, { id: 'doc-secret' }]),
      },
    } as unknown as PrismaService;

    const perm = {
      resolvePermission: jest.fn(async (_o: string, docId: string) => {
        if (docId === 'doc-secret') throw new ForbiddenException('Denied');
        return DocPermission.VIEWER;
      }),
    } as unknown as DocumentPermissionService;

    const fetchSpy = jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ answer: 'Mock answer', citations: [] }),
    } as Response);

    const svc = new AiProxyService(config, prisma, perm);
    await svc.qa('org1', 'u1', OrgRole.EDITOR, 'What is the policy?');

    expect(fetchSpy).toHaveBeenCalledWith(
      'http://localhost:8000/v1/qa',
      expect.objectContaining({
        body: expect.stringContaining('"allowed_document_ids":["doc-allowed"]'),
      }),
    );
    expect(fetchSpy.mock.calls[0]?.[1]?.body).not.toContain('doc-secret');
    fetchSpy.mockRestore();
  });
});
