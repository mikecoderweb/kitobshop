import { apiSecurityHeaders, corsOptions, hardenServer, swaggerEnabled } from './security';

describe('security', () => {
  it("CORS: production'da standart yopiq, CORS_ORIGIN berilsa faqat shular, dev'da ochiq", () => {
    expect(corsOptions({ NODE_ENV: 'production' } as any)).toEqual({ origin: false });
    expect(corsOptions({ NODE_ENV: 'production', CORS_ORIGIN: 'https://a.uz, https://b.uz' } as any)).toMatchObject({ origin: ['https://a.uz', 'https://b.uz'] });
    expect(corsOptions({ NODE_ENV: 'development' } as any)).toBeUndefined();
  });
  it("Swagger production'da yopiq, ENABLE_SWAGGER bilan ochiladi", () => {
    expect(swaggerEnabled({ NODE_ENV: 'production' } as any)).toBe(false);
    expect(swaggerEnabled({ NODE_ENV: 'production', ENABLE_SWAGGER: 'true' } as any)).toBe(true);
    expect(swaggerEnabled({ NODE_ENV: 'development' } as any)).toBe(true);
  });
  it("server vaqt chegaralari o'rnatiladi", () => {
    const server: any = {};
    hardenServer({ getHttpServer: () => server } as any, { REQUEST_TIMEOUT_MS: '60000' } as any);
    expect(server).toMatchObject({ headersTimeout: 20000, requestTimeout: 60000, keepAliveTimeout: 5000, maxHeadersCount: 100 });
  });
  it("API javoblari keshlanmaydi va qat'iy CSP bor; /uploads keshlanadi; Swagger CSP'siz", () => {
    const run = (path: string) => { const h: any = {}; apiSecurityHeaders({ path }, { setHeader: (k: string, v: string) => { h[k] = v; } }, () => {}); return h; };
    const api = run('/api/v1/book');
    expect(api['Cache-Control']).toBe('no-store');
    expect(api['Content-Security-Policy']).toMatch(/default-src 'none'/);
    expect(run('/uploads/covers/a.jpg')['Cache-Control']).toBeUndefined();
    expect(run('/uploads/covers/a.jpg')['Content-Security-Policy']).toMatch(/default-src 'none'/);
    expect(run('/api/docs')['Content-Security-Policy']).toBeUndefined();
  });
});
