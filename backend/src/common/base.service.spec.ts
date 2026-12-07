import { NotFoundException } from '@nestjs/common';
import { BaseService } from './base.service';

type Item = { id: number; name: string };

function setup(relations: string[] = []) {
  const repo = {
    find: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn((dto) => ({ ...dto })),
    save: jest.fn(async (entity) => ({ id: 1, ...entity })),
    update: jest.fn(),
    delete: jest.fn(),
  };
  const service = new BaseService<Item>(repo as any, relations);
  return { repo, service };
}

describe('BaseService', () => {
  describe('findAll', () => {
    it("ro'yxatni id bo'yicha kamayish tartibida va relations bilan so'raydi", async () => {
      const { repo, service } = setup(['category']);
      repo.find.mockResolvedValue([{ id: 2 }, { id: 1 }]);

      const result = await service.findAll();

      expect(result).toEqual([{ id: 2 }, { id: 1 }]);
      expect(repo.find).toHaveBeenCalledWith({ relations: ['category'], order: { id: 'DESC' } });
    });

    it('berilgan options (where) standart qiymatlar ustidan yoziladi', async () => {
      const { repo, service } = setup(['category']);
      repo.find.mockResolvedValue([]);

      await service.findAll({ where: { name: 'x' } } as any);

      expect(repo.find).toHaveBeenCalledWith({
        relations: ['category'],
        order: { id: 'DESC' },
        where: { name: 'x' },
      });
    });
  });

  describe('findOne', () => {
    it('topilsa elementni qaytaradi', async () => {
      const { repo, service } = setup(['book']);
      repo.findOne.mockResolvedValue({ id: 5, name: 'a' });

      await expect(service.findOne(5)).resolves.toEqual({ id: 5, name: 'a' });
      expect(repo.findOne).toHaveBeenCalledWith({ where: { id: 5 }, relations: ['book'] });
    });

    it('topilmasa NotFoundException tashlaydi', async () => {
      const { repo, service } = setup();
      repo.findOne.mockResolvedValue(null);

      await expect(service.findOne(99)).rejects.toThrow(NotFoundException);
      await expect(service.findOne(99)).rejects.toThrow('Topilmadi');
    });
  });

  describe('create', () => {
    it('avval repo.create, keyin repo.save chaqiradi', async () => {
      const { repo, service } = setup();

      const result = await service.create({ name: 'yangi' });

      expect(repo.create).toHaveBeenCalledWith({ name: 'yangi' });
      expect(repo.save).toHaveBeenCalledWith({ name: 'yangi' });
      expect(result).toEqual({ id: 1, name: 'yangi' });
    });
  });

  describe('update', () => {
    it('mavjud bo\'lsa yangilaydi va yangilangan holatni qaytaradi', async () => {
      const { repo, service } = setup();
      repo.findOne
        .mockResolvedValueOnce({ id: 1, name: 'eski' }) // mavjudligini tekshirish
        .mockResolvedValueOnce({ id: 1, name: 'yangi' }); // yangilangandan keyingi holat

      const result = await service.update(1, { name: 'yangi' });

      expect(repo.update).toHaveBeenCalledWith(1, { name: 'yangi' });
      expect(result).toEqual({ id: 1, name: 'yangi' });
    });

    it("mavjud bo'lmasa xato tashlaydi va bazaga yozmaydi", async () => {
      const { repo, service } = setup();
      repo.findOne.mockResolvedValue(null);

      await expect(service.update(1, { name: 'x' })).rejects.toThrow(NotFoundException);
      expect(repo.update).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it("mavjud elementni o'chiradi", async () => {
      const { repo, service } = setup();
      repo.findOne.mockResolvedValue({ id: 3, name: 'a' });

      await expect(service.remove(3)).resolves.toEqual({ deleted: true });
      expect(repo.delete).toHaveBeenCalledWith(3);
    });

    it("mavjud bo'lmasa xato tashlaydi va o'chirmaydi", async () => {
      const { repo, service } = setup();
      repo.findOne.mockResolvedValue(null);

      await expect(service.remove(3)).rejects.toThrow(NotFoundException);
      expect(repo.delete).not.toHaveBeenCalled();
    });
  });
});
