import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard, type AuthenticatedRequest } from './jwt-auth.guard';

export interface OptionalAuthenticatedRequest extends Request {
  auth?: AuthenticatedRequest['auth'];
}

@Injectable()
export class OptionalJwtAuthGuard implements CanActivate {
  constructor(private readonly requiredGuard: JwtAuthGuard) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context
      .switchToHttp()
      .getRequest<OptionalAuthenticatedRequest>();
    const authorization = request.headers.authorization;

    if (!authorization) return true;

    return this.requiredGuard.canActivate(context);
  }
}
