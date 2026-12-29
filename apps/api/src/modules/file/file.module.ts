import { Module } from '@nestjs/common';
import { DocumentModule } from '../document/document.module';
import { FileController } from './file.controller';
import { FileService } from './file.service';

@Module({
  imports: [DocumentModule],
  controllers: [FileController],
  providers: [FileService],
  exports: [FileService],
})
export class FileModule {}
