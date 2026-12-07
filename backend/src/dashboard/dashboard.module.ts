import { Module } from '@nestjs/common';
import { NotificationModule } from '../notification/notification.module';
import { ProfileModule } from '../profile/profile.module';
import { WishlistModule } from '../wishlist/wishlist.module';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';

@Module({
  imports: [ProfileModule, WishlistModule, NotificationModule],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
