jest.mock('@nestjs/jwt', () => ({ JwtService: class {} }));

import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../../prisma/prisma.service';
import { IdentityService } from './identity.service';

describe('IdentityService (Refresh Token Rotation & Reuse Detection)', () => {
  it('revokes entire session family when a previously revoked refresh token is reused', async () => {
    const updateMany = jest.fn().mockResolvedValue({ count: 1 });
    const prisma = {
      session: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'sess-1',
          userId: 'user-1',
          familyId: 'fam-1',
          revokedAt: new Date('2026-01-01T00:00:00Z'),
          expiresAt: new Date('2030-01-01T00:00:00Z'),
          user: { id: 'user-1', email: 'a@b.com', fullName: 'A' },
        }),
        updateMany,
      },
    } as unknown as PrismaService;

    const jwtService = {
      verifyAsync: jest
        .fn()
        .mockResolvedValue({ sub: 'user-1', sid: 'sess-1', fid: 'fam-1' }),
    } as unknown as JwtService;

    const config = {
      getOrThrow: jest.fn().mockReturnValue('secret-123456789012'),
      get: jest.fn().mockReturnValue(7),
    } as unknown as ConfigService;

    const service = new IdentityService(prisma, jwtService, config);

    await expect(service.refresh('reused-token', {})).rejects.toThrow(
      UnauthorizedException,
    );
    expect(updateMany).toHaveBeenCalledWith({
      where: { familyId: 'fam-1', revokedAt: null },
      data: { revokedAt: expect.any(Date) },
    });
  });
});
