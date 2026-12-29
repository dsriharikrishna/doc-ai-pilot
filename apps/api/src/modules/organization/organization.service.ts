import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { OrgRole } from '@prisma/client';
import { createHash, randomBytes } from 'crypto';
import { PrismaService } from '../../prisma/prisma.service';
import {
  CreateDepartmentDto,
  CreateOrgDto,
  InviteMemberDto,
  UpdateMemberRoleDto,
  UpdateOrgDto,
} from './dto/organization.dto';

@Injectable()
export class OrganizationService {
  constructor(private readonly prisma: PrismaService) {}

  private hashToken(raw: string): string {
    return createHash('sha256').update(raw).digest('hex');
  }

  async createOrg(userId: string, dto: CreateOrgDto) {
    const existing = await this.prisma.organization.findUnique({
      where: { slug: dto.slug },
    });
    if (existing) {
      throw new ConflictException('Organization slug is already taken');
    }

    return this.prisma.$transaction(async (tx) => {
      const org = await tx.organization.create({
        data: {
          name: dto.name.trim(),
          slug: dto.slug.trim().toLowerCase(),
        },
      });
      await tx.membership.create({
        data: {
          organizationId: org.id,
          userId,
          role: OrgRole.OWNER,
        },
      });
      return org;
    });
  }

  async listUserOrgs(userId: string) {
    const memberships = await this.prisma.membership.findMany({
      where: { userId },
      include: {
        organization: {
          select: { id: true, name: true, slug: true, createdAt: true },
        },
      },
      orderBy: { createdAt: 'asc' },
    });
    return memberships.map((m) => ({
      ...m.organization,
      role: m.role,
    }));
  }

  async getCurrentOrg(organizationId: string) {
    const org = await this.prisma.organization.findUnique({
      where: { id: organizationId },
    });
    if (!org) throw new NotFoundException('Organization not found');
    return org;
  }

  async updateCurrentOrg(organizationId: string, dto: UpdateOrgDto) {
    return this.prisma.organization.update({
      where: { id: organizationId },
      data: {
        ...(dto.name ? { name: dto.name.trim() } : {}),
      },
    });
  }

  async listMembers(organizationId: string) {
    return this.prisma.membership.findMany({
      where: { organizationId },
      select: {
        id: true,
        role: true,
        createdAt: true,
        user: {
          select: { id: true, email: true, fullName: true, avatarUrl: true },
        },
        departments: {
          select: {
            department: { select: { id: true, name: true } },
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  async updateMemberRole(
    organizationId: string,
    membershipId: string,
    dto: UpdateMemberRoleDto,
  ) {
    const membership = await this.prisma.membership.findFirst({
      where: { id: membershipId, organizationId },
    });
    if (!membership) {
      throw new NotFoundException('Member not found in this organization');
    }
    if (membership.role === OrgRole.OWNER && dto.role !== OrgRole.OWNER) {
      const ownerCount = await this.prisma.membership.count({
        where: { organizationId, role: OrgRole.OWNER },
      });
      if (ownerCount <= 1) {
        throw new BadRequestException(
          'Cannot demote the last organization owner',
        );
      }
    }
    return this.prisma.membership.update({
      where: { id: membership.id },
      data: { role: dto.role },
    });
  }

  async listInvitations(organizationId: string) {
    return this.prisma.invitation.findMany({
      where: { organizationId, acceptedAt: null },
      select: {
        id: true,
        email: true,
        role: true,
        expiresAt: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createInvitation(
    organizationId: string,
    invitedById: string,
    dto: InviteMemberDto,
  ) {
    const email = dto.email.trim().toLowerCase();
    const existingMember = await this.prisma.membership.findFirst({
      where: { organizationId, user: { email } },
    });
    if (existingMember) {
      throw new ConflictException('User is already a member of this organization');
    }

    const rawToken = randomBytes(24).toString('hex');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    const invitation = await this.prisma.invitation.create({
      data: {
        organizationId,
        email,
        role: dto.role,
        tokenHash: this.hashToken(rawToken),
        invitedById,
        expiresAt,
      },
    });

    return {
      id: invitation.id,
      email: invitation.email,
      role: invitation.role,
      expiresAt: invitation.expiresAt,
      inviteToken: rawToken, // Returned for dev/UI copy-link without SMTP
    };
  }

  async acceptInvitation(userId: string, userEmail: string, rawToken: string) {
    const invitation = await this.prisma.invitation.findUnique({
      where: { tokenHash: this.hashToken(rawToken) },
      include: { organization: { select: { id: true, name: true, slug: true } } },
    });

    if (!invitation || invitation.acceptedAt !== null) {
      throw new NotFoundException('Invitation not found or already accepted');
    }
    if (invitation.expiresAt < new Date()) {
      throw new BadRequestException('Invitation has expired');
    }
    if (invitation.email.toLowerCase() !== userEmail.toLowerCase()) {
      throw new ForbiddenException(
        'This invitation was issued for a different email address',
      );
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.membership.upsert({
        where: {
          organizationId_userId: {
            organizationId: invitation.organizationId,
            userId,
          },
        },
        update: { role: invitation.role },
        create: {
          organizationId: invitation.organizationId,
          userId,
          role: invitation.role,
        },
      });
      await tx.invitation.update({
        where: { id: invitation.id },
        data: { acceptedAt: new Date() },
      });
    });

    return {
      organization: invitation.organization,
      role: invitation.role,
    };
  }

  async listDepartments(organizationId: string) {
    return this.prisma.department.findMany({
      where: { organizationId },
      include: {
        members: {
          select: {
            membership: {
              select: {
                id: true,
                user: { select: { id: true, fullName: true, email: true } },
              },
            },
          },
        },
      },
      orderBy: { name: 'asc' },
    });
  }

  async createDepartment(organizationId: string, dto: CreateDepartmentDto) {
    const existing = await this.prisma.department.findUnique({
      where: {
        organizationId_name: {
          organizationId,
          name: dto.name.trim(),
        },
      },
    });
    if (existing) {
      throw new ConflictException('Department name already exists');
    }
    return this.prisma.department.create({
      data: {
        organizationId,
        name: dto.name.trim(),
      },
    });
  }

  async assignDepartmentMember(
    organizationId: string,
    departmentId: string,
    membershipId: string,
  ) {
    const [dept, membership] = await Promise.all([
      this.prisma.department.findFirst({
        where: { id: departmentId, organizationId },
      }),
      this.prisma.membership.findFirst({
        where: { id: membershipId, organizationId },
      }),
    ]);

    if (!dept || !membership) {
      throw new NotFoundException(
        'Department or membership not found in this organization',
      );
    }

    return this.prisma.departmentMember.upsert({
      where: {
        departmentId_membershipId: {
          departmentId: dept.id,
          membershipId: membership.id,
        },
      },
      update: {},
      create: {
        departmentId: dept.id,
        membershipId: membership.id,
      },
    });
  }
}
