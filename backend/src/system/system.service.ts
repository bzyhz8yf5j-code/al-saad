import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class SystemService {
  constructor(private readonly config: ConfigService) {}

  getInfo() {
    return {
      service: 'Al-Saad Backend API',
      version: '1.0.0',
      apiVersion: 'v1',
      environment: this.config.get<string>('NODE_ENV') ?? 'development',
      language: 'ar',
      timezone: 'Asia/Baghdad',
      status: 'stable',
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
