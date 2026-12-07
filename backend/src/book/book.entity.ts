import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Category } from '../category/category.entity';

/** real kitob | e-book (PDF) | audiokitob (MP3/M4A/OGG) | interaktiv kitob (HTML, sandbox ichida) */
export const BOOK_FORMATS = ['physical', 'ebook', 'audiobook', 'interactive'] as const;
export type BookFormat = (typeof BOOK_FORMATS)[number];

@Entity('books')
export class Book {
  @PrimaryGeneratedColumn() id: number;
  @Column() title: string;
  @Column() author: string;
  @Column('decimal', {
    precision: 12, scale: 2,
    transformer: { to: (v) => v, from: (v) => parseFloat(v) },
  })
  price: number;
  @Column({ default: false }) is_featured: boolean;
  @Column({ type: 'varchar', nullable: true }) coverUrl: string;
  /** Kitob tili: uz | ru | en | tr | kk */
  @Column({ type: 'varchar', length: 10, default: 'uz' }) language: string;
  /** Ijara uchun mavjud nusxalar soni (bitta kitob — bitta hisoblagich) */
  @Column({ type: 'int', default: 0 }) availableCopies: number;
  /** Kitob turi: qog'oz, e-kitob yoki audiokitob */
  @Column({ type: 'varchar', length: 12, default: 'physical' }) format: string;
  /** Raqamli fayl nomi (serverdagi CONTENT_DIR ichida). Hech qachon ochiq URL orqali berilmaydi. */
  @Column({ type: 'varchar', nullable: true }) contentFile: string;

  @Column({ nullable: true }) categoryId: number;
  @ManyToOne(() => Category, (c) => c.books, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'categoryId' })
  category: Category;
}
