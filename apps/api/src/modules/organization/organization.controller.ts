import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { OrgRole } from '@prisma/client';
import {
  AuthUser,
  CurrentUser,
  TenantContext,
  TenantCtx,
} from '../../common/auth/auth.decorators';
import { JwtAuthGuard } from '../../common/auth/jwt-auth.guard';
import { RequireRoles } from '../../common/auth/roles.decorator';
import { RolesGuard } from '../../common/auth/roles.guard';
import { TenantGuard } from '../../common/auth/tenant.guard';
import {
  AssignDepartmentMemberDto,
  CreateDepartmentDto,
  CreateOrgDto,
  InviteMemberDto,
  UpdateMemberRoleDto,
  UpdateOrgDto,
} from './dto/organization.dto';
import { OrganizationService } from './organization.service';

@Controller()
@UseGuards(JwtAuthGuard)
export class OrganizationController {
  constructor(private readonly orgService: OrganizationService) {}

  @Post('orgs')
  createOrg(@CurrentUser() user: AuthUser, @Body() dto: CreateOrgDto) {
    return this.orgService.createOrg(user.userId, dto);
  }

  @Get('orgs')
  listOrgs(@CurrentUser() user: AuthUser) {
    return this.orgService.listUserOrgs(user.userId);
  }

  @Post('invitations/:token/accept')
  acceptInvite(@CurrentUser() user: AuthUser, @Param('token') token: string) {
    return this.orgService.acceptInvitation(user.userId, user.email, token);
  }

  @Get('orgs/current')
  @UseGuards(TenantGuard)
  getCurrent(@TenantContext() tenant: TenantCtx) {
    return this.orgService.getCurrentOrg(tenant.organizationId);
  }

  @Patch('orgs/current')
  @UseGuards(TenantGuard, RolesGuard)
  @RequireRoles(OrgRole.OWNER, OrgRole.ADMIN)
  updateCurrent(
    @TenantContext() tenant: TenantCtx,
    @Body() dto: UpdateOrgDto,
  ) {
    return this.orgService.updateCurrentOrg(tenant.organizationId, dto);
  }

  @Get('orgs/members')
  @UseGuards(TenantGuard)
  listMembers(@TenantContext() tenant: TenantCtx) {
    return this.orgService.listMembers(tenant.organizationId);
  }

  @Patch('orgs/members/:id/role')
  @UseGuards(TenantGuard, RolesGuard)
  @RequireRoles(OrgRole.OWNER, OrgRole.ADMIN)
  updateMemberRole(
    @TenantContext() tenant: TenantCtx,
    @Param('id') id: string,
    @Body() dto: UpdateMemberRoleDto,
  ) {
    return this.orgService.updateMemberRole(tenant.organizationId, id, dto);
  }

  @Get('orgs/invitations')
  @UseGuards(TenantGuard, RolesGuard)
  @RequireRoles(OrgRole.OWNER, OrgRole.ADMIN)
  listInvitations(@TenantContext() tenant: TenantCtx) {
    return this.orgService.listInvitations(tenant.organizationId);
  }

  @Post('orgs/invitations')
  @UseGuards(TenantGuard, RolesGuard)
  @RequireRoles(OrgRole.OWNER, OrgRole.ADMIN)
  inviteMember(
    @TenantContext() tenant: TenantCtx,
    @Body() dto: InviteMemberDto,
  ) {
    return this.orgService.createInvitation(
      tenant.organizationId,
      tenant.userId,
      dto,
    );
  }

  @Get('orgs/departments')
  @UseGuards(TenantGuard)
  listDepartments(@TenantContext() tenant: TenantCtx) {
    return this.orgService.listDepartments(tenant.organizationId);
  }

  @Post('orgs/departments')
  @UseGuards(TenantGuard, RolesGuard)
  @RequireRoles(OrgRole.OWNER, OrgRole.ADMIN, OrgRole.DEPT_LEAD)
  createDepartment(
    @TenantContext() tenant: TenantCtx,
    @Body() dto: CreateDepartmentDto,
  ) {
    return this.orgService.createDepartment(tenant.organizationId, dto);
  }

  @Post('orgs/departments/:id/members')
  @UseGuards(TenantGuard, RolesGuard)
  @RequireRoles(OrgRole.OWNER, OrgRole.ADMIN, OrgRole.DEPT_LEAD)
  assignDepartmentMember(
    @TenantContext() tenant: TenantCtx,
    @Param('id') departmentId: string,
    @Body() dto: AssignDepartmentMemberDto,
  ) {
    return this.orgService.assignDepartmentMember(
      tenant.organizationId,
      departmentId,
      dto.membershipId,
    );
  }
}
