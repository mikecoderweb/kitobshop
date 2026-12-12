import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Book } from '../book/book.entity';
import { ReadingProgress } from '../reading/reading.entity';
import { ReviewController } from './review.controller';
import { Review } from './review.entity';
import { ReviewService } from './review.service';

@Module({
  imports: [TypeOrmModule.forFeature([Review, Book, ReadingProgress])],
  controllers: [ReviewController],
  providers: [ReviewService],
})
export class ReviewModule {}
