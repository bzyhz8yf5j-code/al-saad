import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  API_VERSION,
  BACKEND_VERSION,
  SERVICE_DISPLAY_NAME,
} from '../common/api.constants';

@Injectable()
export class SystemService {
  constructor(private readonly config: ConfigService) {}

  getInfo() {
    return {
      service: SERVICE_DISPLAY_NAME,
      version: BACKEND_VERSION,
      apiVersion: API_VERSION,
      environment: this.config.get<string>('NODE_ENV') ?? 'development',
      language: 'ar',
      timezone: 'Asia/Baghdad',
      status: 'active-development',
      modules: [
        'authentication',
        'users',
        'roles-and-permissions',
        'administration',
        'audit',
        'media',
        'notifications',
        'otp',
        'sessions-and-devices',
        'quran',
        'memorization',
        'saad-card',
      ],
      timestamp: new Date().toISOString(),
    };
  }
}
