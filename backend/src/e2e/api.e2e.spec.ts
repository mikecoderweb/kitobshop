import { INestApplication, ValidationPipe } from '@nestjs/common';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { rmSync } from 'fs';
import request from 'supertest';
import { AuthController } from '../auth/auth.controller';
import { AuthService } from '../auth/auth.service';
import { User } from '../auth/user.entity';
import { BookController } from '../book/book.controller';
import { Book } from '../book/book.entity';
import { BookService } from '../book/book.service';
import { CategoryController } from '../category/category.controller';
import { Category } from '../category/category.entity';
import { CategoryService } from '../category/category.service';
import { UPLOADS_DIR } from '../common/cover-upload';
import { ResponseInterceptor } from '../common/response.interceptor';
import { RolesGuard } from '../common/roles.guard';
import { OrderController } from '../order/order.controller';
import { Order } from '../order/order.entity';
import { OrderService } from '../order/order.service';
import { NotificationService } from '../notification/notification.service';

/**
 * To'liq HTTP oqimi: haqiqiy controller + guard + interceptor + ValidationPipe + multer.
 * Faqat baza (repository) mock qilingan, shuning uchun PostgreSQL kerak emas.
 */
const book = {
  id: 1, title: "O'tkan kunlar", author: 'Abdulla Qodiriy', price: 45000,
  is_featured: true, categoryId: 1, coverUrl: '/uploads/covers/b1.jpg', format: 'physical', contentFile: null, category: { id: 1, name: 'Adabiyot' },
};

let app: INestApplication;
let jwt: JwtService;
let books: any, cats: any, orders: any, users: any;
let adminToken: string;
let userToken: string;

const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

beforeEach(async () => {
  const repo = () => ({
    find: jest.fn().mockResolvedValue([]),
    findOne: jest.fn(),
    create: jest.fn((x) => ({ ...x })),
    save: jest.fn(async (x) => ({ id: 10, ...x })),
    update: jest.fn(),
    delete: jest.fn(),
    existsBy: jest.fn(),
    findOneBy: jest.fn(),
  });
  books = repo();
  cats = repo();
  orders = repo();
  users = {
    // AuthService.onModuleInit: admin "bor" deb hisoblanadi, shuning uchun yaratilmaydi
    findOneBy: jest.fn().mockResolvedValue({ id: 1, username: 'admin' }),
    // RolesGuard: tokendagi foydalanuvchi bazada bor, faol va roli mos
    findOne: jest.fn(async ({ where }) => ({ id: where.id, role: where.id === 1 ? 'admin' : 'user', isActive: true, tokenValidAfter: null })),
    create: jest.fn((x) => ({ ...x })),
    save: jest.fn(async (x) => ({ id: 2, ...x })),
  };

  const moduleRef = await Test.createTestingModule({
    imports: [JwtModule.register({ secret: 'test-secret', signOptions: { expiresIn: '1d' } })],
    controllers: [BookController, CategoryController, OrderController, AuthController],
    providers: [
      BookService, CategoryService, OrderService, AuthService,
      { provide: getRepositoryToken(Book), useValue: books },
      { provide: getRepositoryToken(Category), useValue: cats },
      { provide: getRepositoryToken(Order), useValue: orders },
      { provide: getRepositoryToken(User), useValue: users },
      { provide: NotificationService, useValue: { notify: jest.fn() } },
      { provide: APP_GUARD, useClass: RolesGuard },
      { provide: APP_INTERCEPTOR, useClass: ResponseInterceptor },
    ],
  }).compile();

  app = moduleRef.createNestApplication();
  app.setGlobalPrefix('api/v1');
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  await app.init();

  jwt = app.get(JwtService);
  adminToken = jwt.sign({ sub: 1, username: 'admin', role: 'admin' });
  userToken = jwt.sign({ sub: 2, username: 'ali', role: 'user' });
});

afterEach(async () => {
  await app.close();
});

afterAll(() => rmSync(UPLOADS_DIR, { recursive: true, force: true }));

