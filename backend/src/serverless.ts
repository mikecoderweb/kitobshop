import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { assertProductionConfig } from './common/config-guard';
import { configureApp } from './app-setup';

/**
 * Vercel (serverless) kirish nuqtasi. Ilova bitta marta ko'tariladi va keyingi so'rovlarda qayta ishlatiladi
 * (sovuq start ~1-3 soniya). Port ochilmaydi: so'rov to'g'ridan-to'g'ri Express'ga beriladi.
 */
let ready: Promise<(req: any, res: any) => void> | null = null;

function boot() {
  return (async () => {
    assertProductionConfig();
    const app = await NestFactory.create<NestExpressApplication>(AppModule, { logger: ['error', 'warn'] });
    configureApp(app);
    await app.init();
    return app.getHttpAdapter().getInstance();
  })();
}

export default async function handler(req: any, res: any) {
  try {
    ready ??= boot();
    return (await ready)(req, res);
  } catch (e: any) {
    ready = null; // keyingi so'rovda qayta urinadi
    console.error('Ishga tushirish xatosi:', e?.message ?? e);
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ statusCode: 503, message: 'Xizmat vaqtincha ishlamayapti, birozdan so\'ng urinib ko\'ring' }));
  }
}
