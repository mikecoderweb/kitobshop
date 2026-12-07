import {
  Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Unique,
} from 'typeorm';
import { Book } from '../book/book.entity';
import { User } from '../auth/user.entity';

@Entity('wishlist')
@Unique(['userId', 'bookId'])
export class WishlistItem {
  @PrimaryGeneratedColumn() id: number;
  @Column() userId: number;
  @ManyToOne(() => User, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'userId' }) user: User;
  @Column() bookId: number;
  @ManyToOne(() => Book, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'bookId' }) book: Book;
  @CreateDateColumn() createdAt: Date;
}
