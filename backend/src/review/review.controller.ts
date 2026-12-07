import {
  Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query, Req,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../common/roles.decorator';
import { CreateReviewDto, ModerateReviewDto, UpdateReviewDto } from './review.dto';
import { ReviewService } from './review.service';

@ApiTags('review')
@Controller('review')
export class ReviewController {
  constructor(private service: ReviewService) {}

  @Roles('public') @Get('book/:bookId')
  forBook(@Param('bookId', ParseIntPipe) bookId: number) { return this.service.forBook(bookId); }

  @ApiBearerAuth() @Roles('admin', 'user') @Get('mine')
  mine(@Req() req: any) { return this.service.mine(req.user.sub); }

  @ApiBearerAuth() @Roles('admin', 'user') @Post()
  create(@Req() req: any, @Body() dto: CreateReviewDto) { return this.service.create(req.user.sub, dto); }

  @ApiBearerAuth() @Roles('admin', 'user') @Patch(':id')
  update(@Req() req: any, @Param('id', ParseIntPipe) id: number, @Body() dto: UpdateReviewDto) {
    return this.service.update(req.user.sub, id, dto);
  }

  @ApiBearerAuth() @Roles('admin', 'user') @Delete(':id')
  remove(@Req() req: any, @Param('id', ParseIntPipe) id: number) {
    return this.service.remove(req.user.sub, req.user.role, id);
  }

  @ApiBearerAuth() @Roles('admin') @Get()
  listAll(@Query('status') status?: string) { return this.service.listAll(status); }

  @ApiBearerAuth() @Roles('admin') @Patch(':id/moderate')
  moderate(@Param('id', ParseIntPipe) id: number, @Body() dto: ModerateReviewDto) {
    return this.service.moderate(id, dto.status);
  }
}
