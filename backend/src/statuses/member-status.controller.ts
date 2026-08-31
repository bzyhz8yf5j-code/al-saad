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
import { CreateMemberStatusDto } from './dto/create-member-status.dto';
import { MemberStatusService } from './member-status.service';

@UseGuards(JwtAuthGuard)
@Controller('statuses')
export class MemberStatusController {
  constructor(private readonly statuses: MemberStatusService) {}

  @Post()
  create(
    @Req() request: AuthenticatedRequest,
    @Body() dto: CreateMemberStatusDto,
  ) {
    return this.statuses.create(request.auth.sub, dto);
  }

  @Get('feed')
  feed(@Req() request: AuthenticatedRequest) {
    return this.statuses.feed(request.auth.sub);
  }

  @Get('me')
  mine(@Req() request: AuthenticatedRequest) {
    return this.statuses.mine(request.auth.sub);
  }

  @Delete(':publicId')
  remove(
    @Req() request: AuthenticatedRequest,
    @Param('publicId') publicId: string,
  ) {
    return this.statuses.remove(request.auth.sub, publicId);
  }
}
