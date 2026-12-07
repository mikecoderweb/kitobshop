import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../common/roles.decorator';
import { AnnounceDto } from './notification.dto';
import { NotificationService } from './notification.service';

@ApiTags('notification')
@ApiBearerAuth()
@Controller('notifications')
export class NotificationController {
  constructor(private service: NotificationService) {}

  @Roles('admin', 'user') @Get()
  list(@Req() req: any) { return this.service.list(req.user.sub); }

  @Roles('admin', 'user') @Post('read-all')
  markAllRead(@Req() req: any) { return this.service.markAllRead(req.user.sub); }

  @Roles('admin', 'user') @Patch(':id/read')
  markRead(@Req() req: any, @Param('id', ParseIntPipe) id: number) {
    return this.service.markRead(req.user.sub, id);
  }

  @Roles('admin') @Post('announce')
  announce(@Body() dto: AnnounceDto) { return this.service.announce(dto); }
}
