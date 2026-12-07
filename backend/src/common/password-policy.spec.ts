import { passwordProblem } from './password-policy';

describe('passwordProblem', () => {
  it("kuchli parol qabul qilinadi", () => {
    expect(passwordProblem('Kuchli-parol-7', 'ali')).toBeNull();
    expect(passwordProblem('abcabcxyz')).toBeNull();
  });
  it.each([
    ['qisqa', '1234567', /kamida 8/],
    ['juda uzun', 'a1'.repeat(40), /72/],
    ['oddiy', 'Parol123', /oddiy/],
    ['oddiy (katta-kichik)', 'PASSWORD', /oddiy/],
    ['bir xil belgi', 'aaaaaaaa', /3 xil/],
    ['ikki xil belgi', 'abababab', /3 xil/],
  ])('%s rad etiladi', (_n, pw, re) => {
    expect(passwordProblem(pw)).toMatch(re);
  });
  it("foydalanuvchi nomini o'z ichiga olgan parol rad etiladi", () => {
    expect(passwordProblem('Sardor-2026', 'sardor')).toMatch(/foydalanuvchi nomini/);
    expect(passwordProblem('abcdefgh1', 'abcdefgh1')).toMatch(/foydalanuvchi nomini/);
    expect(passwordProblem('Sardor-2026', 'ali')).toBeNull(); // qisqa nom ("ali") ichida bo'lishi muammo emas
  });
});
