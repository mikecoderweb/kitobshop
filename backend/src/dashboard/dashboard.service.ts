import { Injectable } from '@nestjs/common';
import { NotificationService } from '../notification/notification.service';
import { ProfileService } from '../profile/profile.service';
import { WishlistService } from '../wishlist/wishlist.service';

@Injectable()
export class DashboardService {
  constructor(
    private profile: ProfileService,
    private wishlist: WishlistService,
    private notifications: NotificationService,
  ) {}

  async summary(userId: number) {
    const [profile, wishlistCount, unreadNotifications, recentActivity] = await Promise.all([
      this.profile.get(userId),
      this.wishlist.count(userId),
      this.notifications.unreadCount(userId),
      this.notifications.list(userId, 5),
    ]);
    return { profile, stats: { wishlistCount, unreadNotifications }, recentActivity };
  }
}