describe('Kitoblar (ochiq o\'qish)', () => {
  it('GET /book — tokensiz ishlaydi va javob { statusCode, data } shaklida', async () => {
    books.find.mockResolvedValue([book]);

    const res = await request(app.getHttpServer()).get('/api/v1/book').expect(200);

    expect(res.body).toEqual({ statusCode: 200, data: [{ ...book, rating: null, reviewCount: 0 }] });
  });

  it("GET /book/featured — ':id' deb o'qilmaydi, faqat top kitoblarni so'raydi", async () => {
    books.find.mockResolvedValue([book]);

    const res = await request(app.getHttpServer()).get('/api/v1/book/featured').expect(200);

    expect(res.body.data).toEqual([{ ...book, rating: null, reviewCount: 0 }]);
  });

  it('GET /book/:id — topilsa kitobni qaytaradi', async () => {
    books.findOne.mockResolvedValue(book);

    const res = await request(app.getHttpServer()).get('/api/v1/book/1').expect(200);

    expect(res.body.data.title).toBe("O'tkan kunlar");
  });

  it("GET /book/:id — topilmasa 404", async () => {
    books.findOne.mockResolvedValue(null);

    const res = await request(app.getHttpServer()).get('/api/v1/book/999').expect(404);

    expect(res.body.message).toBe('Topilmadi');
  });

  it("GET /book/abc — id son bo'lmasa 400", async () => {
    await request(app.getHttpServer()).get('/api/v1/book/abc').expect(400);
  });
});

describe('Kitob qo\'shish / o\'zgartirish / o\'chirish (faqat admin)', () => {
  const valid = { title: 'Yangi kitob', author: 'Muallif', price: 50000, categoryId: 1 };

  it('tokensiz — 401', async () => {
    await request(app.getHttpServer()).post('/api/v1/book').send(valid).expect(401);
    expect(books.save).not.toHaveBeenCalled();
  });

  it('yaroqsiz token — 401', async () => {
    await request(app.getHttpServer()).post('/api/v1/book').set(bearer('soxta.token.bor')).send(valid).expect(401);
  });

  it("muddati o'tgan token — 401", async () => {
    const expired = jwt.sign({ sub: 1, username: 'admin', role: 'admin' }, { expiresIn: '-10s' });
    await request(app.getHttpServer()).post('/api/v1/book').set(bearer(expired)).send(valid).expect(401);
  });

  it("oddiy user — 403", async () => {
    await request(app.getHttpServer()).post('/api/v1/book').set(bearer(userToken)).send(valid).expect(403);
    expect(books.save).not.toHaveBeenCalled();
  });

  it("admin + to'g'ri ma'lumot — 201 va saqlanadi", async () => {
    const res = await request(app.getHttpServer()).post('/api/v1/book').set(bearer(adminToken)).send(valid).expect(201);

    expect(res.body.data).toMatchObject({ id: 10, title: 'Yangi kitob', price: 50000 });
    expect(books.save).toHaveBeenCalled();
  });

  it("admin + noto'g'ri ma'lumot — 400 va xatolar ro'yxati", async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/book')
      .set(bearer(adminToken))
      .send({ title: 'Faqat nom', price: -5 })
      .expect(400);

    expect(Array.isArray(res.body.message)).toBe(true);
    expect(res.body.message.length).toBeGreaterThanOrEqual(2);
    expect(books.save).not.toHaveBeenCalled();
  });

  it("ValidationPipe whitelist: ortiqcha maydonlar (masalan id, role) bazaga o'tmaydi", async () => {
    await request(app.getHttpServer())
      .post('/api/v1/book')
      .set(bearer(adminToken))
      .send({ ...valid, id: 777, hack: true })
      .expect(201);

    expect(books.create).toHaveBeenCalledWith(valid);
  });

  it('PATCH /book/:id — admin narxni yangilaydi', async () => {
    books.findOne.mockResolvedValue(book);

    await request(app.getHttpServer()).patch('/api/v1/book/1').set(bearer(adminToken)).send({ price: 60000 }).expect(200);

    expect(books.update).toHaveBeenCalledWith(1, { price: 60000 });
  });

  it('PATCH /book/:id — user uchun 403', async () => {
    await request(app.getHttpServer()).patch('/api/v1/book/1').set(bearer(userToken)).send({ price: 1 }).expect(403);
  });

  it("DELETE /book/:id — admin o'chiradi", async () => {
    books.findOne.mockResolvedValue(book);

    const res = await request(app.getHttpServer()).delete('/api/v1/book/1').set(bearer(adminToken)).expect(200);

    expect(res.body.data).toEqual({ deleted: true });
    expect(books.delete).toHaveBeenCalledWith(1);
  });

  it("DELETE /book/:id — tokensiz 401, mavjud bo'lmasa 404", async () => {
    await request(app.getHttpServer()).delete('/api/v1/book/1').expect(401);

    books.findOne.mockResolvedValue(null);
    await request(app.getHttpServer()).delete('/api/v1/book/1').set(bearer(adminToken)).expect(404);
  });
});

