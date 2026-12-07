import { existsSync, readdirSync, rmSync } from 'fs';
import { join } from 'path';
import { UPLOADS_DIR } from '../common/cover-upload';
import { BOOKS, CATEGORIES, EXTRA_BOOKS, ORIGINALS } from './seed-data';
import { SeedService } from './seed.service';

const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(5000)]);
const ab = (b: Buffer) => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
const goodNet = jest.fn(async (url: string) => ({
  ok: true, status: 200,
  json: async () => ({ docs: [{ title: 'Clean Code', cover_i: 1 }, { title: "O'tkan kunlar", cover_i: 2 }] }),
  arrayBuffer: async () => (url.includes('search.json') ? new ArrayBuffer(0) : ab(jpeg)),
}));
const deadNet = jest.fn().mockRejectedValue(new Error("internet yo'q"));

function setup(opts: { existingTitles?: string[]; withOptions?: boolean } = {}) {
  const existing = new Set(opts.existingTitles ?? []);
  let id = 100;
  const cats = {
    findOneBy: jest.fn().mockResolvedValue(null),
    create: jest.fn((c) => ({ ...c })),
    save: jest.fn(async (c) => ({ id: ++id, ...c })),
  };
  const books = {
    findOneBy: jest.fn(async ({ title }) => (existing.has(title) ? { id: 1, title } : null)),
    create: jest.fn((b) => ({ ...b })),
    save: jest.fn(async (r) => r),
    find: jest.fn().mockResolvedValue([]),
    update: jest.fn().mockResolvedValue(undefined),
    query: jest.fn().mockResolvedValue([[], 0]),
  };
  const options = {
    find: jest.fn().mockResolvedValue([]),
    create: jest.fn((o) => ({ ...o })),
    save: jest.fn(async (r) => r),
  };
  const service = new SeedService(cats as any, books as any, opts.withOptions ? (options as any) : undefined);
  return { cats, books, options, service };
}

const envBackup = { ...process.env };
beforeEach(() => {
  jest.spyOn(console, 'log').mockImplementation(() => undefined);
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
  goodNet.mockClear(); deadNet.mockClear();
});
afterEach(() => { jest.restoreAllMocks(); process.env = { ...envBackup }; });
afterAll(() => rmSync(UPLOADS_DIR, { recursive: true, force: true }));

describe('SeedService: soxta muqovalar', () => {
  it("soxta (SVG) muqovali kitoblarni tozalaydi, bog'liqlari bor kitoblarni tegmaydi", async () => {
    const { books, service } = setup();
    books.query.mockResolvedValue([[{ id: 1 }, { id: 2 }], 2]);

    expect(await service.purgeGeneratedCovers()).toBe(2);

    const [sql, params] = books.query.mock.calls[0];
    expect(sql).toMatch(/DELETE FROM books/);
    expect(sql).toMatch(/NOT IN/);
    expect(sql).toMatch(/orders/);
    expect(sql).toMatch(/rentals/);
    expect(sql).toMatch(/wishlist/);
    expect(sql).toMatch(/reviews/);
    expect(params).toEqual(['/uploads/covers/seed-%.svg']);
  });

  it("hech qachon SVG muqova fayli yozmaydi", async () => {
    const { service } = setup();
    await service.onModuleInit();
    await service.seedExtraBooks();
    const dir = join(UPLOADS_DIR, 'covers');
    const svgs = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.svg')) : [];
    expect(svgs).toEqual([]);
  });
});

describe('SeedService.onModuleInit', () => {
  it("barcha top kitoblarni muqovasiz (null) yozadi — muqova haqiqiy topilgach qo'yiladi", async () => {
    const { books, service } = setup();
    await service.onModuleInit();
    const rows = books.save.mock.calls.map((c: any[]) => c[0]).flat();
    expect(rows).toHaveLength(BOOKS.length);
    rows.forEach((row: any) => expect(row.coverUrl).toBeNull());
  });

  it("mavjud kitobni qayta yozmaydi (nom bo'yicha)", async () => {
    const { books, service } = setup({ existingTitles: [BOOKS[0][0]] });
    await service.onModuleInit();
    const rows = books.save.mock.calls.map((c: any[]) => c[0]).flat();
    expect(rows.find((r: any) => r.title === BOOKS[0][0])).toBeUndefined();
    expect(rows).toHaveLength(BOOKS.length - 1);
  });

  it("kategoriya, narx, top belgisi va muallif to'g'ri qo'yiladi", async () => {
    const { books, service } = setup();
    await service.onModuleInit();
    const rows = books.save.mock.calls.map((c: any[]) => c[0]);
    const idByName = new Map(CATEGORIES.map((name, i) => [name, 101 + i]));
    rows.forEach((row: any, i: number) => {
      expect(row.title).toBe(BOOKS[i][0]);
      expect(row.author).toBe(BOOKS[i][1]);
      expect(row.is_featured).toBe(true);
      expect(row.categoryId).toBe(idByName.get(BOOKS[i][2]));
      expect(row.price % 5000).toBe(0);
      expect(row.price).toBeGreaterThanOrEqual(35000);
    });
  });
});

