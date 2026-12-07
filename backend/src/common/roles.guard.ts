import {
  CanActivate, ExecutionContext, ForbiddenException, Injectable, Optional, UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../auth/user.entity';
import { ROLES_KEY } from './roles.decorator';

const CACHE_MS = 15_000; // har so'rovda bazaga bormaslik uchun: blok/rol o'zgarishi eng ko'pi bilan 15 soniyada kuchga kiradi
const CACHE_MAX = 5_000;

interface Live { role: string; isActive: boolean; validAfter: number }

@Injectable()
export class RolesGuard implements CanActivate {
  private cache = new Map<number, { at: number; live: Live | null }>();

  constructor(
    private reflector: Reflector,
    private jwt: JwtService,
    @Optional() @InjectRepository(User) private users?: Repository<User>,
  ) {}

  /** Foydalanuvchining haqiqiy holati (bazadan, qisqa keshlanadi). null — foydalanuvchi o'chirilgan. */
  private async live(id: number, now: number): Promise<Live | null | undefined> {
    if (!this.users) return undefined; // repo yo'q (unit test) — faqat token tekshiriladi
    const hit = this.cache.get(id);
    if (hit && now - hit.at < CACHE_MS) return hit.live;
    const u = await this.users.findOne({ where: { id }, select: ['id', 'role', 'isActive', 'tokenValidAfter'] });
    const live = u ? { role: u.role, isActive: u.isActive !== false, validAfter: u.tokenValidAfter ? new Date(u.tokenValidAfter).getTime() : 0 } : null;
    if (this.cache.size >= CACHE_MAX) this.cache.clear();
    this.cache.set(id, { at: now, live });
    return live;
  }

  /** Foydalanuvchi o'zgargach keshni darrov tozalash uchun (parol o'zgardi, bloklandi...) */
  forget(id: number) { this.cache.delete(id); }

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const roles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      ctx.getHandler(),
      ctx.getClass(),
    ]);
    if (roles?.includes('public')) return true; // ochiq eshik

    const req = ctx.switchToHttp().getRequest();
    const header: string = req.headers.authorization ?? '';
    const [scheme, token] = header.split(' ');
    if (!token || scheme?.toLowerCase() !== 'bearer') throw new UnauthorizedException('Token kerak');
    try {
      req.user = await this.jwt.verifyAsync(token, { algorithms: ['HS256'] });
    } catch {
      throw new UnauthorizedException('Token yaroqsiz yoki muddati o\'tgan');
    }

    const live = await this.live(Number(req.user.sub), Date.now());
    if (live === null) throw new UnauthorizedException('Hisob topilmadi');
    if (live) {
      if (!live.isActive) throw new ForbiddenException('Hisob bloklangan. Admin bilan bog\'laning');
      // Parol o'zgargach eski tokenlar yaroqsiz (iat soniyada hisoblanadi, shu sababli 1 soniya aniqlik)
      if (live.validAfter && (Number(req.user.iat) || 0) * 1000 < live.validAfter - 999) {
        throw new UnauthorizedException('Sessiya tugagan. Qayta kiring');
      }
      req.user.role = live.role; // rol o'zgargan bo'lsa — bazadagi haqiqiy rol amal qiladi
    }
    if (roles?.length && !roles.includes(req.user.role)) {
      throw new ForbiddenException('Bu amal uchun ruxsat yo\'q');
    }
    return true;
  }
}
