import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { TenantContext, TenantCtx } from '../../common/auth/auth.decorators';
import { JwtAuthGuard } from '../../common/auth/jwt-auth.guard';
import { TenantGuard } from '../../common/auth/tenant.guard';
import { DocumentService } from './document.service';
import {
  CreateDocumentDto,
  CreateFolderDto,
  ShareDocumentDto,
  UpdateDocumentDto,
  UpdateFolderDto,
} from './dto/document.dto';

@Controller()
@UseGuards(JwtAuthGuard, TenantGuard)
export class DocumentController {
  constructor(private readonly docService: DocumentService) {}

  @Get('folders/tree')
  getTree(@TenantContext() tenant: TenantCtx) {
    return this.docService.getTree(tenant.organizationId);
  }

  @Post('folders')
  createFolder(
    @TenantContext() tenant: TenantCtx,
    @Body() dto: CreateFolderDto,
  ) {
    return this.docService.createFolder(
      tenant.organizationId,
      tenant.role,
      dto,
    );
  }

  @Patch('folders/:id')
  updateFolder(
    @TenantContext() tenant: TenantCtx,
    @Param('id') id: string,
    @Body() dto: UpdateFolderDto,
  ) {
    return this.docService.updateFolder(tenant.organizationId, id, dto);
  }

  @Delete('folders/:id')
  deleteFolder(@TenantContext() tenant: TenantCtx, @Param('id') id: string) {
    return this.docService.deleteFolder(tenant.organizationId, id);
  }

  @Get('docs')
  listDocs(
    @TenantContext() tenant: TenantCtx,
    @Query('filter') filter: 'recent' | 'favorites' | 'templates' | 'trash' = 'recent',
  ) {
    return this.docService.listDocuments(tenant.organizationId, filter);
  }

  @Post('docs')
  createDoc(
    @TenantContext() tenant: TenantCtx,
    @Body() dto: CreateDocumentDto,
  ) {
    return this.docService.createDocument(
      tenant.organizationId,
      tenant.userId,
      tenant.role,
      dto,
    );
  }

  @Get('docs/:id')
  getDoc(@TenantContext() tenant: TenantCtx, @Param('id') id: string) {
    return this.docService.getDocument(
      tenant.organizationId,
      id,
      tenant.userId,
      tenant.role,
    );
  }

  @Patch('docs/:id')
  updateDoc(
    @TenantContext() tenant: TenantCtx,
    @Param('id') id: string,
    @Body() dto: UpdateDocumentDto,
  ) {
    return this.docService.updateDocument(
      tenant.organizationId,
      id,
      tenant.userId,
      tenant.role,
      dto,
    );
  }

  @Delete('docs/:id')
  softDeleteDoc(
    @TenantContext() tenant: TenantCtx,
    @Param('id') id: string,
    @Query('permanent') permanent?: string,
  ) {
    if (permanent === 'true') {
      return this.docService.permanentDelete(
        tenant.organizationId,
        id,
        tenant.userId,
        tenant.role,
      );
    }
    return this.docService.softDeleteDocument(
      tenant.organizationId,
      id,
      tenant.userId,
      tenant.role,
    );
  }

  @Post('docs/:id/restore')
  restoreFromTrash(
    @TenantContext() tenant: TenantCtx,
    @Param('id') id: string,
  ) {
    return this.docService.restoreFromTrash(
      tenant.organizationId,
      id,
      tenant.userId,
      tenant.role,
    );
  }

  @Post('docs/:id/share')
  shareDoc(
    @TenantContext() tenant: TenantCtx,
    @Param('id') id: string,
    @Body() dto: ShareDocumentDto,
  ) {
    return this.docService.shareDocument(
      tenant.organizationId,
      id,
      tenant.userId,
      tenant.role,
      dto,
    );
  }

  @Delete('docs/:id/share/:aclId')
  removeShare(
    @TenantContext() tenant: TenantCtx,
    @Param('id') id: string,
    @Param('aclId') aclId: string,
  ) {
    return this.docService.removeAcl(
      tenant.organizationId,
      id,
      aclId,
      tenant.userId,
      tenant.role,
    );
  }

  @Get('docs/:id/versions')
  listVersions(@TenantContext() tenant: TenantCtx, @Param('id') id: string) {
    return this.docService.listVersions(
      tenant.organizationId,
      id,
      tenant.userId,
      tenant.role,
    );
  }

  @Post('docs/:id/versions')
  createVersion(@TenantContext() tenant: TenantCtx, @Param('id') id: string) {
    return this.docService.createVersionSnapshot(
      tenant.organizationId,
      id,
      tenant.userId,
      tenant.role,
    );
  }

  @Post('docs/:id/versions/:versionId/restore')
  restoreVersion(
    @TenantContext() tenant: TenantCtx,
    @Param('id') id: string,
    @Param('versionId') versionId: string,
  ) {
    return this.docService.restoreVersion(
      tenant.organizationId,
      id,
      versionId,
      tenant.userId,
      tenant.role,
    );
  }

  @Get('docs/:id/activities')
  listActivities(@TenantContext() tenant: TenantCtx, @Param('id') id: string) {
    return this.docService.listActivities(
      tenant.organizationId,
      id,
      tenant.userId,
      tenant.role,
    );
  }
}
