import { ArgumentsHost, BadRequestException, Catch, ConflictException } from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { QueryFailedError } from 'typeorm';

/** Postgres cheklov xatolari (takror, mavjud bo'lmagan bog'lanish, son chegarasi) 500 emas, 4xx qaytaradi */
export const toHttpError = (e: any) => {
  if (e?.code === '23505') return new ConflictException("Bunday yozuv allaqachon mavjud");
  if (e?.code === '23503') return new BadRequestException("Bog'langan yozuv topilmadi");
  if (e?.code === '22003') return new BadRequestException('Son juda katta');
  return e;
};

@Catch(QueryFailedError)
export class DbErrorFilter extends BaseExceptionFilter {
  catch(e: QueryFailedError, host: ArgumentsHost) {
    super.catch(toHttpError(e), host);
  }
}
