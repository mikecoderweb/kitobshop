import {
  Check, Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Unique, UpdateDateColumn,
} from 'typeorm';
import { Book } from '../book/book.entity';
import { User } from '../auth/user.entity';

export const REVIEW_STATUSES = ['visible', 'hidden'] as const;

@Entity('reviews')
@Unique(['userId', 'bookId'])
@Check(`"rating" BETWEEN 1 AND 5`)
export class Review {
  @PrimaryGeneratedColumn() id: number;

  @Column() userId: number;
  @ManyToOne(() => User, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'userId' }) user: User;

  @Column() bookId: number;
  @ManyToOne(() => Book, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'bookId' }) book: Book;

  @Column('int') rating: number;
  @Column({ type: 'text', nullable: true }) body: string;
  /** Admin yashirishi mumkin (moderatsiya). Egasi o'z sharhini har doim ko'radi. */
  @Column({ type: 'varchar', length: 20, default: 'visible' }) status: string;
  /** Kitobni sotib olgan yoki ijaraga olgan foydalanuvchi sharhi */
  @Column({ default: false }) verified: boolean;

  @CreateDateColumn() createdAt: Date;
  @UpdateDateColumn() updatedAt: Date;
}
