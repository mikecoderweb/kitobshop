import { findRealCover, isJpeg, titleMatches, FetchLike } from './real-cover';

/** Haqiqiy JPEG kabi ko'rinadigan fayl (boshi FF D8 FF, hajmi yetarli) */
const jpeg = (size = 5000) => Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(size)]);
const asArrayBuffer = (b: Buffer) => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;

/** Soxta internet: birinchi so'rov qidiruv, ikkinchisi rasm */
function fakeNet(opts: { search?: any; searchStatus?: number; image?: Buffer; imageStatus?: number } = {}) {
  const fn = jest.fn(async (url: string) => {
    if (url.includes('search.json')) {
      return {
        ok: (opts.searchStatus ?? 200) < 400, status: opts.searchStatus ?? 200,
        json: async () => opts.search ?? { docs: [{ title: 'Clean Code', cover_i: 123 }] },
        arrayBuffer: async () => new ArrayBuffer(0),
      };
    }
    const img = opts.image ?? jpeg();
    return {
      ok: (opts.imageStatus ?? 200) < 400, status: opts.imageStatus ?? 200,
      json: async () => ({}), arrayBuffer: async () => asArrayBuffer(img),
    };
  });
  return fn as unknown as jest.Mock & FetchLike;
}

describe('findRealCover — haqiqiy muqova topish', () => {
  it("hammasi joyida bo'lsa: kitobning haqiqiy JPEG muqovasini qaytaradi", async () => {
    const net = fakeNet();
    const buf = await findRealCover('Clean Code', 'Martin', { fetchFn: net });
    expect(buf).not.toBeNull();
    expect(isJpeg(buf!)).toBe(true);
    expect(net).toHaveBeenCalledTimes(2);
    expect(net.mock.calls[1][0]).toContain('/b/id/123-L.jpg');
  });

  describe('xatolik va chekka holatlar (hech qachon xato tashlamaydi)', () => {
    it("internet yo'q bo'lsa (so'rov xato tashlasa) — null, dastur yiqilmaydi", async () => {
      const net = jest.fn().mockRejectedValue(new Error('ECONNREFUSED'));
      await expect(findRealCover('Clean Code', 'Martin', { fetchFn: net as any })).resolves.toBeNull();
    });

    it("qidiruv serveri 500 qaytarsa — null", async () => {
      await expect(findRealCover('Clean Code', 'Martin', { fetchFn: fakeNet({ searchStatus: 500 }) })).resolves.toBeNull();
    });

    it("qidiruv javobi buzuq JSON bo'lsa — null", async () => {
      const net = jest.fn(async () => ({ ok: true, status: 200, json: async () => { throw new Error('bad json'); }, arrayBuffer: async () => new ArrayBuffer(0) }));
      await expect(findRealCover('Clean Code', 'Martin', { fetchFn: net as any })).resolves.toBeNull();
    });

    it("qidiruvda hech narsa topilmasa — null va rasm so'ralmaydi", async () => {
      const net = fakeNet({ search: { docs: [] } });
      await expect(findRealCover('Yo\'q kitob', 'Hech kim', { fetchFn: net })).resolves.toBeNull();
      expect(net).toHaveBeenCalledTimes(1);
    });

    it("javobda docs umuman bo'lmasa — null", async () => {
      await expect(findRealCover('Clean Code', 'Martin', { fetchFn: fakeNet({ search: {} }) })).resolves.toBeNull();
    });

    it("topilgan kitobda muqova (cover_i) yo'q bo'lsa — null", async () => {
      const net = fakeNet({ search: { docs: [{ title: 'Clean Code' }] } });
      await expect(findRealCover('Clean Code', 'Martin', { fetchFn: net })).resolves.toBeNull();
    });

    it("topilgan kitob nomi boshqa kitobniki bo'lsa — noto'g'ri muqova olinmaydi", async () => {
      const net = fakeNet({ search: { docs: [{ title: 'Dirty Laundry', cover_i: 9 }] } });
      await expect(findRealCover('Clean Code', 'Martin', { fetchFn: net })).resolves.toBeNull();
    });

    it("birinchi natija mos kelmasa, keyingi mos natijani oladi", async () => {
      const net = fakeNet({ search: { docs: [{ title: 'Boshqa', cover_i: 1 }, { title: 'Clean Code', cover_i: 2 }] } });
      await findRealCover('Clean Code', 'Martin', { fetchFn: net });
      expect(net.mock.calls[1][0]).toContain('/b/id/2-L.jpg');
    });

    it("rasm yuklanmasa (404) — null", async () => {
      await expect(findRealCover('Clean Code', 'Martin', { fetchFn: fakeNet({ imageStatus: 404 }) })).resolves.toBeNull();
    });

    it("rasm o'rniga HTML xato sahifasi kelsa (JPEG emas) — null", async () => {
      const html = Buffer.from('<html>' + 'x'.repeat(5000) + '</html>');
      await expect(findRealCover('Clean Code', 'Martin', { fetchFn: fakeNet({ image: html }) })).resolves.toBeNull();
    });

    it("rasm juda kichik bo'lsa (bo'sh/yo'q rasm) — null", async () => {
      await expect(findRealCover('Clean Code', 'Martin', { fetchFn: fakeNet({ image: jpeg(100) }) })).resolves.toBeNull();
    });

    it("nom bo'sh yoki faqat probel bo'lsa — internetga umuman chiqmaydi", async () => {
      const net = fakeNet();
      await expect(findRealCover('   ', 'Martin', { fetchFn: net })).resolves.toBeNull();
      await expect(findRealCover('', '', { fetchFn: net })).resolves.toBeNull();
      expect(net).not.toHaveBeenCalled();
    });

    it("fetch umuman mavjud bo'lmasa (eski Node) — null", async () => {
      const original = globalThis.fetch;
      (globalThis as any).fetch = undefined;
      try {
        await expect(findRealCover('Clean Code', 'Martin')).resolves.toBeNull();
      } finally {
        globalThis.fetch = original;
      }
    });
  });

  it("maxsus belgili nom (&, ?, # va apostrof) so'rovda to'g'ri kodlanadi", async () => {
    const net = fakeNet({ search: { docs: [] } });
    await findRealCover("Guns & Germs? #1 O'tkan", "D'Arc", { fetchFn: net });
    const url = net.mock.calls[0][0] as string;
    expect(url).toContain('title=Guns%20%26%20Germs%3F%20%231%20O\'tkan');
    expect(url).not.toContain('Germs?');
  });

  it("muallif berilmasa, so'rovda author qismi bo'lmaydi", async () => {
    const net = fakeNet({ search: { docs: [] } });
    await findRealCover('Clean Code', '', { fetchFn: net });
    expect(net.mock.calls[0][0]).not.toContain('author=');
  });
});

describe('titleMatches — nom mosligini tekshirish', () => {
  it.each([
    ['Clean Code', 'Clean Code', true],
    ['clean code', 'CLEAN CODE!', true],
    ['The Hobbit', 'The Hobbit: or There and Back Again', true],
    ['Clean Code', 'Clean Code: A Handbook of Agile Software Craftsmanship', true],
    ['Clean Code', 'Dirty Code', false],
    ['Dune', 'Dune Messiah', true],
    ['Dune', 'Dunedin travel guide', false],
    ['Ona', 'Mother', false],
    ['', 'Clean Code', false],
    ['Clean Code', '', false],
  ])('"%s" va "%s" → %s', (wanted, found, expected) => {
    expect(titleMatches(wanted, found)).toBe(expected);
  });
});

describe('isJpeg', () => {
  it("faqat FF D8 FF bilan boshlangan faylni JPEG deb biladi", () => {
    expect(isJpeg(jpeg())).toBe(true);
    expect(isJpeg(Buffer.from('GIF89a'))).toBe(false);
    expect(isJpeg(Buffer.alloc(0))).toBe(false);
    expect(isJpeg(Buffer.from([0xff, 0xd8]))).toBe(false);
  });
});
