import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Unique, UpdateDateColumn } from 'typeorm';
import { Book } from '../book/book.entity';
import { User } from '../auth/user.entity';

/** Xatcho'p / qayd: pos — audio uchun soniya, PDF uchun sahifa, joysiz qaydda null */
@Entity('reading_notes')
@Index(['userId', 'bookId'])
export class ReadingNote {
  @PrimaryGeneratedColumn() id: number;
  @Column() userId: number;
  @ManyToOne(() => User, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'userId' }) user: User;
  @Column() bookId: number;
  @ManyToOne(() => Book, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'bookId' }) book: Book;
  @Column({ type: 'int', nullable: true }) pos: number | null;
  @Column({ type: 'varchar', length: 500, default: '' }) text: string;
  @CreateDateColumn() createdAt: Date;
}

/** Oxirgi o'qish joyi (qurilmalar orasida davom ettirish uchun) */
@Entity('reading_progress')
@Unique(['userId', 'bookId'])
export class ReadingProgress {
  @PrimaryGeneratedColumn() id: number;
  @Column() userId: number;
  @ManyToOne(() => User, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'userId' }) user: User;
  @Column() bookId: number;
  @ManyToOne(() => Book, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'bookId' }) book: Book;
  @Column({ type: 'int', default: 1 }) page: number;
  @Column({ type: 'int', default: 0 }) time: number;
  @Column({ type: 'int', default: 0 }) dur: number;
  @UpdateDateColumn() updatedAt: Date;
}

/** Shaxsiy to'plam: "Keyin o'qiyman" (later) yoki "O'qib bo'ldim" (done). Bir kitob bitta to'plamda. */
export const READING_LISTS = ['later', 'done'] as const;
@Entity('reading_lists')
@Unique(['userId', 'bookId'])
export class ReadingList {
  @PrimaryGeneratedColumn() id: number;
  @Column() userId: number;
  @ManyToOne(() => User, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'userId' }) user: User;
  @Column() bookId: number;
  @ManyToOne(() => Book, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'bookId' }) book: Book;
  @Column({ type: 'varchar', length: 10 }) list: 'later' | 'done';
  @CreateDateColumn() createdAt: Date;
}
