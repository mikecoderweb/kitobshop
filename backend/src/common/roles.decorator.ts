import { SetMetadata } from '@nestjs/common';

export const ROLES_KEY = 'roles';
/** @Roles('public') — token shart emas. @Roles('admin') — faqat admin. @Roles('admin','user') — tizimga kirganlar. */
export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);
