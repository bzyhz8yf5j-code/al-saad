import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { AuthenticatedRequest } from '../auth/jwt-auth.guard';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { BlockMemberDto } from './dto/block-member.dto';
import { MemberInteractionsService } from './member-interactions.service';

@UseGuards(JwtAuthGuard)
@Controller('users/me/blocks')
export class UserBlocksController {
  constructor(private readonly interactions: MemberInteractionsService) {}

  @Get()
  list(@Req() request: AuthenticatedRequest) {
    return this.interactions.listBlocked(request.auth.sub);
  }

  @Post(':publicId')
  block(
    @Req() request: AuthenticatedRequest,
    @Param('publicId') publicId: string,
    @Body() dto: BlockMemberDto,
  ) {
    return this.interactions.block(request.auth.sub, publicId, dto);
  }

  @Delete(':publicId')
  unblock(
    @Req() request: AuthenticatedRequest,
    @Param('publicId') publicId: string,
  ) {
    return this.interactions.unblock(request.auth.sub, publicId);
  }
}
