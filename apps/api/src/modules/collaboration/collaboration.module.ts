import { Module } from '@nestjs/common';
import { DocumentModule } from '../document/document.module';
import { CollaborationGateway } from './collaboration.gateway';
import { YjsRoomService } from './yjs-room.service';

@Module({
  imports: [DocumentModule],
  providers: [CollaborationGateway, YjsRoomService],
  exports: [YjsRoomService],
})
export class CollaborationModule {}
