import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Unique } from 'typeorm';
import { Book } from '../book/book.entity';
import { decimalTransformer } from '../common/decimal.transformer';

/** Kitob uchun ijara muddati va narxi (admin boshqaradi). */
@Entity('rental_options')
@Unique(['bookId', 'days'])
export class RentalOption {
  @PrimaryGeneratedColumn() id: number;
  @Column() bookId: number;
  @ManyToOne(() => Book, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'bookId' }) book: Book;
  @Column('int') days: number;
  @Column('decimal', { precision: 12, scale: 2, transformer: decimalTransformer }) price: number;
}
