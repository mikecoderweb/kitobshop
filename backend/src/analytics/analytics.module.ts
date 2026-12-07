import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../auth/user.entity';
import { Book } from '../book/book.entity';
import { Order } from '../order/order.entity';
import { Rental } from '../rental/rental.entity';
import { RentalExtension } from '../rental/rental-extension.entity';
import { WishlistItem } from '../wishlist/wishlist.entity';
import { Review } from '../review/review.entity';
import { ReadingList, ReadingNote, ReadingProgress } from '../reading/reading.entity';
import { ReadingStatsService } from './reading-stats.service';
import { AnalyticsController } from './analytics.controller';
import { AnalyticsService } from './analytics.service';

@Module({
  imports: [TypeOrmModule.forFeature([User, Rental, RentalExtension, Order, Book, WishlistItem, Review, ReadingProgress, ReadingNote, ReadingList])],
  controllers: [AnalyticsController],
  providers: [AnalyticsService, ReadingStatsService],
})
export class AnalyticsModule {}
