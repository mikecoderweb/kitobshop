import { Module } from '@nestjs/common';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { HealthController } from './health/health.controller';
import { AuthModule } from './auth/auth.module';
import { CategoryModule } from './category/category.module';
import { BookModule } from './book/book.module';
import { OrderModule } from './order/order.module';
import { SeedModule } from './seed/seed.module';
import { ProfileModule } from './profile/profile.module';
import { WishlistModule } from './wishlist/wishlist.module';
import { NotificationModule } from './notification/notification.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { RentalModule } from './rental/rental.module';
import { ReviewModule } from './review/review.module';
import { UserAdminModule } from './user-admin/user-admin.module';
import { AnalyticsModule } from './analytics/analytics.module';
import { ReadingModule } from './reading/reading.module';
import { User } from './auth/user.entity';
import { RolesGuard } from './common/roles.guard';
import { ResponseInterceptor } from './common/response.interceptor';

@Module({
  imports: [
    // Umumiy chegara: IP boshiga daqiqasiga 300 so'rov (login/register/forgot uchun alohida qattiqroq)
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: Number(process.env.RATE_LIMIT) || 300 }]),
    TypeOrmModule.forRoot({
      type: 'postgres',
      // Bulutli baza (Neon va h.k.): DATABASE_URL berilsa shu ishlatiladi, aks holda DB_* qiymatlari
      ...(process.env.DATABASE_URL
        ? { url: process.env.DATABASE_URL }
        : {
            host: process.env.DB_HOST || 'localhost',
            port: +(process.env.DB_PORT || 5432),
            username: process.env.DB_USER || 'kitob',
            password: process.env.DB_PASSWORD || 'kitob123',
            database: process.env.DB_NAME || 'kitobshop',
          }),
      // Bulutli baza SSL talab qiladi: DB_SSL=true yoki URL'da sslmode=require
      ssl: process.env.DB_SSL === 'true' || /sslmode=require/.test(process.env.DATABASE_URL ?? '') ? { rejectUnauthorized: true } : false,
      autoLoadEntities: true,
      // Serverless: har funksiya nusxasi kichik pool ochadi (Neon ulanishlari tugab qolmasin)
      ...(process.env.DB_POOL_MAX ? { extra: { max: +process.env.DB_POOL_MAX } } : {}),
      // Sxema avtomatik sinxronlanadi (eski bazada ham ishlaydi). Qat'iy migration kerak bo'lsa:
      // DB_SYNCHRONIZE=false va RUN_MIGRATIONS=true qo'ying.
      synchronize: process.env.DB_SYNCHRONIZE !== 'false',
      migrations: [__dirname + '/database/migrations/*.{ts,js}'],
      migrationsRun: process.env.RUN_MIGRATIONS === 'true',
      // Baza endi ko'tarilayotgan bo'lsa (docker), ulanishni qayta urinadi
      retryAttempts: 15,
      retryDelay: 3000,
      // Faqat ulanish xatosida qayta urinadi; sxema xatosida darrov to'xtaydi (45 soniya kutdirmaydi)
      toRetry: (err: any) => ['ECONNREFUSED', 'ENOTFOUND', '57P03', '57P01'].includes(err?.code),
    }),
    TypeOrmModule.forFeature([User]), // RolesGuard: bloklangan/rol o'zgargan foydalanuvchini aniqlash uchun
    AuthModule,
    CategoryModule,
    BookModule,
    OrderModule,
    SeedModule,
    ProfileModule,
    WishlistModule,
    NotificationModule,
    DashboardModule,
    RentalModule,
    ReviewModule,
    UserAdminModule,
    AnalyticsModule,
    ReadingModule,
  ],
  controllers: [HealthController],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_INTERCEPTOR, useClass: ResponseInterceptor },
  ],
})
export class AppModule {}
