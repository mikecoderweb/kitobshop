/** Eng ko'p ishlatiladigan zaif parollar (kichik harfda). To'liq ro'yxat emas — eng ko'p uchraydiganlari. */
const COMMON = new Set([
  '12345678', '123456789', '1234567890', 'password', 'password1', 'parol123', 'sinov-Parol-774', 'qwerty123', 'qwertyui', '11111111',
  '00000000', 'abc12345', 'iloveyou', 'admin123', 'admin1234', 'admin12345', 'welcome1', 'letmein1', 'qwertyuiop', '1q2w3e4r',
  '12341234', '87654321', 'kitobshop', 'kitobshop1', 'kitobshop123', 'uzbekistan', 'toshkent', 'samarqand', 'password123',
]);

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 72; // bcrypt chegarasi

/** Muammo bo'lsa o'zbekcha xabar, aks holda null */
export function passwordProblem(password: string, username?: string): string | null {
  if (typeof password !== 'string' || password.length < PASSWORD_MIN) return `Parol kamida ${PASSWORD_MIN} belgidan iborat bo'lsin`;
  if (password.length > PASSWORD_MAX) return `Parol ${PASSWORD_MAX} belgidan oshmasin`;
  const p = password.toLowerCase();
  if (COMMON.has(p)) return "Bu parol juda oddiy — boshqasini tanlang";
  if (new Set(p).size < 3) return "Parolda kamida 3 xil belgi bo'lsin";
  if (username && (p === username.toLowerCase() || (username.length >= 4 && p.includes(username.toLowerCase())))) {
    return "Parol foydalanuvchi nomini o'z ichiga olmasin";
  }
  return null;
}
