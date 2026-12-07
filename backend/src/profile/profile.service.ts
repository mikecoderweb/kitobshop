import {
  BadRequestException, ConflictException, Injectable, NotFoundException, Optional,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { unlink } from 'fs/promises';
import { basename, join } from 'path';
import { Repository } from 'typeorm';
import { User } from '../auth/user.entity';
import { UPLOADS_DIR } from '../common/cover-upload';
import { passwordProblem } from '../common/password-policy';
import { ChangePasswordDto, UpdateProfileDto } from './profile.dto';

const AVATAR_PREFIX = '/uploads/avatars/';

@Injectable()
export class ProfileService {
  constructor(@InjectRepository(User) private users: Repository<User>, @Optional() private jwt?: JwtService) {}

  /** Faqat o'z profili — parol va boshqa foydalanuvchilar ma'lumoti hech qachon qaytmaydi. */
  async get(userId: number) {
    return this.view(await this.findUser(userId));
  }

  async update(userId: number, dto: UpdateProfileDto) {
    await this.findUser(userId);
    const patch: Partial<Pick<User, 'firstName' | 'lastName' | 'email' | 'phone'>> = {};

    if (dto.firstName !== undefined) patch.firstName = dto.firstName || null;
    if (dto.lastName !== undefined) patch.lastName = dto.lastName || null;
    if (dto.phone !== undefined) patch.phone = dto.phone || null;
    if (dto.email !== undefined) {
      if (!dto.email) {
        patch.email = null;
      } else {
        const email = dto.email.toLowerCase();
        const taken = await this.users.findOneBy({ email });
        if (taken && taken.id !== userId) throw new ConflictException('Bu email band');
        patch.email = email;
      }
    }

    if (Object.keys(patch).length) await this.users.update(userId, patch);
    return this.get(userId);
  }

  async changePassword(userId: number, dto: ChangePasswordDto) {
    const user = await this.findUser(userId);
    if (!(await bcrypt.compare(dto.currentPassword, user.password))) {
      throw new BadRequestException("Joriy parol noto'g'ri");
    }
    if (dto.newPassword === dto.currentPassword) {
      throw new BadRequestException('Yangi parol eskisidan farq qilishi kerak');
    }
    const weak = passwordProblem(dto.newPassword, user.username);
    if (weak) throw new BadRequestException(weak);
    // Eski sessiyalar (boshqa qurilmalar, o'g'irlangan tokenlar) shu paytdan tugaydi; joriy qurilma yangi token oladi
    const validAfter = new Date();
    await this.users.update(userId, { password: await bcrypt.hash(dto.newPassword, 10), tokenValidAfter: validAfter });
    const access_token = this.jwt?.sign({ sub: user.id, username: user.username, role: user.role });
    return { changed: true, ...(access_token ? { access_token } : {}) };
  }

  async setAvatar(userId: number, filename: string) {
    const user = await this.findUser(userId);
    const avatarUrl = `${AVATAR_PREFIX}${filename}`;
    await this.users.update(userId, { avatarUrl });
    await this.deleteAvatarFile(user.avatarUrl);
    return this.get(userId);
  }

  async removeAvatar(userId: number) {
    const user = await this.findUser(userId);
    await this.users.update(userId, { avatarUrl: null });
    await this.deleteAvatarFile(user.avatarUrl);
    return this.get(userId);
  }

  private async findUser(userId: number) {
    const user = await this.users.findOneBy({ id: userId });
    if (!user) throw new NotFoundException('Foydalanuvchi topilmadi');
    return user;
  }

  /** Faqat avatars papkasidagi fayllarni o'chiradi (basename orqali yo'l o'tkazishdan himoyalangan). */
  private async deleteAvatarFile(url: string) {
    if (!url || !url.startsWith(AVATAR_PREFIX)) return;
    await unlink(join(UPLOADS_DIR, 'avatars', basename(url))).catch(() => undefined);
  }

  private view(u: User) {
    return {
      id: u.id,
      username: u.username,
      role: u.role,
      firstName: u.firstName,
      lastName: u.lastName,
      email: u.email,
      phone: u.phone,
      avatarUrl: u.avatarUrl,
      createdAt: u.createdAt,
    };
  }
}
