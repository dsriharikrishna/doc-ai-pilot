import {
  ForbiddenException,
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocPermission } from '@prisma/client';
import { randomUUID } from 'crypto';
import Redis from 'ioredis';
import * as Y from 'yjs';
import { PrismaService } from '../../prisma/prisma.service';
import { DocumentPermissionService } from '../document/document-permission.service';

interface RoomEntry {
  ydoc: Y.Doc;
  pendingUpdates: number;
  clients: Set<string>;
}

@Injectable()
export class YjsRoomService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(YjsRoomService.name);
  private readonly instanceId = randomUUID();
  private readonly rooms = new Map<string, RoomEntry>();
  private pubClient!: Redis;
  private subClient!: Redis;
  private onRemoteUpdate?: (documentId: string, update: Uint8Array) => void;
  private onRemoteAwareness?: (documentId: string, payload: unknown) => void;

  constructor(
    private readonly prisma: PrismaService,
    private readonly permService: DocumentPermissionService,
    private readonly config: ConfigService,
  ) {}

  async onModuleInit() {
    const redisUrl = this.config.getOrThrow<string>('REDIS_URL');
    this.pubClient = new Redis(redisUrl, { lazyConnect: true });
    this.subClient = new Redis(redisUrl, { lazyConnect: true });

    try {
      await Promise.all([this.pubClient.connect(), this.subClient.connect()]);
      await this.subClient.psubscribe('collab:doc:*', 'collab:awareness:*');
      this.subClient.on('pmessage', (_pattern, channel, message) => {
        try {
          const parsed = JSON.parse(message) as {
            origin: string;
            data: string | unknown;
          };
          if (parsed.origin === this.instanceId) return;

          if (channel.startsWith('collab:doc:')) {
            const docId = channel.slice('collab:doc:'.length);
            const buf = Buffer.from(parsed.data as string, 'base64');
            const room = this.rooms.get(docId);
            if (room) {
              Y.applyUpdate(room.ydoc, new Uint8Array(buf));
            }
            this.onRemoteUpdate?.(docId, new Uint8Array(buf));
          } else if (channel.startsWith('collab:awareness:')) {
            const docId = channel.slice('collab:awareness:'.length);
            this.onRemoteAwareness?.(docId, parsed.data);
          }
        } catch (err) {
          this.logger.warn(`Failed to process Redis pubsub message: ${err}`);
        }
      });
    } catch (err) {
      this.logger.warn(`Redis PubSub unavailable in current env: ${err}`);
    }
  }

  async onModuleDestroy() {
    for (const docId of this.rooms.keys()) {
      await this.compactDocument(docId).catch(() => {});
    }
    await Promise.allSettled([
      this.pubClient?.quit(),
      this.subClient?.quit(),
    ]);
  }

  registerBroadcastHandlers(
    onUpdate: (documentId: string, update: Uint8Array) => void,
    onAwareness: (documentId: string, payload: unknown) => void,
  ) {
    this.onRemoteUpdate = onUpdate;
    this.onRemoteAwareness = onAwareness;
  }

  async authorizeAndJoinRoom(
    userId: string,
    organizationId: string,
    documentId: string,
    socketId: string,
  ): Promise<{ permission: DocPermission; state: Uint8Array }> {
    const membership = await this.prisma.membership.findUnique({
      where: { organizationId_userId: { organizationId, userId } },
      select: { role: true },
    });
    if (!membership) {
      throw new ForbiddenException('Not a member of this organization');
    }

    const permission = await this.permService.resolvePermission(
      organizationId,
      documentId,
      userId,
      membership.role,
    );

    let room = this.rooms.get(documentId);
    if (!room) {
      const ydoc = new Y.Doc();
      const doc = await this.prisma.document.findUnique({
        where: { id: documentId },
        select: { yjsState: true },
      });
      if (doc?.yjsState) {
        Y.applyUpdate(ydoc, new Uint8Array(doc.yjsState));
      }
      const updates = await this.prisma.yjsUpdate.findMany({
        where: { documentId },
        orderBy: { id: 'asc' },
      });
      for (const u of updates) {
        Y.applyUpdate(ydoc, new Uint8Array(u.updateBlob));
      }
      room = { ydoc, pendingUpdates: updates.length, clients: new Set() };
      this.rooms.set(documentId, room);
    }

    room.clients.add(socketId);
    return {
      permission,
      state: Y.encodeStateAsUpdate(room.ydoc),
    };
  }

  getSyncDiff(documentId: string, stateVector: Uint8Array): Uint8Array | null {
    const room = this.rooms.get(documentId);
    if (!room) return null;
    return Y.encodeStateAsUpdate(room.ydoc, stateVector);
  }

  async applyClientUpdate(
    documentId: string,
    update: Uint8Array,
    permission: DocPermission,
  ) {
    if (
      permission !== DocPermission.EDITOR &&
      permission !== DocPermission.OWNER
    ) {
      throw new ForbiddenException('Read-only collaborators cannot edit');
    }

    const room = this.rooms.get(documentId);
    if (!room) return;

    Y.applyUpdate(room.ydoc, update);
    room.pendingUpdates += 1;

    await this.prisma.yjsUpdate.create({
      data: {
        documentId,
        updateBlob: Buffer.from(update),
      },
    });

    if (this.pubClient?.status === 'ready') {
      await this.pubClient.publish(
        `collab:doc:${documentId}`,
        JSON.stringify({
          origin: this.instanceId,
          data: Buffer.from(update).toString('base64'),
        }),
      );
    }

    if (room.pendingUpdates >= 50) {
      await this.compactDocument(documentId);
    }
  }

  async publishAwareness(documentId: string, payload: unknown) {
    if (this.pubClient?.status === 'ready') {
      await this.pubClient.publish(
        `collab:awareness:${documentId}`,
        JSON.stringify({ origin: this.instanceId, data: payload }),
      );
    }
  }

  async leaveRoom(documentId: string, socketId: string) {
    const room = this.rooms.get(documentId);
    if (!room) return;
    room.clients.delete(socketId);
    if (room.clients.size === 0) {
      await this.compactDocument(documentId);
      this.rooms.delete(documentId);
    }
  }

  async compactDocument(documentId: string) {
    const room = this.rooms.get(documentId);
    if (!room || room.pendingUpdates === 0) return;

    const latest = await this.prisma.yjsUpdate.findFirst({
      where: { documentId },
      orderBy: { id: 'desc' },
      select: { id: true },
    });
    const mergedState = Buffer.from(Y.encodeStateAsUpdate(room.ydoc));

    await this.prisma.$transaction(async (tx) => {
      await tx.document.update({
        where: { id: documentId },
        data: { yjsState: mergedState },
      });
      if (latest) {
        await tx.yjsUpdate.deleteMany({
          where: { documentId, id: { lte: latest.id } },
        });
      }
    });

    room.pendingUpdates = 0;
  }
}
