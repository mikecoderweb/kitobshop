import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { Role } from '../common/role.enum';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn() id: number;
  @Column({ unique: true }) username: string;
  @Column() password: string;
  @Column({ type: 'enum', enum: Role, default: Role.USER }) role: Role;
  @Column({ type: 'varchar', length: 60, nullable: true }) firstName: string;
  @Column({ type: 'varchar', length: 60, nullable: true }) lastName: string;
  @Column({ type: 'varchar', length: 255, nullable: true, unique: true }) email: string;
  @Column({ type: 'varchar', length: 20, nullable: true }) phone: string;
  @Column({ type: 'varchar', nullable: true }) avatarUrl: string;
  /** Admin bloklagan hisob: login rad etiladi */
  @Column({ default: true }) isActive: boolean;
  /** Parolni tiklash: token'ning sha256 hash'i va amal qilish muddati (token o'zi saqlanmaydi) */
  @Column({ type: 'varchar', length: 64, nullable: true, select: false }) resetTokenHash: string | null;
  @Column({ type: 'timestamptz', nullable: true, select: false }) resetExpiresAt: Date | null;
  /** Shu vaqtdan oldin berilgan tokenlar yaroqsiz (parol o'zgargach barcha eski sessiyalar tugaydi) */
  @Column({ type: 'timestamptz', nullable: true }) tokenValidAfter: Date | null;
  @CreateDateColumn() createdAt: Date;
}
