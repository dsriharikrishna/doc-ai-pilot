import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { TenantContext, TenantCtx } from '../../common/auth/auth.decorators';
import { JwtAuthGuard } from '../../common/auth/jwt-auth.guard';
import { TenantGuard } from '../../common/auth/tenant.guard';
import { PresignUploadDto } from './dto/file.dto';
import { FileService } from './file.service';

@Controller()
@UseGuards(JwtAuthGuard, TenantGuard)
export class FileController {
  constructor(private readonly fileService: FileService) {}

  @Post('files/presign-upload')
  presignUpload(
    @TenantContext() tenant: TenantCtx,
    @Body() dto: PresignUploadDto,
  ) {
    return this.fileService.presignUpload(
      tenant.organizationId,
      tenant.userId,
      tenant.role,
      dto,
    );
  }

  @Post('files/:id/confirm')
  confirmUpload(
    @TenantContext() tenant: TenantCtx,
    @Param('id') id: string,
  ) {
    return this.fileService.confirmUpload(
      tenant.organizationId,
      id,
      tenant.userId,
      tenant.role,
    );
  }

  @Get('docs/:docId/files')
  listDocFiles(
    @TenantContext() tenant: TenantCtx,
    @Param('docId') docId: string,
  ) {
    return this.fileService.listDocumentFiles(
      tenant.organizationId,
      docId,
      tenant.userId,
      tenant.role,
    );
  }

  @Get('files/:id/download-url')
  getDownloadUrl(
    @TenantContext() tenant: TenantCtx,
    @Param('id') id: string,
  ) {
    return this.fileService.getDownloadUrl(
      tenant.organizationId,
      id,
      tenant.userId,
      tenant.role,
    );
  }
}
