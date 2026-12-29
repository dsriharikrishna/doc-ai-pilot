'use client';

import { io, Socket } from 'socket.io-client';
import {
  Awareness,
  applyAwarenessUpdate,
  encodeAwarenessUpdate,
} from 'y-protocols/awareness';
import * as Y from 'yjs';
import { API_BASE_URL } from '@/lib/api-client';

export type CollabConnectionStatus =
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'offline';

export interface CollaboratorPresence {
  clientId: number;
  name: string;
  color: string;
}

const PALETTE = [
  '#2563eb',
  '#16a34a',
  '#d97706',
  '#dc2626',
  '#9333ea',
  '#0891b2',
];

export function colorForUser(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  return PALETTE[Math.abs(hash) % PALETTE.length];
}

export class YjsSocketProvider {
  public readonly doc: Y.Doc;
  public readonly awareness: Awareness;
  public readonly socket: Socket;

  private readonly documentId: string;
  private readonly organizationId: string;
  private readonly onStatusChange: (status: CollabConnectionStatus) => void;
  private readonly onPresenceChange: (users: CollaboratorPresence[]) => void;
  private destroyed = false;

  constructor(opts: {
    documentId: string;
    organizationId: string;
    token: string;
    userName: string;
    userColor: string;
    doc: Y.Doc;
    onStatusChange: (status: CollabConnectionStatus) => void;
    onPresenceChange: (users: CollaboratorPresence[]) => void;
  }) {
    this.doc = opts.doc;
    this.documentId = opts.documentId;
    this.organizationId = opts.organizationId;
    this.onStatusChange = opts.onStatusChange;
    this.onPresenceChange = opts.onPresenceChange;

    this.awareness = new Awareness(this.doc);
    this.awareness.setLocalStateField('user', {
      name: opts.userName,
      color: opts.userColor,
    });

    this.socket = io(`${API_BASE_URL}/collab`, {
      auth: { token: opts.token },
      transports: ['websocket', 'polling'],
      reconnection: true,
    });

    this.bindEvents();
  }

  private emitPresence() {
    const states = Array.from(this.awareness.getStates().entries());
    const users: CollaboratorPresence[] = [];
    for (const [clientId, state] of states) {
      const u = state?.user as { name?: string; color?: string } | undefined;
      if (u?.name) {
        users.push({
          clientId,
          name: u.name,
          color: u.color ?? '#2563eb',
        });
      }
    }
    this.onPresenceChange(users);
  }

  private bindEvents() {
    this.onStatusChange('connecting');

    this.socket.on('connect', () => {
      this.onStatusChange('connected');
      this.socket.emit(
        'join-doc',
        {
          documentId: this.documentId,
          organizationId: this.organizationId,
        },
        () => {
          // Send local state vector on (re)connect so missed updates merge
          const sv = Y.encodeStateVector(this.doc);
          this.socket.emit('yjs-sync-step1', {
            documentId: this.documentId,
            stateVector: Array.from(sv),
          });
          const awarenessUpdate = encodeAwarenessUpdate(this.awareness, [
            this.doc.clientID,
          ]);
          this.socket.emit('awareness-update', {
            documentId: this.documentId,
            awareness: Array.from(awarenessUpdate),
          });
        },
      );
    });

    this.socket.on('disconnect', () => {
      if (!this.destroyed) {
        this.onStatusChange('offline');
      }
    });

    this.socket.io.on('reconnect_attempt', () => {
      if (!this.destroyed) {
        this.onStatusChange('reconnecting');
      }
    });

    this.socket.on('yjs-sync-step2', (data: ArrayBuffer | number[]) => {
      const update = new Uint8Array(data);
      Y.applyUpdate(this.doc, update, 'remote');
    });

    this.socket.on('yjs-update', (data: ArrayBuffer | number[]) => {
      const update = new Uint8Array(data);
      Y.applyUpdate(this.doc, update, 'remote');
    });

    this.socket.on('awareness-update', (data: ArrayBuffer | number[]) => {
      applyAwarenessUpdate(this.awareness, new Uint8Array(data), 'remote');
      this.emitPresence();
    });

    this.doc.on('update', (update: Uint8Array, origin: unknown) => {
      if (origin === 'remote') return;
      if (this.socket.connected) {
        this.socket.emit('yjs-update', {
          documentId: this.documentId,
          update: Array.from(update),
        });
      }
    });

    this.awareness.on(
      'update',
      ({
        added,
        updated,
        removed,
      }: {
        added: number[];
        updated: number[];
        removed: number[];
      }) => {
        this.emitPresence();
        const changed = added.concat(updated).concat(removed);
        if (changed.length > 0 && this.socket.connected) {
          const encoded = encodeAwarenessUpdate(this.awareness, changed);
          this.socket.emit('awareness-update', {
            documentId: this.documentId,
            awareness: Array.from(encoded),
          });
        }
      },
    );
  }

  destroy() {
    this.destroyed = true;
    this.awareness.destroy();
    this.socket.disconnect();
  }
}