describe('Muqova yuklash', () => {
  it('tokensiz — 401', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/book/1/cover')
      .attach('file', Buffer.from('rasm'), { filename: 'a.png', contentType: 'image/png' })
      .expect(401);
  });

  it("fayl yuborilmasa — 400", async () => {
    await request(app.getHttpServer()).post('/api/v1/book/1/cover').set(bearer(adminToken)).expect(400);
    expect(books.update).not.toHaveBeenCalled();
  });

  it("png rasm yuklansa — 201 va coverUrl yangilanadi", async () => {
    books.findOne.mockResolvedValue(book);

    await request(app.getHttpServer())
      .post('/api/v1/book/1/cover')
      .set(bearer(adminToken))
      .attach('file', Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.from('rasm-malumoti')]), { filename: 'cover.png', contentType: 'image/png' })
      .expect(201);

    expect(books.update).toHaveBeenCalledWith(1, {
      coverUrl: expect.stringMatching(/^\/uploads\/covers\/[0-9a-f-]{36}\.png$/),
    });
  });

  it("MIME soxta: 'image/png' deb yuborilgan HTML fayl — 400 (magic bytes tekshiruvi)", async () => {
    books.findOne.mockResolvedValue(book);
    const res = await request(app.getHttpServer())
      .post('/api/v1/book/1/cover')
      .set(bearer(adminToken))
      .attach('file', Buffer.from('<script>alert(1)</script>'), { filename: 'cover.png', contentType: 'image/png' })
      .expect(400);
    expect(JSON.stringify(res.body)).toMatch(/haqiqiy/);
    expect(books.update).not.toHaveBeenCalled();
  });

  it("rasm bo'lmagan fayl (txt) — 400", async () => {
    await request(app.getHttpServer())
      .post('/api/v1/book/1/cover')
      .set(bearer(adminToken))
      .attach('file', Buffer.from('matn'), { filename: 'a.txt', contentType: 'text/plain' })
      .expect(400);

    expect(books.update).not.toHaveBeenCalled();
  });
});

describe('Kategoriyalar', () => {
  it("GET /category — ochiq", async () => {
    cats.find.mockResolvedValue([{ id: 1, name: 'Adabiyot' }]);

    const res = await request(app.getHttpServer()).get('/api/v1/category').expect(200);

    expect(res.body.data).toEqual([{ id: 1, name: 'Adabiyot' }]);
  });

  it('POST /category — tokensiz 401, user 403, admin 201', async () => {
    await request(app.getHttpServer()).post('/api/v1/category').send({ name: 'Tarix' }).expect(401);
    await request(app.getHttpServer()).post('/api/v1/category').set(bearer(userToken)).send({ name: 'Tarix' }).expect(403);
    await request(app.getHttpServer()).post('/api/v1/category').set(bearer(adminToken)).send({ name: 'Tarix' }).expect(201);
  });

  it("POST /category — nom yuborilmasa 400", async () => {
    await request(app.getHttpServer()).post('/api/v1/category').set(bearer(adminToken)).send({}).expect(400);
  });
});

