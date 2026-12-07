import {
  Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn,
} from 'typeorm';
import { Book } from '../book/book.entity';
import { User } from '../auth/user.entity';
import { decimalTransformer } from '../common/decimal.transformer';

export const ORDER_STATUSES = ['new', 'confirmed', 'cancelled'] as const;
export const PAYMENT_STATUSES = ['unpaid', 'paid', 'refunded'] as const;

@Entity('orders')
export class Order {
  @PrimaryGeneratedColumn() id: number;
  @Column() customer_name: string;
  @Column('int') quantity: number;
  @Column() bookId: number;
  @ManyToOne(() => Book, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'bookId' })
  book: Book;

  /** Ro'yxatdan o'tgan foydalanuvchi buyurtmasi; mehmon buyurtmasida null */
  @Column({ type: 'int', nullable: true }) userId: number;
  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column({ type: 'varchar', length: 20, default: 'new' }) status: string;
  @Column({ type: 'varchar', length: 20, default: 'unpaid' }) paymentStatus: string;

  /** Narx buyurtma paytida bazadan olinadi va saqlanadi — klient narxiga ishonilmaydi */
  @Column('decimal', { precision: 12, scale: 2, default: 0, transformer: decimalTransformer }) unitPrice: number;
  @Column('decimal', { precision: 14, scale: 2, default: 0, transformer: decimalTransformer }) total: number;

  @CreateDateColumn() createdAt: Date;
}
