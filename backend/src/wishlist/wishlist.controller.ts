import { Controller, Delete, Get, Param, ParseIntPipe, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../common/roles.decorator';
import { WishlistService } from './wishlist.service';

@ApiTags('wishlist')
@ApiBearerAuth()
@Controller('wishlist')
export class WishlistController {
  constructor(private service: WishlistService) {}

  @Roles('admin', 'user') @Get()
  list(@Req() req: any) { return this.service.list(req.user.sub); }

  @Roles('admin', 'user') @Post(':bookId')
  add(@Req() req: any, @Param('bookId', ParseIntPipe) bookId: number) {
    return this.service.add(req.user.sub, bookId);
  }

  @Roles('admin', 'user') @Delete(':bookId')
  remove(@Req() req: any, @Param('bookId', ParseIntPipe) bookId: number) {
    return this.service.remove(req.user.sub, bookId);
  }
}
