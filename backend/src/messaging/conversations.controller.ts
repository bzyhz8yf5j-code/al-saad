import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { AuthenticatedRequest } from '../auth/jwt-auth.guard';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ConversationsService } from './conversations.service';
import { MessagingPageQueryDto } from './dto/messaging-page-query.dto';
import { SendDirectMessageDto } from './dto/send-direct-message.dto';

@UseGuards(JwtAuthGuard)
@Controller('conversations')
export class ConversationsController {
  constructor(private readonly conversations: ConversationsService) {}

  @Post('direct/:publicId')
  openDirect(
    @Req() request: AuthenticatedRequest,
    @Param('publicId') publicId: string,
  ) {
    return this.conversations.openDirectConversation(request.auth.sub, publicId);
  }

  @Get()
  list(
    @Req() request: AuthenticatedRequest,
    @Query() query: MessagingPageQueryDto,
  ) {
    return this.conversations.listConversations(request.auth.sub, query);
  }

  @Get(':conversationPublicId/messages')
  messages(
    @Req() request: AuthenticatedRequest,
    @Param('conversationPublicId') conversationPublicId: string,
    @Query() query: MessagingPageQueryDto,
  ) {
    return this.conversations.listMessages(
      request.auth.sub,
      conversationPublicId,
      query,
    );
  }

  @Post(':conversationPublicId/messages')
  send(
    @Req() request: AuthenticatedRequest,
    @Param('conversationPublicId') conversationPublicId: string,
    @Body() dto: SendDirectMessageDto,
  ) {
    return this.conversations.sendMessage(
      request.auth.sub,
      conversationPublicId,
      dto,
    );
  }

  @Patch(':conversationPublicId/read')
  markRead(
    @Req() request: AuthenticatedRequest,
    @Param('conversationPublicId') conversationPublicId: string,
  ) {
    return this.conversations.markRead(request.auth.sub, conversationPublicId);
  }

  @Delete(':conversationPublicId/messages/:messagePublicId')
  deleteMessage(
    @Req() request: AuthenticatedRequest,
    @Param('conversationPublicId') conversationPublicId: string,
    @Param('messagePublicId') messagePublicId: string,
  ) {
    return this.conversations.deleteOwnMessage(
      request.auth.sub,
      conversationPublicId,
      messagePublicId,
    );
  }
}
