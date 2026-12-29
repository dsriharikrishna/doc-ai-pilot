import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { DocPermission } from '@prisma/client';
import { Server, Socket } from 'socket.io';
import { YjsRoomService } from './yjs-room.service';

interface SocketState {
  userId: string;
  email: string;
  rooms: Map<string, DocPermission>;
}

@WebSocketGateway({
  namespace: '/collab',
  cors: { origin: true, credentials: true },
})
export class CollaborationGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server!: Server;

  private readonly logger = new Logger(CollaborationGateway.name);

  constructor(
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    private readonly roomService: YjsRoomService,
  ) {
    this.roomService.registerBroadcastHandlers(
      (docId, update) => {
        this.server.to(`doc:${docId}`).emit('yjs-update', Buffer.from(update));
      },
      (docId, payload) => {
        this.server.to(`doc:${docId}`).emit('awareness-update', payload);
      },
    );
  }

  async handleConnection(client: Socket) {
    const token =
      (client.handshake.auth?.token as string | undefined) ??
      client.handshake.headers.authorization?.replace(/^Bearer\s+/i, '');

    if (!token) {
      client.disconnect(true);
      return;
    }

    try {
      const payload = await this.jwtService.verifyAsync<{
        sub: string;
        email: string;
      }>(token, {
        secret: this.config.getOrThrow<string>('JWT_ACCESS_SECRET'),
      });
      (client.data as SocketState) = {
        userId: payload.sub,
        email: payload.email,
        rooms: new Map(),
      };
    } catch {
      client.disconnect(true);
    }
  }

  async handleDisconnect(client: Socket) {
    const state = client.data as SocketState | undefined;
    if (!state?.rooms) return;
    for (const docId of state.rooms.keys()) {
      await this.roomService.leaveRoom(docId, client.id);
    }
  }

  @SubscribeMessage('join-doc')
  async handleJoinDoc(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: { documentId: string; organizationId: string },
  ) {
    const state = client.data as SocketState | undefined;
    if (!state?.userId) return { error: 'Unauthorized' };

    try {
      const { permission, state: yjsState } =
        await this.roomService.authorizeAndJoinRoom(
          state.userId,
          body.organizationId,
          body.documentId,
          client.id,
        );
      state.rooms.set(body.documentId, permission);
      await client.join(`doc:${body.documentId}`);
      client.emit('yjs-sync-step2', Buffer.from(yjsState));
      return { ok: true, permission };
    } catch (err) {
      this.logger.warn(`join-doc denied: ${err}`);
      return { error: 'Forbidden' };
    }
  }

  @SubscribeMessage('yjs-sync-step1')
  handleSyncStep1(
    @ConnectedSocket() client: Socket,
    @MessageBody()
    body: { documentId: string; stateVector: number[] | Uint8Array },
  ) {
    const diff = this.roomService.getSyncDiff(
      body.documentId,
      new Uint8Array(body.stateVector),
    );
    if (diff) {
      client.emit('yjs-sync-step2', Buffer.from(diff));
    }
  }

  @SubscribeMessage('yjs-update')
  async handleYjsUpdate(
    @ConnectedSocket() client: Socket,
    @MessageBody()
    body: { documentId: string; update: number[] | Uint8Array | Buffer },
  ) {
    const state = client.data as SocketState | undefined;
    const permission = state?.rooms?.get(body.documentId);
    if (!permission) return;

    const bytes = new Uint8Array(body.update);
    await this.roomService.applyClientUpdate(body.documentId, bytes, permission);
    client.to(`doc:${body.documentId}`).emit('yjs-update', Buffer.from(bytes));
  }

  @SubscribeMessage('awareness-update')
  async handleAwareness(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: { documentId: string; awareness: unknown },
  ) {
    const state = client.data as SocketState | undefined;
    if (!state?.rooms?.has(body.documentId)) return;

    client
      .to(`doc:${body.documentId}`)
      .emit('awareness-update', body.awareness);
    await this.roomService.publishAwareness(body.documentId, body.awareness);
  }
}
