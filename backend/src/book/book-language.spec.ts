import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateBookDto, UpdateBookDto } from './book.dto';

const base = { title: 'Clean Code', author: 'Robert Martin', price: 90000, categoryId: 1 };
const bad = async (cls: any, plain: object) => (await validate(plainToInstance(cls, plain))).map((e) => e.property);

describe("Kitob tili (language) — tekshiruv qoidalari", () => {
  it("til berilmasa ham kitob qo'shiladi (standart: o'zbekcha)", async () => {
    expect(await bad(CreateBookDto, base)).toEqual([]);
  });
  it.each(['uz', 'ru', 'en', 'tr', 'kk'])("'%s' tili qabul qilinadi", async (language) => {
    expect(await bad(CreateBookDto, { ...base, language })).toEqual([]);
  });
  it.each(['xx', 'EN', '', 'english', ' uz'])("noma'lum til '%s' rad etiladi", async (language) => {
    expect(await bad(CreateBookDto, { ...base, language })).toEqual(['language']);
  });
  it("til son yoki null bo'lsa rad etiladi", async () => {
    expect(await bad(CreateBookDto, { ...base, language: 5 })).toEqual(['language']);
  });
  it("tahrirlashda faqat tilni yuborish mumkin", async () => {
    expect(await bad(UpdateBookDto, { language: 'ru' })).toEqual([]);
    expect(await bad(UpdateBookDto, { language: 'zz' })).toEqual(['language']);
  });
});
