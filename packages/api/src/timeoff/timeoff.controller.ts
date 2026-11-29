import { Body, Controller, Delete, Get, HttpCode, Param, Post } from '@nestjs/common';
import { CancelInTimeOffDto, CreateTimeOffDto, TimeOffService } from './timeoff.service.js';

@Controller('time-offs')
export class TimeOffController {
  constructor(private readonly timeOff: TimeOffService) {}

  @Get()
  list() {
    return this.timeOff.list();
  }

  @Post()
  create(@Body() dto: CreateTimeOffDto) {
    return this.timeOff.create(dto);
  }

  @Get(':id/appointments')
  preview(@Param('id') id: string) {
    return this.timeOff.preview(id);
  }

  @Post(':id/cancel-appointments')
  @HttpCode(200)
  cancel(@Param('id') id: string, @Body() dto: CancelInTimeOffDto) {
    return this.timeOff.cancelAppointments(id, dto.ids);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.timeOff.remove(id);
  }
}
