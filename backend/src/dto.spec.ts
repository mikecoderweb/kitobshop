import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { ForgotPasswordDto, LoginDto, RegisterDto, ResetPasswordDto } from './auth/auth.dto';
import { CreateBookDto, UpdateBookDto } from './book/book.dto';
import { CreateCategoryDto, UpdateCategoryDto } from './category/category.dto';
import { CreateOrderDto } from './order/order.dto';

/** Validatsiyadan o'tmagan maydonlar nomlari */
async function invalidFields(cls: any, plain: object): Promise<string[]> {
  const errors = await validate(plainToInstance(cls, plain));
  return errors.map((e) => e.property).sort();
}

describe('CreateBookDto', () => {
  const valid = { title: "O'tkan kunlar", author: 'Abdulla Qodiriy', price: 45000, categoryId: 1 };

  it("to'g'ri ma'lumot o'tadi", async () => {
    expect(await invalidFields(CreateBookDto, valid)).toEqual([]);
  });

  it('is_featured ixtiyoriy, lekin berilsa boolean bo\'lishi kerak', async () => {
    expect(await invalidFields(CreateBookDto, { ...valid, is_featured: true })).toEqual([]);
    expect(await invalidFields(CreateBookDto, { ...valid, is_featured: 'ha' })).toEqual(['is_featured']);
  });

  it("narx 0 bo'lishi mumkin, manfiy bo'lmaydi", async () => {
    expect(await invalidFields(CreateBookDto, { ...valid, price: 0 })).toEqual([]);
    expect(await invalidFields(CreateBookDto, { ...valid, price: -1 })).toEqual(['price']);
  });

  it("narx matn ko'rinishida kelsa rad etiladi", async () => {
    expect(await invalidFields(CreateBookDto, { ...valid, price: '45000' })).toEqual(['price']);
  });

  it('nom va muallif majburiy', async () => {
    expect(await invalidFields(CreateBookDto, { price: 1000, categoryId: 1 })).toEqual(['author', 'title']);
  });

  it("categoryId butun son bo'lishi kerak", async () => {
    expect(await invalidFields(CreateBookDto, { ...valid, categoryId: 1.5 })).toEqual(['categoryId']);
    expect(await invalidFields(CreateBookDto, { ...valid, categoryId: undefined })).toEqual(['categoryId']);
  });
});

describe('UpdateBookDto (PartialType)', () => {
  it("bo'sh obyekt o'tadi — hamma maydon ixtiyoriy", async () => {
    expect(await invalidFields(UpdateBookDto, {})).toEqual([]);
  });

  it("berilgan maydonlar baribir tekshiriladi", async () => {
    expect(await invalidFields(UpdateBookDto, { price: -5 })).toEqual(['price']);
    expect(await invalidFields(UpdateBookDto, { title: 123 })).toEqual(['title']);
  });
});

describe('CreateOrderDto', () => {
  const valid = { customer_name: 'Ali', quantity: 2, bookId: 1 };

  it("to'g'ri buyurtma o'tadi", async () => {
    expect(await invalidFields(CreateOrderDto, valid)).toEqual([]);
  });

  it("quantity kamida 1 bo'lishi kerak", async () => {
    expect(await invalidFields(CreateOrderDto, { ...valid, quantity: 1 })).toEqual([]);
    expect(await invalidFields(CreateOrderDto, { ...valid, quantity: 0 })).toEqual(['quantity']);
    expect(await invalidFields(CreateOrderDto, { ...valid, quantity: -3 })).toEqual(['quantity']);
  });

  it("quantity butun son bo'lishi kerak", async () => {
    expect(await invalidFields(CreateOrderDto, { ...valid, quantity: 1.5 })).toEqual(['quantity']);
  });

  it('mijoz ismi va bookId majburiy', async () => {
    expect(await invalidFields(CreateOrderDto, { quantity: 1 })).toEqual(['bookId', 'customer_name']);
  });
});

describe('Auth DTO lar', () => {
  it("RegisterDto: username kamida 3, parol kamida 8 belgi", async () => {
    expect(await invalidFields(RegisterDto, { username: 'ali', password: 'parol1234' })).toEqual([]);
    expect(await invalidFields(RegisterDto, { username: 'al', password: 'parol1234' })).toEqual(['username']);
    expect(await invalidFields(RegisterDto, { username: 'ali', password: '1234567' })).toEqual(['password']);
  });

  it("LoginDto: ikkala maydon ham matn bo'lishi kerak", async () => {
    expect(await invalidFields(LoginDto, { username: 'a', password: 'b' })).toEqual([]);
    expect(await invalidFields(LoginDto, {})).toEqual(['password', 'username']);
  });
});

describe('Category DTO lar', () => {
  it('CreateCategoryDto: nom majburiy', async () => {
    expect(await invalidFields(CreateCategoryDto, { name: 'Tarix' })).toEqual([]);
    expect(await invalidFields(CreateCategoryDto, {})).toEqual(['name']);
  });

  it("UpdateCategoryDto: nom ixtiyoriy", async () => {
    expect(await invalidFields(UpdateCategoryDto, {})).toEqual([]);
  });
});

describe('Parol tiklash va email DTO', () => {
  it('RegisterDto: email ixtiyoriy, kichik harfga o\'tadi, noto\'g\'risi rad etiladi', async () => {
    const ok = plainToInstance(RegisterDto, { username: 'ali', password: 'sinov-Parol-77', email: '  Ali@X.UZ ' });
    expect(await validate(ok)).toHaveLength(0);
    expect(ok.email).toBe('ali@x.uz');
    expect(await invalidFields(RegisterDto, { username: 'ali', password: 'sinov-Parol-77' })).toEqual([]);
    expect(await invalidFields(RegisterDto, { username: 'ali', password: 'sinov-Parol-77', email: 'emas' })).toEqual(['email']);
  });

  it('ForgotPasswordDto: faqat to\'g\'ri email', async () => {
    expect(await invalidFields(ForgotPasswordDto, { email: 'a@x.uz' })).toEqual([]);
    expect(await invalidFields(ForgotPasswordDto, { email: 'a' })).toEqual(['email']);
    expect(await invalidFields(ForgotPasswordDto, {})).toEqual(['email']);
  });

  it('ResetPasswordDto: token va kamida 8 belgili parol', async () => {
    const token = 'a'.repeat(64);
    expect(await invalidFields(ResetPasswordDto, { token, password: 'yangi123' })).toEqual([]);
    expect(await invalidFields(ResetPasswordDto, { token: 'qisqa', password: 'yangi123' })).toEqual(['token']);
    expect(await invalidFields(ResetPasswordDto, { token, password: '123' })).toEqual(['password']);
    expect(await invalidFields(ResetPasswordDto, { token, password: 'x'.repeat(73) })).toEqual(['password']);
  });
});
