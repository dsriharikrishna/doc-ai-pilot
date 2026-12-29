import { SetMetadata } from '@nestjs/common';
import { OrgRole } from '@prisma/client';

export const ROLES_KEY = 'required_org_roles';
export const RequireRoles = (...roles: OrgRole[]) => SetMetadata(ROLES_KEY, roles);