describe('SeedService.upgradeCovers', () => {
  it("haqiqiy muqova topilsa, .jpg fayl bilan yangilaydi", async () => {
    const { books, service } = setup();
    books.find.mockResolvedValue([{ id: 5, title: 'Clean Code', author: 'Robert C. Martin', coverUrl: null }]);
    expect(await service.upgradeCovers(goodNet as any)).toBe(1);
    expect(books.update).toHaveBeenCalledWith(5, { coverUrl: '/uploads/covers/seed-5.jpg' });
    expect(existsSync(join(UPLOADS_DIR, 'covers', 'seed-5.jpg'))).toBe(true);
  });

  it("internet bo'lmasa, kitob muqovasiz qoladi (soxta muqova qo'yilmaydi)", async () => {
    const { books, service } = setup();
    books.find.mockResolvedValue([{ id: 5, title: 'Clean Code', author: 'X', coverUrl: null }]);
    expect(await service.upgradeCovers(deadNet as any)).toBe(0);
    expect(books.update).not.toHaveBeenCalled();
  });

  it("eski soxta (.svg) muqovali kitobni ham haqiqiy muqova bilan almashtirishga urinadi", async () => {
    const { books, service } = setup();
    books.find.mockResolvedValue([{ id: 7, title: 'Clean Code', author: 'X', coverUrl: '/uploads/covers/seed-7.svg' }]);
    await service.upgradeCovers(goodNet as any);
    expect(books.update).toHaveBeenCalledWith(7, { coverUrl: '/uploads/covers/seed-7.jpg' });
  });

  it("so'rovni 'where' bilan: muqovasi yo'q yoki .svg bo'lganlar", async () => {
    const { books, service } = setup();
    await service.upgradeCovers(deadNet as any);
    const where = books.find.mock.calls[0][0].where;
    expect(Array.isArray(where)).toBe(true);
    expect(where).toHaveLength(2);
  });
});

describe('SeedService.coverQuery', () => {
  it("tarjima kitob uchun asl nomi va muallifi", () => {
    const { service } = setup();
    expect(service.coverQuery({ title: 'Anna Karenina', author: 'Lev Tolstoy' } as any)).toEqual(ORIGINALS['Anna Karenina']);
  });
  it("o'zbekcha seed kitob uchun o'z nomi va muallifi (ORIGINALS da bo'lmasa ham)", () => {
    const { service } = setup();
    expect(service.coverQuery({ title: "O'tkan kunlar", author: 'Abdulla Qodiriy' } as any)).toEqual(["O'tkan kunlar", 'Abdulla Qodiriy']);
  });
  it("seed bo'lmagan (admin qo'shgan) kitob uchun null", () => {
    const { service } = setup();
    expect(service.coverQuery({ title: 'Mening kitobim', author: 'Men' } as any)).toBeNull();
  });
  it("EXTRA_BOOKS ham seed hisoblanadi", () => {
    const { service } = setup();
    const [t, a] = EXTRA_BOOKS[0];
    expect(service.coverQuery({ title: t, author: a } as any)).not.toBeNull();
  });
});

describe('SeedService ijara standarti', () => {
  it("qog'oz seed kitoblarga 7/14/30 kunlik narx va nusxa; raqamli kitobga tegmaydi", async () => {
    const { books, options, service } = setup({ withOptions: true });
    books.find.mockResolvedValue([
      { id: 1, title: BOOKS[0][0], price: 100000, availableCopies: 0, format: 'physical' },
      { id: 2, title: BOOKS[1][0], price: 100000, availableCopies: 0, format: 'ebook' },
      { id: 3, title: 'Mening kitobim', price: 100000, availableCopies: 0, format: 'physical' },
    ]);
    await (service as any).seedRentalDefaults();
    const rows = options.save.mock.calls[0][0];
    expect(rows.map((r: any) => r.bookId).sort()).toEqual([1, 1, 1]);
    expect(rows.map((r: any) => r.days)).toEqual([7, 14, 30]);
  });
});
