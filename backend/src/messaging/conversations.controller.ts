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
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import type { AuthenticatedRequest } from '../auth/jwt-auth.guard';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { InteractionRateLimitService } from '../moderation/interaction-rate-limit.service';
import { ConversationsService } from './conversations.service';
import { MessagingPageQueryDto } from './dto/messaging-page-query.dto';
import { SendDirectMessageDto } from './dto/send-direct-message.dto';

@UseGuards(JwtAuthGuard)
@Controller('conversations')
export class ConversationsController {
  constructor(
    private readonly conversations: ConversationsService,
    private readonly rateLimits: InteractionRateLimitService,
  ) {}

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

  @Patch('presence/heartbeat')
  heartbeat(@Req() request: AuthenticatedRequest) {
    return this.conversations.heartbeat(request.auth.sub);
  }

  @Get(':conversationPublicId/presence')
  presence(
    @Req() request: AuthenticatedRequest,
    @Param('conversationPublicId') conversationPublicId: string,
  ) {
    return this.conversations.conversationPresence(
      request.auth.sub,
      conversationPublicId,
    );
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
  async send(
    @Req() request: AuthenticatedRequest,
    @Param('conversationPublicId') conversationPublicId: string,
    @Body() dto: SendDirectMessageDto,
  ) {
    await this.rateLimits.assertDirectMessageAllowed(request.auth.sub);
    return this.conversations.sendMessage(
      request.auth.sub,
      conversationPublicId,
      dto,
    );
  }

  @Post(':conversationPublicId/voice')
  @UseInterceptors(
    FileInterceptor('audio', { limits: { fileSize: 10 * 1024 * 1024 } }),
  )
  async sendVoice(
    @Req() request: AuthenticatedRequest,
    @Param('conversationPublicId') conversationPublicId: string,
    @UploadedFile() audio: Express.Multer.File,
    @Body('durationMs') durationMs?: string,
  ) {
    await this.rateLimits.assertDirectMessageAllowed(request.auth.sub);
    const parsedDuration = durationMs === undefined ? undefined : Number(durationMs);
    return this.conversations.sendVoiceMessage(
      request.auth.sub,
      conversationPublicId,
      audio,
      Number.isFinite(parsedDuration) ? parsedDuration : undefined,
    );
  }

  @Get(':conversationPublicId/messages/:messagePublicId/audio')
  async voiceAudio(
    @Req() request: AuthenticatedRequest,
    @Param('conversationPublicId') conversationPublicId: string,
    @Param('messagePublicId') messagePublicId: string,
    @Res() response: Response,
  ) {
    const { file, buffer } = await this.conversations.readVoiceMessage(
      request.auth.sub,
      conversationPublicId,
      messagePublicId,
    );
    response.setHeader('Content-Type', file.mimeType);
    response.setHeader('Content-Length', buffer.length);
    response.setHeader('Cache-Control', 'private, no-store');
    response.setHeader(
      'Content-Disposition',
      `inline; filename*=UTF-8''${encodeURIComponent(file.originalName)}`,
    );
    response.send(buffer);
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
