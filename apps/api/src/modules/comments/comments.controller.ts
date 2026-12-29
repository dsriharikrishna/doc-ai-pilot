import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { TenantContext, TenantCtx } from '../../common/auth/auth.decorators';
import { JwtAuthGuard } from '../../common/auth/jwt-auth.guard';
import { TenantGuard } from '../../common/auth/tenant.guard';
import { CommentsService } from './comments.service';
import { CreateCommentDto, UpdateCommentDto } from './dto/comment.dto';

@Controller()
@UseGuards(JwtAuthGuard, TenantGuard)
export class CommentsController {
  constructor(private readonly commentsService: CommentsService) {}

  @Get('docs/:docId/comments')
  list(@TenantContext() tenant: TenantCtx, @Param('docId') docId: string) {
    return this.commentsService.listComments(
      tenant.organizationId,
      docId,
      tenant.userId,
      tenant.role,
    );
  }

  @Post('docs/:docId/comments')
  create(
    @TenantContext() tenant: TenantCtx,
    @Param('docId') docId: string,
    @Body() dto: CreateCommentDto,
  ) {
    return this.commentsService.createComment(
      tenant.organizationId,
      docId,
      tenant.userId,
      tenant.role,
      dto,
    );
  }

  @Patch('comments/:id')
  update(
    @TenantContext() tenant: TenantCtx,
    @Param('id') id: string,
    @Body() dto: UpdateCommentDto,
  ) {
    return this.commentsService.updateComment(
      tenant.organizationId,
      id,
      tenant.userId,
      dto,
    );
  }

  @Delete('comments/:id')
  remove(@TenantContext() tenant: TenantCtx, @Param('id') id: string) {
    return this.commentsService.deleteComment(
      tenant.organizationId,
      id,
      tenant.userId,
      tenant.role,
    );
  }

  @Patch('comments/:id/resolve')
  resolve(
    @TenantContext() tenant: TenantCtx,
    @Param('id') id: string,
    @Body() body: { isResolved?: boolean },
  ) {
    return this.commentsService.setResolved(
      tenant.organizationId,
      id,
      tenant.userId,
      tenant.role,
      body.isResolved ?? true,
    );
  }
}
