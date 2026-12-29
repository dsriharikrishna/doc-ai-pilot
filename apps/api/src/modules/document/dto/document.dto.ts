import { DocPermission } from '@prisma/client';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Min,
  MinLength,
} from 'class-validator';

export class CreateFolderDto {
  @IsString()
  @MinLength(1)
  name!: string;

  @IsUUID()
  @IsOptional()
  parentId?: string;
}

export class UpdateFolderDto {
  @IsString()
  @MinLength(1)
  @IsOptional()
  name?: string;

  @IsUUID()
  @IsOptional()
  parentId?: string | null;
}

export class CreateDocumentDto {
  @IsString()
  @MinLength(1)
  title!: string;

  @IsUUID()
  @IsOptional()
  folderId?: string;

  @IsUUID()
  @IsOptional()
  templateId?: string;

  @IsBoolean()
  @IsOptional()
  isTemplate?: boolean;

  @IsObject()
  @IsOptional()
  contentJson?: Record<string, unknown>;
}

export class UpdateDocumentDto {
  @IsString()
  @MinLength(1)
  @IsOptional()
  title?: string;

  @IsString()
  @IsOptional()
  icon?: string;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  tags?: string[];

  @IsUUID()
  @IsOptional()
  folderId?: string | null;

  @IsBoolean()
  @IsOptional()
  isFavorite?: boolean;

  @IsObject()
  @IsOptional()
  contentJson?: Record<string, unknown>;

  @IsInt()
  @Min(1)
  @IsOptional()
  expectedVersion?: number;
}

export class ShareDocumentDto {
  @IsUUID()
  @IsOptional()
  userId?: string;

  @IsUUID()
  @IsOptional()
  departmentId?: string;

  @IsEnum(DocPermission)
  permission!: DocPermission;
}
