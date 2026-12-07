import { BadRequestException } from '@nestjs/common';
import { cleanRow, dupKey, MAX_IMPORT } from './book-import';
import { BookService } from './book.service';

describe('cleanRow', () => {
  const ok = { title: " O'tkan kunlar ", author: 'Qodiriy', category: 'Roman' };
  it("standart qiymatlar: uz, physical, narx 0", () => {
    expect(cleanRow(ok).row).toMatchObject({ title: "O'tkan kunlar", language: 'uz', format: 'physical', price: 0, is_featured: false, availableCopies: 0 });
  });
  it('xatolarni aniq aytadi', () => {
    expect(cleanRow({ ...ok, title: '' }).error).toMatch(/nomi/);
    expect(cleanRow({ ...ok, author: ' ' }).error).toMatch(/Muallif/);
    expect(cleanRow({ ...ok, category: undefined }).error).toMatch(/Kategoriya/);
    expect(cleanRow({ ...ok, language: 'fr' }).error).toMatch(/til/);
    expect(cleanRow({ ...ok, format: 'video' }).error).toMatch(/tur/);
    expect(cleanRow({ ...ok, price: '-5' }).error).toMatch(/Narx/);
    expect(cleanRow({ ...ok, price: 'abc' }).error).toMatch(/Narx/);
    expect(cleanRow({ ...ok, availableCopies: '1.5' }).error).toMatch(/Nusxalar/);
    expect(cleanRow({ ...ok, title: 'x'.repeat(201) }).error).toMatch(/uzun/);
  });
  it("narx bo'shliqli va 'ha' bayrog'i qabul qilinadi", () => {
    expect(cleanRow({ ...ok, price: '45 000', is_featured: 'ha', format: 'EBOOK', language: 'RU' }).row).toMatchObject({ price: 45000, is_featured: true, format: 'ebook', language: 'ru' });
  });
  it('takror kaliti apostrof turlariga va registrga befarq', () => {
    expect(dupKey("O'tkan Kunlar", 'Qodiriy')).toBe(dupKey('Oʻtkan  kunlar', ' qodiriy'));
  });
});

describe('BookService.importMany', () => {
  function make() {
    const created: any[] = [];
    const repo: any = {
      find: jest.fn().mockResolvedValue([{ title: 'Bor kitob', author: 'Muallif' }]),
      create: jest.fn((x) => ({ ...x })),
      save: jest.fn(async (x) => ({ id: created.push(x) + 100, ...x })),
    };
    const cats: any = { find: jest.fn().mockResolvedValue([{ id: 7, name: 'Roman' }]) };
    return { svc: new BookService(repo, {} as any, undefined, cats), created };
  }

  it("to'g'ri qatorlarni yaratadi; takror, noma'lum kategoriya va xatoli qatorni o'tkazadi", async () => {
    const { svc, created } = make();
    const res = await svc.importMany([
      { title: 'Yangi', author: 'A', category: 'roman', format: 'ebook' },
      { title: 'Yangi', author: 'a', category: 'Roman' },
      { title: 'Bor kitob', author: 'Muallif', category: 'Roman' },
      { title: 'Boshqa', author: 'B', category: "Yo'q" },
      { title: '', author: 'B', category: 'Roman' },
    ]);
    expect(res.created).toBe(1);
    expect(created[0]).toMatchObject({ title: 'Yangi', categoryId: 7, format: 'ebook' });
    expect(res.skipped.map((s) => [s.row, s.reason.split(':')[0]])).toEqual([
      [2, 'Bu kitob allaqachon bor'], [3, 'Bu kitob allaqachon bor'], [4, 'Kategoriya topilmadi'], [5, "Kitob nomi yo'q"],
    ]);
  });

  it("bo'sh va juda katta ro'yxatni rad etadi", async () => {
    const { svc } = make();
    await expect(svc.importMany([])).rejects.toBeInstanceOf(BadRequestException);
    await expect(svc.importMany(undefined as any)).rejects.toBeInstanceOf(BadRequestException);
    await expect(svc.importMany(Array.from({ length: MAX_IMPORT + 1 }, () => ({})))).rejects.toBeInstanceOf(BadRequestException);
  });
});
