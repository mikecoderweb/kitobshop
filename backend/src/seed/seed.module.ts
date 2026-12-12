import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Book } from '../book/book.entity';
import { Category } from '../category/category.entity';
import { Order } from '../order/order.entity';
import { RentalExtension } from '../rental/rental-extension.entity';
import { RentalOption } from '../rental/rental-option.entity';
import { Rental } from '../rental/rental.entity';
import { SeedService } from './seed.service';

@Module({
  // Order/Rental*: ijara va sotib olish funksiyasi olib tashlangan, ammo bazadagi eski jadvallar (tarix) va ularning
  // bog'lanishlari saqlanadi — entity'lar faqat sxemani saqlash uchun ro'yxatdan o'tadi, hech qayerda ishlatilmaydi.
  imports: [TypeOrmModule.forFeature([Category, Book, Order, Rental, RentalExtension, RentalOption])],
  providers: [SeedService],
})
export class SeedModule {}
