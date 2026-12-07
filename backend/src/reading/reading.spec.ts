import 'reflect-metadata';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { ROLES_KEY } from '../common/roles.decorator';
import { ReadingController } from './reading.controller';
import { CreateNoteDto, ProgressDto, SetListDto } from './reading.dto';
import { MAX_NOTES_PER_BOOK, ReadingService } from './reading.service';

function make({ bookExists = true, count = 0, progress = null as any } = {}) {
  const notes: any = {
    find: jest.fn().mockResolvedValue([{ id: 1, pos: 5 }]), countBy: jest.fn().mockResolvedValue(count),
    create: jest.fn((x) => x), save: jest.fn(async (x) => ({ id: 9, ...x })), delete: jest.fn().mockResolvedValue({ affected: 1 }),
  };
  const prog: any = {
    findOneBy: jest.fn().mockResolvedValue(progress), create: jest.fn((x) => x), save: jest.fn(async (x) => ({ id: 3, ...x })), update: jest.fn(),
  };
  const books: any = { existsBy: jest.fn().mockResolvedValue(bookExists) };
  const lists: any = {
    find: jest.fn().mockResolvedValue([{ bookId: 1, list: 'later' }, { bookId: 2, list: 'done' }, { bookId: 3, list: 'later' }]),
    findOneBy: jest.fn().mockResolvedValue(null), create: jest.fn((x) => x), save: jest.fn(async (x) => x), update: jest.fn(), delete: jest.fn(),
  };
  return { svc: new ReadingService(notes, prog, books, lists), notes, prog, lists };
}

describe('ReadingService', () => {
  it("qayd va joyni birga qaytaradi (faqat shu foydalanuvchiniki)", async () => {
    const { svc, notes } = make({ progress: { page: 4 } });
    expect(await svc.get(7, 3)).toEqual({ notes: [{ id: 1, pos: 5 }], progress: { page: 4 } });
    expect(notes.find).toHaveBeenCalledWith(expect.objectContaining({ where: { userId: 7, bookId: 3 } }));
  });

  it("qayd qo'shadi: matn kesiladi, pos bo'lmasa null", async () => {
    const { svc, notes } = make();
    await svc.addNote(7, 3, { text: '  salom ' });
    expect(notes.save).toHaveBeenCalledWith({ userId: 7, bookId: 3, pos: null, text: 'salom' });
  });

  it("kitob yo'q bo'lsa 404; chegaradan oshsa 400", async () => {
    await expect(make({ bookExists: false }).svc.addNote(7, 3, {})).rejects.toBeInstanceOf(NotFoundException);
    await expect(make({ count: MAX_NOTES_PER_BOOK }).svc.addNote(7, 3, {})).rejects.toBeInstanceOf(BadRequestException);
  });

  it("boshqa odamning qaydini o'chirib bo'lmaydi (userId bilan filtr)", async () => {
    const { svc, notes } = make();
    await svc.removeNote(7, 9);
    expect(notes.delete).toHaveBeenCalledWith({ id: 9, userId: 7 });
    notes.delete.mockResolvedValue({ affected: 0 });
    await expect(svc.removeNote(8, 9)).rejects.toBeInstanceOf(NotFoundException);
  });

  it("joy: yo'q bo'lsa yaratadi, bor bo'lsa faqat berilgan maydonni yangilaydi", async () => {
    const a = make();
    await a.svc.saveProgress(7, 3, { time: 90 });
    expect(a.prog.save).toHaveBeenCalledWith({ userId: 7, bookId: 3, time: 90 });
    const b = make({ progress: { id: 5, page: 2, time: 10 } });
    const res: any = await b.svc.saveProgress(7, 3, { time: 99, page: undefined });
    expect(b.prog.update).toHaveBeenCalledWith({ id: 5 }, { time: 99 });
    expect(res).toMatchObject({ page: 2, time: 99 });
  });
});

describe('reading DTO va ruxsatlar', () => {
  it('DTO: manfiy, kasr va juda uzun qiymatlarni rad etadi', async () => {
    expect(await validate(plainToInstance(CreateNoteDto, { pos: 10, text: 'ok' }))).toHaveLength(0);
    expect((await validate(plainToInstance(CreateNoteDto, { pos: -1 }))).length).toBeGreaterThan(0);
    expect((await validate(plainToInstance(CreateNoteDto, { pos: 1.5 }))).length).toBeGreaterThan(0);
    expect((await validate(plainToInstance(CreateNoteDto, { text: 'x'.repeat(501) }))).length).toBeGreaterThan(0);
    expect(await validate(plainToInstance(ProgressDto, { page: 3, time: 0, dur: 100 }))).toHaveLength(0);
    expect((await validate(plainToInstance(ProgressDto, { page: 0 }))).length).toBeGreaterThan(0);
  });

  it("hamma endpoint faqat kirgan foydalanuvchiga, 'public' emas", () => {
    ['get', 'addNote', 'removeNote', 'saveProgress'].forEach((m) => {
      expect(Reflect.getMetadata(ROLES_KEY, (ReadingController.prototype as any)[m])).toEqual(['admin', 'user']);
    });
  });
});

describe('ReadingService — to\'plamlar', () => {
  it("to'plamlarni guruhlab qaytaradi", async () => {
    expect(await make().svc.lists(7)).toEqual({ later: [1, 3], done: [2] });
  });
  it("yangi kitobni qo'shadi; bor bo'lsa to'plamini almashtiradi; bir xil bo'lsa tegmaydi", async () => {
    const a = make();
    await a.svc.setList(7, 3, 'later');
    expect(a.lists.save).toHaveBeenCalledWith({ userId: 7, bookId: 3, list: 'later' });
    const b = make();
    b.lists.findOneBy.mockResolvedValue({ id: 5, list: 'later' });
    await b.svc.setList(7, 3, 'done');
    expect(b.lists.update).toHaveBeenCalledWith({ id: 5 }, { list: 'done' });
    b.lists.update.mockClear();
    await b.svc.setList(7, 3, 'later');
    expect(b.lists.update).not.toHaveBeenCalled();
  });
  it("null — to'plamdan chiqaradi (faqat o'zinikini); kitob yo'q bo'lsa 404", async () => {
    const a = make();
    await a.svc.setList(7, 3, null);
    expect(a.lists.delete).toHaveBeenCalledWith({ userId: 7, bookId: 3 });
    await expect(make({ bookExists: false }).svc.setList(7, 3, 'done')).rejects.toBeInstanceOf(NotFoundException);
  });
  it("DTO noto'g'ri to'plam nomini rad etadi; yo'llar himoyalangan", async () => {
    expect(await validate(plainToInstance(SetListDto, { list: 'x' }))).not.toHaveLength(0);
    expect(await validate(plainToInstance(SetListDto, { list: 'later' }))).toHaveLength(0);
    expect(await validate(plainToInstance(SetListDto, { list: null }))).toHaveLength(0);
    expect(Reflect.getMetadata(ROLES_KEY, ReadingController.prototype.setList)).toEqual(['admin', 'user']);
    expect(Reflect.getMetadata(ROLES_KEY, ReadingController.prototype.lists)).toEqual(['admin', 'user']);
  });
});
