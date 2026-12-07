import { assertSignature, FileKind, kindOfFormat } from '../common/file-signature';
import {
  BadRequestException, Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Req, Res, UploadedFile, UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { contentUpload, CONTENT_DIR, CONTENT_RULES } from '../common/content-upload';
import { streamFromR2, whereIs } from '../common/content-store';
import { rmSync } from 'fs';
import { basename, extname, join } from 'path';
import { coverUpload } from '../common/cover-upload';
import { Roles } from '../common/roles.decorator';
import { CreateBookDto, UpdateBookDto } from './book.dto';
import { isDigital } from './book.listing';
import { BookService } from './book.service';

@ApiTags('book')
@Controller('book')
export class BookController {
  constructor(private service: BookService) {}

  @ApiBearerAuth() @Roles('admin') @Post()
  create(@Body() dto: CreateBookDto) { return this.service.create(dto); }

  /** Ommaviy import (admin): { items: [{ title, author, category, language?, format?, price?, is_featured?, availableCopies? }] } */
  @ApiBearerAuth() @Roles('admin') @Post('import')
  importBooks(@Body() body: { items?: unknown }) {
    return this.service.importMany(body?.items as any);
  }

  /** Do'kon: faqat haqiqiy muqovasi bor kitoblar */
  @Roles('public') @Get()
  findAll() { return this.service.listed(); }

  // Quyidagi yo'llar ':id' dan OLDIN turishi shart
  @ApiBearerAuth() @Roles('admin') @Get('admin/all')
  adminAll() { return this.service.findAll(); }

  @Roles('public') @Get('featured')
  featured() { return this.service.featured(); }

  @Roles('public') @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) { return this.service.publicOne(id); }

  /** Foydalanuvchi uchun: kitob format'i, fayl bormi, ochish huquqi bormi */
  @ApiBearerAuth() @Roles('admin', 'user') @Get(':id/access')
  access(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    return this.service.access(id, req.user);
  }

  /** Raqamli fayl (PDF / audio). Faqat egasi (to'langan buyurtma) yoki admin oladi. */
  @ApiBearerAuth() @Roles('admin', 'user') @Get(':id/content')
  async content(@Param('id', ParseIntPipe) id: number, @Req() req: any, @Res() res: Response) {
    const path = await this.service.contentPath(id, req.user);
    res.setHeader('Cache-Control', 'private, no-store');
    // Interaktiv HTML: skriptlar ishlaydi, lekin sayt cookie/token/storage'ga kira olmaydi
    if (path.toLowerCase().endsWith('.html')) res.setHeader('Content-Security-Policy', 'sandbox allow-scripts');
    // Fayl diskda bo'lmasa va R2 sozlangan bo'lsa — bulutdan oqim qilamiz (hosting'da disk doimiy emas)
    if (whereIs(path, basename(path)) === 'r2') return streamFromR2(basename(path), req.headers.range, res);
    res.sendFile(path, { headers: { 'Content-Disposition': 'inline' } });
  }

  @ApiBearerAuth() @Roles('admin') @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateBookDto) { return this.service.update(id, dto); }

  @ApiBearerAuth() @Roles('admin') @Post(':id/cover')
  @ApiConsumes('multipart/form-data')
  @ApiBody({ schema: { type: 'object', properties: { file: { type: 'string', format: 'binary' } } } })
  @UseInterceptors(FileInterceptor('file', coverUpload))
  uploadCover(@Param('id', ParseIntPipe) id: number, @UploadedFile() file: Express.Multer.File) {
    if (!file) throw new BadRequestException('Rasm fayli kerak (jpg, png yoki webp)');
    assertSignature(file.path, 'image', "Fayl haqiqiy jpg, png yoki webp rasm emas");
    return this.service.update(id, { coverUrl: `/uploads/covers/${file.filename}` });
  }

  /** Admin: e-kitob (PDF) yoki audiokitob faylini yuklaydi */
  @ApiBearerAuth() @Roles('admin') @Post(':id/content')
  @ApiConsumes('multipart/form-data')
  @ApiBody({ schema: { type: 'object', properties: { file: { type: 'string', format: 'binary' } } } })
  @UseInterceptors(FileInterceptor('file', contentUpload))
  async uploadContent(@Param('id', ParseIntPipe) id: number, @UploadedFile() file: Express.Multer.File) {
    if (!file) throw new BadRequestException('Fayl kerak');
    try {
      const book = await this.service.findOne(id);
      if (!isDigital(book)) throw new BadRequestException("Bu kitob qog'oz turida. Avval turini e-kitob yoki audiokitob qiling");
      const rule = CONTENT_RULES[book.format as 'ebook' | 'audiobook' | 'interactive'];
      const ext = extname(file.filename).toLowerCase();
      if (!rule.ext.includes(ext)) throw new BadRequestException(`Bu tur uchun ${rule.ext.join(', ')} fayl kerak`);
      assertSignature(file.path, kindOfFormat(book.format) as FileKind, `Fayl mazmuni ${rule.ext.join('/')} turiga mos emas`);
      return await this.service.update(id, { contentFile: file.filename });
    } catch (e) {
      // Noto'g'ri yuklangan fayl diskda qolib ketmasin
      rmSync(join(CONTENT_DIR, file.filename), { force: true });
      throw e;
    }
  }

  @ApiBearerAuth() @Roles('admin') @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) { return this.service.remove(id); }
}
