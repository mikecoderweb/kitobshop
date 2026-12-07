import {
  Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query, Req,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../common/roles.decorator';
import {
  ExtendRentalDto, RentalOptionDto, RequestRentalDto, UpdateRentalOptionDto,
} from './rental.dto';
import { RentalService } from './rental.service';

@ApiTags('rental')
@Controller('rental')
export class RentalController {
  constructor(private service: RentalService) {}

  @Roles('public') @Get('options')
  listOptions(@Query('bookId', new ParseIntPipe({ optional: true })) bookId?: number) {
    return this.service.listOptions(bookId);
  }

  @ApiBearerAuth() @Roles('admin') @Post('options')
  createOption(@Body() dto: RentalOptionDto) { return this.service.createOption(dto); }

  @ApiBearerAuth() @Roles('admin') @Patch('options/:id')
  updateOption(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateRentalOptionDto) {
    return this.service.updateOption(id, dto);
  }

  @ApiBearerAuth() @Roles('admin') @Delete('options/:id')
  removeOption(@Param('id', ParseIntPipe) id: number) { return this.service.removeOption(id); }

  @ApiBearerAuth() @Roles('admin', 'user') @Post()
  request(@Req() req: any, @Body() dto: RequestRentalDto) { return this.service.request(req.user.sub, dto); }

  @ApiBearerAuth() @Roles('admin', 'user') @Get('mine')
  mine(@Req() req: any) { return this.service.listMine(req.user.sub); }

  @ApiBearerAuth() @Roles('admin', 'user') @Post(':id/cancel')
  cancel(@Req() req: any, @Param('id', ParseIntPipe) id: number) { return this.service.cancel(req.user.sub, id); }

  @ApiBearerAuth() @Roles('admin', 'user') @Post(':id/extend')
  extend(@Req() req: any, @Param('id', ParseIntPipe) id: number, @Body() dto: ExtendRentalDto) {
    return this.service.requestExtension(req.user.sub, id, dto);
  }

  @ApiBearerAuth() @Roles('admin') @Get()
  listAll(@Query('status') status?: string) { return this.service.listAll(status); }

  @ApiBearerAuth() @Roles('admin') @Post(':id/confirm')
  confirm(@Param('id', ParseIntPipe) id: number) { return this.service.confirm(id); }

  @ApiBearerAuth() @Roles('admin') @Post(':id/return')
  markReturned(@Param('id', ParseIntPipe) id: number) { return this.service.markReturned(id); }

  @ApiBearerAuth() @Roles('admin') @Get('extensions')
  listExtensions(@Query('status') status?: string) { return this.service.listExtensions(status); }

  @ApiBearerAuth() @Roles('admin') @Post('extensions/:id/confirm')
  confirmExtension(@Param('id', ParseIntPipe) id: number) { return this.service.confirmExtension(id); }

  @ApiBearerAuth() @Roles('admin') @Post('extensions/:id/reject')
  rejectExtension(@Param('id', ParseIntPipe) id: number) { return this.service.rejectExtension(id); }

  @ApiBearerAuth() @Roles('admin') @Post(':id/reject')
  rejectRequest(@Param('id', ParseIntPipe) id: number) { return this.service.rejectRequest(id); }
}