describe('Buyurtmalar', () => {
  const valid = { customer_name: 'Ali', quantity: 2, bookId: 1 };

  it("POST /order — tokensiz, har kim buyurtma bera oladi", async () => {
    books.findOneBy.mockResolvedValue({ id: 1, title: 'Kitob', price: 45000, coverUrl: '/uploads/covers/k.jpg', format: 'physical' });

    const res = await request(app.getHttpServer()).post('/api/v1/order').send(valid).expect(201);

    expect(res.body.data).toMatchObject({ id: 10, customer_name: 'Ali', quantity: 2, bookId: 1 });
    expect(orders.save).toHaveBeenCalled();
  });

  it("POST /order — mavjud bo'lmagan kitob uchun 404", async () => {
    books.findOneBy.mockResolvedValue(null);

    const res = await request(app.getHttpServer()).post('/api/v1/order').send(valid).expect(404);

    expect(res.body.message).toBe('Kitob topilmadi');
    expect(orders.save).not.toHaveBeenCalled();
  });

  it.each([
    ['quantity 0', { ...valid, quantity: 0 }],
    ['quantity manfiy', { ...valid, quantity: -1 }],
    ['quantity kasr', { ...valid, quantity: 1.5 }],
    ['ism yo\'q', { quantity: 1, bookId: 1 }],
    ['bookId yo\'q', { customer_name: 'Ali', quantity: 1 }],
  ])("POST /order — noto'g'ri ma'lumot (%s) — 400", async (_label, body) => {
    await request(app.getHttpServer()).post('/api/v1/order').send(body).expect(400);
    expect(orders.save).not.toHaveBeenCalled();
  });

  it('GET /order — faqat admin ko\'radi', async () => {
    orders.find.mockResolvedValue([{ id: 1, customer_name: 'Ali' }]);

    await request(app.getHttpServer()).get('/api/v1/order').expect(401);
    await request(app.getHttpServer()).get('/api/v1/order').set(bearer(userToken)).expect(403);
    const res = await request(app.getHttpServer()).get('/api/v1/order').set(bearer(adminToken)).expect(200);

    expect(res.body.data).toEqual([{ id: 1, customer_name: 'Ali' }]);
  });
});

describe('Autentifikatsiya', () => {
  it("register — yangi user, roli 'user', token qaytadi", async () => {
    users.findOneBy.mockResolvedValue(null);

    const res = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({ username: 'ali', password: 'sinov-Parol-77' })
      .expect(201);

    expect(typeof res.body.data.access_token).toBe('string');
    expect(res.body.data.user).toMatchObject({ username: 'ali', role: 'user' });
    expect(res.body.data.user.password).toBeUndefined();
  });

  it("register — band username uchun 409", async () => {
    users.findOneBy.mockResolvedValue({ id: 1, username: 'ali' });

    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({ username: 'ali', password: 'sinov-Parol-77' })
      .expect(409);
  });

  it.each([
    ['qisqa username', { username: 'al', password: 'sinov-Parol-77' }],
    ['qisqa parol', { username: 'ali', password: '123' }],
  ])("register — %s uchun 400", async (_label, body) => {
    await request(app.getHttpServer()).post('/api/v1/auth/register').send(body).expect(400);
  });

  it('login → token bilan /auth/me ishlaydi (to\'liq oqim)', async () => {
    const hash = await bcrypt.hash('sinov-Parol-77', 4);
    users.findOneBy.mockResolvedValue({ id: 2, username: 'ali', password: hash, role: 'user' });

    const login = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ username: 'ali', password: 'sinov-Parol-77' })
      .expect(201);

    const me = await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set(bearer(login.body.data.access_token))
      .expect(200);

    expect(me.body.data).toEqual({ id: 2, username: 'ali', role: 'user' });
  });

  it("login — noto'g'ri parol uchun 401", async () => {
    const hash = await bcrypt.hash('sinov-Parol-77', 4);
    users.findOneBy.mockResolvedValue({ id: 2, username: 'ali', password: hash, role: 'user' });

    const res = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ username: 'ali', password: 'xato' })
      .expect(401);

    expect(res.body.message).toBe("Username yoki parol noto'g'ri");
  });

  it('/auth/me — tokensiz 401', async () => {
    await request(app.getHttpServer()).get('/api/v1/auth/me').expect(401);
  });

  it('/auth/me — admin ham, user ham kira oladi', async () => {
    await request(app.getHttpServer()).get('/api/v1/auth/me').set(bearer(adminToken)).expect(200);
    await request(app.getHttpServer()).get('/api/v1/auth/me').set(bearer(userToken)).expect(200);
  });
});
