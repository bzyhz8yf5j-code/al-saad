import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import type { AuthenticatedRequest } from '../auth/jwt-auth.guard';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { SaadCardService } from './saad-card.service';

@UseGuards(JwtAuthGuard)
@Controller('saad-card')
export class SaadCardController {
  constructor(private readonly cards: SaadCardService) {}

  @Get('me')
  getMyCard(@Req() request: AuthenticatedRequest) {
    return this.cards.getMyCard(request.auth.sub);
  }

  @Get('me/summary')
  getMySummary(@Req() request: AuthenticatedRequest) {
    return this.cards.getSummary(request.auth.sub);
  }
}
