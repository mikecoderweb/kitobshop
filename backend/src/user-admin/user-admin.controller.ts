import { Body, Controller, Get, Param, ParseIntPipe, Patch, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiProperty, ApiTags } from '@nestjs/swagger';
import { IsBoolean, IsIn } from 'class-validator';
import { Role } from '../common/role.enum';
import { Roles } from '../common/roles.decorator';
import { UserAdminService } from './user-admin.service';

class SetUserStatusDto {
  @ApiProperty({ example: false }) @IsBoolean() isActive: boolean;
}

class SetUserRoleDto {
  @ApiProperty({ enum: [Role.ADMIN, Role.USER] }) @IsIn([Role.ADMIN, Role.USER]) role: Role;
}

@ApiTags('admin-users')
@ApiBearerAuth()
@Controller('user')
export class UserAdminController {
  constructor(private service: UserAdminService) {}

  @Roles('admin') @Get()
  list() { return this.service.list(); }

  @Roles('admin') @Patch(':id/status')
  setStatus(@Req() req: any, @Param('id', ParseIntPipe) id: number, @Body() dto: SetUserStatusDto) {
    return this.service.setActive(req.user.sub, id, dto.isActive);
  }

  @Roles('admin') @Patch(':id/role')
  setRole(@Req() req: any, @Param('id', ParseIntPipe) id: number, @Body() dto: SetUserRoleDto) {
    return this.service.setRole(req.user.sub, id, dto.role);
  }

  @Roles('admin') @Get(':id/history')
  history(@Param('id', ParseIntPipe) id: number) { return this.service.history(id); }
}
