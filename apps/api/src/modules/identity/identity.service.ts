import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { createHash, randomUUID } from 'crypto';
import { PrismaService } from '../../prisma/prisma.service';
import { LoginDto, OAuthDemoLoginDto, RegisterDto } from './dto/auth.dto';

export interface SessionMeta {
  userAgent?: string;
  ipAddress?: string;
}

@Injectable()
export class IdentityService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private async issueTokensForUser(
    user: { id: string; email: string; fullName: string },
    meta: SessionMeta,
    existingFamilyId?: string,
  ) {
    const familyId = existingFamilyId ?? randomUUID();
    const sessionId = randomUUID();
    const ttlDays = this.config.get<number>('JWT_REFRESH_TTL_DAYS', 7);
    const expiresAt = new Date(Date.now() + ttlDays * 24 * 60 * 60 * 1000);

    const accessToken = await this.jwtService.signAsync(
      { sub: user.id, email: user.email },
      {
        secret: this.config.getOrThrow<string>('JWT_ACCESS_SECRET'),
        expiresIn: this.config.get<string>('JWT_ACCESS_TTL', '15m') as '15m',
      },
    );

    const refreshToken = await this.jwtService.signAsync(
      { sub: user.id, sid: sessionId, fid: familyId },
      {
        secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'),
        expiresIn: `${ttlDays}d` as '7d',
      },
    );

    await this.prisma.session.create({
      data: {
        id: sessionId,
        userId: user.id,
        familyId,
        refreshTokenHash: this.hashToken(refreshToken),
        userAgent: meta.userAgent,
        ipAddress: meta.ipAddress,
        expiresAt,
      },
    });

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
      },
    };
  }

  async register(dto: RegisterDto, meta: SessionMeta) {
    const normalizedEmail = dto.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
    });
    if (existing) {
      throw new ConflictException('Email is already registered');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = await this.prisma.user.create({
      data: {
        email: normalizedEmail,
        fullName: dto.fullName.trim(),
        passwordHash,
      },
    });

    return this.issueTokensForUser(user, meta);
  }

  async login(dto: LoginDto, meta: SessionMeta) {
    const normalizedEmail = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (!user || !user.passwordHash) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return this.issueTokensForUser(user, meta);
  }

  async oauthLogin(dto: OAuthDemoLoginDto, meta: SessionMeta) {
    const normalizedEmail = dto.email.trim().toLowerCase();
    const providerAccountId =
      dto.providerAccountId ?? `${dto.provider}:${normalizedEmail}`;

    const existingAccount = await this.prisma.oAuthAccount.findUnique({
      where: {
        provider_providerAccountId: {
          provider: dto.provider,
          providerAccountId,
        },
      },
      include: { user: true },
    });

    if (existingAccount) {
      return this.issueTokensForUser(existingAccount.user, meta);
    }

    const user = await this.prisma.user.upsert({
      where: { email: normalizedEmail },
      update: {},
      create: {
        email: normalizedEmail,
        fullName: dto.fullName?.trim() || normalizedEmail.split('@')[0],
      },
    });

    await this.prisma.oAuthAccount.create({
      data: {
        userId: user.id,
        provider: dto.provider,
        providerAccountId,
      },
    });

    return this.issueTokensForUser(user, meta);
  }

  async refresh(refreshToken: string | undefined, meta: SessionMeta) {
    if (!refreshToken) {
      throw new UnauthorizedException('Missing refresh token');
    }

    let payload: { sub: string; sid: string; fid: string };
    try {
      payload = await this.jwtService.verifyAsync(refreshToken, {
        secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'),
      });
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    const session = await this.prisma.session.findUnique({
      where: { id: payload.sid },
      include: { user: true },
    });

    if (!session) {
      throw new UnauthorizedException('Session not found');
    }

    // Reuse detection: if a revoked token is presented again, revoke entire family!
    if (session.revokedAt !== null) {
      await this.prisma.session.updateMany({
        where: { familyId: session.familyId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      throw new UnauthorizedException(
        'Refresh token reuse detected; session family revoked',
      );
    }

    if (
      session.expiresAt < new Date() ||
      session.refreshTokenHash !== this.hashToken(refreshToken)
    ) {
      throw new UnauthorizedException('Refresh token expired or invalid');
    }

    await this.prisma.session.update({
      where: { id: session.id },
      data: { revokedAt: new Date() },
    });

    return this.issueTokensForUser(session.user, meta, session.familyId);
  }

  async logout(refreshToken: string | undefined) {
    if (!refreshToken) return { ok: true };
    try {
      const payload = await this.jwtService.verifyAsync<{ sid: string }>(
        refreshToken,
        { secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET') },
      );
      await this.prisma.session.updateMany({
        where: { id: payload.sid, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    } catch {
      // Ignore expired/invalid token on logout
    }
    return { ok: true };
  }

  async getMe(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        fullName: true,
        avatarUrl: true,
        memberships: {
          select: {
            role: true,
            organization: {
              select: { id: true, name: true, slug: true },
            },
          },
          orderBy: { createdAt: 'asc' },
        },
      },
    });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async listSessions(userId: string) {
    return this.prisma.session.findMany({
      where: { userId, revokedAt: null, expiresAt: { gt: new Date() } },
      select: {
        id: true,
        userAgent: true,
        ipAddress: true,
        createdAt: true,
        expiresAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async revokeSession(userId: string, sessionId: string) {
    const res = await this.prisma.session.updateMany({
      where: { id: sessionId, userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    if (res.count === 0) {
      throw new NotFoundException('Active session not found');
    }
    return { ok: true };
  }

  async revokeAllOtherSessions(userId: string, currentRefreshToken?: string) {
    let currentSid: string | null = null;
    if (currentRefreshToken) {
      try {
        const payload = await this.jwtService.verifyAsync<{ sid: string }>(
          currentRefreshToken,
          { secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET') },
        );
        currentSid = payload.sid;
      } catch {
        currentSid = null;
      }
    }

    await this.prisma.session.updateMany({
      where: {
        userId,
        revokedAt: null,
        ...(currentSid ? { id: { not: currentSid } } : {}),
      },
      data: { revokedAt: new Date() },
    });
    return { ok: true };
  }
}
