import { BadRequestException } from '@nestjs/common';
import { existsSync, readFileSync, rmSync } from 'fs';
import { join } from 'path';
import { Readable } from 'stream';
import { coverUpload, UPLOADS_DIR } from './cover-upload';

afterAll(() => rmSync(UPLOADS_DIR, { recursive: true, force: true }));

describe('coverUpload', () => {
  it("UPLOADS_DIR muhit o'zgaruvchisidan olinadi", () => {
    expect(UPLOADS_DIR).toBe(process.env.UPLOADS_DIR);
  });

  it('fayl hajmi 5 MB bilan cheklangan', () => {
    expect(coverUpload.limits.fileSize).toBe(5 * 1024 * 1024);
  });

  describe('fileFilter', () => {
    it.each(['image/jpeg', 'image/png', 'image/webp'])('%s qabul qilinadi', (mimetype) => {
      const cb = jest.fn();
      coverUpload.fileFilter({}, { mimetype }, cb);
      expect(cb).toHaveBeenCalledWith(null, true);
    });

    it.each(['image/gif', 'image/svg+xml', 'application/pdf', 'text/plain', 'application/x-msdownload'])(
      '%s rad etiladi',
      (mimetype) => {
        const cb = jest.fn();
        coverUpload.fileFilter({}, { mimetype }, cb);
        expect(cb).toHaveBeenCalledWith(expect.any(BadRequestException), false);
      },
    );
  });

  describe('storage', () => {
    it("faylni UPLOADS_DIR/covers ga tasodifiy nom bilan yozadi, kengaytmani saqlaydi", async () => {
      const file: any = {
        originalname: 'Mening Rasmim.PNG',
        mimetype: 'image/png',
        stream: Readable.from([Buffer.from('rasm-malumoti')]),
      };

      const info: any = await new Promise((resolve, reject) => {
        (coverUpload.storage as any)._handleFile({}, file, (err: Error, i: any) => (err ? reject(err) : resolve(i)));
      });

      expect(info.filename).toMatch(/^[0-9a-f-]{36}\.png$/); // uuid + kichik harfli kengaytma
      expect(info.destination).toBe(join(UPLOADS_DIR, 'covers'));
      expect(existsSync(info.path)).toBe(true);
      expect(readFileSync(info.path, 'utf8')).toBe('rasm-malumoti');
    });

    it('bir xil nomli ikki fayl bir-birini ustidan yozmaydi', async () => {
      const save = () =>
        new Promise<any>((resolve, reject) => {
          const file: any = { originalname: 'a.jpg', stream: Readable.from([Buffer.from('x')]) };
          (coverUpload.storage as any)._handleFile({}, file, (e: Error, i: any) => (e ? reject(e) : resolve(i)));
        });

      const [a, b] = await Promise.all([save(), save()]);

      expect(a.filename).not.toBe(b.filename);
    });
  });
});
