import { IsInt, IsString, IsUUID, Max, Min, MinLength } from 'class-validator';

export class PresignUploadDto {
  @IsUUID()
  documentId!: string;

  @IsString()
  @MinLength(1)
  fileName!: string;

  @IsString()
  @MinLength(3)
  mimeType!: string;

  @IsInt()
  @Min(1)
  @Max(25 * 1024 * 1024)
  sizeBytes!: number;
}
