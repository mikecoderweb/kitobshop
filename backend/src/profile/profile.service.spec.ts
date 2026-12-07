import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { unlink } from 'fs/promises';
import { ProfileService } from './profile.service';

jest.mock('fs/promises', () => ({ unlink: jest.fn().mockResolvedValue(undefined) }));

let PASSWORD_HASH: string;
beforeAll(async () => { PASSWORD_HASH = await bcrypt.hash('eski-parol', 4); });
beforeEach(() => jest.clearAllMocks());

const baseUser = () => ({
  id: 1, username: 'ali', role: 'user', password: PASSWORD_HASH,
  firstName: null, lastName: null, email: null, phone: null, avatarUrl: null, createdAt: new Date(0),
});

function setup(user: any = baseUser()) {
  const users = {
    findOneBy: jest.fn(async (where: any) => {
      if (where.id === user.id) return user;
      if (where.email === 'taken@x.uz') return { id: 99, email: 'taken@x.uz' };
      return null;
    }),
    update: jest.fn().mockResolvedValue({ affected: 1 }),
  };
  return { users, service: new ProfileService(users as any) };
}

describe('ProfileService.get', () => {
  it("parolni qaytarmaydi, faqat profil maydonlarini qaytaradi", async () => {
    const { service } = setup();
    const view: any = await service.get(1);
    expect(view).not.toHaveProperty('password');
    expect(view).toMatchObject({ id: 1, username: 'ali', role: 'user' });
    expect(view).toHaveProperty('createdAt');
  });

  it('mavjud bo\'lmagan foydalanuvchi uchun 404', async () => {
    const { service } = setup();
    await expect(service.get(5)).rejects.toThrow(NotFoundException);
  });
});

describe('ProfileService.update', () => {
  it('email kichik harfga o\'tkaziladi va faqat berilgan maydonlar yangilanadi', async () => {
    const { users, service } = setup();
    await service.update(1, { firstName: 'Ali', email: 'Ali@Example.UZ' } as any);
    expect(users.update).toHaveBeenCalledWith(1, { firstName: 'Ali', email: 'ali@example.uz' });
  });

  it('null berilsa maydon tozalanadi', async () => {
    const { users, service } = setup();
    await service.update(1, { phone: null, email: null } as any);
    expect(users.update).toHaveBeenCalledWith(1, { phone: null, email: null });
  });

  it('email boshqa foydalanuvchida band bo\'lsa 409, yangilamaydi', async () => {
    const { users, service } = setup();
    await expect(service.update(1, { email: 'taken@x.uz' } as any)).rejects.toThrow(ConflictException);
    expect(users.update).not.toHaveBeenCalled();
  });

  it('hech narsa yuborilmasa bazaga so\'rov yuborilmaydi', async () => {
    const { users, service } = setup();
    await service.update(1, {} as any);
    expect(users.update).not.toHaveBeenCalled();
  });
});

describe('ProfileService.changePassword', () => {
  it('joriy parol noto\'g\'ri bo\'lsa 400', async () => {
    const { users, service } = setup();
    await expect(service.changePassword(1, { currentPassword: 'xato', newPassword: 'yangi-parol' }))
      .rejects.toThrow(BadRequestException);
    expect(users.update).not.toHaveBeenCalled();
  });

  it('yangi parol eskisi bilan bir xil bo\'lsa 400', async () => {
    const { service } = setup();
    await expect(service.changePassword(1, { currentPassword: 'eski-parol', newPassword: 'eski-parol' }))
      .rejects.toThrow(BadRequestException);
  });

  it('to\'g\'ri bo\'lsa yangi parolni hash qilib saqlaydi (ochiq matn emas)', async () => {
    const { users, service } = setup();
    await expect(service.changePassword(1, { currentPassword: 'eski-parol', newPassword: 'yangi-parol' }))
      .resolves.toEqual({ changed: true });
    const saved = users.update.mock.calls[0][1].password;
    expect(saved).not.toBe('yangi-parol');
    expect(await bcrypt.compare('yangi-parol', saved)).toBe(true);
  });
});

describe('ProfileService avatar', () => {
  it('yangi avatar eski avatar faylini o\'chiradi', async () => {
    const { users, service } = setup({ ...baseUser(), avatarUrl: '/uploads/avatars/eski.png' });
    await service.setAvatar(1, 'yangi.webp');
    expect(users.update).toHaveBeenCalledWith(1, { avatarUrl: '/uploads/avatars/yangi.webp' });
    expect(unlink).toHaveBeenCalledWith(expect.stringMatching(/avatars[\\/]eski\.png$/));
  });

  it('avatar o\'chirilganda fayl va maydon tozalanadi', async () => {
    const { users, service } = setup({ ...baseUser(), avatarUrl: '/uploads/avatars/a.jpg' });
    await service.removeAvatar(1);
    expect(users.update).toHaveBeenCalledWith(1, { avatarUrl: null });
    expect(unlink).toHaveBeenCalledTimes(1);
  });

  it('avatars papkasidan tashqari yo\'lni hech qachon o\'chirmaydi', async () => {
    const { service } = setup({ ...baseUser(), avatarUrl: '/uploads/covers/seed-1.svg' });
    await service.removeAvatar(1);
    expect(unlink).not.toHaveBeenCalled();
  });
});
