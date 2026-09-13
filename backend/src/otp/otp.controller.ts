import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { AuthenticatedRequest } from '../auth/jwt-auth.guard';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RequestOtpDto } from './dto/request-otp.dto';
import { RequestPasswordResetDto } from './dto/request-password-reset.dto';
import { RequestPhoneOtpDto } from './dto/request-phone-otp.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { VerifyOtpDto } from './dto/verify-otp.dto';
import { VerifyPhoneOtpDto } from './dto/verify-phone-otp.dto';
import { OtpService } from './otp.service';
import { PasswordRecoveryService } from './password-recovery.service';

@Controller('otp')
export class OtpController {
  constructor(
    private readonly otp: OtpService,
    private readonly recovery: PasswordRecoveryService,
  ) {}

  @Post('request')
  request(@Body() dto: RequestOtpDto) {
    return this.otp.request(dto);
  }

  @HttpCode(HttpStatus.OK)
  @Post('verify')
  verify(@Body() dto: VerifyOtpDto) {
    return this.otp.verify(dto);
  }

  @UseGuards(JwtAuthGuard)
  @Post('phone/request')
  requestPhone(
    @Req() request: AuthenticatedRequest,
    @Body() dto: RequestPhoneOtpDto,
  ) {
    return this.otp.requestPhone(request.auth.sub, dto);
  }

  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @Post('phone/verify')
  verifyPhone(
    @Req() request: AuthenticatedRequest,
    @Body() dto: VerifyPhoneOtpDto,
  ) {
    return this.otp.verifyPhone(request.auth.sub, dto);
  }

  @HttpCode(HttpStatus.OK)
  @Post('password/request')
  requestPasswordReset(@Body() dto: RequestPasswordResetDto) {
    return this.recovery.request(dto);
  }

  @HttpCode(HttpStatus.OK)
  @Post('password/reset')
  resetPassword(@Body() dto: ResetPasswordDto) {
    return this.recovery.reset(dto);
  }
}
