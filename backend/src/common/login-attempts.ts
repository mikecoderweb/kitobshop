import { HttpException, HttpStatus } from '@nestjs/common';

interface Entry { n: number; first: number; lockedUntil: number }

export interface AttemptLimits { perPair: number; perIp: number; perUser: number; windowMs: number; lockMs: number }
export const DEFAULT_LIMITS: AttemptLimits = { perPair: 5, perIp: 30, perUser: 50, windowMs: 15 * 60_000, lockMs: 15 * 60_000 };
const MAX_ENTRIES = 20_000;

/**
 * Login urinishlarini hisoblaydi (brute-force / credential stuffing himoyasi).
 * Uch kalit: (foydalanuvchi + IP) — 5 xato; IP — 30 xato; foydalanuvchi (hamma IP'lardan) — 50 xato.
 * Faqat (foydalanuvchi + IP) juftligi tez bloklanadi: begona odam boshqa IP'dan haqiqiy foydalanuvchini bloklay olmaydi.
 */
export class LoginAttempts {
  private map = new Map<string, Entry>();
  constructor(private limits: AttemptLimits = DEFAULT_LIMITS) {}

  private keys(username: string, ip: string) {
    const u = username.toLowerCase();
    return [
      [`p:${u}|${ip}`, this.limits.perPair],
      [`i:${ip}`, this.limits.perIp],
      [`u:${u}`, this.limits.perUser],
    ] as [string, number][];
  }

  /** Bloklangan bo'lsa necha soniyadan keyin urinish mumkinligini qaytaradi, aks holda 0 */
  retryAfter(username: string, ip: string, now = Date.now()): number {
    let wait = 0;
    for (const [k] of this.keys(username, ip)) {
      const e = this.map.get(k);
      if (e && e.lockedUntil > now) wait = Math.max(wait, Math.ceil((e.lockedUntil - now) / 1000));
    }
    return wait;
  }

  /** Muvaffaqiyatsiz urinishni yozadi */
  fail(username: string, ip: string, now = Date.now()) {
    if (this.map.size > MAX_ENTRIES) this.prune(now);
    for (const [k, limit] of this.keys(username, ip)) {
      let e = this.map.get(k);
      if (!e || now - e.first > this.limits.windowMs) e = { n: 0, first: now, lockedUntil: 0 };
      e.n++;
      if (e.n >= limit) e.lockedUntil = now + this.limits.lockMs;
      this.map.set(k, e);
    }
  }

  /** Muvaffaqiyatli kirish: shu juftlik hisobi tozalanadi (IP va umumiy hisob saqlanadi) */
  success(username: string, ip: string) { this.map.delete(`p:${username.toLowerCase()}|${ip}`); }

  prune(now = Date.now()) {
    for (const [k, e] of this.map) if (e.lockedUntil <= now && now - e.first > this.limits.windowMs) this.map.delete(k);
    // hali to'lib ketgan bo'lsa (hujum) — eng eskilarini tashlaymiz
    if (this.map.size > MAX_ENTRIES) [...this.map.keys()].slice(0, this.map.size - MAX_ENTRIES / 2).forEach((k) => this.map.delete(k));
  }

  get size() { return this.map.size; }
}

export function tooManyAttempts(seconds: number) {
  return new HttpException(
    { statusCode: 429, message: `Juda ko'p urinish. ${Math.ceil(seconds / 60)} daqiqadan keyin qayta urinib ko'ring` },
    HttpStatus.TOO_MANY_REQUESTS,
    { cause: seconds },
  );
}
