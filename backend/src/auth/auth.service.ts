import { createHash, randomBytes } from 'crypto';
import {
  BadRequestException, ConflictException, ForbiddenException, Injectable, OnModuleInit, Optional, UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { MoreThan, Repository } from 'typeorm';
import { LoginAttempts, tooManyAttempts } from '../common/login-attempts';
import { MailService } from '../common/mail.service';
import { passwordProblem } from '../common/password-policy';
import { Role } from '../common/role.enum';
import { ForgotPasswordDto, LoginDto, RegisterDto, ResetPasswordDto } from './auth.dto';
import { User } from './user.entity';

const RESET_TTL_MS = 30 * 60 * 1000;
// Mavjud bo'lmagan foydalanuvchi uchun ham bcrypt hisoblanadi: javob vaqtidan foydalanuvchi bor-yo'qligi bilinmasin
const DUMMY_HASH = bcrypt.hashSync('dummy-password-for-timing', 10);
const hashToken = (t: string) => createHash('sha256').update(t).digest('hex');

@Injectable()
export class AuthService implements OnModuleInit {
  constructor(
    @InjectRepository(User) private users: Repository<User>,
    private jwt: JwtService,
    @Optional() private mail?: MailService,
  ) {}

  private attempts = new LoginAttempts();

  /** Birinchi ishga tushishda admin yaratiladi (.env: ADMIN_USERNAME / ADMIN_PASSWORD) */
  async onModuleInit() {
    const username = process.env.ADMIN_USERNAME || 'admin';
    if (await this.users.findOneBy({ username })) return;
    const password = await bcrypt.hash(process.env.ADMIN_PASSWORD || 'admin12345', 10);
    await this.users.save(this.users.create({ username, password, role: Role.ADMIN }));
    console.log(`Admin yaratildi: ${username}`);
  }

  async register(dto: RegisterDto) {
    const weak = passwordProblem(dto.password, dto.username);
    if (weak) throw new BadRequestException(weak);
    if (await this.users.findOneBy({ username: dto.username })) {
      throw new ConflictException('Bu username band');
    }
    if (dto.email && (await this.users.findOneBy({ email: dto.email }))) {
      throw new ConflictException('Bu email band');
    }
    const password = await bcrypt.hash(dto.password, 10);
    const user = await this.users.save(this.users.create({
      username: dto.username, password, role: Role.USER, ...(dto.email ? { email: dto.email } : {}),
    }));
    return this.tokenFor(user);
  }

  async login(dto: LoginDto, ip = 'unknown') {
    const wait = this.attempts.retryAfter(dto.username, ip);
    if (wait) throw tooManyAttempts(wait);
    const user = await this.users.findOneBy({ username: dto.username });
    const ok = await bcrypt.compare(dto.password, user?.password ?? DUMMY_HASH);
    if (!user || !ok) {
      this.attempts.fail(dto.username, ip);
      throw new UnauthorizedException('Username yoki parol noto\'g\'ri');
    }
    if (user.isActive === false) throw new ForbiddenException('Hisob bloklangan. Admin bilan bog\'laning');
    this.attempts.success(dto.username, ip);
    return this.tokenFor(user);
  }

  /** Parolni tiklash havolasini emailga yuboradi. Email bor-yo'qligi sezdirilmaydi (har doim bir xil javob). */
  async forgotPassword(dto: ForgotPasswordDto) {
    const user = await this.users.findOneBy({ email: dto.email });
    if (user && user.isActive !== false) {
      const token = randomBytes(32).toString('hex');
      await this.users.update(user.id, {
        resetTokenHash: hashToken(token),
        resetExpiresAt: new Date(Date.now() + RESET_TTL_MS),
      });
      const base = (process.env.APP_URL || 'http://localhost:8080').replace(/\/$/, '');
      await this.mail?.send({
        to: dto.email,
        subject: 'KitobShop: parolni tiklash',
        text: `Parolni tiklash uchun havola (30 daqiqa amal qiladi):\n${base}/?reset=${token}\n\nAgar siz so'ramagan bo'lsangiz, bu xatni e'tiborsiz qoldiring.`,
      });
    }
    return { message: "Agar bu email ro'yxatdan o'tgan bo'lsa, tiklash havolasi yuborildi" };
  }

  async resetPassword(dto: ResetPasswordDto) {
    const user = await this.users.findOne({
      where: { resetTokenHash: hashToken(dto.token), resetExpiresAt: MoreThan(new Date()) },
    });
    if (!user) throw new BadRequestException("Havola yaroqsiz yoki muddati o'tgan");
    const weak = passwordProblem(dto.password, user.username);
    if (weak) throw new BadRequestException(weak);
    await this.users.update(user.id, {
      password: await bcrypt.hash(dto.password, 10), resetTokenHash: null, resetExpiresAt: null, tokenValidAfter: new Date(),
    });
    return { message: "Parol yangilandi. Endi yangi parol bilan kiring" };
  }

  private tokenFor(user: User) {
    const payload = { sub: user.id, username: user.username, role: user.role };
    return {
      access_token: this.jwt.sign(payload),
      user: { id: user.id, username: user.username, role: user.role },
    };
  }
}
