import {
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OrgRole } from '@prisma/client';
import {
  CircuitBreaker,
  withTimeout,
} from '../../common/resilience/circuit-breaker';
import { PrismaService } from '../../prisma/prisma.service';
import { DocumentPermissionService } from '../document/document-permission.service';

export function extractPlainTextFromTipTap(node: unknown): string {
  if (!node || typeof node !== 'object') return '';
  const obj = node as Record<string, unknown>;
  const parts: string[] = [];
  if (typeof obj.text === 'string') {
    parts.push(obj.text);
  }
  if (Array.isArray(obj.content)) {
    for (const child of obj.content) {
      const t = extractPlainTextFromTipTap(child);
      if (t) parts.push(t);
    }
  }
  return parts.join(' ').replace(/\s+/g, ' ').trim();
}

@Injectable()
export class AiProxyService {
  private readonly breaker = new CircuitBreaker(3, 15_000);

  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
    private readonly permService: DocumentPermissionService,
  ) {}

  isEnabled(): boolean {
    return this.config.get<boolean>('AI_ENABLED', false);
  }

  private assertEnabled() {
    if (!this.isEnabled()) {
      throw new ServiceUnavailableException('AI features are disabled');
    }
  }

  private async callAiService<T>(
    path: string,
    init: RequestInit,
  ): Promise<T> {
    this.assertEnabled();
    const baseUrl = this.config.get<string>(
      'AI_SERVICE_URL',
      'http://localhost:8000',
    );
    const token = this.config.get<string>(
      'AI_INTERNAL_TOKEN',
      'dev-ai-internal-token',
    );

    return this.breaker.execute(() =>
      withTimeout(
        (async () => {
          const res = await fetch(`${baseUrl}${path}`, {
            ...init,
            headers: {
              'Content-Type': 'application/json',
              'X-Internal-Token': token,
              ...(init.headers ?? {}),
            },
          });
          if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            throw new Error(err.detail ?? `AI service error (${res.status})`);
          }
          return res.json() as Promise<T>;
        })(),
        10_000,
        'AI Service',
      ),
    );
  }

  async indexDocument(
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

    const doc = await this.prisma.document.findFirst({
      where: { id: documentId, organizationId, deletedAt: null },
      select: { id: true, title: true, contentJson: true },
    });
    if (!doc) {
      throw new ServiceUnavailableException('Document not found');
    }

    const plainText = `${doc.title}\n${extractPlainTextFromTipTap(doc.contentJson)}`;
    return this.callAiService('/v1/index-document', {
      method: 'POST',
      body: JSON.stringify({
        organization_id: organizationId,
        document_id: doc.id,
        title: doc.title,
        plain_text: plainText,
      }),
    });
  }

  async assist(
    organizationId: string,
    userId: string,
    orgRole: OrgRole,
    body: {
      documentId: string;
      action: 'summarize' | 'improve' | 'action_items';
      contentText: string;
    },
  ) {
    await this.permService.resolvePermission(
      organizationId,
      body.documentId,
      userId,
      orgRole,
    );

    return this.callAiService('/v1/assist', {
      method: 'POST',
      body: JSON.stringify({
        organization_id: organizationId,
        document_id: body.documentId,
        action: body.action,
        content_text: body.contentText,
      }),
    });
  }

  async qa(
    organizationId: string,
    userId: string,
    orgRole: OrgRole,
    question: string,
  ) {
    const docs = await this.prisma.document.findMany({
      where: { organizationId, deletedAt: null, isTemplate: false },
      select: { id: true },
      take: 200,
    });

    const allowedIds: string[] = [];
    for (const d of docs) {
      try {
        await this.permService.resolvePermission(
          organizationId,
          d.id,
          userId,
          orgRole,
        );
        allowedIds.push(d.id);
      } catch {
        // Excluded from RAG context
      }
    }

    return this.callAiService('/v1/qa', {
      method: 'POST',
      body: JSON.stringify({
        organization_id: organizationId,
        question,
        allowed_document_ids: allowedIds,
      }),
    });
  }

  getUsage(organizationId: string) {
    return this.callAiService(`/v1/usage/${organizationId}`, { method: 'GET' });
  }

  updateBudget(organizationId: string, budgetLimit: number) {
    return this.callAiService(`/v1/usage/${organizationId}`, {
      method: 'PATCH',
      body: JSON.stringify({ budget_limit: budgetLimit }),
    });
  }
}
