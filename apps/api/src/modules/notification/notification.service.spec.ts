jest.mock('@nestjs/event-emitter', () => ({ OnEvent: () => () => {} }));
jest.mock('@nestjs/jwt', () => ({ JwtService: class {} }));

import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma/prisma.service';
import { NotificationGateway } from './notification.gateway';
import {
  NOTIFICATION_DLQ_TOPIC,
  NOTIFICATION_TOPIC,
  NotificationJobPayload,
  NotificationService,
} from './notification.service';

describe('NotificationService (Kafka)', () => {
  const config = {
    get: jest.fn((key: string) => {
      if (key === 'KAFKA_BROKERS') return 'localhost:9092';
      return undefined;
    }),
  } as unknown as ConfigService;

  it('processes a notification payload and pushes over WebSocket gateway', async () => {
    const create = jest.fn().mockResolvedValue({
      id: 'n1',
      title: 'You were mentioned',
      userId: 'u1',
    });
    const prisma = { notification: { create } } as unknown as PrismaService;
    const emitToUser = jest.fn();
    const gateway = { emitToUser } as unknown as NotificationGateway;

    const svc = new NotificationService(prisma, config, gateway);
    const payload: NotificationJobPayload = {
      organizationId: 'org1',
      userId: 'u1',
      type: 'mention',
      title: 'You were mentioned',
      targetUrl: '/workspace/acme-corp/docs/d1',
    };

    const res = await svc.processNotificationPayload(payload);
    expect(res.id).toBe('n1');
    expect(emitToUser).toHaveBeenCalledWith(
      'u1',
      expect.objectContaining({ id: 'n1' }),
    );
  });

  it('publishes notification to Kafka topic with idempotency key and header', async () => {
    const svc = new NotificationService(
      {} as PrismaService,
      config,
      {} as NotificationGateway,
    );
    const send = jest.fn().mockResolvedValue([]);
    (svc as unknown as { producer: unknown }).producer = { send };

    await svc.enqueueNotification(
      {
        organizationId: 'org1',
        userId: 'u1',
        type: 'mention',
        title: 'Mention',
      },
      'mention:c1:u1',
    );

    expect(send).toHaveBeenCalledWith({
      topic: NOTIFICATION_TOPIC,
      messages: [
        {
          key: 'mention:c1:u1',
          value: JSON.stringify({
            organizationId: 'org1',
            userId: 'u1',
            type: 'mention',
            title: 'Mention',
          }),
          headers: { 'x-idempotency-key': 'mention:c1:u1' },
        },
      ],
    });
  });

  it('publishes failed message to Kafka DLQ after exhausting retries', async () => {
    const create = jest.fn().mockRejectedValue(new Error('db unavailable'));
    const prisma = { notification: { create } } as unknown as PrismaService;
    const svc = new NotificationService(
      prisma,
      config,
      {} as NotificationGateway,
    );
    const send = jest.fn().mockResolvedValue([]);
    (svc as unknown as { producer: unknown }).producer = { send };

    const res = await svc.handleMessageWithRetry(
      {
        organizationId: 'org1',
        userId: 'u1',
        type: 'mention',
        title: 'Mention',
      },
      NOTIFICATION_TOPIC,
      0,
      '42',
    );

    expect(res).toBeNull();
    expect(create).toHaveBeenCalledTimes(3);
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({
        topic: NOTIFICATION_DLQ_TOPIC,
        messages: [
          expect.objectContaining({
            key: 'u1',
          }),
        ],
      }),
    );
  });
});
