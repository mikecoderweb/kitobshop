import { r2Configured, safeKey, streamFromR2, whereIs } from './content-store';

const send = jest.fn();
jest.mock('@aws-sdk/client-s3', () => ({
  S3Client: jest.fn(() => ({ send })),
  GetObjectCommand: jest.fn((x) => x),
}));

const env = { R2_ENDPOINT: 'https://x.r2.cloudflarestorage.com', R2_BUCKET: 'b', R2_ACCESS_KEY_ID: 'k', R2_SECRET_ACCESS_KEY: 's' } as any;

function res() {
  const r: any = { headers: {} as any, code: 0, body: null };
  r.status = (c: number) => { r.code = c; return r; };
  r.setHeader = (k: string, v: string) => { r.headers[k] = v; };
  r.json = (b: any) => { r.body = b; return r; };
  r.destroy = jest.fn();
  return r;
}

describe('content-store (R2)', () => {
  it("R2 faqat hamma o'zgaruvchi berilganda yoqiladi", () => {
    expect(r2Configured(env)).toBe(true);
    expect(r2Configured({ ...env, R2_BUCKET: '' })).toBe(false);
    expect(r2Configured({})).toBe(false);
  });
  it("kalit: UUID.pdf mumkin, yo'l almashtirish mumkin emas", () => {
    expect(safeKey('0f14237a-40bf-4a1b-9c2d-1e3f5a7b9c0d.pdf')).toBe(true);
    ['../etc/passwd', 'a/b.pdf', '..', '', '.env', 'a\\b'].forEach((k) => expect(safeKey(k)).toBe(false));
  });
  it("diskda bor bo'lsa disk; yo'q bo'lsa R2 (sozlangan bo'lsa); aks holda missing", () => {
    expect(whereIs(__filename, 'a.pdf', env)).toBe('disk');
    expect(whereIs('/yoq/a.pdf', 'a.pdf', env)).toBe('r2');
    expect(whereIs('/yoq/a.pdf', 'a.pdf', {})).toBe('missing');
    expect(whereIs('/yoq/../x', '../x', env)).toBe('missing');
  });
  it("Range ni uzatadi va 206 + sarlavhalar qaytaradi", async () => {
    process.env.R2_ENDPOINT = env.R2_ENDPOINT; process.env.R2_BUCKET = 'b'; process.env.R2_ACCESS_KEY_ID = 'k'; process.env.R2_SECRET_ACCESS_KEY = 's';
    const { Readable } = require('stream');
    send.mockResolvedValue({ Body: Readable.from(['abc']), ContentLength: 3, ContentRange: 'bytes 0-2/10' });
    const sink: any = new (require('stream').PassThrough)();
    sink.headers = {}; sink.code = 0;
    sink.status = (c: number) => { sink.code = c; return sink; };
    sink.setHeader = (k: string, v: string) => { sink.headers[k] = v; };
    await streamFromR2('a.mp3', 'bytes=0-2', sink);
    expect(send).toHaveBeenCalledWith(expect.objectContaining({ Key: 'a.mp3', Range: 'bytes=0-2' }));
    expect(sink.code).toBe(206);
    expect(sink.headers['Content-Type']).toBe('audio/mpeg');
    expect(sink.headers['Content-Range']).toBe('bytes 0-2/10');
  });
  it("noto'g'ri Range e'tiborsiz; yo'q fayl 404; ombor xatosi 502", async () => {
    const bad = res(); send.mockRejectedValue({ name: 'NoSuchKey' });
    await streamFromR2('a.pdf', 'bytes=abc', bad);
    expect(send).toHaveBeenLastCalledWith(expect.objectContaining({ Range: undefined }));
    expect(bad.code).toBe(404);
    const err = res(); send.mockRejectedValue(new Error('boom'));
    await streamFromR2('a.pdf', undefined, err);
    expect(err.code).toBe(502);
  });
});
