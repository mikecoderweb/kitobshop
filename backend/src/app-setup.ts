import { HttpAdapterHost } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { UPLOADS_DIR } from './common/cover-upload';
import { DbErrorFilter } from './common/db-error.filter';
import helmet from 'helmet';
import { apiSecurityHeaders, corsOptions, hardenServer, swaggerEnabled } from './common/security';

/** Ilovaning umumiy sozlamalari: oddiy server (main.ts) ham, Vercel funksiyasi (serverless.ts) ham shuni ishlatadi. */
export function configureApp(app: NestExpressApplication) {
  app.setGlobalPrefix('api/v1');
  app.set('trust proxy', 1); // nginx/Vercel orqasida: haqiqiy IP (rate limit uchun)
  // CSP o'chiq: bu faqat API (Swagger inline skript ishlatadi); rasmlar boshqa originlarga ochiq
  app.use(helmet({ contentSecurityPolicy: false, crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(apiSecurityHeaders);
  app.enableCors(corsOptions());
  hardenServer(app);
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.useGlobalFilters(new DbErrorFilter(app.get(HttpAdapterHost).httpAdapter));
  app.useStaticAssets(UPLOADS_DIR, { prefix: '/uploads' }); // muqova rasmlari: /uploads/covers/...

  const config = new DocumentBuilder()
    .setTitle('KitobShop API')
    .setDescription('Onlayn kitob do\'koni: admin kitob qo\'shadi, akkaunt ochgan foydalanuvchi o\'qiydi')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  if (swaggerEnabled()) {
    SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, config), {
      swaggerOptions: { persistAuthorization: true },
    });
  }
}
