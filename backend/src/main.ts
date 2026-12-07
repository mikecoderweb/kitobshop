import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { assertProductionConfig } from './common/config-guard';
import { configureApp } from './app-setup';
import { swaggerEnabled } from './common/security';

async function bootstrap() {
  assertProductionConfig();
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  configureApp(app);
  const port = process.env.PORT || 3000;
  await app.listen(port);
  console.log(`API:     http://localhost:${port}/api/v1`);
  if (swaggerEnabled()) console.log(`Swagger: http://localhost:${port}/api/docs`);
}
bootstrap();
