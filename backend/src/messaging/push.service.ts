import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface PushMessage {
  token: string;
  title: string;
  body: string;
  actionUrl?: string;
  data?: Record<string, unknown>;
}

@Injectable()
export class PushService {
  constructor(private readonly config: ConfigService) {}

  async send(message: PushMessage): Promise<void> {
    if (this.config.get<boolean>('DELIVERY_TEST_MODE')) return;

    const webhookUrl = this.config.get<string>('PUSH_WEBHOOK_URL');
    if (!webhookUrl) {
      throw new ServiceUnavailableException('Push delivery is not configured');
    }

    const token = this.config.get<string>('PUSH_WEBHOOK_TOKEN');
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        ...(token ? { authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        token: message.token,
        notification: {
          title: message.title,
          body: message.body,
        },
        actionUrl: message.actionUrl,
        data: message.data,
      }),
    });

    if (!response.ok) {
      throw new ServiceUnavailableException('Push provider rejected the message');
    }
  }
}
