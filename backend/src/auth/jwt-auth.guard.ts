import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';
import { createHash } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';
import type { JwtPayload } from './auth.types';

export interface AuthenticatedRequest extends Request {
  auth: JwtPayload;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const authorization = request.headers.authorization;
    const token = authorization?.startsWith('Bearer ')
      ? authorization.slice(7)
      : undefined;
    if (!token) throw new UnauthorizedException('Missing access token');

    try {
      const payload = await this.jwt.verifyAsync<JwtPayload>(token, {
        secret: this.config.getOrThrow<string>('JWT_ACCESS_SECRET'),
      });
      if (payload.typ !== 'access') {
        throw new UnauthorizedException('Invalid token type');
      }

      const session = await this.prisma.userSession.findUnique({
        where: { id: payload.sid },
        select: {
          userId: true,
          status: true,
          accessTokenHash: true,
          expiresAt: true,
          user: {
            select: {
              status: true,
              deletedAt: true,
            },
          },
        },
      });

      const tokenHash = createHash('sha256').update(token).digest('hex');
      if (
        !session ||
        session.userId !== payload.sub ||
        session.status !== 'ACTIVE' ||
        session.accessTokenHash !== tokenHash ||
        session.expiresAt <= new Date() ||
        session.user.status !== 'ACTIVE' ||
        session.user.deletedAt !== null
      ) {
        throw new UnauthorizedException('Session is no longer active');
      }

      request.auth = payload;
      return true;
    } catch {
      throw new UnauthorizedException('Invalid or expired access token');
    }
  }
}
