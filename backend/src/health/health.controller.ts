import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import {
  API_VERSION,
  BACKEND_VERSION,
  SERVICE_NAME,
} from '../common/api.constants';
import { PrismaService } from '../prisma/prisma.service';

@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async check() {
    return this.ready();
  }

  @Get('live')
  live() {
    return {
      status: 'ok',
      service: SERVICE_NAME,
      version: BACKEND_VERSION,
      apiVersion: API_VERSION,
      timestamp: new Date().toISOString(),
    };
  }

  @Get('ready')
  async ready() {
    const startedAt = Date.now();

    try {
      await this.prisma.$queryRaw`SELECT 1`;

      return {
        status: 'ok',
        database: 'ok',
        version: BACKEND_VERSION,
        apiVersion: API_VERSION,
        responseTimeMs: Date.now() - startedAt,
        timestamp: new Date().toISOString(),
      };
    } catch {
      throw new ServiceUnavailableException({
        status: 'unavailable',
        database: 'error',
        version: BACKEND_VERSION,
        apiVersion: API_VERSION,
        timestamp: new Date().toISOString(),
      });
    }
  }
}
