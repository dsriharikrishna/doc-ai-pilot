import { Module } from '@nestjs/common';
import { DocumentPermissionService } from './document-permission.service';
import { DocumentController } from './document.controller';
import { DocumentService } from './document.service';

@Module({
  controllers: [DocumentController],
  providers: [DocumentService, DocumentPermissionService],
  exports: [DocumentService, DocumentPermissionService],
})
export class DocumentModule {}
