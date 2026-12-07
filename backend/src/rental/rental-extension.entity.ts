import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Rental } from './rental.entity';
import { decimalTransformer } from '../common/decimal.transformer';

export const EXTENSION_STATUSES = ['pending', 'confirmed', 'cancelled'] as const;

/** Ijarani uzaytirish so'rovi. Admin tasdiqlagach muddat qo'shiladi. */
@Entity('rental_extensions')
// Bir ijara uchun bir vaqtda faqat bitta kutilayotgan so'rov
@Index(['rentalId'], { unique: true, where: `"status" = 'pending'` })
export class RentalExtension {
  @PrimaryGeneratedColumn() id: number;

  @Column() rentalId: number;
  @ManyToOne(() => Rental, (r) => r.extensions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'rentalId' })
  rental: Rental;

  @Column() userId: number;
  @Column('int') days: number;
  @Column('decimal', { precision: 12, scale: 2, transformer: decimalTransformer }) price: number;
  @Column({ type: 'varchar', length: 20, default: 'pending' }) status: string;
  @CreateDateColumn() createdAt: Date;
}
