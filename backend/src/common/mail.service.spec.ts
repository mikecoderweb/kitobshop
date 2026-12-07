import { Logger } from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import { MailService } from './mail.service';

jest.mock('nodemailer');

describe('MailService', () => {
  const env = { ...process.env };
  afterEach(() => { process.env = { ...env }; jest.clearAllMocks(); });

  it('SMTP_URL yo\'q: xat yuborilmaydi, xato ham bermaydi', async () => {
    delete process.env.SMTP_URL;
    const warn = jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    await expect(new MailService().send({ to: 'a@x.uz', subject: 's', text: 't' })).resolves.toBeUndefined();
    expect(nodemailer.createTransport).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  it('SMTP_URL bor: nodemailer orqali yuboriladi', async () => {
    process.env.SMTP_URL = 'smtp://u:p@h';
    process.env.MAIL_FROM = 'Do\'kon <d@x.uz>';
    const sendMail = jest.fn().mockResolvedValue({});
    (nodemailer.createTransport as jest.Mock).mockReturnValue({ sendMail });
    await new MailService().send({ to: 'a@x.uz', subject: 's', text: 't' });
    expect(nodemailer.createTransport).toHaveBeenCalledWith('smtp://u:p@h');
    expect(sendMail).toHaveBeenCalledWith({ from: "Do'kon <d@x.uz>", to: 'a@x.uz', subject: 's', text: 't' });
  });
});
