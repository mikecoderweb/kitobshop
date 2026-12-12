import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../common/roles.decorator';
import { ReadingStatsService } from './reading-stats.service';
import { AnalyticsService } from './analytics.service';

@ApiTags('analytics')
@ApiBearerAuth()
@Controller('analytics')
export class AnalyticsController {
  constructor(private service: AnalyticsService, private reading: ReadingStatsService) {}

  @Roles('admin') @Get()
  summary() { return this.service.summary(); }

  /** O'qish statistikasi: o'quvchilar, eng ko'p o'qilgan, eng yuqori baholangan, turlar */
  @Roles('admin') @Get('reading')
  readingStats() { return this.reading.summary(); }
}
