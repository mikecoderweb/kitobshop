import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Book } from '../book/book.entity';
import { NotificationModule } from '../notification/notification.module';
import { RentalController } from './rental.controller';
import { RentalExtension } from './rental-extension.entity';
import { RentalReminderService } from './rental-reminder.service';
import { Rental } from './rental.entity';
import { RentalOption } from './rental-option.entity';
import { RentalService } from './rental.service';

@Module({
  imports: [TypeOrmModule.forFeature([Rental, RentalOption, RentalExtension, Book]), NotificationModule],
  controllers: [RentalController],
  providers: [RentalService, RentalReminderService],
  exports: [RentalService],
})
export class RentalModule {}
