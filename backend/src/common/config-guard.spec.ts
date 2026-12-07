import { assertProductionConfig, configProblems } from './config-guard';

const good = { NODE_ENV: 'production', JWT_SECRET: 'k3j2h4g1f0d9s8a7q6w5e4r3', ADMIN_PASSWORD: 'Zx9!kLm2#pQ', DB_PASSWORD: 'Vb7$nQ4wRt2z', APP_URL: 'https://kitob.example.uz' } as any;

describe('config-guard', () => {
  it('kuchli sozlama: muammo yo\'q', () => {
    expect(configProblems(good)).toEqual([]);
    expect(() => assertProductionConfig(good)).not.toThrow();
  });

  it.each(['', 'dev-secret', 'change-me-in-production', 'qisqa'])('zaif JWT_SECRET (%p) topiladi', (s) => {
    expect(configProblems({ ...good, JWT_SECRET: s }).join()).toMatch(/JWT_SECRET/);
  });

  it.each(['', 'admin12345', 'admin', 'password'])('standart admin paroli (%p) topiladi', (p) => {
    expect(configProblems({ ...good, ADMIN_PASSWORD: p }).join()).toMatch(/ADMIN_PASSWORD/);
  });

  it('production\'da zaif sozlama bilan xato beradi', () => {
    expect(() => assertProductionConfig({ NODE_ENV: 'production', JWT_SECRET: 'dev-secret' } as any)).toThrow(/xavfsiz emas/);
  });

  it('development\'da tekshirmaydi; ALLOW_WEAK_SECRETS=true bilan o\'tkazib yuboradi', () => {
    expect(() => assertProductionConfig({ NODE_ENV: 'development' } as any)).not.toThrow();
    expect(() => assertProductionConfig({ NODE_ENV: 'production', ALLOW_WEAK_SECRETS: 'true' } as any)).not.toThrow();
  });
});

describe('config-guard — yangi tekshiruvlar', () => {
  it("standart DB paroli, http APP_URL va qisqa admin paroli topiladi", () => {
    expect(configProblems({ ...good, DB_PASSWORD: 'kitob123' }).join()).toMatch(/DB_PASSWORD/);
    expect(configProblems({ ...good, DB_PASSWORD: undefined }).join()).toMatch(/DB_PASSWORD/);
    // DATABASE_URL berilsa (bulutli baza) alohida DB_PASSWORD talab qilinmaydi
    expect(configProblems({ ...good, DB_PASSWORD: undefined, DATABASE_URL: 'postgres://u:p@h/db?sslmode=require' })).toEqual([]);
    expect(configProblems({ ...good, APP_URL: 'http://kitob.uz' }).join()).toMatch(/APP_URL/);
    expect(configProblems({ ...good, APP_URL: '' }).join()).toMatch(/APP_URL/);
    expect(configProblems({ ...good, ADMIN_PASSWORD: 'Ab1!xy' }).join()).toMatch(/ADMIN_PASSWORD/);
  });
});
