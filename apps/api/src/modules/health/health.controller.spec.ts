import { HttpStatus } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Response } from 'express';
import { PrismaService } from '../../prisma/prisma.service';
import { HealthController } from './health.controller';

describe('HealthController', () => {
  function createController(pgOk: boolean, redisOk: boolean) {
    const prisma = {
      $queryRaw: pgOk
        ? jest.fn().mockResolvedValue([{ '?column?': 1 }])
        : jest.fn().mockRejectedValue(new Error('pg down')),
    } as unknown as PrismaService;

    const config = {
      getOrThrow: jest.fn().mockReturnValue('redis://localhost:6379'),
    } as unknown as ConfigService;

    const controller = new HealthController(prisma, config);
    // Replace internal Redis client with deterministic mock
    (controller as unknown as { redis: unknown }).redis = {
      status: 'ready',
      connect: jest.fn().mockResolvedValue(undefined),
      ping: redisOk
        ? jest.fn().mockResolvedValue('PONG')
        : jest.fn().mockRejectedValue(new Error('redis down')),
    };

    return controller;
  }

  function createRes() {
    const json = jest.fn();
    const status = jest.fn().mockReturnValue({ json });
    return { res: { status } as unknown as Response, status, json };
  }

  it('live() returns ok status', () => {
    const controller = createController(true, true);
    const res = controller.live();
    expect(res.status).toBe('ok');
    expect(res.timestamp).toBeDefined();
  });

  it('ready() returns 200 when Postgres and Redis are up', async () => {
    const controller = createController(true, true);
    const { res, status, json } = createRes();

    await controller.ready(res);

    expect(status).toHaveBeenCalledWith(HttpStatus.OK);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        status: 'ok',
        checks: { postgres: 'up', redis: 'up' },
      }),
    );
  });

  it('ready() returns 503 degraded when Redis is down', async () => {
    const controller = createController(true, false);
    const { res, status, json } = createRes();

    await controller.ready(res);

    expect(status).toHaveBeenCalledWith(HttpStatus.SERVICE_UNAVAILABLE);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        status: 'degraded',
        checks: { postgres: 'up', redis: 'down' },
      }),
    );
  });
});
