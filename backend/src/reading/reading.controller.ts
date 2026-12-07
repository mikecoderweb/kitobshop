import { Body, Controller, Delete, Get, Param, ParseIntPipe, Post, Put, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../common/roles.decorator';
import { CreateNoteDto, ProgressDto, SetListDto } from './reading.dto';
import { ReadingService } from './reading.service';

@ApiTags('reading')
@ApiBearerAuth()
@Controller('reading')
export class ReadingController {
  constructor(private service: ReadingService) {}

  /** To'plamlar: { later: [bookId], done: [bookId] } */
  @Roles('admin', 'user') @Get('lists')
  lists(@Req() req: any) { return this.service.lists(req.user.sub); }

  @Roles('admin', 'user') @Put('lists/:bookId')
  setList(@Req() req: any, @Param('bookId', ParseIntPipe) bookId: number, @Body() dto: SetListDto) {
    return this.service.setList(req.user.sub, bookId, dto.list ?? null);
  }

  /** Qaydlar va oxirgi o'qish joyi */
  @Roles('admin', 'user') @Get(':bookId')
  get(@Req() req: any, @Param('bookId', ParseIntPipe) bookId: number) { return this.service.get(req.user.sub, bookId); }

  @Roles('admin', 'user') @Post(':bookId/notes')
  addNote(@Req() req: any, @Param('bookId', ParseIntPipe) bookId: number, @Body() dto: CreateNoteDto) {
    return this.service.addNote(req.user.sub, bookId, dto);
  }

  @Roles('admin', 'user') @Delete('notes/:id')
  removeNote(@Req() req: any, @Param('id', ParseIntPipe) id: number) { return this.service.removeNote(req.user.sub, id); }

  @Roles('admin', 'user') @Put(':bookId/progress')
  saveProgress(@Req() req: any, @Param('bookId', ParseIntPipe) bookId: number, @Body() dto: ProgressDto) {
    return this.service.saveProgress(req.user.sub, bookId, dto);
  }
}
