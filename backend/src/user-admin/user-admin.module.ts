import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../auth/user.entity';
import { Order } from '../order/order.entity';
import { Rental } from '../rental/rental.entity';
import { Review } from '../review/review.entity';
import { UserAdminController } from './user-admin.controller';
import { UserAdminService } from './user-admin.service';

@Module({
  imports: [TypeOrmModule.forFeature([User, Order, Rental, Review])],
  controllers: [UserAdminController],
  providers: [UserAdminService],
})
export class UserAdminModule {}
