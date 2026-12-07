import { NotFoundException } from '@nestjs/common';
import { DeepPartial, FindManyOptions, ObjectLiteral, Repository } from 'typeorm';

export class BaseService<T extends ObjectLiteral> {
  constructor(protected readonly repo: Repository<T>, protected relations: string[] = []) {}

  findAll(options: FindManyOptions<T> = {}) {
    return this.repo.find({ relations: this.relations, order: { id: 'DESC' } as any, ...options });
  }

  async findOne(id: number) {
    const item = await this.repo.findOne({ where: { id } as any, relations: this.relations });
    if (!item) throw new NotFoundException('Topilmadi');
    return item;
  }

  create(dto: DeepPartial<T>) {
    return this.repo.save(this.repo.create(dto));
  }

  async update(id: number, dto: DeepPartial<T>) {
    await this.findOne(id);
    await this.repo.update(id, dto as any);
    return this.findOne(id);
  }

  async remove(id: number) {
    await this.findOne(id);
    await this.repo.delete(id);
    return { deleted: true };
  }
}
