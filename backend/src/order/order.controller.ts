import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../common/roles.decorator';
import { CreateOrderDto, UpdateOrderStatusDto } from './order.dto';
import { OrderService } from './order.service';

@ApiTags('order')
@Controller('order')
export class OrderController {
  constructor(private service: OrderService) {}

  @Roles('public') @Post()
  create(@Body() dto: CreateOrderDto) { return this.service.place(dto); }

  @ApiBearerAuth() @Roles('admin', 'user') @Post('mine')
  createMine(@Req() req: any, @Body() dto: CreateOrderDto) { return this.service.place(dto, req.user.sub); }

  @ApiBearerAuth() @Roles('admin', 'user') @Get('mine')
  mine(@Req() req: any) { return this.service.mine(req.user.sub); }

  @ApiBearerAuth() @Roles('admin') @Get()
  findAll() { return this.service.findAll(); }

  @ApiBearerAuth() @Roles('admin') @Patch(':id')
  adminUpdate(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateOrderStatusDto) {
    return this.service.adminUpdate(id, dto);
  }
}
