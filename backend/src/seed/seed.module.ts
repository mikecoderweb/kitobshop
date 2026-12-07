import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Book } from '../book/book.entity';
import { Category } from '../category/category.entity';
import { RentalOption } from '../rental/rental-option.entity';
import { SeedService } from './seed.service';

@Module({
  imports: [TypeOrmModule.forFeature([Category, Book, RentalOption])],
  providers: [SeedService],
})
export class SeedModule {}
