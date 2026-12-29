import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OnEvent } from '@nestjs/event-emitter';
import { Prisma } from '@prisma/client';
import { Consumer, Kafka, Producer, logLevel } from 'kafkajs';
import { PrismaService } from '../../prisma/prisma.service';
import { NotificationGateway } from './notification.gateway';

export const NOTIFICATION_TOPIC = 'notifications.events';
export const NOTIFICATION_DLQ_TOPIC = 'notifications.dlq';
const MAX_DELIVERY_ATTEMPTS = 3;

export interface NotificationJobPayload {
  organizationId: string;
  userId: string;
  type: 'mention' | 'doc_shared' | 'org_invite';
  title: string;
  targetUrl?: string;
  payload?: Record<string, unknown>;
}

@Injectable()
export class NotificationService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(NotificationService.name);
  private kafka?: Kafka;
  private producer?: Producer;
  private consumer?: Consumer;

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly gateway: NotificationGateway,
  ) {}

  async onModuleInit() {
    if (this.config.get<string>('NODE_ENV') === 'test') {
      return;
    }

    const brokersRaw =
      this.config.get<string>('KAFKA_BROKERS') ?? 'localhost:9092';
    const brokers = brokersRaw
      .split(',')
      .map((b) => b.trim())
      .filter(Boolean);
    const clientId =
      this.config.get<string>('KAFKA_CLIENT_ID') ?? 'doc-ai-pilot-api';
    const groupId =
      this.config.get<string>('KAFKA_GROUP_ID') ??
      'doc-ai-pilot-notifications';

    this.kafka = new Kafka({
      clientId,
      brokers,
      logLevel: logLevel.WARN,
    });

    this.producer = this.kafka.producer();
    this.consumer = this.kafka.consumer({ groupId });

    try {
      const admin = this.kafka.admin();
      await admin.connect();
      await admin.createTopics({
        waitForLeaders: true,
        topics: [
          { topic: NOTIFICATION_TOPIC, numPartitions: 3, replicationFactor: 1 },
          {
            topic: NOTIFICATION_DLQ_TOPIC,
            numPartitions: 1,
            replicationFactor: 1,
          },
        ],
      });
      await admin.disconnect();

      await this.producer.connect();
      await this.consumer.connect();
      await this.consumer.subscribe({
        topic: NOTIFICATION_TOPIC,
        fromBeginning: false,
      });

      await this.consumer.run({
        eachMessage: async ({ topic, partition, message }) => {
          if (!message.value) return;
          const payload = JSON.parse(
            message.value.toString('utf8'),
          ) as NotificationJobPayload;
          await this.handleMessageWithRetry(
            payload,
            topic,
            partition,
            message.offset,
          );
        },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.logger.warn(
        `Kafka connection unavailable (${msg}); notification consumer disabled`,
      );
    }
  }

  async onModuleDestroy() {
    await Promise.allSettled([
      this.consumer?.disconnect(),
      this.producer?.disconnect(),
    ]);
  }

  async handleMessageWithRetry(
    payload: NotificationJobPayload,
    topic: string,
    partition: number,
    offset: string,
  ) {
    let lastError: unknown;
    for (let attempt = 1; attempt <= MAX_DELIVERY_ATTEMPTS; attempt++) {
      try {
        return await this.processNotificationPayload(payload);
      } catch (err) {
        lastError = err;
        if (attempt < MAX_DELIVERY_ATTEMPTS) {
          await new Promise((resolve) => setTimeout(resolve, 500 * attempt));
        }
      }
    }

    const errorMessage =
      lastError instanceof Error ? lastError.message : String(lastError);
    this.logger.error(
      `Notification message ${topic}[${partition}]@${offset} exhausted ${MAX_DELIVERY_ATTEMPTS} attempts, publishing to DLQ: ${errorMessage}`,
    );
    await this.producer?.send({
      topic: NOTIFICATION_DLQ_TOPIC,
      messages: [
        {
          key: payload.userId,
          value: JSON.stringify({
            originalTopic: topic,
            partition,
            offset,
            data: payload,
            error: errorMessage,
            failedAt: new Date().toISOString(),
          }),
        },
      ],
    });
    return null;
  }

  async processNotificationPayload(data: NotificationJobPayload) {
    const record = await this.prisma.notification.create({
      data: {
        organizationId: data.organizationId,
        userId: data.userId,
        type: data.type,
        title: data.title,
        targetUrl: data.targetUrl ?? null,
        payload: (data.payload ?? {}) as Prisma.InputJsonValue,
      },
    });

    this.gateway.emitToUser(data.userId, record);
    return record;
  }

  async enqueueNotification(
    payload: NotificationJobPayload,
    idempotencyKey?: string,
  ) {
    if (!this.producer) return;
    await this.producer.send({
      topic: NOTIFICATION_TOPIC,
      messages: [
        {
          key: idempotencyKey ?? `${payload.organizationId}:${payload.userId}`,
          value: JSON.stringify(payload),
          ...(idempotencyKey
            ? { headers: { 'x-idempotency-key': idempotencyKey } }
            : {}),
        },
      ],
    });
  }

  @OnEvent('comment.created')
  async onCommentCreated(event: {
    organizationId: string;
    documentId: string;
    commentId: string;
    actorId: string;
    mentions: string[];
  }) {
    if (!event.mentions || event.mentions.length === 0) return;

    const org = await this.prisma.organization.findUnique({
      where: { id: event.organizationId },
      select: { slug: true },
    });

    const members = await this.prisma.membership.findMany({
      where: {
        organizationId: event.organizationId,
        user: { email: { in: event.mentions } },
      },
      select: { userId: true },
    });

    for (const m of members) {
      await this.enqueueNotification(
        {
          organizationId: event.organizationId,
          userId: m.userId,
          type: 'mention',
          title: 'You were mentioned in a document comment',
          targetUrl: `/workspace/${org?.slug ?? 'acme-corp'}/docs/${event.documentId}`,
          payload: { commentId: event.commentId },
        },
        `mention:${event.commentId}:${m.userId}`,
      );
    }
  }

  async listNotifications(organizationId: string, userId: string) {
    return this.prisma.notification.findMany({
      where: { organizationId, userId },
      orderBy: { createdAt: 'desc' },
      take: 30,
    });
  }

  async markRead(organizationId: string, userId: string, id: string) {
    await this.prisma.notification.updateMany({
      where: { id, organizationId, userId, readAt: null },
      data: { readAt: new Date() },
    });
    return { ok: true };
  }

  async markAllRead(organizationId: string, userId: string) {
    await this.prisma.notification.updateMany({
      where: { organizationId, userId, readAt: null },
      data: { readAt: new Date() },
    });
    return { ok: true };
  }
}
