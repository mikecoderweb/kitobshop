import { BadRequestException, ConflictException } from '@nestjs/common';
import { toHttpError } from './db-error.filter';

describe('toHttpError', () => {
  it('takroriy yozuv → 409', () => expect(toHttpError({ code: '23505' })).toBeInstanceOf(ConflictException));
  it.each(['23503', '22003'])('%s → 400', (code) => expect(toHttpError({ code })).toBeInstanceOf(BadRequestException));
  it("boshqa xato o'zgarmaydi", () => {
    const e = new Error('x');
    expect(toHttpError(e)).toBe(e);
  });
});
