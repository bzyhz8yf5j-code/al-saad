import { Body, Controller, Post } from '@nestjs/common';
import { RequestOtpDto } from './dto/request-otp.dto';
import { VerifyOtpDto } from './dto/verify-otp.dto';
import { OtpService } from './otp.service';

@Controller('otp')
export class OtpController {
  constructor(private readonly otp: OtpService) {}
  @Post('request') request(@Body() dto: RequestOtpDto) { return this.otp.request(dto); }
  @Post('verify') verify(@Body() dto: VerifyOtpDto) { return this.otp.verify(dto); }
}
