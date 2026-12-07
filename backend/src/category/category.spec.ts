import { NotFoundException } from '@nestjs/common';
import { CategoryController } from './category.controller';
import { CategoryService } from './category.service';

describe('CategoryService', () => {
  function setup() {
    const repo = {
      find: jest.fn().mockResolvedValue([]),
      findOne: jest.fn(),
      create: jest.fn((d) => ({ ...d })),
      save: jest.fn(async (e) => ({ id: 1, ...e })),
      update: jest.fn(),
      delete: jest.fn(),
    };
    return { repo, service: new CategoryService(repo as any) };
  }

  it("findAll — relations'siz, id kamayish tartibida", async () => {
    const { repo, service } = setup();
    await service.findAll();
    expect(repo.find).toHaveBeenCalledWith({ relations: [], order: { id: 'DESC' } });
  });

  it('create — nomni saqlaydi', async () => {
    const { service } = setup();
    await expect(service.create({ name: 'Detektiv' })).resolves.toEqual({ id: 1, name: 'Detektiv' });
  });

  it("findOne — topilmasa 404", async () => {
    const { repo, service } = setup();
    repo.findOne.mockResolvedValue(null);
    await expect(service.findOne(5)).rejects.toThrow(NotFoundException);
  });

  it("remove — mavjud kategoriyani o'chiradi", async () => {
    const { repo, service } = setup();
    repo.findOne.mockResolvedValue({ id: 5 });
    await expect(service.remove(5)).resolves.toEqual({ deleted: true });
    expect(repo.delete).toHaveBeenCalledWith(5);
  });
});

describe('CategoryController', () => {
  function setup() {
    const service = { create: jest.fn(), findAll: jest.fn(), findOne: jest.fn(), update: jest.fn(), remove: jest.fn() };
    return { service, controller: new CategoryController(service as any) };
  }

  it('create', async () => {
    const { service, controller } = setup();
    service.create.mockResolvedValue({ id: 1, name: 'Tarix' });
    await expect(controller.create({ name: 'Tarix' })).resolves.toEqual({ id: 1, name: 'Tarix' });
    expect(service.create).toHaveBeenCalledWith({ name: 'Tarix' });
  });

  it('findAll va findOne', async () => {
    const { service, controller } = setup();
    service.findAll.mockResolvedValue([{ id: 1 }]);
    service.findOne.mockResolvedValue({ id: 3 });
    await expect(controller.findAll()).resolves.toEqual([{ id: 1 }]);
    await expect(controller.findOne(3)).resolves.toEqual({ id: 3 });
    expect(service.findOne).toHaveBeenCalledWith(3);
  });

  it('update', async () => {
    const { service, controller } = setup();
    service.update.mockResolvedValue({ id: 3, name: 'Yangi' });
    await controller.update(3, { name: 'Yangi' });
    expect(service.update).toHaveBeenCalledWith(3, { name: 'Yangi' });
  });

  it('remove', async () => {
    const { service, controller } = setup();
    service.remove.mockResolvedValue({ deleted: true });
    await expect(controller.remove(3)).resolves.toEqual({ deleted: true });
    expect(service.remove).toHaveBeenCalledWith(3);
  });
});
