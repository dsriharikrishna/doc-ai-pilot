import { IsOptional, IsString, IsUUID, MinLength } from 'class-validator';

export class CreateCommentDto {
  @IsString()
  @MinLength(1)
  body!: string;

  @IsUUID()
  @IsOptional()
  parentId?: string;

  @IsString()
  @IsOptional()
  anchorText?: string;
}

export class UpdateCommentDto {
  @IsString()
  @MinLength(1)
  body!: string;
}
