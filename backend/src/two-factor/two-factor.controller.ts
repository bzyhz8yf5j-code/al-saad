import { Body, Controller, HttpCode, HttpStatus, Post, Req, UseGuards } from '@nestjs/common';
import type { AuthenticatedRequest } from '../auth/jwt-auth.guard';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { TwoFactorCodeDto } from './dto/two-factor-code.dto';
import { TwoFactorService } from './two-factor.service';

@UseGuards(JwtAuthGuard)
@Controller('auth/2fa')
export class TwoFactorController {
  constructor(private readonly twoFactor: TwoFactorService) {}

  @Post('enroll')
  enroll(@Req() request: AuthenticatedRequest) {
    return this.twoFactor.enroll(request.auth.sub);
  }

  @HttpCode(HttpStatus.OK)
  @Post('enable')
  enable(
    @Req() request: AuthenticatedRequest,
    @Body() dto: TwoFactorCodeDto,
  ) {
    return this.twoFactor.enable(request.auth.sub, dto.code);
  }

  @HttpCode(HttpStatus.OK)
  @Post('disable')
  disable(
    @Req() request: AuthenticatedRequest,
    @Body() dto: TwoFactorCodeDto,
  ) {
    return this.twoFactor.disable(request.auth.sub, dto.code);
  }
}
