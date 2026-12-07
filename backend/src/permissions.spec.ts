import 'reflect-metadata';
import { AuthController } from './auth/auth.controller';
import { BookController } from './book/book.controller';
import { CategoryController } from './category/category.controller';
import { ROLES_KEY } from './common/roles.decorator';
import { OrderController } from './order/order.controller';

/**
 * Xavfsizlik shartnomasi (README dagi "Eshiklar" jadvali).
 * Kimdir adashib @Roles('admin') ni olib tashlasa yoki ochiq eshikni yopsa, shu test qizarib qoladi.
 */
const rolesOf = (controller: any, method: string): string[] =>
  Reflect.getMetadata(ROLES_KEY, controller.prototype[method]);

const PUBLIC = ['public'];
const ADMIN = ['admin'];

describe('Endpoint ruxsatlari', () => {
  describe.each([
    ['BookController', BookController, { findAll: PUBLIC, featured: PUBLIC, findOne: PUBLIC, create: ADMIN, update: ADMIN, uploadCover: ADMIN, remove: ADMIN }],
    ['CategoryController', CategoryController, { findAll: PUBLIC, findOne: PUBLIC, create: ADMIN, update: ADMIN, remove: ADMIN }],
    ['OrderController', OrderController, { create: PUBLIC, findAll: ADMIN }],
    ['AuthController', AuthController, { register: PUBLIC, login: PUBLIC, me: ['admin', 'user'] }],
  ] as [string, any, Record<string, string[]>][])('%s', (_name, controller, expected) => {
    it.each(Object.entries(expected))('%s → %j', (method, roles) => {
      expect(rolesOf(controller, method)).toEqual(roles);
    });
  });

  it("yozish amallari (POST/PATCH/DELETE) hech qachon 'public' emas, faqat buyurtma berish va auth ochiq", () => {
    const writes: [any, string][] = [
      [BookController, 'create'], [BookController, 'update'], [BookController, 'remove'], [BookController, 'uploadCover'],
      [CategoryController, 'create'], [CategoryController, 'update'], [CategoryController, 'remove'],
      [OrderController, 'findAll'],
    ];
    writes.forEach(([c, m]) => expect(rolesOf(c, m)).not.toContain('public'));
  });
});
