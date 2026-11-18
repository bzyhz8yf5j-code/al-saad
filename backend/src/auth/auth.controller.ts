import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  ServiceUnavailableException,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';
import { UsersService } from '../users/users.service';
import { AuthService } from './auth.service';
import { CompleteTwoFactorLoginDto } from './dto/complete-two-factor-login.dto';
import type { AuthenticatedRequest } from './jwt-auth.guard';
import { JwtAuthGuard } from './jwt-auth.guard';
import { LoginDto } from './dto/login.dto';
import { RefreshDto } from './dto/refresh.dto';
import { RegisterDto } from './dto/register.dto';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly users: UsersService,
    private readonly config: ConfigService,
  ) {}

  @Post('register')
  register(@Body() dto: RegisterDto) {
    const production = this.config.get<string>('DEPLOYMENT_ENV') === 'production';
    if (production) {
      const emailConfigured = ['SMTP_HOST', 'SMTP_USER', 'SMTP_PASSWORD']
        .every((key) => Boolean(this.config.get<string>(key)?.trim()));
      const smsConfigured = Boolean(this.config.get<string>('SMS_WEBHOOK_URL')?.trim());

      // Do not require a paid SMS provider when the member supplies a usable
      // email recovery channel. A second contact must not bypass this gate.
      const hasContact = Boolean(dto.email || dto.phone);
      const canRecover = Boolean(
        (dto.email && emailConfigured) || (dto.phone && smsConfigured),
      );
      if (hasContact && !canRecover) {
        throw new ServiceUnavailableException(
          dto.phone && !dto.email
            ? 'Phone registration is temporarily unavailable; use email'
            : 'Email registration is temporarily unavailable; try again later',
        );
      }
    }
    return this.auth.register(dto);
  }

  @HttpCode(HttpStatus.OK)
  @Post('login')
  login(@Body() dto: LoginDto, @Req() request: Request) {
    return this.auth.login(dto, this.loginContext(request));
  }

  @HttpCode(HttpStatus.OK)
  @Post('2fa/login/verify')
  completeTwoFactorLogin(
    @Body() dto: CompleteTwoFactorLoginDto,
    @Req() request: Request,
  ) {
    return this.auth.completeTwoFactorLogin(dto, this.loginContext(request));
  }

  @HttpCode(HttpStatus.OK)
  @Post('refresh')
  refresh(@Body() dto: RefreshDto) {
    return this.auth.refresh(dto.refreshToken);
  }

  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @Post('logout')
  async logout(@Req() request: AuthenticatedRequest): Promise<void> {
    await this.auth.logout(request.auth.sub, request.auth.sid);
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  me(@Req() request: AuthenticatedRequest) {
    return this.users.findPublicById(request.auth.sub);
  }

  private loginContext(request: Request) {
    return {
      ipAddress: request.ip ?? request.socket.remoteAddress,
      userAgent: request.headers['user-agent'],
    };
  }
}
