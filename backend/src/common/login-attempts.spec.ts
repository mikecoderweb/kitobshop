import { LoginAttempts, tooManyAttempts } from './login-attempts';

const L = { perPair: 3, perIp: 6, perUser: 8, windowMs: 1000, lockMs: 2000 };

describe('LoginAttempts', () => {
  it("juftlik (foydalanuvchi+IP) limitga yetgach bloklanadi, muddat o'tgach ochiladi", () => {
    const a = new LoginAttempts(L);
    for (let i = 0; i < 3; i++) { expect(a.retryAfter('ali', '1.1.1.1', 0)).toBe(0); a.fail('ali', '1.1.1.1', 0); }
    expect(a.retryAfter('ali', '1.1.1.1', 10)).toBe(2);
    expect(a.retryAfter('ali', '1.1.1.1', 2001)).toBe(0);
  });

  it("begona IP haqiqiy foydalanuvchini bloklay olmaydi (faqat o'zining juftligi)", () => {
    const a = new LoginAttempts(L);
    for (let i = 0; i < 3; i++) a.fail('ali', '6.6.6.6', 0);
    expect(a.retryAfter('ali', '6.6.6.6', 1)).toBeGreaterThan(0);
    expect(a.retryAfter('ali', '1.1.1.1', 1)).toBe(0);
  });

  it("bitta IP turli nomlarni sinasa (credential stuffing) IP bo'yicha bloklanadi", () => {
    const a = new LoginAttempts(L);
    for (let i = 0; i < 6; i++) a.fail(`user${i}`, '9.9.9.9', 0);
    expect(a.retryAfter('yangi', '9.9.9.9', 1)).toBeGreaterThan(0);
    expect(a.retryAfter('yangi', '8.8.8.8', 1)).toBe(0);
  });

  it("turli IP'lardan taqsimlangan hujum foydalanuvchi bo'yicha bloklanadi; nom registrga bog'liq emas", () => {
    const a = new LoginAttempts(L);
    for (let i = 0; i < 8; i++) a.fail(i % 2 ? 'ADMIN' : 'admin', `10.0.0.${i}`, 0);
    expect(a.retryAfter('Admin', '10.0.0.200', 1)).toBeGreaterThan(0);
  });

  it("oyna tugagach hisob nolga tushadi; muvaffaqiyat juftlik hisobini tozalaydi", () => {
    const a = new LoginAttempts(L);
    a.fail('ali', '1.1.1.1', 0); a.fail('ali', '1.1.1.1', 0);
    a.fail('ali', '1.1.1.1', 5000); // yangi oyna
    expect(a.retryAfter('ali', '1.1.1.1', 5001)).toBe(0);
    a.fail('ali', '1.1.1.1', 5002);
    a.success('ali', '1.1.1.1');
    a.fail('ali', '1.1.1.1', 5003); a.fail('ali', '1.1.1.1', 5004);
    expect(a.retryAfter('ali', '1.1.1.1', 5005)).toBe(0);
  });

  it("xotira cheksiz o'smaydi (prune)", () => {
    const a = new LoginAttempts(L);
    for (let i = 0; i < 100; i++) a.fail(`u${i}`, `ip${i}`, 0);
    a.prune(10_000);
    expect(a.size).toBe(0);
  });

  it("429 xatosi o'zbekcha xabar bilan", () => {
    const e = tooManyAttempts(900);
    expect(e.getStatus()).toBe(429);
    expect(JSON.stringify(e.getResponse())).toMatch(/15 daqiqa/);
  });
});
