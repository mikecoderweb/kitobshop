import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { BookController } from './book.controller';

function setup() {
  const service = {
    create: jest.fn(), listed: jest.fn(), adminAll: undefined, featured: jest.fn(),
    findOne: jest.fn(), publicOne: jest.fn(), update: jest.fn(), remove: jest.fn(),
    access: jest.fn(), contentPath: jest.fn(), findAll: jest.fn(),
  };
  return { service, controller: new BookController(service as any) };
}

// Fayl mazmuni (magic bytes) alohida file-signature.spec.ts da tekshiriladi; bu yerda soxta fayl nomlari ishlatiladi
jest.mock('../common/file-signature', () => ({ ...jest.requireActual('../common/file-signature'), assertSignature: jest.fn() }));

describe('BookController', () => {
  it('create — service.create ga uzatadi', async () => {
    const { service, controller } = setup();
    const dto = { title: 'A', author: 'B', price: 1000, categoryId: 1 };
    service.create.mockResolvedValue({ id: 1, ...dto });
    await expect(controller.create(dto)).resolves.toEqual({ id: 1, ...dto });
    expect(service.create).toHaveBeenCalledWith(dto);
  });

  it("findAll (do'kon) — faqat ko'rinadigan (listed) kitoblarni qaytaradi", async () => {
    const { service, controller } = setup();
    service.listed.mockResolvedValue(['ko\'rinadigan']);
    await expect(controller.findAll()).resolves.toEqual(['ko\'rinadigan']);
    expect(service.listed).toHaveBeenCalled();
  });

  it('featured / findOne — mos service metodini chaqiradi', async () => {
    const { service, controller } = setup();
    service.featured.mockResolvedValue(['top']);
    service.publicOne.mockResolvedValue({ id: 9 });
    await expect(controller.featured()).resolves.toEqual(['top']);
    await expect(controller.findOne(9)).resolves.toEqual({ id: 9 });
    expect(service.publicOne).toHaveBeenCalledWith(9);
  });

  it('update — id va dto ni uzatadi', async () => {
    const { service, controller } = setup();
    service.update.mockResolvedValue({ id: 2, price: 5000 });
    await expect(controller.update(2, { price: 5000 })).resolves.toEqual({ id: 2, price: 5000 });
    expect(service.update).toHaveBeenCalledWith(2, { price: 5000 });
  });

  it('remove — service.remove ga uzatadi', async () => {
    const { service, controller } = setup();
    service.remove.mockResolvedValue({ deleted: true });
    await expect(controller.remove(2)).resolves.toEqual({ deleted: true });
    expect(service.remove).toHaveBeenCalledWith(2);
  });

  it('access — foydalanuvchi tokeni bilan service.access ga uzatadi', async () => {
    const { service, controller } = setup();
    const user = { sub: 4, role: 'user' };
    service.access.mockResolvedValue({ owned: false });
    await expect(controller.access(7, { user } as any)).resolves.toEqual({ owned: false });
    expect(service.access).toHaveBeenCalledWith(7, user);
  });

  it('content — ruxsat yo\'q bo\'lsa xato tashlaydi, javob yubormaydi', async () => {
    const { service, controller } = setup();
    service.contentPath.mockRejectedValue(new ForbiddenException('ruxsat yo\'q'));
    const res: any = { setHeader: jest.fn(), sendFile: jest.fn() };
    await expect(controller.content(7, { user: { sub: 1, role: 'user' } } as any, res)).rejects.toThrow(ForbiddenException);
    expect(res.sendFile).not.toHaveBeenCalled();
  });

  it('content — ruxsat bo\'lsa faylni inline, keshsiz yuboradi', async () => {
    const { service, controller } = setup();
    service.contentPath.mockResolvedValue('/srv/content/a.pdf');
    const res: any = { setHeader: jest.fn(), sendFile: jest.fn() };
    await controller.content(7, { user: { sub: 1, role: 'user' } } as any, res);
    expect(res.setHeader).toHaveBeenCalledWith('Cache-Control', 'private, no-store');
    expect(res.sendFile).toHaveBeenCalledWith('/srv/content/a.pdf', { headers: { 'Content-Disposition': 'inline' } });
  });

  describe('uploadCover', () => {
    it("fayl bo'lmasa 400 beradi va bazaga tegmaydi", () => {
      const { service, controller } = setup();
      expect(() => controller.uploadCover(1, undefined)).toThrow(BadRequestException);
      expect(service.update).not.toHaveBeenCalled();
    });

    it("fayl bo'lsa coverUrl ni /uploads/covers/<fayl> ko'rinishida saqlaydi", async () => {
      const { service, controller } = setup();
      service.update.mockResolvedValue({ id: 1, coverUrl: '/uploads/covers/abc.png' });
      const result = await controller.uploadCover(1, { filename: 'abc.png' } as Express.Multer.File);
      expect(service.update).toHaveBeenCalledWith(1, { coverUrl: '/uploads/covers/abc.png' });
      expect(result).toEqual({ id: 1, coverUrl: '/uploads/covers/abc.png' });
    });
  });

  describe('uploadContent', () => {
    it("qog'oz kitobga raqamli fayl yuklash mumkin emas", async () => {
      const { service, controller } = setup();
      service.findOne = jest.fn().mockResolvedValue({ id: 1, format: 'physical' });
      await expect(controller.uploadContent(1, { filename: 'x.pdf' } as any)).rejects.toThrow(BadRequestException);
    });

    it("e-kitobga PDF qabul qiladi, boshqa kengaytmani rad etadi", async () => {
      const { service, controller } = setup();
      service.findOne = jest.fn().mockResolvedValue({ id: 1, format: 'ebook' });
      service.update.mockResolvedValue({ id: 1 });
      await controller.uploadContent(1, { filename: 'kitob.PDF' } as any);
      expect(service.update).toHaveBeenCalledWith(1, { contentFile: 'kitob.PDF' });
      await expect(controller.uploadContent(1, { filename: 'kitob.mp3' } as any)).rejects.toThrow(BadRequestException);
    });

    it("audiokitobga mp3 qabul qiladi, pdf ni rad etadi", async () => {
      const { service, controller } = setup();
      service.findOne = jest.fn().mockResolvedValue({ id: 2, format: 'audiobook' });
      service.update.mockResolvedValue({ id: 2 });
      await controller.uploadContent(2, { filename: 'a.mp3' } as any);
      expect(service.update).toHaveBeenCalledWith(2, { contentFile: 'a.mp3' });
      await expect(controller.uploadContent(2, { filename: 'a.pdf' } as any)).rejects.toThrow(BadRequestException);
    });
  });
});
