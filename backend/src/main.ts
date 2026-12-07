import 'reflect-metadata';
import { HttpAdapterHost, NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { UPLOADS_DIR } from './common/cover-upload';
import { DbErrorFilter } from './common/db-error.filter';
import { assertProductionConfig } from './common/config-guard';
import helmet from 'helmet';
import { apiSecurityHeaders, corsOptions, hardenServer, swaggerEnabled } from './common/security';

async function bootstrap() {
  assertProductionConfig();
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.setGlobalPrefix('api/v1');
  app.set('trust proxy', 1); // nginx orqasida: haqiqiy IP (rate limit uchun)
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
    .setDescription('Onlayn kitob do\'koni: admin kitob qo\'shadi, mijoz ko\'radi va buyurtma beradi')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  if (swaggerEnabled()) {
    SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, config), {
      swaggerOptions: { persistAuthorization: true },
    });
  }

  const port = process.env.PORT || 3000;
  await app.listen(port);
  console.log(`API:     http://localhost:${port}/api/v1`);
  if (swaggerEnabled()) console.log(`Swagger: http://localhost:${port}/api/docs`);
}
bootstrap();
