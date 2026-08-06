import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer from 'nodemailer';

@Injectable()
export class EmailService {
  constructor(private readonly config: ConfigService) {}

  async send(to: string, subject: string, text: string): Promise<void> {
    if (this.config.get<boolean>('DELIVERY_TEST_MODE')) return;

    const host = this.config.get<string>('SMTP_HOST');
    if (!host) {
      throw new ServiceUnavailableException('Email delivery is not configured');
    }

    const transport = nodemailer.createTransport({
      host,
      port: this.config.get<number>('SMTP_PORT') ?? 587,
      secure: this.config.get<boolean>('SMTP_SECURE') ?? false,
      auth: {
        user: this.config.getOrThrow<string>('SMTP_USER'),
        pass: this.config.getOrThrow<string>('SMTP_PASSWORD'),
      },
    });

    await transport.sendMail({
      from:
        this.config.get<string>('SMTP_FROM') ??
        'Al-Saad <no-reply@al-saad.local>',
      to,
      subject,
      text,
    });
  }
}
