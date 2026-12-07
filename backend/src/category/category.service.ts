import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BaseService } from '../common/base.service';
import { Category } from './category.entity';

@Injectable()
export class CategoryService extends BaseService<Category> {
  constructor(@InjectRepository(Category) repo: Repository<Category>) { super(repo); }
}
