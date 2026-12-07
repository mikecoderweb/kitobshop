import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Book } from '../book/book.entity';
import { ReadingController } from './reading.controller';
import { ReadingList, ReadingNote, ReadingProgress } from './reading.entity';
import { ReadingService } from './reading.service';

@Module({
  imports: [TypeOrmModule.forFeature([ReadingNote, ReadingProgress, ReadingList, Book])],
  controllers: [ReadingController],
  providers: [ReadingService],
})
export class ReadingModule {}
