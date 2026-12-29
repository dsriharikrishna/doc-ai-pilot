import { OrgRole } from '@prisma/client';
import {
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MinLength,
} from 'class-validator';

export class CreateOrgDto {
  @IsString()
  @MinLength(2)
  name!: string;

  @IsString()
  @Matches(/^[a-z0-9-]+$/, {
    message: 'slug must contain only lowercase letters, numbers, and hyphens',
  })
  @MinLength(2)
  slug!: string;
}

export class UpdateOrgDto {
  @IsString()
  @MinLength(2)
  @IsOptional()
  name?: string;
}

export class InviteMemberDto {
  @IsEmail()
  email!: string;

  @IsEnum(OrgRole)
  role!: OrgRole;
}

export class UpdateMemberRoleDto {
  @IsEnum(OrgRole)
  role!: OrgRole;
}

export class CreateDepartmentDto {
  @IsString()
  @MinLength(2)
  name!: string;
}

export class AssignDepartmentMemberDto {
  @IsUUID()
  membershipId!: string;
}
