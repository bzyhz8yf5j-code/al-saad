import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { RequestOtpDto } from './dto/request-otp.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { VerifyOtpDto } from './dto/verify-otp.dto';
import { OtpService } from './otp.service';

@Controller('otp')
export class OtpController {
  constructor(private readonly otp: OtpService) {}

  @Post('request')
  request(@Body() dto: RequestOtpDto) {
    return this.otp.request(dto);
  }

  @HttpCode(HttpStatus.OK)
  @Post('verify')
  verify(@Body() dto: VerifyOtpDto) {
    return this.otp.verify(dto);
  }

  @HttpCode(HttpStatus.OK)
  @Post('password/reset')
  resetPassword(@Body() dto: ResetPasswordDto) {
    return this.otp.resetPassword(dto);
  }
}
