import {
  Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn,
} from 'typeorm';
import { Book } from '../book/book.entity';
import { User } from '../auth/user.entity';
import { decimalTransformer } from '../common/decimal.transformer';
import { RentalExtension } from './rental-extension.entity';

/**
 * Saqlanadigan holatlar: pending | active | returned | cancelled.
 * "overdue" saqlanmaydi — active + dueAt o'tgan bo'lsa view'da hisoblanadi.
 */
export const RENTAL_STORED_STATUSES = ['pending', 'active', 'returned', 'cancelled'] as const;

@Entity('rentals')
// Bir foydalanuvchi bir kitobni bir vaqtda faqat bitta ochiq ijara bilan oladi (DB darajasida)
@Index(['userId', 'bookId'], { unique: true, where: `"status" IN ('pending', 'active')` })
export class Rental {
  @PrimaryGeneratedColumn() id: number;

  @Column() userId: number;
  @ManyToOne(() => User, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'userId' }) user: User;

  @Column() bookId: number;
  @ManyToOne(() => Book, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'bookId' }) book: Book;

  /** Muddat va narx so'rov paytidagi qiymatdan olinadi (keyin option o'zgarsa ham ijara o'zgarmaydi) */
  @Column('int') days: number;
  @Column('decimal', { precision: 12, scale: 2, transformer: decimalTransformer }) price: number;

  @Column({ type: 'varchar', length: 20, default: 'pending' }) status: string;
  @Column({ type: 'timestamptz', nullable: true }) startAt: Date;
  @Column({ type: 'timestamptz', nullable: true }) dueAt: Date;
  @Column({ type: 'timestamptz', nullable: true }) returnedAt: Date;
  /** Eslatma yuborilgan vaqtlar — har bir eslatma bir marta yuboriladi */
  @Column({ type: 'timestamptz', nullable: true }) reminderSentAt: Date;
  @Column({ type: 'timestamptz', nullable: true }) overdueNotifiedAt: Date;

  @OneToMany(() => RentalExtension, (e) => e.rental) extensions: RentalExtension[];

  @CreateDateColumn() createdAt: Date;
}
