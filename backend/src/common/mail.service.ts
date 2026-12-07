import { Injectable, Logger } from '@nestjs/common';
import * as nodemailer from 'nodemailer';

export interface MailMessage { to: string; subject: string; text: string }

/**
 * Xat yuborish. SMTP_URL (masalan smtps://user:pass@smtp.gmail.com) berilsa haqiqiy xat ketadi,
 * aks holda xat matni logga yoziladi (dev/test uchun qulay: havolani logdan olasiz).
 * MAIL_FROM — jo'natuvchi manzili.
 */
@Injectable()
export class MailService {
  private log = new Logger('Mail');

  async send(msg: MailMessage): Promise<void> {
    const url = process.env.SMTP_URL;
    if (!url) {
      this.log.warn(`SMTP_URL yo'q — xat yuborilmadi. Kimga: ${msg.to}\n${msg.subject}\n${msg.text}`);
      return;
    }
    const transport = nodemailer.createTransport(url);
    await transport.sendMail({ from: process.env.MAIL_FROM || 'KitobShop <no-reply@kitobshop.uz>', ...msg });
  }
}
