import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer from 'nodemailer';

@Injectable()
export class MailService {
  private readonly transporter: nodemailer.Transporter;
  private readonly fromAddress: string;

  constructor(config: ConfigService) {
    const port = Number(config.getOrThrow<string>('SMTP_PORT'));
    this.fromAddress = config.getOrThrow<string>('SMTP_USER');
    this.transporter = nodemailer.createTransport({
      host: config.getOrThrow<string>('SMTP_HOST'),
      port,
      secure: port === 465,
      auth: {
        user: this.fromAddress,
        pass: config.getOrThrow<string>('SMTP_PASS'),
      },
    });
  }

  async sendWelcomeEmail(to: string, name: string): Promise<void> {
    const safeName = escapeHtml(name);
    await this.transporter.sendMail({
      from: this.fromAddress,
      to,
      subject: 'Welcome to Campus Fair',
      text: `Hello ${name},\n\nWelcome to Campus Fair! We are glad you are here.`,
      html: `<p>Hello ${safeName},</p><p>Welcome to Campus Fair! We are glad you are here.</p>`,
    });
  }
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };
    return entities[character];
  });
}
