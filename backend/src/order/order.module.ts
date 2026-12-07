import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Book } from '../book/book.entity';
import { NotificationModule } from '../notification/notification.module';
import { OrderController } from './order.controller';
import { Order } from './order.entity';
import { OrderService } from './order.service';

@Module({
  imports: [TypeOrmModule.forFeature([Order, Book]), NotificationModule],
  controllers: [OrderController],
  providers: [OrderService],
})
export class OrderModule {}
