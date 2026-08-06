import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class SmsService {
  constructor(private readonly config: ConfigService) {}

  async send(to: string, message: string): Promise<void> {
    if (this.config.get<boolean>('DELIVERY_TEST_MODE')) return;

    const webhookUrl = this.config.get<string>('SMS_WEBHOOK_URL');
    if (!webhookUrl) {
      throw new ServiceUnavailableException('SMS delivery is not configured');
    }

    const token = this.config.get<string>('SMS_WEBHOOK_TOKEN');
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        ...(token ? { authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ to, message, sender: 'Al-Saad' }),
    });

    if (!response.ok) {
      throw new ServiceUnavailableException('SMS provider rejected the message');
    }
  }
}
