import { Controller, Get, Query } from '@nestjs/common';
import { addDaysISO, todayISO } from '@app/shared';
import { optionalISODate } from '../common/http.js';
import { HolidaysService } from './holidays.service.js';

@Controller('holidays')
export class HolidaysController {
  constructor(private readonly holidays: HolidaysService) {}

  @Get()
  list(@Query('from') fromQ?: string, @Query('to') toQ?: string) {
    const from = optionalISODate(fromQ, 'from') ?? todayISO();
    const to = optionalISODate(toQ, 'to') ?? addDaysISO(from, 365);
    return this.holidays.list(from, to);
  }
}
