import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Book } from '../book/book.entity';
import { Order } from '../order/order.entity';
import { Rental } from '../rental/rental.entity';
import { ReviewController } from './review.controller';
import { Review } from './review.entity';
import { ReviewService } from './review.service';

@Module({
  imports: [TypeOrmModule.forFeature([Review, Book, Order, Rental])],
  controllers: [ReviewController],
  providers: [ReviewService],
})
export class ReviewModule {}
